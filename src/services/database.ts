import * as SQLite from 'expo-sqlite';
import {
  Account,
  BackupPayload,
  DueBill,
  ExpenseItem,
  HomeSectionConfig,
  Reimbursement,
  Stash,
  Transaction,
  UiPreferences,
} from '../types/models';
import { makeId, normalizeName } from '../utils/format';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  { id: 'pace', label: 'Cutoff Budget Pace', visible: true },
  { id: 'wallets', label: 'Your Wallets Grid', visible: true },
  { id: 'bills', label: 'Upcoming Bills', visible: true },
  { id: 'abono', label: 'To Collect (Abono)', visible: true },
  { id: 'stashes', label: 'Savings Stashes', visible: true },
  { id: 'recent', label: 'Recent Activity', visible: true },
];

export const DEFAULT_PREFERENCES: UiPreferences = {
  wallpaperId: 'system',
  themeMode: 'system',
  surfaceDepth: 'sleek',
  cornerStyle: 'rounded',
  walletCardStyle: 'clean',
  walletLayout: 'grid',
  showCentavos: true,
  hideBalances: false,
  maskOnLaunch: false,
  appLockEnabled: false,
  heroMetric: 'spendable',
  cutoffMode: 'kinsenas',
  customCutoffDay: 25,
  overallBudgetCentavos: 1500000,
  categoryRankMode: 'frequent',
  notificationsEnabled: true,
  dailyReminderEnabled: false,
  hasSeenGuide: false,
  homeSections: DEFAULT_HOME_SECTIONS,
};

function offsetIsoDays(daysOffset: number, hour = 12, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function offsetDateOnly(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('badyet.db');
      await initSchema(db);
      return db;
    })();
  }
  return dbPromise;
}

