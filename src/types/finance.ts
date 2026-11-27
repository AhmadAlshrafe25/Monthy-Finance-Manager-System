export type BucketColorKey =
  | 'red'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'orange'
  | 'purple'
  | 'teal'
  | 'pink'
  | 'cyan'
  | 'indigo'
  | 'lime'
  | 'amber'
  | 'rose'
  | 'slate';

export interface BucketConfig {
  id: string;
  name: string;
  color: BucketColorKey;
  splitPercent: number;
}

export type IncomeType = 'salary' | 'extra' | 'cut' | 'freelance' | 'bonus' | 'other';

export type AllocationMode = 'split' | string; // 'split' or a BucketConfig.id

export type ExpenseStatus = 'paid' | 'scheduled';

export interface IncomeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  type: IncomeType;
  amount: number; // Positive for income, negative (-) for salary cuts/deductions
  allocationMode: AllocationMode;
  recurring: boolean;
  notes?: string;
}

export interface ExpenseEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  bucket: string; // BucketConfig.id
  category: string;
  amount: number;
  status: ExpenseStatus;
  recurring?: boolean;
  notes?: string;
}

export interface MonthData {
  monthKey: string; // YYYY-MM
  buckets: BucketConfig[];
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  decimals: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  currency: CurrencyConfig;
  defaultBuckets: BucketConfig[];
  categories: Record<string, string[]>;
  exchangeRates?: Record<string, number>;
  autoConvertOnCurrencySwitch?: boolean;
  autoCarryOverNextMonth?: boolean;
  defaultExpenseStatus?: ExpenseStatus;
  warningThresholdPct?: number;
  maxVisibleTables?: number;
  isSampleData?: boolean;
  theme?: ThemeMode;
}

export interface FinanceStore {
  version: number;
  activeMonth: string; // YYYY-MM
  settings: AppSettings;
  months: Record<string, MonthData>;
}

export interface BucketMetrics {
  bucketId: string;
  name: string;
  color: BucketColorKey;
  splitPercent: number;
  allocated: number;
  spent: number;
  paidSpent: number;
  scheduledSpent: number;
  remaining: number;
  utilizationPct: number;
  isOverBudget: boolean;
  transactionCount: number;
}

export interface CategorySummary {
  category: string;
  bucketId: string;
  bucketName: string;
  bucketColor: BucketColorKey;
  total: number;
  count: number;
  average: number;
  pctOfBucket: number;
  pctOfIncome: number;
}

export interface DailyPoint {
  day: number;
  date: string;
  dailySpent: number;
  cumulativeSpent: number;
  remainingBudget: number;
}

export interface MonthSummary {
  monthKey: string;
  totalIncome: number; // Net income (gross - salary cuts)
  grossIncome: number;
  salaryIncome: number;
  extraIncome: number;
  salaryCuts: number; // Positive magnitude of negative income entries
  totalSpent: number;
  paidSpent: number;
  scheduledSpent: number;
  totalRemaining: number;
  burnRatePerDay: number;
  projectedEndBalance: number;
  daysElapsed: number;
  daysRemaining: number;
  daysInMonth: number;
  buckets: BucketMetrics[];
  bucketMap: Record<string, BucketMetrics>;
  categories: CategorySummary[];
  dailySeries: DailyPoint[];
  largestExpense: ExpenseEntry | null;
  topCategory: CategorySummary | null;
}

export interface MultiMonthPoint {
  monthKey: string;
  label: string;
  income: number;
  totalSpent: number;
  netLeft: number;
  byBucket: Record<string, number>;
}

export type ActiveSheet = 'sheet' | 'analytics' | 'settings';

export interface BucketColorTheme {
  key: BucketColorKey;
  label: string;
  hex: string;
  bgClass: string;
  headerBgClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
  dotClass: string;
  barClass: string;
}

export const BUCKET_COLOR_KEYS: BucketColorKey[] = [
  'red',
  'yellow',
  'green',
  'blue',
  'orange',
  'purple',
  'teal',
  'pink',
  'cyan',
  'indigo',
  'lime',
  'amber',
  'rose',
  'slate',
];

