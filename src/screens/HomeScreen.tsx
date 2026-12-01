import React, { useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  Plus,
} from 'lucide-react-native';
import { useBadyet } from '../context/BadyetContext';
import { FONTS } from '../theme/theme';
import { formatDueBadge, formatPhp, getCutoffInfo, splitPhp } from '../utils/format';
import { BadyetAppLogo, ItemBadge } from '../components/VectorBadges';
import { TransactionRow } from '../components/TransactionRow';
import { Account, HeroMetric } from '../types/models';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DECK_CARD_WIDTH = Math.min(SCREEN_WIDTH - 36, 420);

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {
    theme,
    accounts,
    expenseItems,
    transactions,
    stashes,
    dueBills,
    preferences,
    totals,
    updatePreferences,
    openModal,
    openLogWith,
    setActiveTab,
    lockAppNow,
    payBill,
    showBanner,
  } = useBadyet();

  const [deckIndex, setDeckIndex] = useState(0);
  const deckRef = useRef<FlatList<Account>>(null);

  const cutoff = useMemo(
    () => getCutoffInfo(preferences.cutoffMode, preferences.customCutoffDay),
    [preferences.cutoffMode, preferences.customCutoffDay]
  );

  const fmtOpts = {
    hidden: preferences.hideBalances,
    showCentavos: preferences.showCentavos,
  };

  const heroVal =
    preferences.heroMetric === 'spendable'
      ? totals.spendable
      : preferences.heroMetric === 'liquid'
      ? totals.liquidTotal
      : totals.netWorth;
  const heroSplit = splitPhp(heroVal, fmtOpts);

  const budgetLeft = Math.max(0, preferences.overallBudgetCentavos - totals.spent);
  const safeDaily = Math.round(budgetLeft / Math.max(1, cutoff.daysLeft));
  const spentPct = Math.min(
    100,
    Math.round((totals.spent / Math.max(1, preferences.overallBudgetCentavos)) * 100)
  );
  const billPct = Math.min(
    100 - spentPct,
    Math.round((totals.upcomingBillsTotal / Math.max(1, preferences.overallBudgetCentavos)) * 100)
  );

  const activeBills = useMemo(
    () => dueBills.filter((b) => !b.isPaid).sort((a, b) => a.dueDateIso.localeCompare(b.dueDateIso)),
    [dueBills]
  );

  const goToDeckIndex = (nextIdx: number) => {
    if (accounts.length === 0) return;
    const wrapped = (nextIdx + accounts.length) % accounts.length;
    setDeckIndex(wrapped);
    deckRef.current?.scrollToOffset({
      offset: wrapped * DECK_CARD_WIDTH,
      animated: true,
    });
    Haptics.selectionAsync().catch(() => {});
  };

  const onDeckScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / DECK_CARD_WIDTH);
    if (idx >= 0 && idx < accounts.length && idx !== deckIndex) {
      setDeckIndex(idx);
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handlePayBillTap = async (billId: string) => {
    const bill = dueBills.find((b) => b.id === billId);
    if (!bill) return;
    if (!bill.askEachTime) {
      await payBill({
        billId: bill.id,
        walletId: bill.preferredAccountId,
        amountCentavos: bill.amountCentavos,
        askEachTime: false,
      });
      return;
    }
    openModal({ kind: 'pay_bill', billId: bill.id });
  };

  const renderDeckItem = ({ item, index }: { item: Account; index: number }) => {
    const isCard = item.kind === 'credit_card';
    const bal = splitPhp(item.balanceCentavos, fmtOpts);
    const tag = isCard
      ? 'CREDIT'
      : item.kind === 'digital_bank'
      ? 'DIGIBANK'
      : item.kind === 'ewallet'
      ? 'E-WALLET'
      : 'CASH';

    return (
      <View style={{ width: DECK_CARD_WIDTH }}>
        <Pressable
          onPress={() => goToDeckIndex(index + 1)}
          style={({ pressed }) => [
            styles.deckCard,
            {
              borderRadius: theme.cardRadius,
              opacity: pressed ? 0.94 : 1,
            },
          ]}
        >
          <View style={styles.deckTopRow}>
            <View style={styles.deckIdentity}>
              <ItemBadge
                iconKind={item.iconKind}
                iconVal={item.iconVal}
                colorHex={item.colorHex}
                size={36}
              />
              <View>
                <Text style={styles.deckName}>{item.name}</Text>
                <Text style={styles.deckSub}>
                  •••• {item.last4} · Tap or swipe to switch
                </Text>
              </View>
            </View>
            <View style={styles.deckKindPill}>
              <Text style={styles.deckKindText}>{tag}</Text>
            </View>
          </View>

          <View style={styles.deckBottomRow}>
            <View>
              <Text style={styles.deckBalLabel}>
                {isCard ? 'Balance Owed' : 'Available Balance'}
              </Text>
              <View style={styles.splitAmtRow}>
                <Text style={styles.deckBalWhole}>
                  {isCard ? '-' : ''}
                  {bal.whole}
                </Text>
                {bal.cents ? <Text style={styles.deckBalCents}>{bal.cents}</Text> : null}
              </View>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                openModal({ kind: 'wallet', accountId: item.id });
              }}
              style={styles.manageCardBtn}
            >
              <Text style={styles.manageCardBtnText}>Manage</Text>
            </Pressable>
          </View>
        </Pressable>
      </View>
    );
  };

  const renderSection = (sectionId: string) => {
    if (sectionId === 'pace') {
      return (
        <Pressable
          key="pace"
          onPress={() => setActiveTab('budget')}
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderBottomWidth: 1 + theme.lipWidth,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>Cutoff Budget Pace</Text>
            <Text
              style={[
                styles.paceLeftText,
                { color: spentPct > 85 ? theme.spend : theme.primary },
              ]}
            >
              {formatPhp(budgetLeft, fmtOpts)} left
            </Text>
          </View>
          <Text style={[styles.paceSub, { color: theme.muted }]}>
            Truly free after upcoming bills:{' '}
            <Text style={{ color: theme.text, fontFamily: FONTS.bodyBold }}>
              {formatPhp(totals.trulyFree, fmtOpts)}
            </Text>
          </Text>
          <View style={[styles.paceBar, { backgroundColor: theme.surfaceAlt }]}>
            <View
              style={[
                styles.paceFill,
                { width: `${spentPct}%`, backgroundColor: theme.primary },
              ]}
            />
            {billPct > 0 ? (
              <View
                style={[
                  styles.paceFill,
                  { width: `${billPct}%`, backgroundColor: theme.warn },
                ]}
              />
            ) : null}
          </View>
          <View style={styles.paceLegendRow}>
            <View style={styles.legendPair}>
              <View style={[styles.legendDot, { backgroundColor: theme.primary }]} />
              <Text style={[styles.legendTxt, { color: theme.textSec }]}>
                Spent {formatPhp(totals.spent, fmtOpts)}
              </Text>
            </View>
            <View style={styles.legendPair}>
              <View style={[styles.legendDot, { backgroundColor: theme.warn }]} />
              <Text style={[styles.legendTxt, { color: theme.textSec }]}>
                Bills {formatPhp(totals.upcomingBillsTotal, fmtOpts)}
              </Text>
            </View>
            <Text style={[styles.legendTxt, { color: theme.muted }]}>
              Cap {formatPhp(preferences.overallBudgetCentavos, fmtOpts)}
            </Text>
          </View>
        </Pressable>
      );
    }

    if (sectionId === 'wallets') {
      const isList = preferences.walletLayout === 'list';
      const isRich = preferences.walletCardStyle === 'rich';
      return (
        <View key="wallets">
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>
              Your Wallets ({accounts.length})
            </Text>
            <Pressable onPress={() => openModal({ kind: 'icon_creator', target: 'bank' })}>
              <Text style={[styles.secAction, { color: theme.primary }]}>+ Add Bank</Text>
            </Pressable>
          </View>
          <View style={isList ? styles.walletList : styles.walletGrid}>
            {accounts.map((acc, idx) => {
              const isCard = acc.kind === 'credit_card';
              const bal = splitPhp(acc.balanceCentavos, fmtOpts);
              const selected = idx === deckIndex;
              return (
                <Pressable
                  key={acc.id}
                  onPress={() => {
                    goToDeckIndex(idx);
                    openModal({ kind: 'wallet', accountId: acc.id });
                  }}
                  style={[
                    isList ? styles.walletTileList : styles.walletTileGrid,
                    {
                      backgroundColor: isRich ? acc.colorHex : theme.surface,
                      borderColor: selected ? theme.primary : theme.border,
                      borderWidth: selected ? 1.5 : 1,
                      borderBottomWidth: (selected ? 1.5 : 1) + theme.lipWidth,
                      borderRadius: theme.tileRadius,
                    },
                  ]}
                >
                  <View style={styles.walletTileTop}>
                    <ItemBadge
                      iconKind={acc.iconKind}
                      iconVal={acc.iconVal}
                      colorHex={acc.colorHex}
                      size={32}
                    />
                    <Text
                      style={[
                        styles.walletLast4,
                        { color: isRich ? 'rgba(255,255,255,0.85)' : theme.muted },
                      ]}
                    >
                      {isCard ? 'OWED' : acc.last4}
                    </Text>
                  </View>
                  <View style={isList ? styles.walletListRight : undefined}>
                    <Text
                      style={[
                        styles.walletName,
                        { color: isRich ? 'rgba(255,255,255,0.9)' : theme.textSec },
                      ]}
                      numberOfLines={1}
                    >
                      {acc.name}
                    </Text>
                    <View style={styles.splitAmtRow}>
                      <Text
                        style={[
                          styles.walletBalWhole,
                          {
                            color: isRich
                              ? '#FFFFFF'
                              : isCard
                              ? theme.spend
                              : theme.text,
                          },
                        ]}
                      >
                        {isCard ? '-' : ''}
                        {bal.whole}
                      </Text>
                      {bal.cents ? (
                        <Text
                          style={[
                            styles.walletBalCents,
                            { color: isRich ? 'rgba(255,255,255,0.75)' : theme.muted },
                          ]}
                        >
                          {bal.cents}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    }

    if (sectionId === 'bills') {
      return (
        <View key="bills">
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>
              Upcoming Bills ({activeBills.length})
            </Text>
            <View style={styles.inlineLinks}>
              <Pressable onPress={() => openModal({ kind: 'add_bill' })}>
                <Text style={[styles.secAction, { color: theme.primary }]}>+ Bill</Text>
              </Pressable>
              <Pressable onPress={() => openModal({ kind: 'autopay_rules' })}>
                <Text style={[styles.secAction, { color: theme.primary }]}>Rules</Text>
              </Pressable>
            </View>
          </View>
          {activeBills.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRail}>
              {activeBills.map((bill) => {
                const dueInfo = formatDueBadge(bill.dueDateIso);
                const prefAcc = accounts.find((a) => a.id === bill.preferredAccountId);
                return (
                  <View
                    key={bill.id}
                    style={[
                      styles.billCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        borderRadius: theme.tileRadius,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.billTitle, { color: theme.text }]} numberOfLines={1}>
                        {bill.title}
                      </Text>
                      <Text style={[styles.billMeta, { color: theme.muted }]}>
                        {formatPhp(bill.amountCentavos, fmtOpts)} ·{' '}
                        <Text style={{ color: dueInfo.isUrgent ? theme.warn : theme.muted }}>
                          {dueInfo.label}
                        </Text>
                      </Text>
                      <Text style={[styles.billRule, { color: theme.primary }]}>
                        {bill.askEachTime
                          ? 'Asks wallet each time'
                          : `Fast-pay via ${prefAcc?.name || 'Saved'}`}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handlePayBillTap(bill.id)}
                      style={[styles.payBillBtn, { backgroundColor: theme.primary }]}
                    >
                      <Text style={[styles.payBillBtnText, { color: theme.primaryOn }]}>Pay</Text>
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: theme.tileRadius },
              ]}
            >
              <Bell size={16} color={theme.accent} />
              <Text style={[styles.emptyCardText, { color: theme.muted }]}>
                All upcoming bills paid for this cutoff
              </Text>
            </View>
          )}
        </View>
      );
    }

    if (sectionId === 'abono') {
      if (totals.pendingAbono <= 0) return null;
      return (
        <Pressable
          key="abono"
          onPress={() => openModal({ kind: 'abono' })}
          style={[
            styles.abonoBanner,
            {
              backgroundColor: theme.purpleSoft,
              borderColor: theme.border,
              borderRadius: theme.tileRadius,
            },
          ]}
        >
          <View>
            <Text style={[styles.abonoEyebrow, { color: theme.purple }]}>
              TO COLLECT (ABONO / SPLITS)
            </Text>
            <Text style={[styles.abonoAmount, { color: theme.text }]}>
              {formatPhp(totals.pendingAbono, fmtOpts)} pending
            </Text>
          </View>
          <Text style={[styles.abonoLink, { color: theme.purple }]}>Collect →</Text>
        </Pressable>
      );
    }

    if (sectionId === 'stashes') {
      return (
        <View key="stashes">
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>
              Savings Stashes (Protected)
            </Text>
            <Pressable onPress={() => openModal({ kind: 'new_stash' })}>
              <Text style={[styles.secAction, { color: theme.primary }]}>+ Goal</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRail}>
            {stashes.map((st) => {
              const pct = Math.min(
                100,
                Math.round((st.savedCentavos / Math.max(1, st.targetCentavos)) * 100)
              );
              return (
                <Pressable
                  key={st.id}
                  onPress={() => openModal({ kind: 'manage_stash', stashId: st.id })}
                  style={[
                    styles.stashCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      borderRadius: theme.tileRadius,
                    },
                  ]}
                >
                  <View style={styles.stashTop}>
                    <ItemBadge
                      iconKind={st.iconKind}
                      iconVal={st.iconVal}
                      colorHex={st.colorHex}
                      size={30}
                    />
                    <Text style={[styles.stashPct, { color: theme.primary }]}>{pct}%</Text>
                  </View>
                  <Text style={[styles.stashName, { color: theme.text }]} numberOfLines={1}>
                    {st.name}
                  </Text>
                  <Text style={[styles.stashAmt, { color: theme.text }]}>
                    {formatPhp(st.savedCentavos, fmtOpts)}
                  </Text>
                  <View style={[styles.progTrack, { backgroundColor: theme.surfaceAlt }]}>
                    <View
                      style={[
                        styles.progFill,
                        { width: `${pct}%`, backgroundColor: st.colorHex },
                      ]}
                    />
                  </View>
                  <Text style={[styles.stashHint, { color: theme.muted }]}>
                    Tap to Stash In / Withdraw
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      );
    }

    if (sectionId === 'recent') {
      return (
        <View
          key="recent"
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderBottomWidth: 1 + theme.lipWidth,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>Recent Activity</Text>
            <Pressable onPress={() => setActiveTab('activity')}>
              <Text style={[styles.secAction, { color: theme.primary }]}>See All</Text>
            </Pressable>
          </View>
          {transactions.length > 0 ? (
            transactions.slice(0, 4).map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                accounts={accounts}
                expenses={expenseItems}
                theme={theme}
                hidden={preferences.hideBalances}
                showCentavos={preferences.showCentavos}
                onPress={() => openModal({ kind: 'edit_tx', txId: tx.id })}
              />
            ))
          ) : (
            <Text style={[styles.emptyCardText, { color: theme.muted, paddingVertical: 12 }]}>
              No activity yet — tap + below to log your first expense or top up.
            </Text>
          )}
        </View>
      );
    }

    return null;
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 98 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Atmospheric Material You Hero */}
      <LinearGradient
        colors={[theme.heroTop, theme.heroMid, theme.heroGlow]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}
      >
        {/* Top Row with Crisp Lucide Vector Icons */}
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <BadyetAppLogo size={36} heroTop={theme.heroTop} heroGlow={theme.heroGlow} circle />
            <View>
              <Text style={styles.brandName}>Badyet</Text>
              <Text style={styles.brandSub}>{cutoff.label}</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                const next = !preferences.hideBalances;
                updatePreferences({ hideBalances: next });
                showBanner(next ? 'Balances masked' : 'Balances visible', 'info');
              }}
              style={styles.glassIconBtn}
              hitSlop={6}
            >
              {preferences.hideBalances ? (
                <EyeOff size={17} color="#FFFFFF" strokeWidth={2.2} />
              ) : (
                <Eye size={17} color="#FFFFFF" strokeWidth={2.2} />
              )}
            </Pressable>
            <Pressable
              onPress={() => openModal({ kind: 'guide' })}
              style={styles.glassIconBtn}
              hitSlop={6}
            >
              <HelpCircle size={17} color="#FFFFFF" strokeWidth={2.2} />
            </Pressable>
            {preferences.appLockEnabled ? (
              <Pressable onPress={lockAppNow} style={styles.glassIconBtn} hitSlop={6}>
                <Lock size={16} color="#FFFFFF" strokeWidth={2.2} />
              </Pressable>
            ) : (
              <Pressable
                onPress={() => openModal({ kind: 'icon_creator', target: 'bank' })}
                style={styles.glassIconBtn}
                hitSlop={6}
              >
                <Plus size={18} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Spendable / All Cash / Net Worth Switcher */}
        <View style={styles.heroCenter}>
          <View style={styles.metricSeg}>
            {(['spendable', 'liquid', 'net'] as HeroMetric[]).map((m) => {
              const active = preferences.heroMetric === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => updatePreferences({ heroMetric: m })}
                  style={[styles.metricTab, active && styles.metricTabActive]}
                >
                  <Text style={[styles.metricTabText, active && styles.metricTabTextActive]}>
                    {m === 'spendable' ? 'Spendable' : m === 'liquid' ? 'All Cash' : 'Net Worth'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => openModal({ kind: 'money_breakdown' })}
            style={styles.heroAmountTap}
          >
            <Text style={styles.heroWhole}>{heroSplit.whole}</Text>
            {heroSplit.cents ? <Text style={styles.heroCents}>{heroSplit.cents}</Text> : null}
          </Pressable>

          <Pressable
            onPress={() => openModal({ kind: 'money_breakdown' })}
            style={styles.safePill}
          >
            <View style={styles.safeDot} />
            <Text style={styles.safePillText}>
              {formatPhp(safeDaily, fmtOpts)}/day safe · {cutoff.daysLeft}d left
            </Text>
            <ChevronDown size={13} color="rgba(255,255,255,0.85)" />
          </Pressable>
        </View>

        {/* Swipeable + Clickable Layered Glass Wallet Deck */}
        {accounts.length > 0 ? (
          <View style={styles.deckWrap}>
            <View style={styles.stackBack2} />
            <View style={styles.stackBack1} />
            <FlatList
              ref={deckRef}
              data={accounts}
              keyExtractor={(item) => item.id}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              snapToInterval={DECK_CARD_WIDTH}
              decelerationRate="fast"
              onMomentumScrollEnd={onDeckScrollEnd}
              renderItem={renderDeckItem}
              getItemLayout={(_, index) => ({
                length: DECK_CARD_WIDTH,
                offset: DECK_CARD_WIDTH * index,
                index,
              })}
              style={{ width: DECK_CARD_WIDTH, alignSelf: 'center' }}
            />
            <View style={styles.deckNavRow}>
              <Pressable onPress={() => goToDeckIndex(deckIndex - 1)} style={styles.deckArrowBtn}>
                <ChevronLeft size={16} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
              <View style={styles.dotsRow}>
                {accounts.map((a, idx) => (
                  <Pressable
                    key={a.id}
                    onPress={() => goToDeckIndex(idx)}
                    style={[styles.dotItem, idx === deckIndex && styles.dotItemActive]}
                  />
                ))}
              </View>
              <Pressable onPress={() => goToDeckIndex(deckIndex + 1)} style={styles.deckArrowBtn}>
                <ChevronRight size={16} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </LinearGradient>

      {/* Lower Content Sheet */}
      <View style={styles.lowerBody}>
        {/* Primary Pill Actions */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => openLogWith({ mode: 'topup', accountId: accounts[deckIndex]?.id })}
            style={[
              styles.pillBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderBottomWidth: 1 + theme.lipWidth,
              },
            ]}
          >
            <ArrowUpRight size={16} color={theme.accent} strokeWidth={2.5} />
            <Text style={[styles.pillBtnText, { color: theme.text }]}>Top Up</Text>
          </Pressable>

          <Pressable
            onPress={() => openLogWith({ mode: 'transfer', accountId: accounts[deckIndex]?.id })}
            style={[
              styles.swapBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderBottomWidth: 1 + theme.lipWidth,
              },
            ]}
          >
            <ArrowLeftRight size={17} color={theme.primary} strokeWidth={2.4} />
          </Pressable>

          <Pressable
            onPress={() => openLogWith({ mode: 'expense', accountId: accounts[deckIndex]?.id })}
            style={[
              styles.pillBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderBottomWidth: 1 + theme.lipWidth,
              },
            ]}
          >
            <ArrowDownLeft size={16} color={theme.spend} strokeWidth={2.5} />
            <Text style={[styles.pillBtnText, { color: theme.text }]}>Spend</Text>
          </Pressable>
        </View>

        {preferences.homeSections
          .filter((s) => s.visible)
          .map((s) => renderSection(s.id))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: {
    fontFamily: FONTS.headingExtra,
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 19,
  },
  brandSub: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
  },
  headerActions: { flexDirection: 'row', gap: 8 },
  glassIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenter: { alignItems: 'center', marginBottom: 14 },
  metricSeg: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.24)',
    padding: 3,
    borderRadius: 99,
    marginBottom: 8,
  },
  metricTab: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
  metricTabActive: { backgroundColor: 'rgba(255,255,255,0.22)' },
  metricTabText: { fontFamily: FONTS.bodyBold, fontSize: 11, color: 'rgba(255,255,255,0.72)' },
  metricTabTextActive: { color: '#FFFFFF' },
  heroAmountTap: { flexDirection: 'row', alignItems: 'baseline', marginVertical: 2 },
  heroWhole: {
    fontFamily: FONTS.headingExtra,
    fontSize: 38,
    color: '#FFFFFF',
    letterSpacing: -1.3,
    fontVariant: ['tabular-nums'],
  },
  heroCents: {
    fontFamily: FONTS.headingSemi,
    fontSize: 23,
    color: 'rgba(255,255,255,0.6)',
    fontVariant: ['tabular-nums'],
  },
  safePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 99,
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  safeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4ADE80' },
  safePillText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  deckWrap: { paddingTop: 16, position: 'relative' },
  stackBack2: {
    position: 'absolute',
    top: 0,
    left: 26,
    right: 26,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  stackBack1: {
    position: 'absolute',
    top: 8,
    left: 13,
    right: 13,
    height: 44,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  deckCard: {
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
  deckTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  deckIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  deckName: { fontFamily: FONTS.headingExtra, fontSize: 14.5, color: '#FFFFFF' },
  deckSub: { fontFamily: FONTS.bodyMedium, fontSize: 10.5, color: 'rgba(255,255,255,0.8)' },
  deckKindPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  deckKindText: { fontFamily: FONTS.headingExtra, fontSize: 9.5, color: '#FFFFFF' },
  deckBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  deckBalLabel: { fontFamily: FONTS.bodyMedium, fontSize: 10.5, color: 'rgba(255,255,255,0.78)' },
  splitAmtRow: { flexDirection: 'row', alignItems: 'baseline' },
  deckBalWhole: {
    fontFamily: FONTS.headingExtra,
    fontSize: 22,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  deckBalCents: {
    fontFamily: FONTS.headingSemi,
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    fontVariant: ['tabular-nums'],
  },
  manageCardBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
  },
  manageCardBtnText: { fontFamily: FONTS.headingExtra, fontSize: 11.5, color: '#0B1220' },
  deckNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 11,
  },
  deckArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dotItem: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.36)',
  },
  dotItemActive: { width: 20, backgroundColor: '#FFFFFF' },

  lowerBody: { paddingHorizontal: 16, paddingTop: 14, gap: 15 },
  actionRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  pillBtn: {
    flex: 1,
    height: 46,
    borderRadius: 99,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  pillBtnText: { fontFamily: FONTS.heading, fontSize: 13 },
  swapBtn: {
    width: 48,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { padding: 15, borderWidth: 1 },
  secHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  secTitle: { fontFamily: FONTS.headingExtra, fontSize: 14.5 },
  secAction: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  inlineLinks: { flexDirection: 'row', gap: 12 },
  paceLeftText: { fontFamily: FONTS.headingExtra, fontSize: 12, fontVariant: ['tabular-nums'] },
  paceSub: { fontFamily: FONTS.bodyMedium, fontSize: 11.5 },
  paceBar: {
    height: 10,
    borderRadius: 99,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
    marginVertical: 9,
  },
  paceFill: { height: '100%', borderRadius: 99 },
  paceLegendRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  legendPair: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendTxt: { fontFamily: FONTS.bodySemi, fontSize: 11, fontVariant: ['tabular-nums'] },

  walletGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  walletList: { gap: 8 },
  walletTileGrid: { width: '48.6%', padding: 12, gap: 9 },
  walletTileList: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  walletTileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  walletLast4: { fontFamily: FONTS.bodyBold, fontSize: 10 },
  walletListRight: { alignItems: 'flex-end' },
  walletName: { fontFamily: FONTS.bodyBold, fontSize: 12.5 },
  walletBalWhole: { fontFamily: FONTS.headingExtra, fontSize: 16, fontVariant: ['tabular-nums'] },
  walletBalCents: { fontFamily: FONTS.bodySemi, fontSize: 11.5, fontVariant: ['tabular-nums'] },

  hRail: { gap: 10, paddingRight: 4 },
  billCard: {
    width: 248,
    padding: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  billTitle: { fontFamily: FONTS.heading, fontSize: 13 },
  billMeta: { fontFamily: FONTS.bodyMedium, fontSize: 11.5, marginTop: 2, fontVariant: ['tabular-nums'] },
  billRule: { fontFamily: FONTS.bodyBold, fontSize: 10, marginTop: 3 },
  payBillBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99 },
  payBillBtnText: { fontFamily: FONTS.headingExtra, fontSize: 11.5 },

  emptyCard: {
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyCardText: { fontFamily: FONTS.bodyMedium, fontSize: 12, textAlign: 'center' },

  abonoBanner: {
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  abonoEyebrow: { fontFamily: FONTS.headingExtra, fontSize: 10, letterSpacing: 0.4 },
  abonoAmount: { fontFamily: FONTS.headingExtra, fontSize: 15.5, marginTop: 2, fontVariant: ['tabular-nums'] },
  abonoLink: { fontFamily: FONTS.headingExtra, fontSize: 12 },

  stashCard: { width: 170, padding: 13, borderWidth: 1 },
  stashTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  stashPct: { fontFamily: FONTS.headingExtra, fontSize: 11 },
  stashName: { fontFamily: FONTS.heading, fontSize: 12.5 },
  stashAmt: { fontFamily: FONTS.headingExtra, fontSize: 14.5, marginVertical: 3, fontVariant: ['tabular-nums'] },
  progTrack: { height: 6, borderRadius: 99, overflow: 'hidden', marginTop: 3 },
  progFill: { height: '100%', borderRadius: 99 },
  stashHint: { fontFamily: FONTS.bodyMedium, fontSize: 10, marginTop: 6 },
});