async function initSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      balance_centavos INTEGER NOT NULL DEFAULT 0,
      credit_limit_centavos INTEGER NOT NULL DEFAULT 0,
      icon_kind TEXT NOT NULL DEFAULT 'preset',
      icon_val TEXT NOT NULL DEFAULT 'wallet',
      color_hex TEXT NOT NULL DEFAULT '#0F47B8',
      last4 TEXT NOT NULL DEFAULT '0000',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS expense_items (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      normalized_name TEXT NOT NULL UNIQUE,
      icon_kind TEXT NOT NULL DEFAULT 'lucide',
      icon_val TEXT NOT NULL DEFAULT 'bag',
      color_hex TEXT NOT NULL DEFAULT '#0F47B8',
      usage_count INTEGER NOT NULL DEFAULT 0,
      budget_cap_centavos INTEGER NOT NULL DEFAULT 150000,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      amount_centavos INTEGER NOT NULL,
      fee_centavos INTEGER NOT NULL DEFAULT 0,
      account_id TEXT NOT NULL,
      to_account_id TEXT,
      expense_item_id TEXT,
      note TEXT NOT NULL DEFAULT '',
      tags_json TEXT NOT NULL DEFAULT '[]',
      occurred_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stashes (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      account_id TEXT NOT NULL,
      saved_centavos INTEGER NOT NULL DEFAULT 0,
      target_centavos INTEGER NOT NULL DEFAULT 1000000,
      icon_kind TEXT NOT NULL DEFAULT 'lucide',
      icon_val TEXT NOT NULL DEFAULT 'piggy',
      color_hex TEXT NOT NULL DEFAULT '#10B981'
    );

    CREATE TABLE IF NOT EXISTS due_bills (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      amount_centavos INTEGER NOT NULL,
      due_date_iso TEXT NOT NULL,
      expense_item_id TEXT,
      is_card_payment INTEGER NOT NULL DEFAULT 0,
      preferred_account_id TEXT NOT NULL,
      ask_each_time INTEGER NOT NULL DEFAULT 1,
      is_paid INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS reimbursements (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      from_person TEXT NOT NULL,
      amount_centavos INTEGER NOT NULL,
      original_tx_id TEXT,
      is_settled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  const seeded = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM kv_store WHERE key = 'seeded_v1'"
  );
  if (!seeded) {
    await seedStarterPack(db);
  }
}

async function seedStarterPack(db: SQLite.SQLiteDatabase): Promise<void> {
  const starterAccounts: Account[] = [
    {
      id: 'maribank',
      name: 'MariBank',
      kind: 'digital_bank',
      balanceCentavos: 1845075,
      creditLimitCentavos: 0,
      iconKind: 'preset',
      iconVal: 'maribank',
      colorHex: '#EA580C',
      last4: '4821',
      sortOrder: 0,
      isArchived: false,
    },
    {
      id: 'gcash',
      name: 'GCash',
      kind: 'ewallet',
      balanceCentavos: 428050,
      creditLimitCentavos: 0,
      iconKind: 'preset',
      iconVal: 'gcash',
      colorHex: '#007DFE',
      last4: '9174',
      sortOrder: 1,
      isArchived: false,
    },
    {
      id: 'cash',
      name: 'Cash on Hand',
      kind: 'cash',
      balanceCentavos: 165000,
      creditLimitCentavos: 0,
      iconKind: 'preset',
      iconVal: 'cash',
      colorHex: '#10B981',
      last4: 'Pocket',
      sortOrder: 2,
      isArchived: false,
    },
    {
      id: 'atome',
      name: 'Atome Card',
      kind: 'credit_card',
      balanceCentavos: 215000,
      creditLimitCentavos: 1500000,
      iconKind: 'preset',
      iconVal: 'atome',
      colorHex: '#111827',
      last4: 'BNPL',
      sortOrder: 3,
      isArchived: false,
    },
  ];

  const starterExpenses: ExpenseItem[] = [
    {
      id: 'food',
      name: 'Food',
      normalizedName: 'food',
      iconKind: 'lucide',
      iconVal: 'food',
      colorHex: '#EA580C',
      usageCount: 15,
      budgetCapCentavos: 350000,
      sortOrder: 0,
    },
    {
      id: 'fare',
      name: 'Fare',
      normalizedName: 'fare',
      iconKind: 'lucide',
      iconVal: 'bus',
      colorHex: '#0284C7',
      usageCount: 12,
      budgetCapCentavos: 120000,
      sortOrder: 1,
    },
    {
      id: 'coffee',
      name: 'Coffee',
      normalizedName: 'coffee',
      iconKind: 'lucide',
      iconVal: 'coffee',
      colorHex: '#92400E',
      usageCount: 7,
      budgetCapCentavos: 80000,
      sortOrder: 2,
    },
    {
      id: 'groceries',
      name: 'Groceries',
      normalizedName: 'groceries',
      iconKind: 'lucide',
      iconVal: 'bag',
      colorHex: '#DB2777',
      usageCount: 4,
      budgetCapCentavos: 250000,
      sortOrder: 3,
    },
    {
      id: 'bills',
      name: 'Bills',
      normalizedName: 'bills',
      iconKind: 'lucide',
      iconVal: 'bolt',
      colorHex: '#F59E0B',
      usageCount: 4,
      budgetCapCentavos: 300000,
      sortOrder: 4,
    },
    {
      id: 'rent',
      name: 'Rent',
      normalizedName: 'rent',
      iconKind: 'lucide',
      iconVal: 'home',
      colorHex: '#7C3AED',
      usageCount: 3,
      budgetCapCentavos: 700000,
      sortOrder: 5,
    },
    {
      id: 'bank_fee',
      name: 'Bank Fee',
      normalizedName: 'bank fee',
      iconKind: 'lucide',
      iconVal: 'wallet',
      colorHex: '#64748B',
      usageCount: 2,
      budgetCapCentavos: 20000,
      sortOrder: 6,
    },
  ];

  const starterTxs: Transaction[] = [
    {
      id: 'tx_seed_1',
      type: 'expense',
      amountCentavos: 18500,
      feeCentavos: 0,
      accountId: 'gcash',
      toAccountId: null,
      expenseItemId: 'food',
      note: 'Jollibee Lunch',
      tags: ['#work'],
      occurredAt: offsetIsoDays(0, 12, 15),
      createdAt: offsetIsoDays(0, 12, 15),
    },
    {
      id: 'tx_seed_2',
      type: 'expense',
      amountCentavos: 4500,
      feeCentavos: 0,
      accountId: 'cash',
      toAccountId: null,
      expenseItemId: 'fare',
      note: 'Jeep + Trike',
      tags: ['#commute'],
      occurredAt: offsetIsoDays(0, 8, 30),
      createdAt: offsetIsoDays(0, 8, 30),
    },
    {
      id: 'tx_seed_3',
      type: 'transfer',
      amountCentavos: 200000,
      feeCentavos: 1500,
      accountId: 'maribank',
      toAccountId: 'gcash',
      expenseItemId: 'bank_fee',
      note: 'InstaPay cash-in',
      tags: [],
      occurredAt: offsetIsoDays(-1, 18, 10),
      createdAt: offsetIsoDays(-1, 18, 10),
    },
    {
      id: 'tx_seed_4',
      type: 'expense',
      amountCentavos: 14500,
      feeCentavos: 0,
      accountId: 'gcash',
      toAccountId: null,
      expenseItemId: 'coffee',
      note: 'Iced Spanish Latte',
      tags: ['#treat'],
      occurredAt: offsetIsoDays(-1, 15, 5),
      createdAt: offsetIsoDays(-1, 15, 5),
    },
    {
      id: 'tx_seed_5',
      type: 'expense',
      amountCentavos: 120000,
      feeCentavos: 0,
      accountId: 'atome',
      toAccountId: null,
      expenseItemId: 'food',
      note: 'Samgyup Dinner Split',
      tags: ['#abono'],
      occurredAt: offsetIsoDays(-2, 19, 30),
      createdAt: offsetIsoDays(-2, 19, 30),
    },
    {
      id: 'tx_seed_6',
      type: 'expense',
      amountCentavos: 95000,
      feeCentavos: 0,
      accountId: 'atome',
      toAccountId: null,
      expenseItemId: 'groceries',
      note: 'Supermarket Run',
      tags: ['#home'],
      occurredAt: offsetIsoDays(-3, 17, 0),
      createdAt: offsetIsoDays(-3, 17, 0),
    },
    {
      id: 'tx_seed_7',
      type: 'expense',
      amountCentavos: 650000,
      feeCentavos: 0,
      accountId: 'maribank',
      toAccountId: null,
      expenseItemId: 'rent',
      note: 'Monthly Apartment',
      tags: ['#home'],
      occurredAt: offsetIsoDays(-4, 9, 0),
      createdAt: offsetIsoDays(-4, 9, 0),
    },
    {
      id: 'tx_seed_8',
      type: 'topup',
      amountCentavos: 1800000,
      feeCentavos: 0,
      accountId: 'maribank',
      toAccountId: null,
      expenseItemId: null,
      note: 'Sweldo Deposit',
      tags: ['#sweldo'],
      occurredAt: offsetIsoDays(-4, 8, 30),
      createdAt: offsetIsoDays(-4, 8, 30),
    },
  ];

  const starterStashes: Stash[] = [
    {
      id: 'stash_em',
      name: 'Emergency Fund',
      accountId: 'maribank',
      savedCentavos: 1200000,
      targetCentavos: 2500000,
      iconKind: 'lucide',
      iconVal: 'piggy',
      colorHex: '#10B981',
    },
    {
      id: 'stash_travel',
      name: 'Travel Goal',
      accountId: 'maribank',
      savedCentavos: 450000,
      targetCentavos: 1500000,
      iconKind: 'lucide',
      iconVal: 'heart',
      colorHex: '#3B82F6',
    },
  ];

  const starterBills: DueBill[] = [
    {
      id: 'bill_meralco',
      title: 'Meralco Electric',
      amountCentavos: 185000,
      dueDateIso: offsetDateOnly(3),
      expenseItemId: 'bills',
      isCardPayment: false,
      preferredAccountId: 'gcash',
      askEachTime: true,
      isPaid: false,
    },
    {
      id: 'bill_atome',
      title: 'Atome Statement',
      amountCentavos: 215000,
      dueDateIso: offsetDateOnly(7),
      expenseItemId: null,
      isCardPayment: true,
      preferredAccountId: 'maribank',
      askEachTime: true,
      isPaid: false,
    },
  ];

  const starterReimb: Reimbursement[] = [
    {
      id: 'reimb_1',
      title: 'Samgyup Dinner Split',
      fromPerson: 'Mark & Ana',
      amountCentavos: 80000,
      originalTxId: 'tx_seed_5',
      isSettled: false,
      createdAt: offsetIsoDays(-2, 19, 30),
    },
  ];

  await db.withTransactionAsync(async () => {
    for (const a of starterAccounts) {
      await db.runAsync(
        `INSERT OR REPLACE INTO accounts (id, name, kind, balance_centavos, credit_limit_centavos, icon_kind, icon_val, color_hex, last4, sort_order, is_archived)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.id,
          a.name,
          a.kind,
          a.balanceCentavos,
          a.creditLimitCentavos,
          a.iconKind,
          a.iconVal,
          a.colorHex,
          a.last4,
          a.sortOrder,
          a.isArchived ? 1 : 0,
        ]
      );
    }
    for (const e of starterExpenses) {
      await db.runAsync(
        `INSERT OR REPLACE INTO expense_items (id, name, normalized_name, icon_kind, icon_val, color_hex, usage_count, budget_cap_centavos, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          e.id,
          e.name,
          e.normalizedName,
          e.iconKind,
          e.iconVal,
          e.colorHex,
          e.usageCount,
          e.budgetCapCentavos,
          e.sortOrder,
        ]
      );
    }
    for (const tx of starterTxs) {
      await db.runAsync(
        `INSERT OR REPLACE INTO transactions (id, type, amount_centavos, fee_centavos, account_id, to_account_id, expense_item_id, note, tags_json, occurred_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tx.id,
          tx.type,
          tx.amountCentavos,
          tx.feeCentavos,
          tx.accountId,
          tx.toAccountId,
          tx.expenseItemId,
          tx.note,
          JSON.stringify(tx.tags),
          tx.occurredAt,
          tx.createdAt,
        ]
      );
    }
    for (const st of starterStashes) {
      await db.runAsync(
        `INSERT OR REPLACE INTO stashes (id, name, account_id, saved_centavos, target_centavos, icon_kind, icon_val, color_hex)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          st.id,
          st.name,
          st.accountId,
          st.savedCentavos,
          st.targetCentavos,
          st.iconKind,
          st.iconVal,
          st.colorHex,
        ]
      );
    }
    for (const b of starterBills) {
      await db.runAsync(
        `INSERT OR REPLACE INTO due_bills (id, title, amount_centavos, due_date_iso, expense_item_id, is_card_payment, preferred_account_id, ask_each_time, is_paid)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.id,
          b.title,
          b.amountCentavos,
          b.dueDateIso,
          b.expenseItemId,
          b.isCardPayment ? 1 : 0,
          b.preferredAccountId,
          b.askEachTime ? 1 : 0,
          b.isPaid ? 1 : 0,
        ]
      );
    }
    for (const r of starterReimb) {
      await db.runAsync(
        `INSERT OR REPLACE INTO reimbursements (id, title, from_person, amount_centavos, original_tx_id, is_settled, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          r.id,
          r.title,
          r.fromPerson,
          r.amountCentavos,
          r.originalTxId,
          r.isSettled ? 1 : 0,
          r.createdAt,
        ]
      );
    }
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_store (key, value) VALUES ('preferences', ?)",
      [JSON.stringify(DEFAULT_PREFERENCES)]
    );
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_store (key, value) VALUES ('seeded_v1', '1')"
    );
  });
}

