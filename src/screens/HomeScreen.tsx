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
  Sparkles,
} from 'lucide-react-native';
import { useBadyet } from '../context/BadyetContext';
import { FONTS } from '../theme/theme';
import { formatDueBadge, formatPhp, getCutoffInfo, splitPhp } from '../utils/format';
import { BadyetAppLogo, ItemBadge } from '../components/VectorBadges';
import { TransactionRow } from '../components/TransactionRow';
import { Account } from '../types/models';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DECK_CARD_WIDTH = Math.min(SCREEN_WIDTH - 36, 420);

type DeckSlide =
  | { kind: 'account'; account: Account }
  | { kind: 'add_wallet' };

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
  const deckRef = useRef<FlatList<DeckSlide>>(null);

  const deckSlides = useMemo<DeckSlide[]>(
    () => [...accounts.map((a) => ({ kind: 'account' as const, account: a })), { kind: 'add_wallet' as const }],
    [accounts]
  );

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
  const heroLabel =
    preferences.heroMetric === 'spendable'
      ? 'Spendable Balance'
      : preferences.heroMetric === 'liquid'
      ? 'Total Cash & Banks'
      : 'True Net Worth';
  const heroSplit = splitPhp(heroVal, fmtOpts);

  const isCleanSlate = transactions.length === 0 && totals.liquidTotal === 0 && totals.owed === 0;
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
  const closestBill = activeBills[0] || null;
  const activeAccount = accounts[deckIndex] || accounts[0];

  const goToDeckIndex = (nextIdx: number) => {
    if (deckSlides.length === 0) return;
    const wrapped = (nextIdx + deckSlides.length) % deckSlides.length;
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
    if (idx >= 0 && idx < deckSlides.length && idx !== deckIndex) {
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

  const renderDeckItem = ({ item, index }: { item: DeckSlide; index: number }) => {
    if (item.kind === 'add_wallet') {
      return (
        <View style={{ width: DECK_CARD_WIDTH }}>
          <Pressable
            onPress={() => openModal({ kind: 'icon_creator', target: 'bank' })}
            style={[styles.deckCard, styles.addDeckCard, { borderRadius: theme.cardRadius }]}
          >
            <View style={styles.addDeckCircle}>
              <Plus size={22} color="#FFFFFF" strokeWidth={2.5} />
            </View>
            <Text style={styles.deckName}>Add Bank or Wallet</Text>
            <Text style={styles.deckSub}>
              Maya, GoTyme, BPI, UnionBank, or custom icon
            </Text>
          </Pressable>
        </View>
      );
    }

    const acc = item.account;
    const isCard = acc.kind === 'credit_card';
    const bal = splitPhp(acc.balanceCentavos, fmtOpts);
    const tag = isCard
      ? 'CREDIT'
      : acc.kind === 'digital_bank'
      ? 'DIGIBANK'
      : acc.kind === 'ewallet'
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
                iconKind={acc.iconKind}
                iconVal={acc.iconVal}
                colorHex={acc.colorHex}
                size={36}
              />
              <View>
                <Text style={styles.deckName}>{acc.name}</Text>
                <Text style={styles.deckSub}>
                  {isCard ? 'Credit / BNPL' : 'Tap or swipe card'}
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
                {isCard ? 'Balance Owed' : 'Current Balance'}
              </Text>
              <View style={styles.splitAmtRow}>
                <Text style={styles.deckBalWhole}>
                  {isCard && acc.balanceCentavos > 0 ? '-' : ''}
                  {bal.whole}
                </Text>
                {bal.cents ? <Text style={styles.deckBalCents}>{bal.cents}</Text> : null}
              </View>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                openModal({ kind: 'wallet', accountId: acc.id });
              }}
              style={styles.manageCardBtn}
            >
              <Text style={styles.manageCardBtnText}>
                {acc.balanceCentavos === 0 && !isCard ? 'Top Up' : 'Manage'}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </View>
    );
  };

  const renderSection = (sectionId: string) => {
    if (sectionId === 'pace') {
      if (isCleanSlate) return null;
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
            <Text style={[styles.secTitle, { color: theme.text }]}>Budget Pace</Text>
            <Text
              style={[
                styles.paceLeftText,
                { color: spentPct > 85 ? theme.spend : theme.primary },
              ]}
            >
              {formatPhp(budgetLeft, fmtOpts)} left
            </Text>
          </View>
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
            <Text style={[styles.legendTxt, { color: theme.textSec }]}>
              Spent {formatPhp(totals.spent, fmtOpts)} of {formatPhp(preferences.overallBudgetCentavos, fmtOpts)}
            </Text>
            <Text style={[styles.legendTxt, { color: theme.muted }]}>
              {cutoff.daysLeft}d left
            </Text>
          </View>
        </Pressable>
      );
    }

    // Optional extra sections (off by default to prevent overload; user can enable in More -> Home Sections)
    if (sectionId === 'wallets') {
      const isList = preferences.walletLayout === 'list';
      const isRich = preferences.walletCardStyle === 'rich';
      return (
        <View key="wallets">
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>
              All Wallets ({accounts.length})
            </Text>
            <Pressable onPress={() => openModal({ kind: 'icon_creator', target: 'bank' })}>
              <Text style={[styles.secAction, { color: theme.primary }]}>+ Add</Text>
            </Pressable>
          </View>
          <View style={isList ? styles.walletList : styles.walletGrid}>
            {accounts.map((acc, idx) => {
              const isCard = acc.kind === 'credit_card';
              const bal = splitPhp(acc.balanceCentavos, fmtOpts);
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
                      borderColor: theme.border,
                      borderWidth: 1,
                      borderRadius: theme.tileRadius,
                    },
                  ]}
                >
                  <ItemBadge
                    iconKind={acc.iconKind}
                    iconVal={acc.iconVal}
                    colorHex={acc.colorHex}
                    size={30}
                  />
                  <View style={isList ? { alignItems: 'flex-end' } : undefined}>
                    <Text
                      style={[
                        styles.walletName,
                        { color: isRich ? 'rgba(255,255,255,0.9)' : theme.textSec },
                      ]}
                      numberOfLines={1}
                    >
                      {acc.name}
                    </Text>
                    <Text
                      style={[
                        styles.walletBalWhole,
                        { color: isRich ? '#FFFFFF' : isCard && acc.balanceCentavos > 0 ? theme.spend : theme.text },
                      ]}
                    >
                      {isCard && acc.balanceCentavos > 0 ? '-' : ''}
                      {bal.whole}
                      {bal.cents}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    }

    if (sectionId === 'bills' && activeBills.length > 0) {
      return (
        <View key="bills">
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>
              Upcoming Bills ({activeBills.length})
            </Text>
            <Pressable onPress={() => openModal({ kind: 'add_bill' })}>
              <Text style={[styles.secAction, { color: theme.primary }]}>+ Bill</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRail}>
            {activeBills.map((bill) => {
              const dueInfo = formatDueBadge(bill.dueDateIso);
              return (
                <View
                  key={bill.id}
                  style={[
                    styles.billCard,
                    { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: theme.tileRadius },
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
        </View>
      );
    }

    if (sectionId === 'stashes' && stashes.length > 0) {
      return (
        <View key="stashes">
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>Savings Stashes</Text>
            <Pressable onPress={() => openModal({ kind: 'new_stash' })}>
              <Text style={[styles.secAction, { color: theme.primary }]}>+ Goal</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRail}>
            {stashes.map((st) => {
              const pct = Math.min(100, Math.round((st.savedCentavos / Math.max(1, st.targetCentavos)) * 100));
              return (
                <Pressable
                  key={st.id}
                  onPress={() => openModal({ kind: 'manage_stash', stashId: st.id })}
                  style={[
                    styles.stashCard,
                    { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: theme.tileRadius },
                  ]}
                >
                  <Text style={[styles.stashName, { color: theme.text }]} numberOfLines={1}>
                    {st.name}
                  </Text>
                  <Text style={[styles.stashAmt, { color: theme.text }]}>
                    {formatPhp(st.savedCentavos, fmtOpts)}
                  </Text>
                  <View style={[styles.progTrack, { backgroundColor: theme.surfaceAlt }]}>
                    <View style={[styles.progFill, { width: `${pct}%`, backgroundColor: st.colorHex }]} />
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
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
            styles.compactAlertPill,
            { backgroundColor: theme.purpleSoft, borderColor: theme.border, borderRadius: theme.tileRadius },
          ]}
        >
          <Text style={[styles.compactAlertText, { color: theme.text }]}>
            <Text style={{ color: theme.purple, fontFamily: FONTS.headingExtra }}>Abono: </Text>
            {formatPhp(totals.pendingAbono, fmtOpts)} to collect
          </Text>
          <Text style={[styles.compactAlertLink, { color: theme.purple }]}>Collect ›</Text>
        </Pressable>
      );
    }

    if (sectionId === 'recent') {
      if (isCleanSlate) return null;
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
            <Text style={[styles.emptyCardText, { color: theme.muted, paddingVertical: 10 }]}>
              No transactions yet.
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
      {/* Calm Atmospheric Material You Hero */}
      <LinearGradient
        colors={[theme.heroTop, theme.heroMid, theme.heroGlow]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <BadyetAppLogo size={34} heroTop={theme.heroTop} heroGlow={theme.heroGlow} circle />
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
            ) : null}
          </View>
        </View>

        {/* Single Focused Balance Display (Tap for Breakdown & Metric Switcher) */}
        <View style={styles.heroCenter}>
          <Text style={styles.heroEyebrow}>{heroLabel}</Text>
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
              {isCleanSlate
                ? 'Clean slate · Tap to inspect breakdown'
                : `${formatPhp(safeDaily, fmtOpts)}/day safe · ${cutoff.daysLeft}d left`}
            </Text>
            <ChevronDown size={13} color="rgba(255,255,255,0.85)" />
          </Pressable>
        </View>

        {/* Primary Swipeable + Tap Wallet Deck */}
        <View style={styles.deckWrap}>
          <View style={styles.stackBack2} />
          <View style={styles.stackBack1} />
          <FlatList
            ref={deckRef}
            data={deckSlides}
            keyExtractor={(item, idx) => (item.kind === 'account' ? item.account.id : `add_${idx}`)}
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
              {deckSlides.map((_, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => goToDeckIndex(idx)}
                  style={[styles.dotItem, idx === deckIndex && styles.dotItemActive]}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable onPress={() => openModal({ kind: 'all_wallets' })} style={styles.allWalletsBtn}>
                <Text style={styles.allWalletsText}>All ({accounts.length})</Text>
              </Pressable>
              <Pressable onPress={() => goToDeckIndex(deckIndex + 1)} style={styles.deckArrowBtn}>
                <ChevronRight size={16} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Calm Lower Sheet */}
      <View style={styles.lowerBody}>
        {/* 3 Primary Actions */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => openLogWith({ mode: 'topup', accountId: activeAccount?.id })}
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
            onPress={() => openLogWith({ mode: 'transfer', accountId: activeAccount?.id })}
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
            onPress={() => openLogWith({ mode: 'expense', accountId: activeAccount?.id })}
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

        {/* Clean Slate Quick-Start Card (Disappears automatically once user logs real data!) */}
        {isCleanSlate ? (
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: theme.cardRadius,
                gap: 12,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <View style={[styles.startBadge, { backgroundColor: theme.primarySoft }]}>
                <Sparkles size={17} color={theme.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.secTitle, { color: theme.text }]}>
                  Ready for Your Real Numbers
                </Text>
                <Text style={[styles.emptyCardText, { color: theme.muted, textAlign: 'left', marginTop: 2 }]}>
                  Your starter PH wallets are ready at ₱0.00. Set your starting balances or log your first expense.
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 9 }}>
              <Pressable
                onPress={() => openLogWith({ mode: 'topup', accountId: accounts[0]?.id })}
                style={[styles.startBtn, { backgroundColor: theme.primary }]}
              >
                <Text style={[styles.startBtnText, { color: theme.primaryOn }]}>
                  Top Up Wallet
                </Text>
              </Pressable>
              <Pressable
                onPress={() => openModal({ kind: 'all_wallets' })}
                style={[styles.startBtnGhost, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              >
                <Text style={[styles.startBtnText, { color: theme.text }]}>
                  Set Balances
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Single-Line Closest Bill Reminder Pill (Zero Carousel Clutter!) */}
        {closestBill && !preferences.homeSections.find((s) => s.id === 'bills')?.visible ? (
          <Pressable
            onPress={() => handlePayBillTap(closestBill.id)}
            style={[
              styles.compactAlertPill,
              { backgroundColor: theme.warnSoft, borderColor: theme.border, borderRadius: theme.tileRadius },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <Bell size={15} color={theme.warn} />
              <Text style={[styles.compactAlertText, { color: theme.text }]} numberOfLines={1}>
                <Text style={{ fontFamily: FONTS.headingExtra }}>{closestBill.title}</Text>
                {' · '}
                {formatPhp(closestBill.amountCentavos, fmtOpts)} ({formatDueBadge(closestBill.dueDateIso).label})
              </Text>
            </View>
            <Text style={[styles.compactAlertLink, { color: theme.warn }]}>Pay ›</Text>
          </Pressable>
        ) : null}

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
    marginBottom: 16,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontFamily: FONTS.headingExtra, fontSize: 16, color: '#FFFFFF', lineHeight: 19 },
  brandSub: { fontFamily: FONTS.bodyMedium, fontSize: 11, color: 'rgba(255,255,255,0.75)' },
  headerActions: { flexDirection: 'row', gap: 8 },
  glassIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroCenter: { alignItems: 'center', marginBottom: 18 },
  heroEyebrow: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: 'rgba(255,255,255,0.78)',
    marginBottom: 2,
  },
  heroAmountTap: { flexDirection: 'row', alignItems: 'baseline', marginVertical: 2 },
  heroWhole: {
    fontFamily: FONTS.headingExtra,
    fontSize: 40,
    color: '#FFFFFF',
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  heroCents: {
    fontFamily: FONTS.headingSemi,
    fontSize: 24,
    color: 'rgba(255,255,255,0.58)',
    fontVariant: ['tabular-nums'],
  },
  safePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 99,
    marginTop: 7,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  safeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#2EE6A6' },
  safePillText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },

  deckWrap: { paddingTop: 15, position: 'relative' },
  stackBack2: {
    position: 'absolute',
    top: 0,
    left: 26,
    right: 26,
    height: 34,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  stackBack1: {
    position: 'absolute',
    top: 7,
    left: 13,
    right: 13,
    height: 42,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  deckCard: {
    padding: 16,
    minHeight: 134,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  addDeckCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderStyle: 'dashed',
  },
  addDeckCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  deckTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  deckIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  deckName: { fontFamily: FONTS.headingExtra, fontSize: 14.5, color: '#FFFFFF' },
  deckSub: { fontFamily: FONTS.bodyMedium, fontSize: 10.5, color: 'rgba(255,255,255,0.78)' },
  deckKindPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  deckKindText: { fontFamily: FONTS.headingExtra, fontSize: 9.5, color: '#FFFFFF' },
  deckBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  deckBalLabel: { fontFamily: FONTS.bodyMedium, fontSize: 10.5, color: 'rgba(255,255,255,0.76)' },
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
    color: 'rgba(255,255,255,0.68)',
    fontVariant: ['tabular-nums'],
  },
  manageCardBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
  },
  manageCardBtnText: { fontFamily: FONTS.headingExtra, fontSize: 11.5, color: '#09090B' },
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
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  allWalletsBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  allWalletsText: { fontFamily: FONTS.bodyBold, fontSize: 10.5, color: '#FFFFFF' },
  dotsRow: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  dotItem: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.34)' },
  dotItemActive: { width: 18, backgroundColor: '#FFFFFF' },

  lowerBody: { paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  actionRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  pillBtn: {
    flex: 1,
    height: 48,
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
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  card: { padding: 16, borderWidth: 1 },
  secHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  secTitle: { fontFamily: FONTS.headingExtra, fontSize: 14.5 },
  secAction: { fontFamily: FONTS.bodyBold, fontSize: 12 },

  startBadge: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnGhost: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 99,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: { fontFamily: FONTS.headingExtra, fontSize: 12.5 },

  compactAlertPill: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  compactAlertText: { fontFamily: FONTS.bodySemi, fontSize: 12, flex: 1 },
  compactAlertLink: { fontFamily: FONTS.headingExtra, fontSize: 12 },

  paceLeftText: { fontFamily: FONTS.headingExtra, fontSize: 12, fontVariant: ['tabular-nums'] },
  paceBar: { height: 9, borderRadius: 99, overflow: 'hidden', flexDirection: 'row', gap: 2, marginBottom: 8 },
  paceFill: { height: '100%', borderRadius: 99 },
  paceLegendRow: { flexDirection: 'row', justifyContent: 'space-between' },
  legendTxt: { fontFamily: FONTS.bodySemi, fontSize: 11.5, fontVariant: ['tabular-nums'] },

  walletGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  walletList: { gap: 8 },
  walletTileGrid: { width: '48.5%', padding: 12, gap: 8 },
  walletTileList: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  walletName: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  walletBalWhole: { fontFamily: FONTS.headingExtra, fontSize: 15, fontVariant: ['tabular-nums'] },

  hRail: { gap: 10, paddingRight: 4 },
  billCard: { width: 240, padding: 13, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  billTitle: { fontFamily: FONTS.heading, fontSize: 13 },
  billMeta: { fontFamily: FONTS.bodyMedium, fontSize: 11, marginTop: 2 },
  payBillBtn: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 99 },
  payBillBtnText: { fontFamily: FONTS.headingExtra, fontSize: 11.5 },

  stashCard: { width: 162, padding: 13, borderWidth: 1 },
  stashName: { fontFamily: FONTS.heading, fontSize: 12.5 },
  stashAmt: { fontFamily: FONTS.headingExtra, fontSize: 14.5, marginVertical: 4, fontVariant: ['tabular-nums'] },
  progTrack: { height: 6, borderRadius: 99, overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 99 },
  emptyCardText: { fontFamily: FONTS.bodyMedium, fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
