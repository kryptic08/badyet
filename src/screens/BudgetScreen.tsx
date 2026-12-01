import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, Stop, Text as SvgText } from 'react-native-svg';
import { useBadyet } from '../context/BadyetContext';
import { FONTS } from '../theme/theme';
import { formatPhp, getCutoffInfo, splitPhp } from '../utils/format';
import { ItemBadge, renderLucideGlyph } from '../components/VectorBadges';

const BUBBLE_LAYOUT = [
  { left: 175, top: 68, r: 58 },
  { left: 20, top: 10, r: 49 },
  { left: 208, top: 4, r: 40 },
  { left: 28, top: 128, r: 45 },
  { left: 10, top: 72, r: 34 },
  { left: 132, top: 158, r: 36 },
];

export const BudgetScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { theme, expenseItems, transactions, preferences, totals, openModal } = useBadyet();
  const [viewMode, setViewMode] = useState<'bubbles' | 'trend'>('bubbles');
  const [selectedDayIdx, setSelectedDayIdx] = useState(5);

  const fmtOpts = {
    hidden: preferences.hideBalances,
    showCentavos: preferences.showCentavos,
  };

  const cutoff = useMemo(
    () => getCutoffInfo(preferences.cutoffMode, preferences.customCutoffDay),
    [preferences.cutoffMode, preferences.customCutoffDay]
  );

  const spendByExpense = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.expenseItemId) {
        map[tx.expenseItemId] = (map[tx.expenseItemId] || 0) + tx.amountCentavos;
      } else if (tx.type === 'transfer' && tx.feeCentavos > 0 && tx.expenseItemId) {
        map[tx.expenseItemId] = (map[tx.expenseItemId] || 0) + tx.feeCentavos;
      }
    }
    return map;
  }, [transactions]);

  const rankedSpend = useMemo(
    () =>
      Object.entries(spendByExpense)
        .filter(([, amt]) => amt > 0)
        .sort((a, b) => b[1] - a[1]),
    [spendByExpense]
  );

  // Build real last-6-days spend series from SQLite transactions
  const trendSeries = useMemo(() => {
    const days: { label: string; amt: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const label =
        i === 0
          ? 'Today'
          : i === 1
          ? 'Yest'
          : d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
      const sum = transactions
        .filter((tx) => {
          const td = new Date(tx.occurredAt);
          return (
            td.getFullYear() === d.getFullYear() &&
            td.getMonth() === d.getMonth() &&
            td.getDate() === d.getDate()
          );
        })
        .reduce(
          (acc, tx) =>
            acc +
            (tx.type === 'expense'
              ? tx.amountCentavos
              : tx.type === 'transfer'
              ? tx.feeCentavos
              : 0),
          0
        );
      days.push({ label, amt: sum });
    }
    return days;
  }, [transactions]);

  const maxDayAmt = Math.max(...trendSeries.map((d) => d.amt), 10000);
  const chartPoints = trendSeries.map((d, idx) => {
    const x = 18 + idx * 60;
    const y = 114 - Math.round((d.amt / maxDayAmt) * 82);
    return { ...d, x, y };
  });
  const activePt = chartPoints[selectedDayIdx] || chartPoints[chartPoints.length - 1];
  const linePath = chartPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L${chartPoints[chartPoints.length - 1].x} 126 L${chartPoints[0].x} 126 Z`;

  const spentSplit = splitPhp(totals.spent, fmtOpts);
  const overallPct = Math.min(
    100,
    Math.round((totals.spent / Math.max(1, preferences.overallBudgetCentavos)) * 100)
  );
  const dailyAllowance = Math.round(
    Math.max(0, preferences.overallBudgetCentavos - totals.spent) / Math.max(1, cutoff.daysLeft)
  );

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
        <View style={styles.heroTopRow}>
          <View style={styles.modeSeg}>
            <Pressable
              onPress={() => setViewMode('bubbles')}
              style={[styles.modeBtn, viewMode === 'bubbles' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeBtnText, viewMode === 'bubbles' && styles.modeBtnTextActive]}>
                Spending Map
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setViewMode('trend')}
              style={[styles.modeBtn, viewMode === 'trend' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeBtnText, viewMode === 'trend' && styles.modeBtnTextActive]}>
                Daily Trend
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => openModal({ kind: 'payday_cycle' })}
            style={styles.cyclePill}
          >
            <Text style={styles.cyclePillText}>
              {preferences.cutoffMode === 'kinsenas'
                ? '15/30 Cycle'
                : preferences.cutoffMode === 'monthly'
                ? 'Monthly'
                : `Day ${preferences.customCutoffDay}`}
            </Text>
          </Pressable>
        </View>

        {viewMode === 'bubbles' ? (
          <View style={styles.bubblesStage}>
            {rankedSpend.length > 0 ? (
              rankedSpend.slice(0, 6).map(([expId, amt], idx) => {
                const exp = expenseItems.find((e) => e.id === expId);
                if (!exp) return null;
                const pct = totals.spent > 0 ? ((amt / totals.spent) * 100).toFixed(1) : '0.0';
                const pos = BUBBLE_LAYOUT[idx] || { left: 10, top: 10, r: 34 };
                const d = pos.r * 2;
                const circ = 2 * Math.PI * (pos.r - 2);
                const arc = Math.max(20, (parseFloat(pct) / 100) * circ);
                return (
                  <Pressable
                    key={exp.id}
                    onPress={() => openModal({ kind: 'category_budget', expenseId: exp.id })}
                    style={[
                      styles.glassBubble,
                      {
                        left: pos.left,
                        top: pos.top,
                        width: d,
                        height: d,
                        borderRadius: pos.r,
                      },
                    ]}
                  >
                    <Svg
                      width={d}
                      height={d}
                      style={StyleSheet.absoluteFill}
                      viewBox={`0 0 ${d} ${d}`}
                    >
                      <Circle
                        cx={pos.r}
                        cy={pos.r}
                        r={pos.r - 2}
                        fill="none"
                        stroke="rgba(255,255,255,0.78)"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeDasharray={`${arc} ${circ}`}
                        rotation={-105}
                        origin={`${pos.r}, ${pos.r}`}
                      />
                    </Svg>
                    {renderLucideGlyph(exp.iconVal, pos.r > 44 ? 17 : 14, '#FFFFFF')}
                    <Text
                      style={[
                        styles.bubbleName,
                        { fontSize: pos.r > 44 ? 11 : 9.5 },
                      ]}
                      numberOfLines={1}
                    >
                      {exp.name}
                    </Text>
                    <Text
                      style={[
                        styles.bubblePct,
                        { fontSize: pos.r > 44 ? 13 : 11 },
                      ]}
                    >
                      {pct}%
                    </Text>
                  </Pressable>
                );
              })
            ) : (
              <View style={styles.emptyBubbles}>
                <Text style={styles.emptyBubblesText}>
                  Log your first expense to light up your spending map.
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.trendWrap}>
            <View style={styles.splitRow}>
              <Text style={styles.trendWhole}>{spentSplit.whole}</Text>
              {spentSplit.cents ? <Text style={styles.trendCents}>{spentSplit.cents}</Text> : null}
            </View>
            <View style={styles.calloutCard}>
              <Text style={styles.calloutAmt}>{formatPhp(activePt.amt, fmtOpts)}</Text>
              <Text style={styles.calloutSub}>Spent on {activePt.label} (tap dots)</Text>
            </View>
            <Svg width="100%" height={145} viewBox="0 0 340 145" style={{ marginTop: 8 }}>
              <Defs>
                <SvgGrad id="areaFill" x1="0" y1="0" x2="0" y2="140" gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.32" />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                </SvgGrad>
              </Defs>
              <Path d={areaPath} fill="url(#areaFill)" />
              <Path
                d={linePath}
                stroke="#FFFFFF"
                strokeWidth={2.8}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {chartPoints.map((pt, idx) => (
                <React.Fragment key={pt.label}>
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === selectedDayIdx ? 6.5 : 4.5}
                    fill="#FFFFFF"
                    stroke={idx === selectedDayIdx ? theme.heroGlow : 'rgba(255,255,255,0.45)'}
                    strokeWidth={3}
                    onPress={() => setSelectedDayIdx(idx)}
                  />
                  <SvgText
                    x={pt.x}
                    y={141}
                    textAnchor="middle"
                    fill="rgba(255,255,255,0.8)"
                    fontSize={9.5}
                    fontWeight="600"
                  >
                    {pt.label}
                  </SvgText>
                </React.Fragment>
              ))}
            </Svg>
          </View>
        )}
      </LinearGradient>

      <View style={styles.body}>
        {/* Overall Cutoff Limit */}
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
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>Cutoff Spending Limit</Text>
            <Pressable onPress={() => openModal({ kind: 'overall_budget' })}>
              <Text style={[styles.secAction, { color: theme.primary }]}>Edit Limit</Text>
            </Pressable>
          </View>
          <View style={styles.capRow}>
            <Text style={[styles.capSpent, { color: theme.text }]}>
              {formatPhp(totals.spent, fmtOpts)}
            </Text>
            <Text style={[styles.capTotal, { color: theme.muted }]}>
              of {formatPhp(preferences.overallBudgetCentavos, fmtOpts)} ({overallPct}%)
            </Text>
          </View>
          <View style={[styles.progTrack, { backgroundColor: theme.surfaceAlt, height: 9 }]}>
            <View
              style={[
                styles.progFill,
                {
                  width: `${overallPct}%`,
                  backgroundColor: overallPct > 85 ? theme.spend : theme.primary,
                },
              ]}
            />
          </View>
          <View style={styles.capFoot}>
            <Text style={[styles.capFootText, { color: theme.muted }]}>
              Daily allowance:{' '}
              <Text style={{ color: theme.text, fontFamily: FONTS.bodyBold }}>
                {formatPhp(dailyAllowance, fmtOpts)}/day
              </Text>
            </Text>
            <Text style={[styles.capFootText, { color: theme.muted }]}>
              {cutoff.daysLeft} days left
            </Text>
          </View>
        </View>

        {/* Per-Category Budgets */}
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
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.text }]}>Category Budgets</Text>
            <Pressable onPress={() => openModal({ kind: 'icon_creator', target: 'expense' })}>
              <Text style={[styles.secAction, { color: theme.primary }]}>+ Category</Text>
            </Pressable>
          </View>
          <View style={{ gap: 14 }}>
            {expenseItems.map((exp) => {
              const used = spendByExpense[exp.id] || 0;
              const cap = exp.budgetCapCentavos || 100000;
              const pct = Math.min(100, Math.round((used / Math.max(1, cap)) * 100));
              const over = used > cap;
              const statusTxt = over ? 'Over budget' : pct >= 80 ? 'Almost full' : 'On track';
              const statusCol = over ? theme.spend : pct >= 80 ? theme.warn : theme.accent;

              return (
                <Pressable
                  key={exp.id}
                  onPress={() => openModal({ kind: 'category_budget', expenseId: exp.id })}
                >
                  <View style={styles.catTop}>
                    <View style={styles.catLeft}>
                      <ItemBadge
                        iconKind={exp.iconKind}
                        iconVal={exp.iconVal}
                        colorHex={exp.colorHex}
                        size={32}
                      />
                      <View>
                        <Text style={[styles.catName, { color: theme.text }]}>{exp.name}</Text>
                        <Text style={[styles.catStatus, { color: statusCol }]}>
                          {statusTxt} · Tap to adjust
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.catUsed, { color: theme.text }]}>
                        {formatPhp(used, fmtOpts)}
                      </Text>
                      <Text style={[styles.catCap, { color: theme.muted }]}>
                        of {formatPhp(cap, fmtOpts)}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.progTrack, { backgroundColor: theme.surfaceAlt }]}>
                    <View
                      style={[
                        styles.progFill,
                        {
                          width: `${pct}%`,
                          backgroundColor: over ? theme.spend : exp.colorHex,
                        },
                      ]}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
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
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modeSeg: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.16)',
    padding: 3,
    borderRadius: 99,
  },
  modeBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 },
  modeBtnActive: { backgroundColor: '#FFFFFF' },
  modeBtnText: { fontFamily: FONTS.bodyBold, fontSize: 11.5, color: 'rgba(255,255,255,0.82)' },
  modeBtnTextActive: { color: '#0B1220' },
  cyclePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  cyclePillText: { fontFamily: FONTS.bodyBold, fontSize: 11, color: '#FFFFFF' },

  bubblesStage: { height: 244, position: 'relative', marginTop: 4 },
  glassBubble: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  bubbleName: { fontFamily: FONTS.bodyBold, color: '#FFFFFF', marginTop: 2 },
  bubblePct: { fontFamily: FONTS.headingExtra, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  emptyBubbles: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  emptyBubblesText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
  },

  trendWrap: { paddingTop: 4 },
  splitRow: { flexDirection: 'row', alignItems: 'baseline' },
  trendWhole: { fontFamily: FONTS.headingExtra, fontSize: 32, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  trendCents: { fontFamily: FONTS.headingSemi, fontSize: 20, color: 'rgba(255,255,255,0.65)', fontVariant: ['tabular-nums'] },
  calloutCard: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 8,
  },
  calloutAmt: { fontFamily: FONTS.headingExtra, fontSize: 14.5, color: '#0B1220', fontVariant: ['tabular-nums'] },
  calloutSub: { fontFamily: FONTS.bodyMedium, fontSize: 10.5, color: '#64748B' },

  body: { paddingHorizontal: 16, paddingTop: 14, gap: 14 },
  card: { padding: 16, borderWidth: 1 },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  secTitle: { fontFamily: FONTS.headingExtra, fontSize: 14.5 },
  secAction: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  capRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  capSpent: { fontFamily: FONTS.headingExtra, fontSize: 22, fontVariant: ['tabular-nums'] },
  capTotal: { fontFamily: FONTS.bodyBold, fontSize: 12, fontVariant: ['tabular-nums'] },
  progTrack: { height: 7, borderRadius: 99, overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 99 },
  capFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 },
  capFootText: { fontFamily: FONTS.bodyMedium, fontSize: 11.5, fontVariant: ['tabular-nums'] },

  catTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  catLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catName: { fontFamily: FONTS.heading, fontSize: 13 },
  catStatus: { fontFamily: FONTS.bodyBold, fontSize: 10.5 },
  catUsed: { fontFamily: FONTS.headingExtra, fontSize: 13.5, fontVariant: ['tabular-nums'] },
  catCap: { fontFamily: FONTS.bodyMedium, fontSize: 10.5, fontVariant: ['tabular-nums'] },
});
