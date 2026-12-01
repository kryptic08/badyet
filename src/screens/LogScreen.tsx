import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { AlertTriangle, Check, Delete, RotateCcw } from 'lucide-react-native';
import { useBadyet } from '../context/BadyetContext';
import { TransactionType } from '../types/models';
import { FONTS } from '../theme/theme';
import { evalCalcExpression, formatPhp, normalizeName } from '../utils/format';
import { ItemBadge } from '../components/VectorBadges';
import { ToggleSwitch } from '../components/ToggleSwitch';

export const LogScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {
    theme,
    accounts,
    expenseItems,
    transactions,
    preferences,
    logPreselect,
    createEntry,
    openModal,
    setActiveTab,
    showBanner,
  } = useBadyet();

  const [mode, setMode] = useState<TransactionType>(logPreselect.mode || 'expense');
  const [calcExpr, setCalcExpr] = useState('150');
  const [expInput, setExpInput] = useState('Food');
  const [accountId, setAccountId] = useState(logPreselect.accountId || accounts[0]?.id || 'gcash');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id || accounts[0]?.id || 'maribank');
  const [feeStr, setFeeStr] = useState('15');
  const [note, setNote] = useState('');
  const [tagStr, setTagStr] = useState('');
  const [whenDay, setWhenDay] = useState<'today' | 'yesterday'>('today');
  const [splitOn, setSplitOn] = useState(false);
  const [abonoWho, setAbonoWho] = useState('');
  const [abonoAmtStr, setAbonoAmtStr] = useState('');

  useEffect(() => {
    setMode(logPreselect.mode || 'expense');
    if (logPreselect.accountId) setAccountId(logPreselect.accountId);
  }, [logPreselect]);

  const liquidAccounts = useMemo(
    () => accounts.filter((a) => a.kind !== 'credit_card'),
    [accounts]
  );
  const cardAccounts = useMemo(
    () => accounts.filter((a) => a.kind === 'credit_card'),
    [accounts]
  );

  const sortedExpenses = useMemo(() => {
    if (preferences.categoryRankMode === 'frequent') {
      return [...expenseItems].sort((a, b) => b.usageCount - a.usageCount);
    }
    return expenseItems;
  }, [expenseItems, preferences.categoryRankMode]);

  const matchedExpense = useMemo(() => {
    const n = normalizeName(expInput);
    return expenseItems.find((e) => e.normalizedName === n) || null;
  }, [expInput, expenseItems]);

  const recentNotes = useMemo(() => {
    if (!matchedExpense) return [];
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.expenseItemId === matchedExpense.id && tx.note.trim()) {
        set.add(tx.note.trim());
        if (set.size >= 3) break;
      }
    }
    return Array.from(set);
  }, [matchedExpense, transactions]);

  const calcVal = evalCalcExpression(calcExpr);
  const amtCentavos = Math.round(calcVal * 100);
  const feeCentavos = mode === 'transfer' ? Math.max(0, Math.round(parseFloat(feeStr || '0') * 100)) : 0;

  const srcAcc =
    (mode === 'expense' ? accounts : liquidAccounts).find((a) => a.id === accountId) ||
    liquidAccounts[0] ||
    accounts[0];
  const dstAcc =
    liquidAccounts.find((a) => a.id === toAccountId && a.id !== srcAcc?.id) ||
    liquidAccounts.find((a) => a.id !== srcAcc?.id) ||
    liquidAccounts[0];
  const targetCard = cardAccounts[0];

  const isOverdraft =
    srcAcc &&
    srcAcc.kind !== 'credit_card' &&
    (mode === 'expense' || mode === 'transfer' || mode === 'paycard') &&
    amtCentavos + feeCentavos > srcAcc.balanceCentavos;

  let impactText = '';
  if (srcAcc) {
    if (mode === 'expense') {
      const after =
        srcAcc.kind === 'credit_card'
          ? srcAcc.balanceCentavos + amtCentavos
          : srcAcc.balanceCentavos - amtCentavos;
      impactText = `${srcAcc.name}: ${formatPhp(srcAcc.balanceCentavos)} → ${formatPhp(after)}`;
    } else if (mode === 'topup') {
      impactText = `${srcAcc.name}: ${formatPhp(srcAcc.balanceCentavos)} → ${formatPhp(
        srcAcc.balanceCentavos + amtCentavos
      )}`;
    } else if (mode === 'transfer' && dstAcc) {
      impactText = `${srcAcc.name} → ${dstAcc.name} (+${formatPhp(amtCentavos)})`;
    } else if (mode === 'paycard' && targetCard) {
      impactText = `${srcAcc.name} pays ${targetCard.name} → ${formatPhp(
        Math.max(0, targetCard.balanceCentavos - amtCentavos)
      )}`;
    }
  }

  const pressCalc = (k: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (k === 'del') {
      setCalcExpr((prev) => prev.slice(0, -1));
    } else if (k === '=') {
      setCalcExpr(String(evalCalcExpression(calcExpr)));
    } else if (k === '÷') {
      setCalcExpr((prev) => `${prev}/`);
    } else if (k === '×') {
      setCalcExpr((prev) => `${prev}*`);
    } else {
      setCalcExpr((prev) => `${prev}${k}`);
    }
  };

  const addQuickPeso = (pesos: number) => {
    Haptics.selectionAsync().catch(() => {});
    const next = Math.round((evalCalcExpression(calcExpr) + pesos) * 100) / 100;
    setCalcExpr(String(next));
  };

  const handleSave = async () => {
    if (!amtCentavos || amtCentavos <= 0) {
      showBanner('Enter an amount greater than ₱0', 'warning');
      return;
    }
    if (!srcAcc) return;
    if (mode === 'transfer' && (!dstAcc || dstAcc.id === srcAcc.id)) {
      showBanner('Choose a different destination wallet', 'warning');
      return;
    }
    if (mode === 'paycard' && !targetCard) {
      showBanner('Add a credit card wallet first', 'warning');
      return;
    }

    const occurred = new Date();
    if (whenDay === 'yesterday') occurred.setDate(occurred.getDate() - 1);

    const parsedTags = tagStr
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const splitAmt = Math.round(parseFloat(abonoAmtStr || '0') * 100);

    await createEntry({
      type: mode,
      amountCentavos: amtCentavos,
      feeCentavos,
      accountId: srcAcc.id,
      toAccountId:
        mode === 'transfer' ? dstAcc?.id : mode === 'paycard' ? targetCard?.id : null,
      expenseName: mode === 'expense' ? expInput.trim() || 'General' : undefined,
      note: note.trim(),
      tags: parsedTags,
      occurredAt: occurred.toISOString(),
      splitAbono:
        mode === 'expense' && splitOn && splitAmt > 0
          ? { fromPerson: abonoWho.trim() || 'Friend', amountCentavos: splitAmt }
          : null,
    });

    setCalcExpr('100');
    setNote('');
    setTagStr('');
    setSplitOn(false);
    setAbonoWho('');
    setAbonoAmtStr('');
    setActiveTab('home');
  };

  const calcKeys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '.', '0', 'del', '='];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 104 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <LinearGradient
        colors={[theme.heroTop, theme.heroMid, theme.heroGlow]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.heroTitle}>Add Entry</Text>
            <Text style={styles.heroSub}>Built-in calculator &amp; instant balance check</Text>
          </View>
          <View style={styles.dayRow}>
            {(['today', 'yesterday'] as const).map((d) => {
              const active = whenDay === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => setWhenDay(d)}
                  style={[styles.dayPill, active && styles.dayPillActive]}
                >
                  <Text style={[styles.dayPillText, active && styles.dayPillTextActive]}>
                    {d === 'today' ? 'Today' : 'Yest'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {/* Mode Switcher */}
        <View style={[styles.modeBar, { backgroundColor: theme.surfaceAlt }]}>
          {(
            [
              { id: 'expense', label: 'Expense' },
              { id: 'topup', label: 'Top Up' },
              { id: 'transfer', label: 'Transfer' },
              { id: 'paycard', label: 'Pay Card' },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setMode(tab.id);
                }}
                style={[
                  styles.modePill,
                  active && { backgroundColor: theme.surface },
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: active ? theme.primary : theme.muted },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Built-In Fintech Calculator */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <View style={styles.calcHeader}>
            <Text style={[styles.calcExpr, { color: theme.muted }]} numberOfLines={1}>
              {calcExpr || '0'}
            </Text>
            <Pressable onPress={() => setCalcExpr('')}>
              <Text style={[styles.clearLink, { color: theme.primary }]}>Clear</Text>
            </Pressable>
          </View>
          <Text style={[styles.calcValue, { color: theme.text }]}>
            {formatPhp(amtCentavos, { showCentavos: true })}
          </Text>

          <View style={styles.calcGrid}>
            {calcKeys.map((k) => {
              const isOp = k === '÷' || k === '×' || k === '-';
              const isEq = k === '=';
              return (
                <Pressable
                  key={k}
                  onPress={() => pressCalc(k)}
                  style={({ pressed }) => [
                    styles.calcKey,
                    {
                      backgroundColor: isEq
                        ? theme.primary
                        : isOp
                        ? theme.primarySoft
                        : theme.surfaceAlt,
                      borderColor: theme.border,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  {k === 'del' ? (
                    <Delete size={17} color={theme.textSec} />
                  ) : (
                    <Text
                      style={[
                        styles.calcKeyText,
                        {
                          color: isEq
                            ? theme.primaryOn
                            : isOp
                            ? theme.primary
                            : theme.text,
                        },
                      ]}
                    >
                      {k}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.quickPesoRow}>
            <Pressable
              onPress={() => pressCalc('+')}
              style={[styles.quickChip, { backgroundColor: theme.primarySoft, borderColor: theme.border }]}
            >
              <Text style={[styles.quickChipText, { color: theme.primary }]}>+ Add</Text>
            </Pressable>
            {[50, 100, 500].map((v) => (
              <Pressable
                key={v}
                onPress={() => addQuickPeso(v)}
                style={[styles.quickChip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              >
                <Text style={[styles.quickChipText, { color: theme.text }]}>+₱{v}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Details Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: theme.cardRadius,
              gap: 13,
            },
          ]}
        >
          {mode === 'expense' ? (
            <View>
              <View style={styles.fieldHead}>
                <Text style={[styles.fieldLabel, { color: theme.textSec }]}>
                  What did you spend on?
                </Text>
                <Pressable onPress={() => openModal({ kind: 'icon_creator', target: 'expense' })}>
                  <Text style={[styles.fieldAction, { color: theme.primary }]}>+ New Icon</Text>
                </Pressable>
              </View>
              <TextInput
                value={expInput}
                onChangeText={setExpInput}
                placeholder="Food, Fare, Rent..."
                placeholderTextColor={theme.placeholder}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceAlt,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />
              {matchedExpense ? (
                <View style={styles.matchRow}>
                  <Check size={13} color={theme.accent} strokeWidth={2.8} />
                  <Text style={[styles.matchText, { color: theme.accent }]}>
                    Grouped with {matchedExpense.name} ({matchedExpense.usageCount} entries)
                  </Text>
                </View>
              ) : expInput.trim().length > 0 ? (
                <Text style={[styles.matchText, { color: theme.primary, marginTop: 6 }]}>
                  + Will create new category "{expInput.trim()}"
                </Text>
              ) : null}

              <View style={styles.chipsWrap}>
                {sortedExpenses.map((e) => {
                  const active = matchedExpense?.id === e.id;
                  return (
                    <Pressable
                      key={e.id}
                      onPress={() => setExpInput(e.name)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? theme.primarySoft : theme.surface,
                          borderColor: active ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <ItemBadge
                        iconKind={e.iconKind}
                        iconVal={e.iconVal}
                        colorHex={e.colorHex}
                        size={18}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? theme.primary : theme.text },
                        ]}
                      >
                        {e.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Wallet Picker */}
          <View>
            <Text style={[styles.fieldLabel, { color: theme.textSec, marginBottom: 7 }]}>
              {mode === 'topup'
                ? 'Top Up Into'
                : mode === 'transfer'
                ? 'Transfer From'
                : mode === 'paycard'
                ? 'Pay Using Wallet'
                : 'Paid With Wallet'}
            </Text>
            <View style={styles.chipsWrap}>
              {(mode === 'expense' ? accounts : liquidAccounts).map((a) => {
                const active = srcAcc?.id === a.id;
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => setAccountId(a.id)}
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
                      size={18}
                    />
                    <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                      {a.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {mode === 'transfer' ? (
            <>
              <View>
                <Text style={[styles.fieldLabel, { color: theme.textSec, marginBottom: 7 }]}>
                  Transfer To
                </Text>
                <View style={styles.chipsWrap}>
                  {liquidAccounts
                    .filter((a) => a.id !== srcAcc?.id)
                    .map((a) => {
                      const active = dstAcc?.id === a.id;
                      return (
                        <Pressable
                          key={a.id}
                          onPress={() => setToAccountId(a.id)}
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
                            size={18}
                          />
                          <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                            {a.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                </View>
              </View>
              <View>
                <Text style={[styles.fieldLabel, { color: theme.textSec, marginBottom: 6 }]}>
                  InstaPay / Convenience Fee (₱)
                </Text>
                <TextInput
                  value={feeStr}
                  onChangeText={setFeeStr}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={theme.placeholder}
                  style={[
                    styles.input,
                    { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                  ]}
                />
              </View>
            </>
          ) : null}

          {mode === 'expense' ? (
            <View style={{ gap: 8 }}>
              <View style={[styles.splitToggleRow, { backgroundColor: theme.surfaceAlt }]}>
                <Text style={[styles.splitToggleText, { color: theme.text }]}>
                  Split / For Reimbursement (Abono)
                </Text>
                <ToggleSwitch value={splitOn} onValueChange={setSplitOn} theme={theme} />
              </View>
              {splitOn ? (
                <View style={styles.twoCol}>
                  <TextInput
                    value={abonoWho}
                    onChangeText={setAbonoWho}
                    placeholder="Who owes? (e.g. Mark)"
                    placeholderTextColor={theme.placeholder}
                    style={[
                      styles.input,
                      styles.flexInput,
                      { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                    ]}
                  />
                  <TextInput
                    value={abonoAmtStr}
                    onChangeText={setAbonoAmtStr}
                    keyboardType="decimal-pad"
                    placeholder="Owed ₱"
                    placeholderTextColor={theme.placeholder}
                    style={[
                      styles.input,
                      styles.flexInput,
                      { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                    ]}
                  />
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Note + Quick Note Chips + #Tags */}
          <View>
            <View style={styles.twoCol}>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Note (e.g. Jollibee)"
                placeholderTextColor={theme.placeholder}
                style={[
                  styles.input,
                  { flex: 1.3, backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                ]}
              />
              <TextInput
                value={tagStr}
                onChangeText={setTagStr}
                placeholder="#tag"
                placeholderTextColor={theme.placeholder}
                style={[
                  styles.input,
                  { flex: 0.9, backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                ]}
              />
            </View>
            {recentNotes.length > 0 ? (
              <View style={[styles.chipsWrap, { marginTop: 7 }]}>
                {recentNotes.map((rn) => (
                  <Pressable
                    key={rn}
                    onPress={() => setNote(rn)}
                    style={[styles.noteHintChip, { backgroundColor: theme.surfaceAlt }]}
                  >
                    <RotateCcw size={11} color={theme.muted} />
                    <Text style={[styles.noteHintText, { color: theme.textSec }]}>{rn}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          {/* Live Balance Impact Check */}
          <View
            style={[
              styles.impactBox,
              {
                backgroundColor: isOverdraft ? theme.warnSoft : theme.primarySoft,
              },
            ]}
          >
            <View style={styles.impactLeft}>
              {isOverdraft ? <AlertTriangle size={14} color={theme.warn} /> : null}
              <Text
                style={[
                  styles.impactLabel,
                  { color: isOverdraft ? theme.warn : theme.primary },
                ]}
              >
                {isOverdraft ? 'Exceeds wallet balance' : 'Balance check'}
              </Text>
            </View>
            <Text
              style={[
                styles.impactVal,
                { color: isOverdraft ? theme.warn : theme.primary },
              ]}
              numberOfLines={1}
            >
              {impactText}
            </Text>
          </View>

          <Pressable
            onPress={handleSave}
            style={({ pressed }) => [
              styles.saveBtn,
              { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <Text style={[styles.saveBtnText, { color: theme.primaryOn }]}>
              Save Entry · {formatPhp(amtCentavos, { showCentavos: true })}
            </Text>
          </Pressable>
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
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroTitle: { fontFamily: FONTS.headingExtra, fontSize: 20, color: '#FFFFFF' },
  heroSub: { fontFamily: FONTS.bodyMedium, fontSize: 11.5, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  dayRow: { flexDirection: 'row', gap: 6 },
  dayPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  dayPillActive: { backgroundColor: '#FFFFFF' },
  dayPillText: { fontFamily: FONTS.bodyBold, fontSize: 11, color: '#FFFFFF' },
  dayPillTextActive: { color: '#0B1220' },

  body: { paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  modeBar: { flexDirection: 'row', padding: 4, borderRadius: 15, gap: 4 },
  modePill: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  modeText: { fontFamily: FONTS.heading, fontSize: 11.5 },

  card: { padding: 15, borderWidth: 1 },
  calcHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  calcExpr: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  clearLink: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  calcValue: {
    fontFamily: FONTS.headingExtra,
    fontSize: 32,
    textAlign: 'right',
    letterSpacing: -1,
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  calcGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 7,
    marginTop: 6,
  },
  calcKey: {
    width: '23.5%',
    height: 42,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcKeyText: { fontFamily: FONTS.headingExtra, fontSize: 16 },
  quickPesoRow: { flexDirection: 'row', gap: 7, marginTop: 8 },
  quickChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickChipText: { fontFamily: FONTS.bodyBold, fontSize: 11.5 },

  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  fieldLabel: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  fieldAction: { fontFamily: FONTS.bodyBold, fontSize: 11.5 },
  input: {
    borderWidth: 1.5,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.bodySemi,
    fontSize: 13.5,
  },
  matchRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  matchText: { fontFamily: FONTS.bodyBold, fontSize: 11 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: 99,
    borderWidth: 1.5,
  },
  chipText: { fontFamily: FONTS.bodyBold, fontSize: 11.5 },

  splitToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
  },
  splitToggleText: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  twoCol: { flexDirection: 'row', gap: 8 },
  flexInput: { flex: 1 },
  noteHintChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 99,
  },
  noteHintText: { fontFamily: FONTS.bodyMedium, fontSize: 11 },

  impactBox: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 3,
  },
  impactLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  impactLabel: { fontFamily: FONTS.bodyBold, fontSize: 11 },
  impactVal: { fontFamily: FONTS.heading, fontSize: 12, fontVariant: ['tabular-nums'] },

  saveBtn: {
    paddingVertical: 14,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontFamily: FONTS.headingExtra, fontSize: 14 },
});
