import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Account,
  BannerNotice,
  DueBill,
  ExpenseItem,
  Reimbursement,
  Stash,
  TabId,
  Transaction,
  TransactionType,
  UiPreferences,
} from '../types/models';
import {
  AppTheme,
  buildTheme,
  DynamicNativePalette,
  fetchNativeDynamicPalette,
} from '../theme/theme';
import {
  clearSampleDataDb,
  DEFAULT_PREFERENCES,
  deleteDueBillDb,
  deleteStashDb,
  deleteTransactionDb,
  findOrCreateExpenseItemDb,
  insertTransactionDb,
  loadDemoDataDb,
  loadFullSnapshot,
  saveAccountsOrderDb,
  savePreferencesDb,
  updateExpenseItemDb,
  updateTransactionDb,
  upsertAccountDb,
  upsertDueBillDb,
  upsertReimbursementDb,
  upsertStashDb,
} from '../services/database';
import {
  sendClosestDueNotificationNow,
  syncBillReminders,
} from '../services/notifications';
import { formatPhp, makeId } from '../utils/format';

export type ActiveModal =
  | { kind: 'none' }
  | { kind: 'money_breakdown' }
  | { kind: 'all_wallets' }
  | { kind: 'wallet'; accountId: string }
  | { kind: 'edit_tx'; txId: string }
  | { kind: 'pay_bill'; billId: string }
  | { kind: 'add_bill' }
  | { kind: 'autopay_rules' }
  | { kind: 'abono' }
  | { kind: 'manage_stash'; stashId: string }
  | { kind: 'new_stash' }
  | { kind: 'icon_creator'; target: 'bank' | 'expense' }
  | { kind: 'home_layout' }
  | { kind: 'wallet_rank' }
  | { kind: 'payday_cycle' }
  | { kind: 'overall_budget' }
  | { kind: 'category_budget'; expenseId: string }
  | { kind: 'backup' }
  | { kind: 'set_pin' }
  | { kind: 'guide' };

export interface LogPreselect {
  mode: TransactionType;
  accountId?: string;
}

interface BadyetContextValue {
  ready: boolean;
  isLocked: boolean;
  unlockApp: () => void;
  lockAppNow: () => void;

  theme: AppTheme;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  openLogWith: (preselect: LogPreselect) => void;
  logPreselect: LogPreselect;

  accounts: Account[];
  expenseItems: ExpenseItem[];
  transactions: Transaction[];
  stashes: Stash[];
  dueBills: DueBill[];
  reimbursements: Reimbursement[];
  preferences: UiPreferences;

  modal: ActiveModal;
  openModal: (m: ActiveModal) => void;
  closeModal: () => void;

  banner: BannerNotice | null;
  dismissBanner: () => void;
  showBanner: (
    message: string,
    tone?: BannerNotice['tone'],
    undoAction?: () => Promise<void> | void
  ) => void;

  totals: {
    liquidTotal: number;
    stashedTotal: number;
    spendable: number;
    owed: number;
    upcomingBillsTotal: number;
    trulyFree: number;
    spent: number;
    pendingAbono: number;
    netWorth: number;
  };

  // Actions
  reloadAll: () => Promise<void>;
  updatePreferences: (patch: Partial<UiPreferences>) => Promise<void>;
  addAccount: (acc: Omit<Account, 'id' | 'sortOrder' | 'isArchived'>) => Promise<void>;
  reorderAccounts: (next: Account[]) => Promise<void>;
  syncWalletActualBalance: (accountId: string, actualCentavos: number) => Promise<void>;
  createCategory: (params: {
    name: string;
    iconKind: 'lucide' | 'letter';
    iconVal: string;
    colorHex: string;
    budgetCapCentavos?: number;
  }) => Promise<{ created: boolean; item: ExpenseItem }>;
  updateCategoryCap: (expenseId: string, capCentavos: number) => Promise<void>;

  createEntry: (params: {
    type: TransactionType;
    amountCentavos: number;
    feeCentavos?: number;
    accountId: string;
    toAccountId?: string | null;
    expenseName?: string;
    note: string;
    tags: string[];
    occurredAt: string;
    splitAbono?: { fromPerson: string; amountCentavos: number } | null;
  }) => Promise<void>;