export const BUCKET_COLORS: Record<BucketColorKey, BucketColorTheme> = {
  red: {
    key: 'red',
    label: 'Red',
    hex: '#dc2626',
    bgClass: 'bg-red-50 dark:bg-red-950/40',
    headerBgClass: 'bg-red-600 text-white',
    textClass: 'text-red-700 dark:text-red-400',
    borderClass: 'border-red-300 dark:border-red-900/60',
    badgeClass: 'bg-red-100 text-red-800 border border-red-300 dark:bg-red-950/80 dark:text-red-300 dark:border-red-800',
    dotClass: 'bg-red-600',
    barClass: 'bg-red-600',
  },
  yellow: {
    key: 'yellow',
    label: 'Yellow',
    hex: '#eab308',
    bgClass: 'bg-yellow-50 dark:bg-yellow-950/30',
    headerBgClass: 'bg-yellow-400 text-neutral-950',
    textClass: 'text-yellow-800 dark:text-yellow-400',
    borderClass: 'border-yellow-400 dark:border-yellow-900/60',
    badgeClass: 'bg-yellow-100 text-yellow-900 border border-yellow-400 dark:bg-yellow-950/80 dark:text-yellow-300 dark:border-yellow-800',
    dotClass: 'bg-yellow-500',
    barClass: 'bg-yellow-500',
  },
  green: {
    key: 'green',
    label: 'Green',
    hex: '#16a34a',
    bgClass: 'bg-green-50 dark:bg-green-950/40',
    headerBgClass: 'bg-green-600 text-white',
    textClass: 'text-green-700 dark:text-green-400',
    borderClass: 'border-green-300 dark:border-green-900/60',
    badgeClass: 'bg-green-100 text-green-800 border border-green-300 dark:bg-green-950/80 dark:text-green-300 dark:border-green-800',
    dotClass: 'bg-green-600',
    barClass: 'bg-green-600',
  },
  blue: {
    key: 'blue',
    label: 'Blue',
    hex: '#2563eb',
    bgClass: 'bg-blue-50 dark:bg-blue-950/40',
    headerBgClass: 'bg-blue-600 text-white',
    textClass: 'text-blue-700 dark:text-blue-400',
    borderClass: 'border-blue-300 dark:border-blue-900/60',
    badgeClass: 'bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800',
    dotClass: 'bg-blue-600',
    barClass: 'bg-blue-600',
  },
  orange: {
    key: 'orange',
    label: 'Orange',
    hex: '#ea580c',
    bgClass: 'bg-orange-50 dark:bg-orange-950/40',
    headerBgClass: 'bg-orange-500 text-white',
    textClass: 'text-orange-700 dark:text-orange-400',
    borderClass: 'border-orange-300 dark:border-orange-900/60',
    badgeClass: 'bg-orange-100 text-orange-800 border border-orange-300 dark:bg-orange-950/80 dark:text-orange-300 dark:border-orange-800',
    dotClass: 'bg-orange-500',
    barClass: 'bg-orange-500',
  },
  purple: {
    key: 'purple',
    label: 'Purple',
    hex: '#9333ea',
    bgClass: 'bg-purple-50 dark:bg-purple-950/40',
    headerBgClass: 'bg-purple-600 text-white',
    textClass: 'text-purple-700 dark:text-purple-400',
    borderClass: 'border-purple-300 dark:border-purple-900/60',
    badgeClass: 'bg-purple-100 text-purple-800 border border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-800',
    dotClass: 'bg-purple-600',
    barClass: 'bg-purple-600',
  },
  teal: {
    key: 'teal',
    label: 'Teal',
    hex: '#0d9488',
    bgClass: 'bg-teal-50 dark:bg-teal-950/40',
    headerBgClass: 'bg-teal-600 text-white',
    textClass: 'text-teal-700 dark:text-teal-400',
    borderClass: 'border-teal-300 dark:border-teal-900/60',
    badgeClass: 'bg-teal-100 text-teal-800 border border-teal-300 dark:bg-teal-950/80 dark:text-teal-300 dark:border-teal-800',
    dotClass: 'bg-teal-600',
    barClass: 'bg-teal-600',
  },
  pink: {
    key: 'pink',
    label: 'Pink',
    hex: '#db2777',
    bgClass: 'bg-pink-50 dark:bg-pink-950/40',
    headerBgClass: 'bg-pink-600 text-white',
    textClass: 'text-pink-700 dark:text-pink-400',
    borderClass: 'border-pink-300 dark:border-pink-900/60',
    badgeClass: 'bg-pink-100 text-pink-800 border border-pink-300 dark:bg-pink-950/80 dark:text-pink-300 dark:border-pink-800',
    dotClass: 'bg-pink-600',
    barClass: 'bg-pink-600',
  },
  cyan: {
    key: 'cyan',
    label: 'Cyan',
    hex: '#06b6d4',
    bgClass: 'bg-cyan-50 dark:bg-cyan-950/40',
    headerBgClass: 'bg-cyan-600 text-white',
    textClass: 'text-cyan-700 dark:text-cyan-400',
    borderClass: 'border-cyan-300 dark:border-cyan-900/60',
    badgeClass: 'bg-cyan-100 text-cyan-800 border border-cyan-300 dark:bg-cyan-950/80 dark:text-cyan-300 dark:border-cyan-800',
    dotClass: 'bg-cyan-500',
    barClass: 'bg-cyan-500',
  },
  indigo: {
    key: 'indigo',
    label: 'Indigo',
    hex: '#4f46e5',
    bgClass: 'bg-indigo-50 dark:bg-indigo-950/40',
    headerBgClass: 'bg-indigo-600 text-white',
    textClass: 'text-indigo-700 dark:text-indigo-400',
    borderClass: 'border-indigo-300 dark:border-indigo-900/60',
    badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-300 dark:bg-indigo-950/80 dark:text-indigo-300 dark:border-indigo-800',
    dotClass: 'bg-indigo-600',
    barClass: 'bg-indigo-600',
  },
  lime: {
    key: 'lime',
    label: 'Lime',
    hex: '#65a30d',
    bgClass: 'bg-lime-50 dark:bg-lime-950/40',
    headerBgClass: 'bg-lime-600 text-white',
    textClass: 'text-lime-700 dark:text-lime-400',
    borderClass: 'border-lime-300 dark:border-lime-900/60',
    badgeClass: 'bg-lime-100 text-lime-800 border border-lime-300 dark:bg-lime-950/80 dark:text-lime-300 dark:border-lime-800',
    dotClass: 'bg-lime-600',
    barClass: 'bg-lime-600',
  },
  amber: {
    key: 'amber',
    label: 'Amber',
    hex: '#d97706',
    bgClass: 'bg-amber-50 dark:bg-amber-950/40',
    headerBgClass: 'bg-amber-600 text-white',
    textClass: 'text-amber-700 dark:text-amber-400',
    borderClass: 'border-amber-300 dark:border-amber-900/60',
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800',
    dotClass: 'bg-amber-500',
    barClass: 'bg-amber-500',
  },
  rose: {
    key: 'rose',
    label: 'Rose',
    hex: '#e11d48',
    bgClass: 'bg-rose-50 dark:bg-rose-950/40',
    headerBgClass: 'bg-rose-600 text-white',
    textClass: 'text-rose-700 dark:text-rose-400',
    borderClass: 'border-rose-300 dark:border-rose-900/60',
    badgeClass: 'bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800',
    dotClass: 'bg-rose-600',
    barClass: 'bg-rose-600',
  },
  slate: {
    key: 'slate',
    label: 'Silver',
    hex: '#64748b',
    bgClass: 'bg-neutral-100 dark:bg-neutral-900/80',
    headerBgClass: 'bg-neutral-700 text-white',
    textClass: 'text-neutral-700 dark:text-neutral-300',
    borderClass: 'border-neutral-300 dark:border-neutral-700',
    badgeClass: 'bg-neutral-200 text-neutral-800 border border-neutral-300 dark:bg-neutral-800 dark:text-neutral-200 dark:border-neutral-700',
    dotClass: 'bg-neutral-500',
    barClass: 'bg-neutral-500',
  },
};

export function getBucketTheme(color: BucketColorKey): BucketColorTheme {
  return BUCKET_COLORS[color] || BUCKET_COLORS.green;
}

export const CURRENCY_PRESETS: CurrencyConfig[] = [
  { code: 'JOD', symbol: 'JD ', decimals: 2 },
  { code: 'USD', symbol: '$', decimals: 2 },
  { code: 'SAR', symbol: 'SAR ', decimals: 2 },
  { code: 'AED', symbol: 'AED ', decimals: 2 },
  { code: 'EUR', symbol: '€', decimals: 2 },
  { code: 'GBP', symbol: '£', decimals: 2 },
  { code: 'EGP', symbol: 'EGP ', decimals: 2 },
  { code: 'KWD', symbol: 'KD ', decimals: 3 },
];