export interface FullAppSnapshot {
  accounts: Account[];
  expenseItems: ExpenseItem[];
  transactions: Transaction[];
  stashes: Stash[];
  dueBills: DueBill[];
  reimbursements: Reimbursement[];
  preferences: UiPreferences;
}

export async function loadFullSnapshot(): Promise<FullAppSnapshot> {
  const db = await getDb();

  const accRows = await db.getAllAsync<any>(
    'SELECT * FROM accounts WHERE is_archived = 0 ORDER BY sort_order ASC, name ASC'
  );
  const expRows = await db.getAllAsync<any>(
    'SELECT * FROM expense_items ORDER BY sort_order ASC, usage_count DESC'
  );
  const txRows = await db.getAllAsync<any>(
    'SELECT * FROM transactions ORDER BY occurred_at DESC, created_at DESC'
  );
  const stashRows = await db.getAllAsync<any>('SELECT * FROM stashes');
  const billRows = await db.getAllAsync<any>('SELECT * FROM due_bills ORDER BY due_date_iso ASC');
  const reimbRows = await db.getAllAsync<any>(
    'SELECT * FROM reimbursements ORDER BY created_at DESC'
  );
  const prefRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM kv_store WHERE key = 'preferences'"
  );

  let parsedPrefs: UiPreferences = DEFAULT_PREFERENCES;
  if (prefRow?.value) {
    try {
      const p = JSON.parse(prefRow.value);
      parsedPrefs = {
        ...DEFAULT_PREFERENCES,
        ...p,
        homeSections:
          Array.isArray(p.homeSections) && p.homeSections.length === DEFAULT_HOME_SECTIONS.length
            ? p.homeSections
            : DEFAULT_HOME_SECTIONS,
      };
    } catch {
      parsedPrefs = DEFAULT_PREFERENCES;
    }
  }

  return {
    accounts: accRows.map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      balanceCentavos: r.balance_centavos,
      creditLimitCentavos: r.credit_limit_centavos,
      iconKind: r.icon_kind,
      iconVal: r.icon_val,
      colorHex: r.color_hex,
      last4: r.last4,
      sortOrder: r.sort_order,
      isArchived: !!r.is_archived,
    })),
    expenseItems: expRows.map((r) => ({
      id: r.id,
      name: r.name,
      normalizedName: r.normalized_name,
      iconKind: r.icon_kind,
      iconVal: r.icon_val,
      colorHex: r.color_hex,
      usageCount: r.usage_count,
      budgetCapCentavos: r.budget_cap_centavos,
      sortOrder: r.sort_order,
    })),
    transactions: txRows.map((r) => ({
      id: r.id,
      type: r.type,
      amountCentavos: r.amount_centavos,
      feeCentavos: r.fee_centavos,
      accountId: r.account_id,
      toAccountId: r.to_account_id,
      expenseItemId: r.expense_item_id,
      note: r.note,
      tags: safeParseTags(r.tags_json),
      occurredAt: r.occurred_at,
      createdAt: r.created_at,
    })),
    stashes: stashRows.map((r) => ({
      id: r.id,
      name: r.name,
      accountId: r.account_id,
      savedCentavos: r.saved_centavos,
      targetCentavos: r.target_centavos,
      iconKind: r.icon_kind,
      iconVal: r.icon_val,
      colorHex: r.color_hex,
    })),
    dueBills: billRows.map((r) => ({
      id: r.id,
      title: r.title,
      amountCentavos: r.amount_centavos,
      dueDateIso: r.due_date_iso,
      expenseItemId: r.expense_item_id,
      isCardPayment: !!r.is_card_payment,
      preferredAccountId: r.preferred_account_id,
      askEachTime: !!r.ask_each_time,
      isPaid: !!r.is_paid,
    })),
    reimbursements: reimbRows.map((r) => ({
      id: r.id,
      title: r.title,
      fromPerson: r.from_person,
      amountCentavos: r.amount_centavos,
      originalTxId: r.original_tx_id,
      isSettled: !!r.is_settled,
      createdAt: r.created_at,
    })),
    preferences: parsedPrefs,
  };
}

