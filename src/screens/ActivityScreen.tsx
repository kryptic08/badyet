import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, X } from 'lucide-react-native';
import { useBadyet } from '../context/BadyetContext';
import { FONTS } from '../theme/theme';
import { formatPhp, getDateGroupLabel, normalizeName } from '../utils/format';
import { ItemBadge } from '../components/VectorBadges';
import { TransactionRow } from '../components/TransactionRow';
import { Transaction } from '../types/models';

export const ActivityScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {
    theme,
    accounts,
    expenseItems,
    transactions,
    reimbursements,
    preferences,
    openModal,
  } = useBadyet();

  const [query, setQuery] = useState('');
  const [bankFilter, setBankFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');

  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const tx of transactions) {
      for (const tg of tx.tags) s.add(tg);
    }
    return Array.from(s);
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = normalizeName(query);
    return transactions.filter((tx) => {
      if (bankFilter && tx.accountId !== bankFilter && tx.toAccountId !== bankFilter) return false;
      if (tagFilter && !tx.tags.includes(tagFilter)) return false;
      if (!q) return true;
      const accName = accounts.find((a) => a.id === tx.accountId)?.name || '';
      const expName = expenseItems.find((e) => e.id === tx.expenseItemId)?.name || '';
      return normalizeName(`${tx.note} ${accName} ${expName} ${tx.tags.join(' ')}`).includes(q);
    });
  }, [transactions, query, bankFilter, tagFilter, accounts, expenseItems]);

  const grouped = useMemo(() => {
    const map: { label: string; items: Transaction[]; spendSum: number }[] = [];
    const lookup = new Map<string, number>();
    for (const tx of filtered) {
      const lbl = getDateGroupLabel(tx.occurredAt);
      let idx = lookup.get(lbl);
      if (idx === undefined) {
        idx = map.length;
        lookup.set(lbl, idx);
        map.push({ label: lbl, items: [], spendSum: 0 });
      }
      map[idx].items.push(tx);
      if (tx.type === 'expense') map[idx].spendSum += tx.amountCentavos;
    }
    return map;
  }, [filtered]);

  const openAbonoCount = reimbursements.filter((r) => !r.isSettled).length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 98 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[theme.heroTop, theme.heroMid, theme.heroGlow]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.heroTitle}>Activity</Text>
            <Text style={styles.heroSub}>
              {filtered.length} entries · Tap any row to edit or fix wallet
            </Text>
          </View>
          <Pressable onPress={() => openModal({ kind: 'abono' })} style={styles.abonoPill}>
            <Text style={styles.abonoPillText}>Abono ({openAbonoCount})</Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Search size={16} color="rgba(255,255,255,0.82)" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search food, GCash, #work..."
            placeholderTextColor="rgba(255,255,255,0.68)"
            style={styles.searchInput}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <X size={16} color="#FFFFFF" />
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>

      <View style={styles.body}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRail}>
          <Pressable
            onPress={() => setBankFilter('')}
            style={[
              styles.chip,
              {
                backgroundColor: !bankFilter ? theme.primarySoft : theme.surface,
                borderColor: !bankFilter ? theme.primary : theme.border,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: !bankFilter ? theme.primary : theme.text }]}>
              All Wallets
            </Text>
          </Pressable>
          {accounts.map((a) => {
            const active = bankFilter === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setBankFilter(active ? '' : a.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <ItemBadge
                  iconKind={a.iconKind}
                  iconVal={a.iconVal}
                  colorHex={a.colorHex}
                  size={16}
                />
                <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                  {a.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {allTags.length > 0 ? (
          <View style={styles.tagWrap}>
            {allTags.map((tg) => {
              const active = tagFilter === tg;
              return (
                <Pressable
                  key={tg}
                  onPress={() => setTagFilter(active ? '' : tg)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                    {tg}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View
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
          {grouped.length > 0 ? (
            grouped.map((g) => (
              <View key={g.label} style={{ marginBottom: 8 }}>
                <View style={styles.groupHead}>
                  <Text style={[styles.groupLabel, { color: theme.muted }]}>{g.label}</Text>
                  {g.spendSum > 0 ? (
                    <Text style={[styles.groupSpend, { color: theme.muted }]}>
                      -
                      {formatPhp(g.spendSum, {
                        hidden: preferences.hideBalances,
                        showCentavos: preferences.showCentavos,
                      })}
                    </Text>
                  ) : null}
                </View>
                {g.items.map((tx) => (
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
                ))}
              </View>
            ))
          ) : (
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              No matching activity found.
            </Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: 12,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroTitle: { fontFamily: FONTS.headingExtra, fontSize: 20, color: '#FFFFFF' },
  heroSub: { fontFamily: FONTS.bodyMedium, fontSize: 11.5, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  abonoPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  abonoPillText: { fontFamily: FONTS.bodyBold, fontSize: 11.5, color: '#FFFFFF' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 13.5,
    color: '#FFFFFF',
  },

  body: { paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  hRail: { gap: 7, paddingRight: 4 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1.5,
  },
  chipText: { fontFamily: FONTS.bodyBold, fontSize: 11.5 },
  card: { padding: 14, borderWidth: 1 },
  groupHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 6,
    marginTop: 4,
  },
  groupLabel: {
    fontFamily: FONTS.headingExtra,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  groupSpend: { fontFamily: FONTS.bodyBold, fontSize: 11, fontVariant: ['tabular-nums'] },
  emptyText: { fontFamily: FONTS.bodyMedium, fontSize: 13, textAlign: 'center', paddingVertical: 24 },
});