  editTransaction: (oldTx: Transaction, updated: Transaction) => Promise<void>;
  removeTransaction: (tx: Transaction) => Promise<void>;

  payBill: (params: {
    billId: string;
    walletId: string;
    amountCentavos: number;
    askEachTime: boolean;
  }) => Promise<void>;
  addBill: (params: {
    title: string;
    amountCentavos: number;
    dueDateIso: string;
    preferredAccountId: string;
    isCardPayment?: boolean;
  }) => Promise<void>;
  toggleBillAskEachTime: (billId: string) => Promise<void>;
  removeBill: (billId: string) => Promise<void>;

  settleReimbursement: (reimbId: string, intoAccountId: string) => Promise<void>;
  adjustStash: (stashId: string, deltaCentavos: number) => Promise<void>;
  createStash: (params: {
    name: string;
    accountId: string;
    targetCentavos: number;
    colorHex: string;
  }) => Promise<void>;
  removeStash: (stashId: string) => Promise<void>;
  clearSampleData: () => Promise<void>;
  loadDemoData: () => Promise<void>;
  testNotificationNow: () => Promise<void>;
}

const BadyetContext = createContext<BadyetContextValue | null>(null);

export const BadyetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [logPreselect, setLogPreselect] = useState<LogPreselect>({ mode: 'expense' });
  const [modal, setModal] = useState<ActiveModal>({ kind: 'none' });

  const [nativeDynamic, setNativeDynamic] = useState<DynamicNativePalette>({ supported: false });
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stashes, setStashes] = useState<Stash[]>([]);
  const [dueBills, setDueBills] = useState<DueBill[]>([]);
  const [reimbursements, setReimbursements] = useState<Reimbursement[]>([]);
  const [preferences, setPreferences] = useState<UiPreferences>(DEFAULT_PREFERENCES);

  const [banner, setBanner] = useState<BannerNotice | null>(null);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showBanner = useCallback(
    (
      message: string,
      tone: BannerNotice['tone'] = 'success',
      undoAction?: () => Promise<void> | void
    ) => {
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
      setBanner({ id: Date.now(), message, tone, undoAction });
      bannerTimer.current = setTimeout(() => {
        setBanner(null);
      }, undoAction ? 4800 : 2600);
    },
    []
  );

  const dismissBanner = useCallback(() => {
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    setBanner(null);
  }, []);

  const reloadAll = useCallback(async () => {
    const snap = await loadFullSnapshot();
    setAccounts(snap.accounts);
    setExpenseItems(snap.expenseItems);
    setTransactions(snap.transactions);
    setStashes(snap.stashes);
    setDueBills(snap.dueBills);
    setReimbursements(snap.reimbursements);
    setPreferences(snap.preferences);
    return;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [dyn, snap] = await Promise.all([fetchNativeDynamicPalette(), loadFullSnapshot()]);
      if (!mounted) return;
      setNativeDynamic(dyn);
      setAccounts(snap.accounts);
      setExpenseItems(snap.expenseItems);
      setTransactions(snap.transactions);
      setStashes(snap.stashes);
      setDueBills(snap.dueBills);
      setReimbursements(snap.reimbursements);

      const initialPrefs = snap.preferences.maskOnLaunch
        ? { ...snap.preferences, hideBalances: true }
        : snap.preferences;
      setPreferences(initialPrefs);

      if (snap.preferences.appLockEnabled) {
        setIsLocked(true);
      }
      if (!snap.preferences.hasSeenGuide) {
        setModal({ kind: 'guide' });
      }
      setReady(true);

      // Sync real Android due-date notifications in background
      syncBillReminders(snap.dueBills, {
        notificationsEnabled: snap.preferences.notificationsEnabled,
        dailyReminderEnabled: snap.preferences.dailyReminderEnabled,
      }).catch(() => {});
    })();

    // Re-read Material You wallpaper palette whenever user returns to app
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        fetchNativeDynamicPalette().then((dyn) => {
          if (mounted) setNativeDynamic(dyn);
        });
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const theme = useMemo(
    () =>
      buildTheme({
        wallpaperId: preferences.wallpaperId,
        themeMode: preferences.themeMode,
        systemScheme,
        surfaceDepth: preferences.surfaceDepth,
        cornerStyle: preferences.cornerStyle,
        nativeDynamic,
      }),
    [
      preferences.wallpaperId,
      preferences.themeMode,
      preferences.surfaceDepth,
      preferences.cornerStyle,
      systemScheme,
      nativeDynamic,
    ]
  );

  const totals = useMemo(() => {
    const liquidTotal = accounts
      .filter((a) => a.kind !== 'credit_card')
      .reduce((s, a) => s + a.balanceCentavos, 0);
    const stashedTotal = stashes.reduce((s, st) => s + st.savedCentavos, 0);
    const spendable = Math.max(0, liquidTotal - stashedTotal);
    const owed = accounts
      .filter((a) => a.kind === 'credit_card')
      .reduce((s, a) => s + a.balanceCentavos, 0);
    const upcomingBillsTotal = dueBills
      .filter((b) => !b.isPaid)
      .reduce((s, b) => s + b.amountCentavos, 0);
    const trulyFree = Math.max(0, spendable - upcomingBillsTotal);
    const spent =
      transactions
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + t.amountCentavos, 0) +
      transactions
        .filter((t) => t.type === 'transfer' && t.feeCentavos > 0)
        .reduce((s, t) => s + t.feeCentavos, 0);
    const pendingAbono = reimbursements
      .filter((r) => !r.isSettled)
      .reduce((s, r) => s + r.amountCentavos, 0);
    const netWorth = liquidTotal - owed + pendingAbono;
    return {
      liquidTotal,
      stashedTotal,
      spendable,
      owed,
      upcomingBillsTotal,
      trulyFree,
      spent,
      pendingAbono,
      netWorth,
    };
  }, [accounts, stashes, dueBills, transactions, reimbursements]);

  const updatePreferences = useCallback(
    async (patch: Partial<UiPreferences>) => {
      const next = { ...preferences, ...patch };
      setPreferences(next);
      await savePreferencesDb(next);
      if (
        patch.notificationsEnabled !== undefined ||
        patch.dailyReminderEnabled !== undefined
      ) {
        await syncBillReminders(dueBills, {
          notificationsEnabled: next.notificationsEnabled,
          dailyReminderEnabled: next.dailyReminderEnabled,
        });
      }
    },
    [preferences, dueBills]
  );

  const openLogWith = useCallback((pre: LogPreselect) => {
    setLogPreselect(pre);
    setActiveTab('log');
  }, []);

  const addAccount = useCallback(
    async (acc: Omit<Account, 'id' | 'sortOrder' | 'isArchived'>) => {
      const created: Account = {
        ...acc,
        id: makeId('acc'),
        sortOrder: accounts.length,
        isArchived: false,
      };
      await upsertAccountDb(created);
      await reloadAll();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showBanner(`Added ${created.name} wallet`, 'success');
    },
    [accounts.length, reloadAll, showBanner]
  );

  const reorderAccounts = useCallback(
    async (next: Account[]) => {
      setAccounts(next);
      await saveAccountsOrderDb(next);
      Haptics.selectionAsync().catch(() => {});
    },
    []
  );

  const syncWalletActualBalance = useCallback(
    async (accountId: string, actualCentavos: number) => {
      const acc = accounts.find((a) => a.id === accountId);
      if (!acc) return;
      const diff = actualCentavos - acc.balanceCentavos;
      if (diff === 0) return;
      const now = new Date().toISOString();
      const tx: Transaction = {
        id: makeId('tx'),
        type: 'adjustment',
        amountCentavos: diff,
        feeCentavos: 0,
        accountId,
        toAccountId: null,
        expenseItemId: null,
        note: 'Synced to actual bank balance',
        tags: ['#sync'],
        occurredAt: now,
        createdAt: now,
      };
      await insertTransactionDb(tx);
      await reloadAll();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showBanner(`${acc.name} synced to ${formatPhp(actualCentavos)}`, 'success', async () => {
        await deleteTransactionDb(tx);
        await reloadAll();
      });
    },
    [accounts, reloadAll, showBanner]
  );

  const createCategory = useCallback(
    async (params: {
      name: string;
      iconKind: 'lucide' | 'letter';
      iconVal: string;
      colorHex: string;
      budgetCapCentavos?: number;
    }) => {
      const res = await findOrCreateExpenseItemDb(params);
      await reloadAll();
      if (res.created) {
        showBanner(`Created "${res.item.name}" category`, 'success');
      } else {
        showBanner(`"${res.item.name}" already exists — reusing it`, 'info');
      }
      return res;
    },
    [reloadAll, showBanner]
  );

  const updateCategoryCap = useCallback(
    async (expenseId: string, capCentavos: number) => {
      const target = expenseItems.find((e) => e.id === expenseId);
      if (!target) return;
      await updateExpenseItemDb({ ...target, budgetCapCentavos: capCentavos });
      await reloadAll();
      showBanner(`${target.name} cap set to ${formatPhp(capCentavos)}`, 'success');
    },
    [expenseItems, reloadAll, showBanner]
  );

  const createEntry = useCallback(
    async (params: {
      type: TransactionType;
      amountCentavos: number;
      feeCentavos?: number;
      accountId: string;
      toAccountId?: string | null;
      expenseName?: string;
      note: string;
      tags: string[];
      occurredAt: string;
      splitAbono?: { fromPerson: string; amountCentavos: number } | null;
    }) => {
      let expenseItemId: string | null = null;
      const tags = [...params.tags];

      if (params.type === 'expense') {
        const expName = (params.expenseName || 'General').trim();
        const found = await findOrCreateExpenseItemDb({
          name: expName,
          iconKind: 'letter',
          iconVal: expName.slice(0, 2).toUpperCase(),
          colorHex: theme.primary,
        });
        expenseItemId = found.item.id;
      } else if (params.type === 'transfer' && (params.feeCentavos || 0) > 0) {
        const feeItem = await findOrCreateExpenseItemDb({
          name: 'Bank Fee',
          iconKind: 'lucide',
          iconVal: 'wallet',
          colorHex: '#64748B',
        });
        expenseItemId = feeItem.item.id;
      }

      const txId = makeId('tx');
      if (params.splitAbono && params.splitAbono.amountCentavos > 0) {
        if (!tags.includes('#abono')) tags.push('#abono');
        await upsertReimbursementDb({
          id: makeId('reimb'),
          title: params.note || params.expenseName || 'Split Expense',
          fromPerson: params.splitAbono.fromPerson || 'Friend',
          amountCentavos: params.splitAbono.amountCentavos,
          originalTxId: txId,
          isSettled: false,
          createdAt: params.occurredAt,
        });
      }

      const tx: Transaction = {
        id: txId,
        type: params.type,
        amountCentavos: params.amountCentavos,
        feeCentavos: params.feeCentavos || 0,
        accountId: params.accountId,
        toAccountId: params.toAccountId || null,
        expenseItemId,
        note: params.note,
        tags,
        occurredAt: params.occurredAt,
        createdAt: new Date().toISOString(),
      };

      await insertTransactionDb(tx);
      await reloadAll();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showBanner(`Saved ${formatPhp(params.amountCentavos)}`, 'success', async () => {
        await deleteTransactionDb(tx);
        await reloadAll();
      });
    },
    [reloadAll, showBanner, theme.primary]
  );

  const editTransaction = useCallback(
    async (oldTx: Transaction, updated: Transaction) => {
      await updateTransactionDb(oldTx, updated);
      await reloadAll();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const oldAcc = accounts.find((a) => a.id === oldTx.accountId)?.name;
      const newAcc = accounts.find((a) => a.id === updated.accountId)?.name;
      showBanner(
        oldAcc && newAcc && oldAcc !== newAcc
          ? `Moved ${oldAcc} → ${newAcc} & rebalanced`
          : 'Entry updated & balances synced',
        'success'
      );
    },
    [accounts, reloadAll, showBanner]
  );

  const removeTransaction = useCallback(
    async (tx: Transaction) => {
      await deleteTransactionDb(tx);
      await reloadAll();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      showBanner('Entry deleted & balance restored', 'warning', async () => {
        await insertTransactionDb(tx);
        await reloadAll();
      });
    },
    [reloadAll, showBanner]
  );

  const payBill = useCallback(
    async (params: {
      billId: string;
      walletId: string;
      amountCentavos: number;
      askEachTime: boolean;
    }) => {
      const bill = dueBills.find((b) => b.id === params.billId);
      if (!bill) return;
      const acc = accounts.find((a) => a.id === params.walletId);
      const card = accounts.find((a) => a.kind === 'credit_card');
      const now = new Date().toISOString();

      const tx: Transaction = {
        id: makeId('tx'),
        type: bill.isCardPayment && card ? 'paycard' : 'expense',
        amountCentavos: params.amountCentavos,
        feeCentavos: 0,
        accountId: params.walletId,
        toAccountId: bill.isCardPayment && card ? card.id : null,
        expenseItemId: bill.isCardPayment ? null : bill.expenseItemId || 'bills',
        note: bill.title,
        tags: ['#bills'],
        occurredAt: now,
        createdAt: now,
      };

      const updatedBill: DueBill = {
        ...bill,
        preferredAccountId: params.walletId,
        askEachTime: params.askEachTime,
        isPaid: true,
      };

      await insertTransactionDb(tx);
      await upsertDueBillDb(updatedBill);
      await reloadAll();

      const nextBills = dueBills.map((b) => (b.id === updatedBill.id ? updatedBill : b));
      syncBillReminders(nextBills, {
        notificationsEnabled: preferences.notificationsEnabled,
        dailyReminderEnabled: preferences.dailyReminderEnabled,
      }).catch(() => {});

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showBanner(
        `Paid ${bill.title} from ${acc?.name || 'wallet'}`,
        'success',
        async () => {
          await deleteTransactionDb(tx);
          await upsertDueBillDb({ ...updatedBill, isPaid: false });
          await reloadAll();
        }
      );
    },
    [accounts, dueBills, preferences, reloadAll, showBanner]
  );

  const addBill = useCallback(
    async (params: {
      title: string;
      amountCentavos: number;
      dueDateIso: string;
      preferredAccountId: string;
      isCardPayment?: boolean;
    }) => {
      const created: DueBill = {
        id: makeId('bill'),
        title: params.title.trim() || 'Upcoming Bill',
        amountCentavos: params.amountCentavos,
        dueDateIso: params.dueDateIso,
        expenseItemId: params.isCardPayment ? null : 'bills',
        isCardPayment: !!params.isCardPayment,
        preferredAccountId: params.preferredAccountId,
        askEachTime: true,
        isPaid: false,
      };
      await upsertDueBillDb(created);
      await reloadAll();
      await syncBillReminders([...dueBills, created], {
        notificationsEnabled: preferences.notificationsEnabled,
        dailyReminderEnabled: preferences.dailyReminderEnabled,
      });
      showBanner(`Bill reminder set for ${created.title}`, 'success');
    },
    [dueBills, preferences, reloadAll, showBanner]
  );

  const toggleBillAskEachTime = useCallback(
    async (billId: string) => {
      const b = dueBills.find((x) => x.id === billId);
      if (!b) return;
      await upsertDueBillDb({ ...b, askEachTime: !b.askEachTime });
      await reloadAll();
    },
    [dueBills, reloadAll]
  );

  const removeBill = useCallback(
    async (billId: string) => {
      await deleteDueBillDb(billId);
      await reloadAll();
      showBanner('Bill removed', 'info');
    },
    [reloadAll, showBanner]
  );

  const settleReimbursement = useCallback(
    async (reimbId: string, intoAccountId: string) => {
      const r = reimbursements.find((x) => x.id === reimbId);
      const target = accounts.find((a) => a.id === intoAccountId);
      if (!r || !target) return;
      const now = new Date().toISOString();
      const tx: Transaction = {
        id: makeId('tx'),
        type: 'topup',
        amountCentavos: r.amountCentavos,
        feeCentavos: 0,
        accountId: intoAccountId,
        toAccountId: null,
        expenseItemId: null,
        note: `Abono from ${r.fromPerson}`,
        tags: ['#abono'],
        occurredAt: now,
        createdAt: now,
      };
      await upsertReimbursementDb({ ...r, isSettled: true });
      await insertTransactionDb(tx);
      await reloadAll();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showBanner(`Collected ${formatPhp(r.amountCentavos)} into ${target.name}`, 'success');
    },
    [accounts, reimbursements, reloadAll, showBanner]
  );

  const adjustStash = useCallback(
    async (stashId: string, deltaCentavos: number) => {
      const st = stashes.find((s) => s.id === stashId);
      if (!st) return;
      const nextSaved = Math.max(0, st.savedCentavos + deltaCentavos);
      await upsertStashDb({ ...st, savedCentavos: nextSaved });
      await reloadAll();
      Haptics.selectionAsync().catch(() => {});
      showBanner(
        deltaCentavos >= 0
          ? `Protected +${formatPhp(deltaCentavos)} in ${st.name}`
          : `Returned ${formatPhp(Math.abs(deltaCentavos))} to Spendable`,
        'success'
      );
    },
    [stashes, reloadAll, showBanner]
  );

  const createStash = useCallback(
    async (params: {
      name: string;
      accountId: string;
      targetCentavos: number;
      colorHex: string;
    }) => {
      const st: Stash = {
        id: makeId('stash'),
        name: params.name.trim() || 'Savings Goal',
        accountId: params.accountId,
        savedCentavos: 0,
        targetCentavos: params.targetCentavos,
        iconKind: 'lucide',
        iconVal: 'piggy',
        colorHex: params.colorHex,
      };
      await upsertStashDb(st);
      await reloadAll();
      showBanner(`Created "${st.name}" stash`, 'success');
    },
    [reloadAll, showBanner]
  );

  const removeStash = useCallback(
    async (stashId: string) => {
      await deleteStashDb(stashId);
      await reloadAll();
      showBanner('Stash removed', 'info');
    },
    [reloadAll, showBanner]
  );

  const clearSampleData = useCallback(async () => {
    await clearSampleDataDb();
    await reloadAll();
    showBanner('Reset to clean slate — all wallets set to ₱0', 'info');
  }, [reloadAll, showBanner]);

  const loadDemoData = useCallback(async () => {
    await loadDemoDataDb();
    await reloadAll();
    showBanner('Loaded sample preview data', 'info');
  }, [reloadAll, showBanner]);

  const testNotificationNow = useCallback(async () => {
    const ok = await sendClosestDueNotificationNow(dueBills);
    if (ok) {
      showBanner('Closest due-date alert scheduled (2s)', 'info');
    } else {
      showBanner('Enable notifications in Android settings first', 'warning');
    }
  }, [dueBills, showBanner]);

  const value: BadyetContextValue = {
    ready,
    isLocked,
    unlockApp: () => setIsLocked(false),
    lockAppNow: () => setIsLocked(true),
    theme,
    activeTab,
    setActiveTab,
    openLogWith,
    logPreselect,
    accounts,
    expenseItems,
    transactions,
    stashes,
    dueBills,
    reimbursements,
    preferences,
    modal,
    openModal: (m) => setModal(m),
    closeModal: () => setModal({ kind: 'none' }),
    banner,
    dismissBanner,
    showBanner,
    totals,
    reloadAll,
    updatePreferences,
    addAccount,
    reorderAccounts,
    syncWalletActualBalance,
    createCategory,
    updateCategoryCap,
    createEntry,
    editTransaction,
    removeTransaction,
    payBill,
    addBill,
    toggleBillAskEachTime,
    removeBill,
    settleReimbursement,
    adjustStash,
    createStash,
    removeStash,
    clearSampleData,
    loadDemoData,
    testNotificationNow,
  };

  return <BadyetContext.Provider value={value}>{children}</BadyetContext.Provider>;
};

export function useBadyet(): BadyetContextValue {
  const ctx = useContext(BadyetContext);
  if (!ctx) throw new Error('useBadyet must be used within BadyetProvider');
  return ctx;
}