function safeParseTags(raw: string): string[] {
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch {
    return [];
  }
}

export async function savePreferencesDb(prefs: UiPreferences): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO kv_store (key, value) VALUES ('preferences', ?)",
    [JSON.stringify(prefs)]
  );
}

export async function upsertAccountDb(acc: Account): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO accounts (id, name, kind, balance_centavos, credit_limit_centavos, icon_kind, icon_val, color_hex, last4, sort_order, is_archived)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      acc.id,
      acc.name,
      acc.kind,
      acc.balanceCentavos,
      acc.creditLimitCentavos,
      acc.iconKind,
      acc.iconVal,
      acc.colorHex,
      acc.last4,
      acc.sortOrder,
      acc.isArchived ? 1 : 0,
    ]
  );
}

export async function saveAccountsOrderDb(accounts: Account[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < accounts.length; i++) {
      await db.runAsync('UPDATE accounts SET sort_order = ? WHERE id = ?', [i, accounts[i].id]);
    }
  });
}

export async function findOrCreateExpenseItemDb(params: {
  name: string;
  iconKind?: 'lucide' | 'letter' | 'preset';
  iconVal?: string;
  colorHex?: string;
  budgetCapCentavos?: number;
}): Promise<{ item: ExpenseItem; created: boolean }> {
  const db = await getDb();
  const trimmed = params.name.trim();
  const normalized = normalizeName(trimmed);

  const existing = await db.getFirstAsync<any>(
    'SELECT * FROM expense_items WHERE normalized_name = ?',
    [normalized]
  );

  if (existing) {
    return {
      created: false,
      item: {
        id: existing.id,
        name: existing.name,
        normalizedName: existing.normalized_name,
        iconKind: existing.icon_kind,
        iconVal: existing.icon_val,
        colorHex: existing.color_hex,
        usageCount: existing.usage_count,
        budgetCapCentavos: existing.budget_cap_centavos,
        sortOrder: existing.sort_order,
      },
    };
  }

  const countRow = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM expense_items');
  const nextOrder = countRow?.cnt ?? 0;
  const item: ExpenseItem = {
    id: makeId('exp'),
    name: trimmed,
    normalizedName: normalized,
    iconKind: params.iconKind || 'letter',
    iconVal: params.iconVal || trimmed.slice(0, 2).toUpperCase(),
    colorHex: params.colorHex || '#0F47B8',
    usageCount: 0,
    budgetCapCentavos: params.budgetCapCentavos ?? 150000,
    sortOrder: nextOrder,
  };

  await db.runAsync(
    `INSERT INTO expense_items (id, name, normalized_name, icon_kind, icon_val, color_hex, usage_count, budget_cap_centavos, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.name,
      item.normalizedName,
      item.iconKind,
      item.iconVal,
      item.colorHex,
      item.usageCount,
      item.budgetCapCentavos,
      item.sortOrder,
    ]
  );

  return { item, created: true };
}

export async function updateExpenseItemDb(item: ExpenseItem): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE expense_items SET name = ?, normalized_name = ?, icon_kind = ?, icon_val = ?, color_hex = ?, usage_count = ?, budget_cap_centavos = ?, sort_order = ? WHERE id = ?`,
    [
      item.name,
      item.normalizedName,
      item.iconKind,
      item.iconVal,
      item.colorHex,
      item.usageCount,
      item.budgetCapCentavos,
      item.sortOrder,
      item.id,
    ]
  );
}

