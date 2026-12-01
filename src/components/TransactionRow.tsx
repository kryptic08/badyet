import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Scale } from 'lucide-react-native';
import { Account, ExpenseItem, Transaction } from '../types/models';
import { AppTheme, FONTS } from '../theme/theme';
import { formatPhp, formatShortTime } from '../utils/format';
import { ItemBadge } from './VectorBadges';

export const TransactionRow: React.FC<{
  tx: Transaction;
  accounts: Account[];
  expenses: ExpenseItem[];
  theme: AppTheme;
  hidden: boolean;
  showCentavos: boolean;
  onPress: () => void;
}> = ({ tx, accounts, expenses, theme, hidden, showCentavos, onPress }) => {
  const acc = accounts.find((a) => a.id === tx.accountId);
  const toAcc = tx.toAccountId ? accounts.find((a) => a.id === tx.toAccountId) : null;
  const exp = tx.expenseItemId ? expenses.find((e) => e.id === tx.expenseItemId) : null;

  const fmtOpts = { hidden, showCentavos };
  let title = tx.note || 'Transaction';
  let sub = `${acc?.name || 'Wallet'} · ${formatShortTime(tx.occurredAt)}`;
  let amtText = formatPhp(tx.amountCentavos, fmtOpts);
  let amtColor = theme.text;
  let rowBg = theme.txOutBg;

  let badgeNode: React.ReactNode = (
    <View style={[styles.iconFallback, { backgroundColor: theme.surfaceAlt }]}>
      <Scale size={17} color={theme.muted} />
    </View>
  );

  if (tx.type === 'expense') {
    if (exp) {
      badgeNode = (
        <ItemBadge
          iconKind={exp.iconKind}
          iconVal={exp.iconVal}
          colorHex={exp.colorHex}
          size={38}
        />
      );
      title = exp.name;
    } else {
      badgeNode = (
        <View style={[styles.iconFallback, { backgroundColor: theme.spendSoft }]}>
          <ArrowDownLeft size={18} color={theme.spend} />
        </View>
      );
    }
    sub = `${acc?.name || 'Wallet'}${tx.note ? ` · ${tx.note}` : ''} · ${formatShortTime(tx.occurredAt)}`;
    amtText = `-${formatPhp(tx.amountCentavos, fmtOpts)}`;
    amtColor = theme.spend;
    rowBg = theme.txOutBg;
  } else if (tx.type === 'topup') {
    badgeNode = (
      <View style={[styles.iconFallback, { backgroundColor: theme.accentSoft }]}>
        <ArrowUpRight size={18} color={theme.accent} strokeWidth={2.5} />
      </View>
    );
    title = `Top Up → ${acc?.name || 'Wallet'}`;
    sub = `${tx.note ? `${tx.note} · ` : ''}${formatShortTime(tx.occurredAt)}`;
    amtText = `+${formatPhp(tx.amountCentavos, fmtOpts)}`;
    amtColor = theme.accent;
    rowBg = theme.txInBg;
  } else if (tx.type === 'transfer') {
    badgeNode = (
      <View style={[styles.iconFallback, { backgroundColor: theme.transferSoft }]}>
        <ArrowLeftRight size={17} color={theme.transfer} strokeWidth={2.4} />
      </View>
    );
    title = `${acc?.name || 'Source'} → ${toAcc?.name || 'Destination'}`;
    sub = `${
      tx.feeCentavos > 0 ? `Fee ${formatPhp(tx.feeCentavos, { showCentavos })} · ` : 'Free transfer · '
    }${formatShortTime(tx.occurredAt)}`;
    amtText = formatPhp(tx.amountCentavos, fmtOpts);
    amtColor = theme.transfer;
    rowBg = 'transparent';
  } else if (tx.type === 'paycard') {
    badgeNode = toAcc ? (
      <ItemBadge
        iconKind={toAcc.iconKind}
        iconVal={toAcc.iconVal}
        colorHex={toAcc.colorHex}
        size={38}
      />
    ) : (
      <View style={[styles.iconFallback, { backgroundColor: theme.accentSoft }]}>
        <ArrowUpRight size={18} color={theme.accent} />
      </View>
    );
    title = `Paid ${toAcc?.name || 'Card'}`;
    sub = `From ${acc?.name || 'Wallet'} · ${formatShortTime(tx.occurredAt)}`;
    amtText = formatPhp(tx.amountCentavos, fmtOpts);
    amtColor = theme.accent;
    rowBg = theme.txInBg;
  } else if (tx.type === 'adjustment') {
    title = `Balance Sync · ${acc?.name || 'Wallet'}`;
    amtText = `${tx.amountCentavos >= 0 ? '+' : ''}${formatPhp(tx.amountCentavos, fmtOpts)}`;
    amtColor = tx.amountCentavos >= 0 ? theme.accent : theme.spend;
    rowBg = tx.amountCentavos >= 0 ? theme.txInBg : theme.txOutBg;
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? theme.surfaceAlt : rowBg,
        },
      ]}
    >
      <View style={styles.left}>
        {badgeNode}
        <View style={styles.metaWrap}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.subRow}>
            <Text style={[styles.sub, { color: theme.muted }]} numberOfLines={1}>
              {sub}
            </Text>
            {tx.tags.slice(0, 2).map((tg) => (
              <View key={tg} style={[styles.tagPill, { backgroundColor: theme.primarySoft }]}>
                <Text style={[styles.tagText, { color: theme.primary }]}>{tg}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
      <Text style={[styles.amount, { color: amtColor }]}>{amtText}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 16,
    marginBottom: 4,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  iconFallback: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  sub: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    flexShrink: 1,
  },
  tagPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 99,
  },
  tagText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9.5,
  },
  amount: {
    fontFamily: FONTS.headingExtra,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
});
