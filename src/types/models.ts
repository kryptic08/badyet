export type AccountKind = 'digital_bank' | 'ewallet' | 'cash' | 'credit_card' | 'bank';
export type IconKind = 'preset' | 'lucide' | 'letter';
export type TransactionType = 'expense' | 'topup' | 'transfer' | 'paycard' | 'adjustment';
export type TabId = 'home' | 'budget' | 'log' | 'activity' | 'more';
export type ThemeMode = 'system' | 'light' | 'dark';
export type SurfaceDepth = 'sleek' | 'tactile';
export type CornerStyle = 'sharp' | 'rounded' | 'pill';
export type WalletCardStyle = 'clean' | 'rich';
export type WalletLayout = 'grid' | 'list';
export type CutoffMode = 'kinsenas' | 'monthly' | 'custom';
export type HeroMetric = 'spendable' | 'liquid' | 'net';
export type CategoryRankMode = 'frequent' | 'custom';

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  balanceCentavos: number;
  creditLimitCentavos: number;
  iconKind: IconKind;
  iconVal: string;
  colorHex: string;
  last4: string;
  sortOrder: number;
  isArchived: boolean;
}

export interface ExpenseItem {
  id: string;
  name: string;
  normalizedName: string;
  iconKind: IconKind;
  iconVal: string;
  colorHex: string;
  usageCount: number;
  budgetCapCentavos: number;
  sortOrder: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountCentavos: number;
  feeCentavos: number;
  accountId: string;
  toAccountId: string | null;
  expenseItemId: string | null;
  note: string;
  tags: string[];
  occurredAt: string; // ISO string
  createdAt: string;
}

export interface Stash {
  id: string;
  name: string;
  accountId: string;
  savedCentavos: number;
  targetCentavos: number;
  iconKind: IconKind;
  iconVal: string;
  colorHex: string;
}

export interface DueBill {
  id: string;
  title: string;
  amountCentavos: number;
  dueDateIso: string; // YYYY-MM-DD
  expenseItemId: string | null;
  isCardPayment: boolean;
  preferredAccountId: string;
  askEachTime: boolean;
  isPaid: boolean;
}

export interface Reimbursement {
  id: string;
  title: string;
  fromPerson: string;
  amountCentavos: number;
  originalTxId: string | null;
  isSettled: boolean;
  createdAt: string;
}

export interface HomeSectionConfig {
  id: 'pace' | 'wallets' | 'bills' | 'abono' | 'stashes' | 'recent';
  label: string;
  visible: boolean;
}

export interface UiPreferences {
  wallpaperId: string; // 'system' | 'royal' | 'crimson' | 'ember' | 'emerald' | 'lilac' | 'slate'
  themeMode: ThemeMode;
  surfaceDepth: SurfaceDepth;
  cornerStyle: CornerStyle;
  walletCardStyle: WalletCardStyle;
  walletLayout: WalletLayout;
  showCentavos: boolean;
  hideBalances: boolean;
  maskOnLaunch: boolean;
  appLockEnabled: boolean;
  heroMetric: HeroMetric;
  cutoffMode: CutoffMode;
  customCutoffDay: number;
  overallBudgetCentavos: number;
  categoryRankMode: CategoryRankMode;
  notificationsEnabled: boolean;
  dailyReminderEnabled: boolean;
  hasSeenGuide: boolean;
  homeSections: HomeSectionConfig[];
}

export interface BackupPayload {
  schemaVersion: number;
  appName: string;
  currency: 'PHP';
  exportedAt: string;
  accounts: Account[];
  expenseItems: ExpenseItem[];
  transactions: Transaction[];
  stashes: Stash[];
  dueBills: DueBill[];
  reimbursements: Reimbursement[];
  preferences: UiPreferences;
}

export interface BannerNotice {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
  undoAction?: () => Promise<void> | void;
}