async function applyTxDeltaInDb(
  db: SQLite.SQLiteDatabase,
  tx: Transaction,
  direction: 1 | -1
): Promise<void> {
  const acc = await db.getFirstAsync<{ kind: string; balance_centavos: number }>(
    'SELECT kind, balance_centavos FROM accounts WHERE id = ?',
    [tx.accountId]
  );
  if (!acc) return;

  if (tx.type === 'expense') {
    const nextBal =
      acc.kind === 'credit_card'
        ? Math.max(0, acc.balance_centavos + direction * tx.amountCentavos)
        : acc.balance_centavos - direction * tx.amountCentavos;
    await db.runAsync('UPDATE accounts SET balance_centavos = ? WHERE id = ?', [nextBal, tx.accountId]);
    if (tx.expenseItemId) {
      await db.runAsync(
        'UPDATE expense_items SET usage_count = MAX(0, usage_count + ?) WHERE id = ?',
        [direction, tx.expenseItemId]
      );
    }
  } else if (tx.type === 'topup' || tx.type === 'adjustment') {
    const nextBal = acc.balance_centavos + direction * tx.amountCentavos;
    await db.runAsync('UPDATE accounts SET balance_centavos = ? WHERE id = ?', [nextBal, tx.accountId]);
  } else if (tx.type === 'transfer' && tx.toAccountId) {
    const nextSrc = acc.balance_centavos - direction * (tx.amountCentavos + tx.feeCentavos);
    await db.runAsync('UPDATE accounts SET balance_centavos = ? WHERE id = ?', [nextSrc, tx.accountId]);
    await db.runAsync('UPDATE accounts SET balance_centavos = balance_centavos + ? WHERE id = ?', [
      direction * tx.amountCentavos,
      tx.toAccountId,
    ]);
    if (tx.feeCentavos > 0 && tx.expenseItemId) {
      await db.runAsync(
        'UPDATE expense_items SET usage_count = MAX(0, usage_count + ?) WHERE id = ?',
        [direction, tx.expenseItemId]
      );
    }
  } else if (tx.type === 'paycard' && tx.toAccountId) {
    const nextSrc = acc.balance_centavos - direction * tx.amountCentavos;
    await db.runAsync('UPDATE accounts SET balance_centavos = ? WHERE id = ?', [nextSrc, tx.accountId]);
    const card = await db.getFirstAsync<{ balance_centavos: number }>(
      'SELECT balance_centavos FROM accounts WHERE id = ?',
      [tx.toAccountId]
    );
    if (card) {
      const nextCard = Math.max(0, card.balance_centavos - direction * tx.amountCentavos);
      await db.runAsync('UPDATE accounts SET balance_centavos = ? WHERE id = ?', [
        nextCard,
        tx.toAccountId,
      ]);
    }
  }
}

