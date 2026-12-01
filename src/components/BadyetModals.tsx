import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Home,
  KeyRound,
  Palette,
  PiggyBank,
  SlidersHorizontal,
  Trash2,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { useBadyet } from '../context/BadyetContext';
import { BottomSheet } from './BottomSheet';
import { BadyetAppLogo, ItemBadge, LUCIDE_ICON_KEYS, PRESET_BANK_KEYS } from './VectorBadges';
import { ToggleSwitch } from './ToggleSwitch';
import { FONTS } from '../theme/theme';
import { formatPhp } from '../utils/format';
import { AccountKind, CutoffMode, IconKind } from '../types/models';
import {
  exportCsvSpreadsheetFile,
  exportJsonBackupFile,
  pickAndImportJsonBackup,
} from '../services/backup';
import { saveUserPin } from '../services/security';

export const BadyetModals: React.FC = () => {
  const {
    theme,
    modal,
    closeModal,
    accounts,
    expenseItems,
    transactions,
    stashes,
    dueBills,
    reimbursements,
    preferences,
    totals,
    openLogWith,
    updatePreferences,
    addAccount,
    reorderAccounts,
    syncWalletActualBalance,
    createCategory,
    updateCategoryCap,
    editTransaction,
    removeTransaction,
    payBill,
    addBill,
    toggleBillAskEachTime,
    settleReimbursement,
    adjustStash,
    createStash,
    removeStash,
    clearSampleData,
    loadDemoData,
    reloadAll,
    showBanner,
    openModal,
  } = useBadyet();

  // ---- Local form states for sheets ----
  const [syncBalStr, setSyncBalStr] = useState('');

  // Edit transaction state
  const [edAmt, setEdAmt] = useState('');
  const [edFee, setEdFee] = useState('0');
  const [edAccId, setEdAccId] = useState('');
  const [edToAccId, setEdToAccId] = useState<string | null>(null);
  const [edExpId, setEdExpId] = useState<string | null>(null);
  const [edNote, setEdNote] = useState('');
  const [edTags, setEdTags] = useState('');

  // Pay Bill state
  const [pbWalletId, setPbWalletId] = useState('');
  const [pbAmtStr, setPbAmtStr] = useState('');
  const [pbDontAsk, setPbDontAsk] = useState(false);

  // Add Bill state
  const [nbTitle, setNbTitle] = useState('');
  const [nbAmt, setNbAmt] = useState('1500');
  const [nbDaysFromNow, setNbDaysFromNow] = useState('5');
  const [nbIsCard, setNbIsCard] = useState(false);

  // Abono target wallet
  const [abonoWalletId, setAbonoWalletId] = useState(accounts[0]?.id || 'gcash');

  // Stash forms
  const [stMoveAmt, setStMoveAmt] = useState('500');
  const [nstName, setNstName] = useState('');
  const [nstTarget, setNstTarget] = useState('20000');

  // Icon Creator forms
  const [icTarget, setIcTarget] = useState<'bank' | 'expense'>('bank');
  const [icKind, setIcKind] = useState<IconKind>('preset');
  const [icVal, setIcVal] = useState('maya');
  const [icLetter, setIcLetter] = useState('UB');
  const [icColor, setIcColor] = useState(theme.primary);
  const [icName, setIcName] = useState('');
  const [icBal, setIcBal] = useState('2000');
  const [icAccKind, setIcAccKind] = useState<AccountKind>('digital_bank');

  // Budget caps & PIN
  const [capStr, setCapStr] = useState('');
  const [pinStr, setPinStr] = useState('');

  const liquidAccounts = accounts.filter((a) => a.kind !== 'credit_card');

  useEffect(() => {
    if (modal.kind === 'wallet') {
      const a = accounts.find((x) => x.id === modal.accountId);
      if (a) setSyncBalStr((a.balanceCentavos / 100).toFixed(2));
    } else if (modal.kind === 'edit_tx') {
      const tx = transactions.find((t) => t.id === modal.txId);
      if (tx) {
        setEdAmt((tx.amountCentavos / 100).toFixed(2));
        setEdFee((tx.feeCentavos / 100).toFixed(2));
        setEdAccId(tx.accountId);
        setEdToAccId(tx.toAccountId);
        setEdExpId(tx.expenseItemId);
        setEdNote(tx.note);
        setEdTags(tx.tags.join(' '));
      }
    } else if (modal.kind === 'pay_bill') {
      const b = dueBills.find((x) => x.id === modal.billId);
      if (b) {
        setPbWalletId(b.preferredAccountId || liquidAccounts[0]?.id || 'gcash');
        setPbAmtStr((b.amountCentavos / 100).toFixed(2));
        setPbDontAsk(false);
      }
    } else if (modal.kind === 'add_bill') {
      setNbTitle('');
      setNbAmt('1500');
      setNbDaysFromNow('5');
      setNbIsCard(false);
    } else if (modal.kind === 'abono') {
      setAbonoWalletId(liquidAccounts[0]?.id || 'gcash');
    } else if (modal.kind === 'manage_stash') {
      setStMoveAmt('500');
    } else if (modal.kind === 'new_stash') {
      setNstName('');
      setNstTarget('20000');
    } else if (modal.kind === 'icon_creator') {
      setIcTarget(modal.target);
      setIcKind(modal.target === 'bank' ? 'preset' : 'lucide');
      setIcVal(modal.target === 'bank' ? 'maya' : 'bag');
      setIcLetter(modal.target === 'bank' ? 'UB' : 'GY');
      setIcColor(theme.primary);
      setIcName('');
      setIcBal('2000');
      setIcAccKind('digital_bank');
    } else if (modal.kind === 'overall_budget') {
      setCapStr(String(Math.round(preferences.overallBudgetCentavos / 100)));
    } else if (modal.kind === 'category_budget') {
      const e = expenseItems.find((x) => x.id === modal.expenseId);
      if (e) setCapStr(String(Math.round((e.budgetCapCentavos || 100000) / 100)));
    } else if (modal.kind === 'set_pin') {
      setPinStr('');
    }
  }, [modal]);

  if (modal.kind === 'none') return null;

  // 1. MONEY BREAKDOWN + HERO METRIC SWITCHER
  if (modal.kind === 'money_breakdown') {
    const fmt = { hidden: preferences.hideBalances, showCentavos: preferences.showCentavos };
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Wallet size={19} color={theme.primary} />}
        title="Where Your Money Stands"
        subtitle="Switch Home display metric & inspect exact breakdown"
        footer={
          <Pressable onPress={closeModal} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Close</Text>
          </Pressable>
        }
      >
        <View style={[styles.segBar, { backgroundColor: theme.surfaceAlt }]}>
          {(['spendable', 'liquid', 'net'] as const).map((m) => {
            const active = preferences.heroMetric === m;
            return (
              <Pressable
                key={m}
                onPress={() => updatePreferences({ heroMetric: m })}
                style={[styles.segBtn, active && { backgroundColor: theme.surface }]}
              >
                <Text style={[styles.segBtnText, { color: active ? theme.primary : theme.muted }]}>
                  {m === 'spendable' ? 'Spendable' : m === 'liquid' ? 'All Cash' : 'Net Worth'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <View style={styles.formulaRow}>
            <Text style={[styles.formulaLabel, { color: theme.text }]}>Cash &amp; Digital Banks</Text>
            <Text style={[styles.formulaVal, { color: theme.text }]}>{formatPhp(totals.liquidTotal, fmt)}</Text>
          </View>
          <View style={styles.formulaRow}>
            <Text style={[styles.formulaLabel, { color: theme.accent }]}>− Protected Savings Stashes</Text>
            <Text style={[styles.formulaVal, { color: theme.accent }]}>-{formatPhp(totals.stashedTotal, fmt)}</Text>
          </View>
          <View style={[styles.formulaRow, styles.formulaDivider, { borderTopColor: theme.border }]}>
            <Text style={[styles.formulaBold, { color: theme.text }]}>= Spendable Right Now</Text>
            <Text style={[styles.formulaBold, { color: theme.text }]}>{formatPhp(totals.spendable, fmt)}</Text>
          </View>
          <View style={styles.formulaRow}>
            <Text style={[styles.formulaLabel, { color: theme.warn }]}>− Upcoming Bills Committed</Text>
            <Text style={[styles.formulaVal, { color: theme.warn }]}>-{formatPhp(totals.upcomingBillsTotal, fmt)}</Text>
          </View>
        </View>

        <View style={[styles.highlightRow, { backgroundColor: theme.primarySoft }]}>
          <Text style={[styles.formulaBold, { color: theme.primary }]}>Truly Free to Spend</Text>
          <Text style={[styles.formulaBold, { color: theme.primary }]}>{formatPhp(totals.trulyFree, fmt)}</Text>
        </View>

        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <View style={styles.formulaRow}>
            <Text style={[styles.formulaLabel, { color: theme.spend }]}>Credit / Atome Owed</Text>
            <Text style={[styles.formulaVal, { color: theme.spend }]}>-{formatPhp(totals.owed, fmt)}</Text>
          </View>
          <View style={styles.formulaRow}>
            <Text style={[styles.formulaLabel, { color: theme.purple }]}>Pending to Collect (Abono)</Text>
            <Text style={[styles.formulaVal, { color: theme.purple }]}>+{formatPhp(totals.pendingAbono, fmt)}</Text>
          </View>
          <View style={[styles.formulaRow, styles.formulaDivider, { borderTopColor: theme.border }]}>
            <Text style={[styles.formulaBold, { color: theme.text }]}>True Net Worth</Text>
            <Text style={[styles.formulaBold, { color: theme.text }]}>{formatPhp(totals.netWorth, fmt)}</Text>
          </View>
        </View>
      </BottomSheet>
    );
  }

  // 1B. ALL WALLETS VERTICAL OVERVIEW SHEET (Progressive disclosure from Home deck)
  if (modal.kind === 'all_wallets') {
    const fmt = { hidden: preferences.hideBalances, showCentavos: preferences.showCentavos };
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Wallet size={19} color={theme.primary} />}
        title={`All Wallets (${accounts.length})`}
        subtitle="Tap any wallet to Top Up, Transfer, or Sync actual balance"
        footer={
          <Pressable
            onPress={() => openModal({ kind: 'icon_creator', target: 'bank' })}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>+ Add Bank or Wallet</Text>
          </Pressable>
        }
      >
        {accounts.map((acc) => {
          const isCard = acc.kind === 'credit_card';
          return (
            <Pressable
              key={acc.id}
              onPress={() => openModal({ kind: 'wallet', accountId: acc.id })}
              style={[styles.radioRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
            >
              <View style={styles.radioLeft}>
                <ItemBadge
                  iconKind={acc.iconKind}
                  iconVal={acc.iconVal}
                  colorHex={acc.colorHex}
                  size={34}
                />
                <View>
                  <Text style={[styles.radioTitle, { color: theme.text }]}>{acc.name}</Text>
                  <Text style={[styles.switchSub, { color: theme.muted }]}>
                    {isCard ? 'Credit / BNPL' : acc.kind === 'digital_bank' ? 'Digital Bank' : acc.kind === 'ewallet' ? 'E-Wallet' : 'Cash'}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.radioVal,
                  { color: isCard && acc.balanceCentavos > 0 ? theme.spend : theme.text },
                ]}
              >
                {isCard && acc.balanceCentavos > 0 ? '-' : ''}
                {formatPhp(acc.balanceCentavos, fmt)}
              </Text>
            </Pressable>
          );
        })}
      </BottomSheet>
    );
  }

  // 2. WALLET MANAGE + BALANCE SYNC
  if (modal.kind === 'wallet') {
    const acc = accounts.find((a) => a.id === modal.accountId);
    if (!acc) return null;
    const isCard = acc.kind === 'credit_card';
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={
          <ItemBadge
            iconKind={acc.iconKind}
            iconVal={acc.iconVal}
            colorHex={acc.colorHex}
            size={36}
          />
        }
        title={acc.name}
        subtitle={`${isCard ? 'Current Owed' : 'Available Balance'}: ${formatPhp(acc.balanceCentavos)}`}
      >
        <View style={styles.twoCol}>
          <Pressable
            onPress={() => {
              closeModal();
              openLogWith({ mode: 'expense', accountId: acc.id });
            }}
            style={[styles.actionTileBtn, { backgroundColor: theme.spendSoft }]}
          >
            <ArrowDownLeft size={17} color={theme.spend} />
            <Text style={[styles.actionTileText, { color: theme.spend }]}>Log Spend</Text>
          </Pressable>
          {isCard ? (
            <Pressable
              onPress={() => {
                closeModal();
                openLogWith({ mode: 'paycard', accountId: liquidAccounts[0]?.id });
              }}
              style={[styles.actionTileBtn, { backgroundColor: theme.accentSoft }]}
            >
              <ArrowUpRight size={17} color={theme.accent} />
              <Text style={[styles.actionTileText, { color: theme.accent }]}>Pay Card</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => {
                closeModal();
                openLogWith({ mode: 'topup', accountId: acc.id });
              }}
              style={[styles.actionTileBtn, { backgroundColor: theme.accentSoft }]}
            >
              <ArrowUpRight size={17} color={theme.accent} />
              <Text style={[styles.actionTileText, { color: theme.accent }]}>Top Up</Text>
            </Pressable>
          )}
        </View>

        {!isCard ? (
          <Pressable
            onPress={() => {
              closeModal();
              openLogWith({ mode: 'transfer', accountId: acc.id });
            }}
            style={[styles.actionTileBtn, { backgroundColor: theme.transferSoft }]}
          >
            <ArrowLeftRight size={17} color={theme.transfer} />
            <Text style={[styles.actionTileText, { color: theme.transfer }]}>
              Transfer to Another Bank
            </Text>
          </Pressable>
        ) : null}

        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.groupLabel, { color: theme.muted }]}>
            SYNC WITH YOUR REAL BANK APP
          </Text>
          <Text style={[styles.helperText, { color: theme.textSec }]}>
            Forgot to log small cash or fees? Enter your actual {acc.name} balance to reconcile it cleanly.
          </Text>
          <View style={styles.twoCol}>
            <TextInput
              value={syncBalStr}
              onChangeText={setSyncBalStr}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={theme.placeholder}
              style={[
                styles.input,
                { flex: 1, backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
              ]}
            />
            <Pressable
              onPress={async () => {
                const target = Math.round(parseFloat(syncBalStr || '0') * 100);
                if (!Number.isNaN(target)) {
                  closeModal();
                  await syncWalletActualBalance(acc.id, target);
                }
              }}
              style={[styles.syncBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Sync ₱</Text>
            </Pressable>
          </View>
        </View>
      </BottomSheet>
    );
  }

  // 3. EDIT TRANSACTION (FIX MISTAKEN BANK/WALLET, CATEGORY, AMOUNT + AUTO REBALANCE!)
  if (modal.kind === 'edit_tx') {
    const tx = transactions.find((t) => t.id === modal.txId);
    if (!tx) return null;
    const bankChoices = tx.type === 'expense' ? accounts : liquidAccounts;

    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<SlidersHorizontal size={18} color={theme.primary} />}
        title="Edit Entry"
        subtitle="Fix mistaken bank, category, or amount — both wallets rebalance automatically"
        footer={
          <>
            <Pressable
              onPress={async () => {
                closeModal();
                await removeTransaction(tx);
              }}
              style={[styles.dangerBtn, { backgroundColor: theme.spendSoft }]}
            >
              <Trash2 size={15} color={theme.spend} />
              <Text style={[styles.dangerBtnText, { color: theme.spend }]}>Delete</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                const amt = Math.round(parseFloat(edAmt || '0') * 100);
                if (!amt || amt <= 0) {
                  showBanner('Enter a valid amount', 'warning');
                  return;
                }
                const fee =
                  tx.type === 'transfer'
                    ? Math.max(0, Math.round(parseFloat(edFee || '0') * 100))
                    : 0;
                const tags = edTags
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((t) => (t.startsWith('#') ? t : `#${t}`));
                closeModal();
                await editTransaction(tx, {
                  ...tx,
                  amountCentavos: amt,
                  feeCentavos: fee,
                  accountId: edAccId || tx.accountId,
                  toAccountId: tx.type === 'transfer' ? edToAccId : tx.toAccountId,
                  expenseItemId: tx.type === 'expense' ? edExpId : tx.expenseItemId,
                  note: edNote.trim(),
                  tags,
                });
              }}
              style={[styles.primaryBtn, { flex: 1.4, backgroundColor: theme.primary }]}
            >
              <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>
                Save &amp; Rebalance
              </Text>
            </Pressable>
          </>
        }
      >
        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.groupLabel, { color: theme.muted }]}>
            {tx.type === 'topup'
              ? 'WALLET TOPPED UP'
              : tx.type === 'transfer'
              ? 'SOURCE WALLET'
              : 'PAID USING WALLET'}
          </Text>
          <View style={styles.chipsWrap}>
            {bankChoices.map((a) => {
              const active = edAccId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setEdAccId(a.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <ItemBadge iconKind={a.iconKind} iconVal={a.iconVal} colorHex={a.colorHex} size={18} />
                  <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                    {a.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {tx.type === 'transfer' ? (
          <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
            <Text style={[styles.groupLabel, { color: theme.muted }]}>DESTINATION WALLET</Text>
            <View style={styles.chipsWrap}>
              {liquidAccounts
                .filter((a) => a.id !== edAccId)
                .map((a) => {
                  const active = edToAccId === a.id;
                  return (
                    <Pressable
                      key={a.id}
                      onPress={() => setEdToAccId(a.id)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? theme.primarySoft : theme.surface,
                          borderColor: active ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <ItemBadge iconKind={a.iconKind} iconVal={a.iconVal} colorHex={a.colorHex} size={18} />
                      <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                        {a.name}
                      </Text>
                    </Pressable>
                  );
                })}
            </View>
          </View>
        ) : null}

        {tx.type === 'expense' ? (
          <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
            <Text style={[styles.groupLabel, { color: theme.muted }]}>CATEGORY</Text>
            <View style={styles.chipsWrap}>
              {expenseItems.map((e) => {
                const active = edExpId === e.id;
                return (
                  <Pressable
                    key={e.id}
                    onPress={() => setEdExpId(e.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.primarySoft : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <ItemBadge iconKind={e.iconKind} iconVal={e.iconVal} colorHex={e.colorHex} size={18} />
                    <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                      {e.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.fieldLbl, { color: theme.textSec }]}>Amount (₱)</Text>
            <TextInput
              value={edAmt}
              onChangeText={setEdAmt}
              keyboardType="decimal-pad"
              style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
            />
          </View>
          {tx.type === 'transfer' ? (
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLbl, { color: theme.textSec }]}>Fee (₱)</Text>
              <TextInput
                value={edFee}
                onChangeText={setEdFee}
                keyboardType="decimal-pad"
                style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.twoCol}>
          <TextInput
            value={edNote}
            onChangeText={setEdNote}
            placeholder="Note"
            placeholderTextColor={theme.placeholder}
            style={[styles.input, { flex: 1.2, backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
          />
          <TextInput
            value={edTags}
            onChangeText={setEdTags}
            placeholder="#tags"
            placeholderTextColor={theme.placeholder}
            style={[styles.input, { flex: 0.9, backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
          />
        </View>
      </BottomSheet>
    );
  }

  // 4. SMART PAY BILL (ASKS WHICH WALLET + REMEMBER & DON'T ASK AGAIN)
  if (modal.kind === 'pay_bill') {
    const bill = dueBills.find((b) => b.id === modal.billId);
    if (!bill) return null;
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Zap size={18} color={theme.primary} />}
        title={`Pay ${bill.title}`}
        subtitle="Choose which wallet or cash on hand to pay from"
        footer={
          <>
            <Pressable
              onPress={closeModal}
              style={[styles.ghostBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
            >
              <Text style={[styles.ghostBtnText, { color: theme.text }]}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                const amt = Math.round(parseFloat(pbAmtStr || '0') * 100);
                if (!amt || amt <= 0) return;
                closeModal();
                await payBill({
                  billId: bill.id,
                  walletId: pbWalletId,
                  amountCentavos: amt,
                  askEachTime: !pbDontAsk,
                });
              }}
              style={[styles.primaryBtn, { flex: 1.4, backgroundColor: theme.accent }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>Confirm Payment</Text>
            </Pressable>
          </>
        }
      >
        <View>
          <Text style={[styles.fieldLbl, { color: theme.textSec }]}>Bill Amount (₱)</Text>
          <TextInput
            value={pbAmtStr}
            onChangeText={setPbAmtStr}
            keyboardType="decimal-pad"
            style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
          />
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[styles.fieldLbl, { color: theme.textSec }]}>Select Wallet</Text>
          {liquidAccounts.map((a) => {
            const sel = pbWalletId === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setPbWalletId(a.id)}
                style={[
                  styles.radioRow,
                  {
                    backgroundColor: sel ? theme.primarySoft : theme.surfaceAlt,
                    borderColor: sel ? theme.primary : theme.border,
                  },
                ]}
              >
                <View style={styles.radioLeft}>
                  <ItemBadge iconKind={a.iconKind} iconVal={a.iconVal} colorHex={a.colorHex} size={30} />
                  <Text style={[styles.radioTitle, { color: theme.text }]}>{a.name}</Text>
                </View>
                <Text style={[styles.radioVal, { color: theme.text }]}>
                  {formatPhp(a.balanceCentavos)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.switchRow, { backgroundColor: theme.surfaceAlt }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchTitle, { color: theme.text }]}>
              Remember &amp; don&apos;t ask again
            </Text>
            <Text style={[styles.switchSub, { color: theme.muted }]}>
              Auto-pay {bill.title} from this wallet next time
            </Text>
          </View>
          <ToggleSwitch value={pbDontAsk} onValueChange={setPbDontAsk} theme={theme} />
        </View>
      </BottomSheet>
    );
  }

  // 5. ADD UPCOMING BILL
  if (modal.kind === 'add_bill') {
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Zap size={18} color={theme.primary} />}
        title="Add Upcoming Bill"
        subtitle="Schedules a real Android reminder before its due date"
        footer={
          <Pressable
            onPress={async () => {
              const amt = Math.round(parseFloat(nbAmt || '0') * 100);
              const days = Math.max(0, parseInt(nbDaysFromNow || '3', 10) || 3);
              const d = new Date();
              d.setDate(d.getDate() + days);
              const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
                d.getDate()
              ).padStart(2, '0')}`;
              closeModal();
              await addBill({
                title: nbTitle.trim() || 'Monthly Bill',
                amountCentavos: Math.max(100, amt),
                dueDateIso: iso,
                preferredAccountId: liquidAccounts[0]?.id || 'gcash',
                isCardPayment: nbIsCard,
              });
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Save Reminder</Text>
          </Pressable>
        }
      >
        <TextInput
          value={nbTitle}
          onChangeText={setNbTitle}
          placeholder="Bill name (e.g. PLDT Fiber, Maynilad)"
          placeholderTextColor={theme.placeholder}
          style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
        />
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.fieldLbl, { color: theme.textSec }]}>Amount (₱)</Text>
            <TextInput
              value={nbAmt}
              onChangeText={setNbAmt}
              keyboardType="decimal-pad"
              style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.fieldLbl, { color: theme.textSec }]}>Due in (days)</Text>
            <TextInput
              value={nbDaysFromNow}
              onChangeText={setNbDaysFromNow}
              keyboardType="number-pad"
              style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>
        <View style={[styles.switchRow, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.switchTitle, { color: theme.text }]}>Credit Card / Atome Payment</Text>
          <ToggleSwitch value={nbIsCard} onValueChange={setNbIsCard} theme={theme} />
        </View>
      </BottomSheet>
    );
  }

  // 6. AUTO-PAY RULES
  if (modal.kind === 'autopay_rules') {
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Zap size={18} color={theme.primary} />}
        title="Bill Auto-Pay Rules"
        subtitle="Toggle fast-pay ON to skip asking which wallet each time"
        footer={
          <Pressable onPress={closeModal} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Done</Text>
          </Pressable>
        }
      >
        {dueBills.length > 0 ? (
          dueBills.map((b) => {
            const pref = accounts.find((a) => a.id === b.preferredAccountId);
            return (
              <View
                key={b.id}
                style={[styles.radioRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.radioTitle, { color: theme.text }]}>{b.title}</Text>
                  <Text style={[styles.switchSub, { color: theme.muted }]}>
                    Default: {pref?.name || 'Wallet'} · {b.askEachTime ? 'Asks each time' : 'Fast-pay ON'}
                  </Text>
                </View>
                <ToggleSwitch
                  value={!b.askEachTime}
                  onValueChange={() => toggleBillAskEachTime(b.id)}
                  theme={theme}
                />
              </View>
            );
          })
        ) : (
          <Text style={[styles.helperText, { color: theme.muted, textAlign: 'center' }]}>
            No bills added yet.
          </Text>
        )}
      </BottomSheet>
    );
  }

  // 7. ABONO COLLECT SHEET
  if (modal.kind === 'abono') {
    const openItems = reimbursements.filter((r) => !r.isSettled);
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Wallet size={18} color={theme.primary} />}
        title="To Collect (Abono)"
        subtitle="Choose which wallet receives the payback"
      >
        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.groupLabel, { color: theme.muted }]}>RECEIVE PAYBACK INTO</Text>
          <View style={styles.chipsWrap}>
            {liquidAccounts.map((a) => {
              const active = abonoWalletId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setAbonoWalletId(a.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <ItemBadge iconKind={a.iconKind} iconVal={a.iconVal} colorHex={a.colorHex} size={16} />
                  <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                    {a.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {openItems.length > 0 ? (
          openItems.map((r) => (
            <View
              key={r.id}
              style={[styles.radioRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.radioTitle, { color: theme.text }]}>{r.title}</Text>
                <Text style={[styles.switchSub, { color: theme.muted }]}>
                  From {r.fromPerson} · {formatPhp(r.amountCentavos)}
                </Text>
              </View>
              <Pressable
                onPress={async () => {
                  closeModal();
                  await settleReimbursement(r.id, abonoWalletId);
                }}
                style={[styles.smallPrimaryBtn, { backgroundColor: theme.primary }]}
              >
                <Text style={[styles.primaryBtnText, { color: theme.primaryOn, fontSize: 11.5 }]}>
                  Mark Paid
                </Text>
              </Pressable>
            </View>
          ))
        ) : (
          <Text style={[styles.helperText, { color: theme.muted, textAlign: 'center' }]}>
            All splits collected!
          </Text>
        )}
      </BottomSheet>
    );
  }

  // 8. MANAGE STASH (STASH IN OR WITHDRAW)
  if (modal.kind === 'manage_stash') {
    const st = stashes.find((s) => s.id === modal.stashId);
    if (!st) return null;
    const bank = accounts.find((a) => a.id === st.accountId);
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<ItemBadge iconKind={st.iconKind} iconVal={st.iconVal} colorHex={st.colorHex} size={36} />}
        title={st.name}
        subtitle={`${formatPhp(st.savedCentavos)} saved of ${formatPhp(st.targetCentavos)}`}
        footer={
          <>
            <Pressable
              onPress={async () => {
                const amt = Math.round(parseFloat(stMoveAmt || '0') * 100);
                if (amt > 0) {
                  closeModal();
                  await adjustStash(st.id, -amt);
                }
              }}
              style={[styles.ghostBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
            >
              <Text style={[styles.ghostBtnText, { color: theme.text }]}>Withdraw</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                const amt = Math.round(parseFloat(stMoveAmt || '0') * 100);
                if (amt > 0) {
                  closeModal();
                  await adjustStash(st.id, amt);
                }
              }}
              style={[styles.primaryBtn, { flex: 1.3, backgroundColor: theme.accent }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>+ Stash In</Text>
            </Pressable>
          </>
        }
      >
        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.groupLabel, { color: theme.muted }]}>AMOUNT TO MOVE (₱)</Text>
          <TextInput
            value={stMoveAmt}
            onChangeText={setStMoveAmt}
            keyboardType="decimal-pad"
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
          />
          <Text style={[styles.helperText, { color: theme.muted }]}>
            Protected inside {bank?.name || 'your bank'}. Stashed amounts stay excluded from Spendable Balance.
          </Text>
        </View>
        <Pressable
          onPress={async () => {
            closeModal();
            await removeStash(st.id);
          }}
          style={styles.textDangerBtn}
        >
          <Text style={[styles.dangerBtnText, { color: theme.spend }]}>Delete Stash Goal</Text>
        </Pressable>
      </BottomSheet>
    );
  }

  // 9. NEW STASH
  if (modal.kind === 'new_stash') {
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<PiggyBank size={18} color={theme.primary} />}
        title="New Savings Stash"
        subtitle="Protect savings from your Spendable Balance"
        footer={
          <Pressable
            onPress={async () => {
              const target = Math.max(10000, Math.round(parseFloat(nstTarget || '10000') * 100));
              closeModal();
              await createStash({
                name: nstName.trim() || 'Savings Goal',
                accountId: liquidAccounts[0]?.id || 'maribank',
                targetCentavos: target,
                colorHex: theme.primary,
              });
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
          >
            <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>Create Stash</Text>
          </Pressable>
        }
      >
        <TextInput
          value={nstName}
          onChangeText={setNstName}
          placeholder="Goal name (e.g. Emergency Fund, Laptop)"
          placeholderTextColor={theme.placeholder}
          style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
        />
        <View>
          <Text style={[styles.fieldLbl, { color: theme.textSec }]}>Target Amount (₱)</Text>
          <TextInput
            value={nstTarget}
            onChangeText={setNstTarget}
            keyboardType="decimal-pad"
            style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
          />
        </View>
      </BottomSheet>
    );
  }

  // 10. ICON CREATOR (PRESETS + LUCIDE VECTOR + LETTER MONOGRAM + THEME COLOR)
  if (modal.kind === 'icon_creator') {
    const swatches = [
      theme.primary,
      '#007DFE',
      '#EA580C',
      '#10B981',
      '#7C3AED',
      '#DB2777',
      '#111827',
      '#B91C1C',
    ];
    const previewVal = icKind === 'letter' ? icLetter || 'B' : icVal;

    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={
          <ItemBadge
            iconKind={icKind}
            iconVal={previewVal}
            colorHex={icColor}
            size={38}
          />
        }
        title={icTarget === 'bank' ? 'Create Wallet Icon' : 'Create Category Icon'}
        subtitle="Choose a PH bank preset, Lucide vector, or 1–2 letter badge"
        footer={
          <Pressable
            onPress={async () => {
              const name =
                icName.trim() || (icTarget === 'bank' ? 'My Bank' : 'Custom Category');
              const finalVal =
                icKind === 'letter' ? (icLetter.trim() || name.slice(0, 2)).toUpperCase() : icVal;
              closeModal();
              if (icTarget === 'bank') {
                await addAccount({
                  name,
                  kind: icAccKind,
                  balanceCentavos: Math.round(parseFloat(icBal || '0') * 100),
                  creditLimitCentavos: icAccKind === 'credit_card' ? 1500000 : 0,
                  iconKind: icKind,
                  iconVal: finalVal,
                  colorHex: icColor,
                  last4: String(Math.floor(1000 + Math.random() * 8999)),
                });
              } else {
                await createCategory({
                  name,
                  iconKind: icKind === 'preset' ? 'lucide' : icKind,
                  iconVal: finalVal,
                  colorHex: icColor,
                });
              }
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Create &amp; Add</Text>
          </Pressable>
        }
      >
        <View style={[styles.segBar, { backgroundColor: theme.surfaceAlt }]}>
          <Pressable
            onPress={() => {
              setIcTarget('bank');
              setIcKind('preset');
              setIcVal('maya');
            }}
            style={[styles.segBtn, icTarget === 'bank' && { backgroundColor: theme.surface }]}
          >
            <Text style={[styles.segBtnText, { color: icTarget === 'bank' ? theme.primary : theme.muted }]}>
              New Bank
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setIcTarget('expense');
              setIcKind('lucide');
              setIcVal('bag');
            }}
            style={[styles.segBtn, icTarget === 'expense' && { backgroundColor: theme.surface }]}
          >
            <Text style={[styles.segBtnText, { color: icTarget === 'expense' ? theme.primary : theme.muted }]}>
              New Category
            </Text>
          </Pressable>
        </View>

        <TextInput
          value={icName}
          onChangeText={setIcName}
          placeholder={
            icTarget === 'bank' ? 'Bank name (e.g. Maya, UnionBank, BDO)' : 'Category (e.g. Gym, Pets, Load)'
          }
          placeholderTextColor={theme.placeholder}
          style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
        />

        {icTarget === 'bank' ? (
          <View style={styles.twoCol}>
            <TextInput
              value={icBal}
              onChangeText={setIcBal}
              keyboardType="decimal-pad"
              placeholder="Opening ₱"
              placeholderTextColor={theme.placeholder}
              style={[styles.input, { flex: 1, backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
            />
            <Pressable
              onPress={() =>
                setIcAccKind((k) =>
                  k === 'digital_bank'
                    ? 'ewallet'
                    : k === 'ewallet'
                    ? 'credit_card'
                    : k === 'credit_card'
                    ? 'cash'
                    : 'digital_bank'
                )
              }
              style={[styles.typeCycleBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
            >
              <Text style={[styles.chipText, { color: theme.text }]}>
                {icAccKind === 'digital_bank'
                  ? 'Digibank'
                  : icAccKind === 'ewallet'
                  ? 'E-Wallet'
                  : icAccKind === 'credit_card'
                  ? 'Credit Card'
                  : 'Cash'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.segBar, { backgroundColor: theme.surfaceAlt }]}>
          {icTarget === 'bank' ? (
            <Pressable
              onPress={() => setIcKind('preset')}
              style={[styles.segBtn, icKind === 'preset' && { backgroundColor: theme.surface }]}
            >
              <Text style={[styles.segBtnText, { color: icKind === 'preset' ? theme.primary : theme.muted }]}>
                PH Preset
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => {
              setIcKind('lucide');
              if (!LUCIDE_ICON_KEYS.includes(icVal as any)) setIcVal('landmark');
            }}
            style={[styles.segBtn, icKind === 'lucide' && { backgroundColor: theme.surface }]}
          >
            <Text style={[styles.segBtnText, { color: icKind === 'lucide' ? theme.primary : theme.muted }]}>
              Lucide Icon
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setIcKind('letter')}
            style={[styles.segBtn, icKind === 'letter' && { backgroundColor: theme.surface }]}
          >
            <Text style={[styles.segBtnText, { color: icKind === 'letter' ? theme.primary : theme.muted }]}>
              Letter
            </Text>
          </Pressable>
        </View>

        {icKind === 'preset' ? (
          <View style={styles.chipsWrap}>
            {PRESET_BANK_KEYS.map((k) => {
              const active = icVal === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    setIcVal(k);
                    if (!icName) setIcName(k.charAt(0).toUpperCase() + k.slice(1));
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <ItemBadge iconKind="preset" iconVal={k} colorHex={icColor} size={20} />
                  <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                    {k}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : icKind === 'lucide' ? (
          <View style={styles.chipsWrap}>
            {LUCIDE_ICON_KEYS.map((k) => {
              const active = icVal === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setIcVal(k)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                    {k}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <TextInput
            value={icLetter}
            onChangeText={(t) => setIcLetter(t.toUpperCase().slice(0, 2))}
            maxLength={2}
            placeholder="1–2 Letters (e.g. UB, BDO)"
            placeholderTextColor={theme.placeholder}
            style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
          />
        )}

        <View style={styles.chipsWrap}>
          {swatches.map((hex, i) => {
            const active = icColor === hex;
            return (
              <Pressable
                key={hex}
                onPress={() => setIcColor(hex)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <View style={[styles.colorBall, { backgroundColor: hex }]} />
                {i === 0 ? (
                  <Text style={[styles.chipText, { color: active ? theme.primary : theme.text }]}>
                    App Color
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    );
  }

  // 11. HOME SECTIONS ORDER
  if (modal.kind === 'home_layout') {
    const moveSection = (idx: number, delta: number) => {
      const target = idx + delta;
      if (target < 0 || target >= preferences.homeSections.length) return;
      const next = [...preferences.homeSections];
      [next[idx], next[target]] = [next[target], next[idx]];
      updatePreferences({ homeSections: next });
    };
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Home size={18} color={theme.primary} />}
        title="Home Sections & Ranking"
        subtitle="Reorder or hide cards on your Home screen"
        footer={
          <Pressable onPress={closeModal} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Done</Text>
          </Pressable>
        }
      >
        {preferences.homeSections.map((sec, idx) => (
          <View
            key={sec.id}
            style={[styles.radioRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
          >
            <Text
              style={[
                styles.radioTitle,
                {
                  color: sec.visible ? theme.text : theme.muted,
                  textDecorationLine: sec.visible ? 'none' : 'line-through',
                  flex: 1,
                },
              ]}
            >
              {sec.label}
            </Text>
            <View style={styles.rankActions}>
              <Pressable
                onPress={() => moveSection(idx, -1)}
                style={[styles.rankBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <ChevronUp size={15} color={theme.text} />
              </Pressable>
              <Pressable
                onPress={() => moveSection(idx, 1)}
                style={[styles.rankBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <ChevronDown size={15} color={theme.text} />
              </Pressable>
              <ToggleSwitch
                value={sec.visible}
                onValueChange={(v) => {
                  const next = preferences.homeSections.map((s) =>
                    s.id === sec.id ? { ...s, visible: v } : s
                  );
                  updatePreferences({ homeSections: next });
                }}
                theme={theme}
              />
            </View>
          </View>
        ))}
      </BottomSheet>
    );
  }

  // 12. RANK WALLETS
  if (modal.kind === 'wallet_rank') {
    const moveAcc = (idx: number, delta: number) => {
      const target = idx + delta;
      if (target < 0 || target >= accounts.length) return;
      const next = [...accounts];
      [next[idx], next[target]] = [next[target], next[idx]];
      reorderAccounts(next);
    };
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Wallet size={18} color={theme.primary} />}
        title="Rank Your Wallets"
        subtitle="#1 wallet shows first on your card deck & grid"
        footer={
          <Pressable onPress={closeModal} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Save Order</Text>
          </Pressable>
        }
      >
        {accounts.map((a, idx) => (
          <View
            key={a.id}
            style={[styles.radioRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
          >
            <View style={styles.radioLeft}>
              <Text style={[styles.rankNum, { color: theme.primary }]}>#{idx + 1}</Text>
              <ItemBadge iconKind={a.iconKind} iconVal={a.iconVal} colorHex={a.colorHex} size={28} />
              <Text style={[styles.radioTitle, { color: theme.text }]}>{a.name}</Text>
            </View>
            <View style={styles.rankActions}>
              <Pressable
                onPress={() => moveAcc(idx, -1)}
                style={[styles.rankBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <ChevronUp size={15} color={theme.text} />
              </Pressable>
              <Pressable
                onPress={() => moveAcc(idx, 1)}
                style={[styles.rankBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <ChevronDown size={15} color={theme.text} />
              </Pressable>
            </View>
          </View>
        ))}
      </BottomSheet>
    );
  }

  // 13. PAYDAY CYCLE
  if (modal.kind === 'payday_cycle') {
    const opts: { id: CutoffMode; title: string; desc: string }[] = [
      { id: 'kinsenas', title: 'Kinsenas / Katapusan', desc: 'Resets every 1st and 16th of the month' },
      { id: 'monthly', title: 'Monthly Calendar', desc: 'Resets on the 1st of every month' },
      { id: 'custom', title: `Custom Cutoff (Day ${preferences.customCutoffDay})`, desc: 'Match your exact salary day' },
    ];
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Calendar size={18} color={theme.primary} />}
        title="Payday & Cutoff Cycle"
        subtitle="Tailors your daily safe-to-spend & budget pace"
        footer={
          <Pressable onPress={closeModal} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Apply Cycle</Text>
          </Pressable>
        }
      >
        {opts.map((o) => {
          const sel = preferences.cutoffMode === o.id;
          return (
            <Pressable
              key={o.id}
              onPress={() => updatePreferences({ cutoffMode: o.id })}
              style={[
                styles.radioRow,
                {
                  backgroundColor: sel ? theme.primarySoft : theme.surfaceAlt,
                  borderColor: sel ? theme.primary : theme.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.radioTitle, { color: theme.text }]}>{o.title}</Text>
                <Text style={[styles.switchSub, { color: theme.muted }]}>{o.desc}</Text>
              </View>
              {sel ? <Check size={18} color={theme.primary} strokeWidth={2.8} /> : null}
            </Pressable>
          );
        })}
        {preferences.cutoffMode === 'custom' ? (
          <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
            <Text style={[styles.groupLabel, { color: theme.muted }]}>CUTOFF DAY OF MONTH (1–28)</Text>
            <TextInput
              value={String(preferences.customCutoffDay)}
              onChangeText={(v) => {
                const n = Math.min(28, Math.max(1, parseInt(v || '1', 10) || 1));
                updatePreferences({ customCutoffDay: n });
              }}
              keyboardType="number-pad"
              style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        ) : null}
      </BottomSheet>
    );
  }

  // 14. OVERALL & CATEGORY BUDGET CAPS
  if (modal.kind === 'overall_budget' || modal.kind === 'category_budget') {
    const isCat = modal.kind === 'category_budget';
    const exp = isCat ? expenseItems.find((e) => e.id === modal.expenseId) : null;
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={
          exp ? (
            <ItemBadge iconKind={exp.iconKind} iconVal={exp.iconVal} colorHex={exp.colorHex} size={34} />
          ) : (
            <SlidersHorizontal size={18} color={theme.primary} />
          )
        }
        title={isCat && exp ? `${exp.name} Budget Limit` : 'Cutoff Spending Limit'}
        subtitle="Set your target spending cap for this cycle"
        footer={
          <Pressable
            onPress={async () => {
              const pesos = parseFloat(capStr || '0');
              if (!pesos || pesos <= 0) return;
              const cent = Math.round(pesos * 100);
              closeModal();
              if (isCat && exp) {
                await updateCategoryCap(exp.id, cent);
              } else {
                await updatePreferences({ overallBudgetCentavos: cent });
                showBanner(`Cutoff limit updated to ${formatPhp(cent)}`, 'success');
              }
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Save Limit</Text>
          </Pressable>
        }
      >
        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.groupLabel, { color: theme.muted }]}>LIMIT AMOUNT (₱)</Text>
          <TextInput
            value={capStr}
            onChangeText={setCapStr}
            keyboardType="decimal-pad"
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
          />
        </View>
      </BottomSheet>
    );
  }

  // 15. SET 4-DIGIT PIN
  if (modal.kind === 'set_pin') {
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<KeyRound size={18} color={theme.primary} />}
        title="Set 4-Digit App PIN"
        subtitle="Stored securely on your device"
        footer={
          <Pressable
            onPress={async () => {
              if (!/^\d{4}$/.test(pinStr)) {
                showBanner('Enter exactly 4 numeric digits', 'warning');
                return;
              }
              await saveUserPin(pinStr);
              await updatePreferences({ appLockEnabled: true });
              closeModal();
              showBanner('App PIN updated & lock enabled', 'success');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Save PIN</Text>
          </Pressable>
        }
      >
        <TextInput
          value={pinStr}
          onChangeText={(t) => setPinStr(t.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          placeholder="Enter 4 digits"
          placeholderTextColor={theme.placeholder}
          style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text, textAlign: 'center', fontSize: 22 }]}
        />
      </BottomSheet>
    );
  }

  // 16. BACKUP & RESTORE
  if (modal.kind === 'backup') {
    return (
      <BottomSheet
        visible
        onClose={closeModal}
        theme={theme}
        icon={<Download size={18} color={theme.primary} />}
        title="Backup & Restore"
        subtitle="Everything stays offline in SQLite on your phone"
      >
        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.groupLabel, { color: theme.muted }]}>EXPORT YOUR DATA</Text>
          <Pressable
            onPress={async () => {
              closeModal();
              const name = await exportJsonBackupFile();
              showBanner(`Exported ${name}`, 'success');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>
              Save Full Backup (.json)
            </Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              closeModal();
              const name = await exportCsvSpreadsheetFile(transactions, accounts, expenseItems);
              showBanner(`Exported ${name}`, 'success');
            }}
            style={[styles.ghostBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Text style={[styles.ghostBtnText, { color: theme.text }]}>
              Export Spreadsheet (.csv)
            </Text>
          </Pressable>
        </View>

        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.groupLabel, { color: theme.muted }]}>IMPORT FROM BACKUP (.JSON)</Text>
          <View style={styles.twoCol}>
            <Pressable
              onPress={async () => {
                const res = await pickAndImportJsonBackup('merge');
                if (res.imported) {
                  await reloadAll();
                  closeModal();
                  showBanner(`Merged ${res.count} entries`, 'success');
                } else if (res.error) {
                  showBanner(res.error, 'warning');
                }
              }}
              style={[styles.ghostBtn, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={[styles.ghostBtnText, { color: theme.text }]}>Smart Merge</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                const res = await pickAndImportJsonBackup('replace');
                if (res.imported) {
                  await reloadAll();
                  closeModal();
                  showBanner(`Restored ${res.count} entries`, 'success');
                } else if (res.error) {
                  showBanner(res.error, 'warning');
                }
              }}
              style={[styles.ghostBtn, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={[styles.ghostBtnText, { color: theme.text }]}>Replace All</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.twoCol}>
          <Pressable
            onPress={async () => {
              closeModal();
              await loadDemoData();
            }}
            style={[styles.ghostBtn, { flex: 1, backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
          >
            <Text style={[styles.ghostBtnText, { color: theme.text }]}>Load Sample Data</Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              closeModal();
              await clearSampleData();
            }}
            style={[styles.dangerBtn, { flex: 1, backgroundColor: theme.spendSoft, paddingVertical: 12 }]}
          >
            <Trash2 size={15} color={theme.spend} />
            <Text style={[styles.dangerBtnText, { color: theme.spend }]}>
              Clean Slate (₱0)
            </Text>
          </Pressable>
        </View>
      </BottomSheet>
    );
  }

  // 17. STARTER GUIDE
  if (modal.kind === 'guide') {
    const finishGuide = async () => {
      closeModal();
      if (!preferences.hasSeenGuide) {
        await updatePreferences({ hasSeenGuide: true });
      }
    };
    return (
      <BottomSheet
        visible
        onClose={finishGuide}
        theme={theme}
        icon={<BadyetAppLogo size={36} heroTop={theme.heroTop} heroGlow={theme.heroGlow} />}
        title="Welcome to Badyet"
        subtitle="Your offline Philippine Peso multi-wallet tracker"
        footer={
          <Pressable onPress={finishGuide} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
            <Text style={[styles.primaryBtnText, { color: theme.primaryOn }]}>Start Tracking ₱</Text>
          </Pressable>
        }
      >
        <View style={[styles.groupBox, { backgroundColor: theme.surfaceAlt, gap: 10 }]}>
          <Text style={[styles.guideItem, { color: theme.textSec }]}>
            <Text style={{ color: theme.text, fontFamily: FONTS.bodyBold }}>1. Swipe or Tap Cards: </Text>
            Flip between MariBank, GCash, Cash on Hand, and Atome right in the top glass stack.
          </Text>
          <Text style={[styles.guideItem, { color: theme.textSec }]}>
            <Text style={{ color: theme.text, fontFamily: FONTS.bodyBold }}>2. Smart Transfers &amp; Same-Instance Categories: </Text>
            Moving money between banks preserves liquidity while logging fees cleanly, and repeated expenses like Food or Fare group automatically.
          </Text>
          <Text style={[styles.guideItem, { color: theme.textSec }]}>
            <Text style={{ color: theme.text, fontFamily: FONTS.bodyBold }}>3. Fix Any Mistake Anytime: </Text>
            Tap any entry to switch mistaken banks/wallets and auto-rebalance, or tap Sync ₱ inside a wallet.
          </Text>
          <Text style={[styles.guideItem, { color: theme.textSec }]}>
            <Text style={{ color: theme.text, fontFamily: FONTS.bodyBold }}>4. Make It Yours: </Text>
            Open More to switch Material You themes, reorder Home sections, rank wallets, and manage bill due-date notifications.
          </Text>
        </View>
      </BottomSheet>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  groupBox: { borderRadius: 18, padding: 13, gap: 9 },
  groupLabel: { fontFamily: FONTS.headingExtra, fontSize: 10.5, letterSpacing: 0.6 },
  helperText: { fontFamily: FONTS.bodyMedium, fontSize: 12, lineHeight: 17 },
  formulaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  formulaDivider: { borderTopWidth: 1, paddingTop: 9, marginTop: 2 },
  formulaLabel: { fontFamily: FONTS.bodyMedium, fontSize: 13 },
  formulaVal: { fontFamily: FONTS.bodyBold, fontSize: 13, fontVariant: ['tabular-nums'] },
  formulaBold: { fontFamily: FONTS.headingExtra, fontSize: 14, fontVariant: ['tabular-nums'] },
  highlightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
  },

  twoCol: { flexDirection: 'row', gap: 9, alignItems: 'center' },
  actionTileBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 16,
  },
  actionTileText: { fontFamily: FONTS.heading, fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.bodySemi,
    fontSize: 13.5,
  },
  fieldLbl: { fontFamily: FONTS.bodyBold, fontSize: 11.5, marginBottom: 5 },
  syncBtn: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 13 },

  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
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
  colorBall: { width: 14, height: 14, borderRadius: 7 },

  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 15,
    borderWidth: 1.5,
  },
  radioLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  radioTitle: { fontFamily: FONTS.heading, fontSize: 13 },
  radioVal: { fontFamily: FONTS.headingExtra, fontSize: 13, fontVariant: ['tabular-nums'] },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
  },
  switchTitle: { fontFamily: FONTS.bodyBold, fontSize: 12.5 },
  switchSub: { fontFamily: FONTS.bodyMedium, fontSize: 11, marginTop: 1 },

  segBar: { flexDirection: 'row', padding: 4, borderRadius: 13, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segBtnText: { fontFamily: FONTS.heading, fontSize: 11.5 },
  typeCycleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rankActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rankBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNum: { fontFamily: FONTS.headingExtra, fontSize: 12, width: 22 },

  primaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallPrimaryBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontFamily: FONTS.headingExtra, fontSize: 13 },
  ghostBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 99,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: { fontFamily: FONTS.heading, fontSize: 13 },
  dangerBtn: {
    flex: 0.85,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: { fontFamily: FONTS.headingExtra, fontSize: 13 },
  textDangerBtn: { alignItems: 'center', paddingVertical: 8 },
  guideItem: { fontFamily: FONTS.bodyMedium, fontSize: 12.5, lineHeight: 18 },
});