export async function insertTransactionDb(tx: Transaction): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO transactions (id, type, amount_centavos, fee_centavos, account_id, to_account_id, expense_item_id, note, tags_json, occurred_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tx.id,
        tx.type,
        tx.amountCentavos,
        tx.feeCentavos,
        tx.accountId,
        tx.toAccountId,
        tx.expenseItemId,
        tx.note,
        JSON.stringify(tx.tags),
        tx.occurredAt,
        tx.createdAt,
      ]
    );
    await applyTxDeltaInDb(db, tx, 1);
  });
}

export async function updateTransactionDb(oldTx: Transaction, newTx: Transaction): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    // 1. Roll back exact impact on old wallet(s) and old category
    await applyTxDeltaInDb(db, oldTx, -1);
    // 2. Save updated transaction row
    await db.runAsync(
      `UPDATE transactions
       SET type = ?, amount_centavos = ?, fee_centavos = ?, account_id = ?, to_account_id = ?, expense_item_id = ?, note = ?, tags_json = ?, occurred_at = ?
       WHERE id = ?`,
      [
        newTx.type,
        newTx.amountCentavos,
        newTx.feeCentavos,
        newTx.accountId,
        newTx.toAccountId,
        newTx.expenseItemId,
        newTx.note,
        JSON.stringify(newTx.tags),
        newTx.occurredAt,
        newTx.id,
      ]
    );
    // 3. Apply impact to new wallet(s) and category
    await applyTxDeltaInDb(db, newTx, 1);
  });
}

export async function deleteTransactionDb(tx: Transaction): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await applyTxDeltaInDb(db, tx, -1);
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [tx.id]);
  });
}

export async function upsertStashDb(st: Stash): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO stashes (id, name, account_id, saved_centavos, target_centavos, icon_kind, icon_val, color_hex)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      st.id,
      st.name,
      st.accountId,
      st.savedCentavos,
      st.targetCentavos,
      st.iconKind,
      st.iconVal,
      st.colorHex,
    ]
  );
}

export async function deleteStashDb(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM stashes WHERE id = ?', [id]);
}

export async function upsertDueBillDb(bill: DueBill): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO due_bills (id, title, amount_centavos, due_date_iso, expense_item_id, is_card_payment, preferred_account_id, ask_each_time, is_paid)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      bill.id,
      bill.title,
      bill.amountCentavos,
      bill.dueDateIso,
      bill.expenseItemId,
      bill.isCardPayment ? 1 : 0,
      bill.preferredAccountId,
      bill.askEachTime ? 1 : 0,
      bill.isPaid ? 1 : 0,
    ]
  );
}

export async function deleteDueBillDb(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM due_bills WHERE id = ?', [id]);
}

export async function upsertReimbursementDb(reimb: Reimbursement): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO reimbursements (id, title, from_person, amount_centavos, original_tx_id, is_settled, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      reimb.id,
      reimb.title,
      reimb.fromPerson,
      reimb.amountCentavos,
      reimb.originalTxId,
      reimb.isSettled ? 1 : 0,
      reimb.createdAt,
    ]
  );
}

export async function clearSampleDataDb(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM transactions');
    await db.runAsync('DELETE FROM reimbursements');
    await db.runAsync('DELETE FROM due_bills');
    await db.runAsync('DELETE FROM stashes');
    await db.runAsync('UPDATE accounts SET balance_centavos = 0');
    await db.runAsync('UPDATE expense_items SET usage_count = 0');
  });
}

export async function exportBackupPayloadDb(): Promise<BackupPayload> {
  const snap = await loadFullSnapshot();
  return {
    schemaVersion: 1,
    appName: 'Badyet',
    currency: 'PHP',
    exportedAt: new Date().toISOString(),
    ...snap,
  };
}

export async function importBackupPayloadDb(
  payload: BackupPayload,
  mode: 'replace' | 'merge'
): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    if (mode === 'replace') {
      await db.runAsync('DELETE FROM transactions');
      await db.runAsync('DELETE FROM reimbursements');
      await db.runAsync('DELETE FROM due_bills');
      await db.runAsync('DELETE FROM stashes');
      await db.runAsync('DELETE FROM expense_items');
      await db.runAsync('DELETE FROM accounts');
    }

    const op = mode === 'replace' ? 'INSERT OR REPLACE' : 'INSERT OR IGNORE';

    for (const a of payload.accounts || []) {
      await db.runAsync(
        `${op} INTO accounts (id, name, kind, balance_centavos, credit_limit_centavos, icon_kind, icon_val, color_hex, last4, sort_order, is_archived)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.id,
          a.name,
          a.kind,
          a.balanceCentavos,
          a.creditLimitCentavos || 0,
          a.iconKind || 'preset',
          a.iconVal || 'wallet',
          a.colorHex || '#0F47B8',
          a.last4 || '0000',
          a.sortOrder ?? 0,
          a.isArchived ? 1 : 0,
        ]
      );
    }

    for (const e of payload.expenseItems || []) {
      const norm = e.normalizedName || normalizeName(e.name);
      await db.runAsync(
        `${op} INTO expense_items (id, name, normalized_name, icon_kind, icon_val, color_hex, usage_count, budget_cap_centavos, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          e.id,
          e.name,
          norm,
          e.iconKind || 'lucide',
          e.iconVal || 'bag',
          e.colorHex || '#0F47B8',
          e.usageCount ?? 0,
          e.budgetCapCentavos ?? 150000,
          e.sortOrder ?? 0,
        ]
      );
    }

    for (const tx of payload.transactions || []) {
      await db.runAsync(
        `${op} INTO transactions (id, type, amount_centavos, fee_centavos, account_id, to_account_id, expense_item_id, note, tags_json, occurred_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tx.id,
          tx.type,
          tx.amountCentavos,
          tx.feeCentavos || 0,
          tx.accountId,
          tx.toAccountId || null,
          tx.expenseItemId || null,
          tx.note || '',
          JSON.stringify(tx.tags || []),
          tx.occurredAt,
          tx.createdAt || tx.occurredAt,
        ]
      );
    }

    for (const st of payload.stashes || []) {
      await db.runAsync(
        `${op} INTO stashes (id, name, account_id, saved_centavos, target_centavos, icon_kind, icon_val, color_hex)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          st.id,
          st.name,
          st.accountId,
          st.savedCentavos,
          st.targetCentavos,
          st.iconKind || 'lucide',
          st.iconVal || 'piggy',
          st.colorHex || '#10B981',
        ]
      );
    }

    for (const b of payload.dueBills || []) {
      await db.runAsync(
        `${op} INTO due_bills (id, title, amount_centavos, due_date_iso, expense_item_id, is_card_payment, preferred_account_id, ask_each_time, is_paid)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.id,
          b.title,
          b.amountCentavos,
          b.dueDateIso,
          b.expenseItemId || null,
          b.isCardPayment ? 1 : 0,
          b.preferredAccountId,
          b.askEachTime ? 1 : 0,
          b.isPaid ? 1 : 0,
        ]
      );
    }

    for (const r of payload.reimbursements || []) {
      await db.runAsync(
        `${op} INTO reimbursements (id, title, from_person, amount_centavos, original_tx_id, is_settled, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          r.id,
          r.title,
          r.fromPerson,
          r.amountCentavos,
          r.originalTxId || null,
          r.isSettled ? 1 : 0,
          r.createdAt,
        ]
      );
    }

    if (mode === 'replace' && payload.preferences) {
      await db.runAsync(
        "INSERT OR REPLACE INTO kv_store (key, value) VALUES ('preferences', ?)",
        [JSON.stringify({ ...DEFAULT_PREFERENCES, ...payload.preferences })]
      );
    }
  });
}
