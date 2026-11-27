import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  BucketConfig,
  BucketMetrics,
  CurrencyConfig,
  ExpenseEntry,
  getBucketTheme,
} from '../types/finance';
import { FALLBACK_CATEGORIES } from '../lib/seed';
import { formatMoney, getDefaultDateForMonth } from '../lib/format';

const SPEND_SLICE_COLORS = [
  '#10b981', // Emerald (growth)
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#84cc16', // Lime
  '#22c55e', // Green
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#f59e0b', // Warm Gold
  '#0ea5e9', // Sky Blue
  '#34d399', // Mint
  '#a855f7', // Purple
  '#eab308', // Yellow
  '#64748b', // Silver
];

interface BucketExpenseGridProps {
  monthKey: string;
  buckets: BucketConfig[];
  visibleBucketIds: string[];
  maxVisibleTables: number;
  defaultExpenseStatus: 'paid' | 'scheduled';
  bucketMap: Record<string, BucketMetrics>;
  expenses: ExpenseEntry[];
  categoriesByBucket: Record<string, string[]>;
  currency: CurrencyConfig;
  isDark?: boolean;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  firstTableInputRef?: React.RefObject<HTMLInputElement | null>;
  onToggleVisibleBucket: (bucketId: string) => void;
  onShiftVisibleWindow: (delta: number) => void;
  onAddExpense: (entry: Omit<ExpenseEntry, 'id'>) => void;
  onUpdateExpense: (id: string, patch: Partial<ExpenseEntry>) => void;
  onDeleteExpense: (id: string) => void;
}

interface SingleBucketTableProps {
  monthKey: string;
  bucket: BucketConfig;
  defaultExpenseStatus: 'paid' | 'scheduled';
  metrics: BucketMetrics | undefined;
  expenses: ExpenseEntry[];
  categories: string[];
  currency: CurrencyConfig;
  isDark?: boolean;
  searchQuery: string;
  titleInputRef?: React.RefObject<HTMLInputElement | null>;
  onAddExpense: (entry: Omit<ExpenseEntry, 'id'>) => void;
  onUpdateExpense: (id: string, patch: Partial<ExpenseEntry>) => void;
  onDeleteExpense: (id: string) => void;
}

const SingleBucketTable: React.FC<SingleBucketTableProps> = ({
  monthKey,
  bucket,
  defaultExpenseStatus,
  metrics,
  expenses,
  categories,
  currency,
  isDark = false,
  searchQuery,
  titleInputRef,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const theme = getBucketTheme(bucket.color);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0] || 'General');
  const [date, setDate] = useState(() => getDefaultDateForMonth(monthKey));

  React.useEffect(() => {
    setDate(getDefaultDateForMonth(monthKey));
  }, [monthKey]);

  React.useEffect(() => {
    if (categories.length > 0 && !categories.includes(category)) {
      setCategory(categories[0]);
    }
  }, [categories, category]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses
      .filter((e) => {
        if (!q) return true;
        return `${e.title} ${e.category} ${e.date}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, searchQuery]);

  const spendPieData = useMemo(() => {
    const allocated = metrics?.allocated ?? 0;
    const spent = metrics?.spent ?? 0;
    const remaining = Math.max(0, metrics?.remaining ?? 0);
    const denominator = allocated > 0 ? Math.max(allocated, spent) : spent;

    const sortedExpenses = [...expenses]
      .filter((e) => e.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const items = sortedExpenses.map((e, idx) => ({
      id: e.id,
      name: e.title,
      category: e.category,
      value: e.amount,
      pct: denominator > 0 ? Math.round((e.amount / denominator) * 1000) / 10 : 0,
      color: SPEND_SLICE_COLORS[idx % SPEND_SLICE_COLORS.length],
      isRemaining: false,
      isPlaceholder: false,
    }));

    if (remaining > 0) {
      items.push({
        id: '__remaining__',
        name: 'Remaining',
        category: 'Unspent',
        value: remaining,
        pct: denominator > 0 ? Math.round((remaining / denominator) * 1000) / 10 : 100,
        color: isDark ? '#262626' : '#e5e5e5',
        isRemaining: true,
        isPlaceholder: false,
      });
    }

    if (items.length === 0) {
      items.push({
        id: '__empty__',
        name: 'No expenses yet',
        category: '',
        value: 1,
        pct: 0,
        color: isDark ? '#222222' : '#e5e5e5',
        isRemaining: true,
        isPlaceholder: true,
      });
    }

    return items;
  }, [expenses, metrics, isDark]);

  const [hoveredSpendIdx, setHoveredSpendIdx] = useState<number | null>(null);
  const hoveredSpend =
    hoveredSpendIdx !== null && !spendPieData[hoveredSpendIdx]?.isPlaceholder
      ? spendPieData[hoveredSpendIdx] ?? null
      : null;

  const handleAdd = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    const num = parseFloat(amount);
    if (Number.isNaN(num) || num <= 0) return;

    const cleanTitle = title.trim() || category || bucket.name;

    onAddExpense({
      date: date || getDefaultDateForMonth(monthKey),
      title: cleanTitle,
      bucket: bucket.id,
      category: category || 'General',
      amount: num,
      status: defaultExpenseStatus,
    });

    setTitle('');
    setAmount('');
    titleInputRef?.current?.focus();
  };

  const isOver = metrics?.isOverBudget ?? false;
  const usedPct = Math.round(metrics?.utilizationPct ?? 0);

  return (
    <div className="flex flex-col overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#111111]">
      {/* Colored Bucket Header Bar */}
      <div className={`flex items-center justify-between gap-2 px-3 py-2 ${theme.headerBgClass}`}>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-xs font-extrabold uppercase tracking-wide">
              {bucket.name}
            </h3>
            <span className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px] font-bold">
              {bucket.splitPercent}%
            </span>
          </div>
        </div>
        <div className="shrink-0 font-mono text-xs font-extrabold tabular-nums">
          Left: {formatMoney(metrics?.remaining ?? 0, currency)}
        </div>
      </div>

      {/* Mini Live Formula Strip */}
      <div
        className={`flex items-center justify-between border-b border-neutral-300 px-3 py-1 font-mono text-[11px] tabular-nums dark:border-neutral-800 ${
          isOver ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300' : theme.bgClass
        }`}
      >
        <span className="text-neutral-700 dark:text-neutral-300">
          Budget: <b>{formatMoney(metrics?.allocated ?? 0, currency)}</b>
        </span>
        <span className="font-bold text-red-700 dark:text-red-400">
          Cut: -{formatMoney(metrics?.spent ?? 0, currency)}
        </span>
      </div>

      {/* Spending Breakdown Pie Chart (Where Every Penny Went — hover any slice) */}
      <div className="flex flex-col items-center justify-center border-b border-neutral-300 bg-neutral-50/70 px-4 py-3 dark:border-neutral-800 dark:bg-[#0b0b0b]">
        <div className="relative h-[196px] w-full max-w-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={spendPieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={spendPieData.length > 1 ? 2.5 : 0}
                isAnimationActive={false}
                onMouseEnter={(_, idx) => setHoveredSpendIdx(idx)}
                onMouseLeave={() => setHoveredSpendIdx(null)}
              >
                {spendPieData.map((entry, idx) => (
                  <Cell
                    key={entry.id}
                    fill={entry.color}
                    stroke={isDark ? '#0b0b0b' : '#ffffff'}
                    strokeWidth={2.5}
                    fillOpacity={
                      hoveredSpendIdx === null || hoveredSpendIdx === idx ? 1 : 0.35
                    }
                    style={{ cursor: entry.isPlaceholder ? 'default' : 'pointer', outline: 'none' }}
                  />
                ))}
              </Pie>
              {!spendPieData[0]?.isPlaceholder && (
                <Tooltip
                  wrapperStyle={{ zIndex: 40, pointerEvents: 'none' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    border: isDark ? '1px solid #2e2e2e' : '1px solid #d4d4d8',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: isDark ? '#f5f5f5' : '#171717',
                    padding: '6px 10px',
                    boxShadow: isDark
                      ? '0 8px 24px rgba(0, 0, 0, 0.65)'
                      : '0 6px 16px rgba(0, 0, 0, 0.12)',
                  }}
                  itemStyle={{ color: isDark ? '#f5f5f5' : '#171717', fontWeight: 700 }}
                  formatter={(value: number, name: string, item: { payload?: { pct?: number } }) => [
                    `${formatMoney(value, currency)} (${item?.payload?.pct ?? 0}%)`,
                    name,
                  ]}
                />
              )}
            </PieChart>
          </ResponsiveContainer>

          {/* Dynamic Center Readout (updates live on hover) */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            {hoveredSpend ? (
              <>
                <span className="max-w-[92px] truncate text-[11px] font-bold text-neutral-700 dark:text-neutral-200">
                  {hoveredSpend.name}
                </span>
                <span
                  className="font-mono text-sm font-extrabold tabular-nums"
                  style={{
                    color: hoveredSpend.isRemaining
                      ? isDark
                        ? '#34d399'
                        : '#15803d'
                      : hoveredSpend.color,
                  }}
                >
                  {formatMoney(hoveredSpend.value, currency)}
                </span>
                <span className="font-mono text-[10px] font-semibold text-neutral-500 tabular-nums dark:text-neutral-400">
                  {hoveredSpend.pct}%
                </span>
              </>
            ) : (
              <>
                <span
                  className={`font-mono text-lg font-extrabold tabular-nums ${
                    isOver
                      ? 'text-red-600 dark:text-red-400'
                      : usedPct > 0
                      ? 'text-neutral-900 dark:text-neutral-100'
                      : 'text-neutral-400 dark:text-neutral-500'
                  }`}
                >
                  {usedPct}%
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  {expenses.filter((e) => e.amount > 0).length === 0 ? 'Unspent' : 'Spent'}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Excel Table Body */}
      <div className="max-h-[420px] flex-1 overflow-x-auto overflow-y-auto">
        <table className="excel-table text-xs tabular-nums">
          <thead className="sticky top-0 z-10 bg-neutral-100 text-[10px] font-bold uppercase text-neutral-600 dark:bg-[#181818] dark:text-neutral-300">
            <tr>
              <th className="w-7 py-1.5 text-center">#</th>
              <th className="px-2 py-1.5 text-left">Expense / Fee</th>
              <th className="w-28 px-1.5 py-1.5 text-left">Category</th>
              <th className="w-24 px-1.5 py-1.5 text-right">Cut ({currency.symbol.trim()})</th>
              <th className="w-7 py-1.5 text-center"></th>
            </tr>
          </thead>

          <tbody>
            {/* PINNED YELLOW QUICK-ADD ROW */}
            <tr className="bg-yellow-50 dark:bg-yellow-950/20">
              <td className="bg-yellow-200 text-center font-mono text-xs font-bold text-yellow-950 dark:bg-yellow-900/50 dark:text-yellow-200">
                +
              </td>
              <td className="p-0">
                <input
                  ref={titleInputRef}
                  type="text"
                  placeholder={`Add to ${bucket.name}...`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAdd(e);
                  }}
                  className="excel-cell-input font-medium text-neutral-900 placeholder-neutral-500 dark:text-neutral-100 dark:placeholder-neutral-500"
                />
              </td>
              <td className="p-0">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="excel-cell-input cursor-pointer text-[11px] text-neutral-700 dark:text-neutral-300"
                >
                  {categories.map((c) => (
                    <option key={c} value={c} className="dark:bg-[#111111]">
                      {c}
                    </option>
                  ))}
                </select>
              </td>
              <td className="p-0">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAdd(e);
                  }}
                  className="excel-cell-input text-right font-mono font-bold text-red-700 placeholder-neutral-400 dark:text-red-400 dark:placeholder-neutral-500"
                />
              </td>
              <td className="p-0 text-center">
                <button
                  type="button"
                  onClick={() => handleAdd()}
                  title={`Cut fee from ${bucket.name} (Enter)`}
                  className="flex h-full w-full items-center justify-center bg-red-600 py-1.5 text-white transition hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
              </td>
            </tr>

            {/* DIRECT-EDITABLE EXPENSE ROWS */}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-[11px] text-neutral-400 dark:text-neutral-500">
                  No expenses in {bucket.name} yet.
                </td>
              </tr>
            ) : (
              filtered.map((exp, idx) => {
                const catList = categories.includes(exp.category)
                  ? categories
                  : [exp.category, ...categories];

                return (
                  <tr key={exp.id} className="hover:bg-yellow-50/40 dark:hover:bg-[#191919]">
                    <td className="bg-neutral-50 text-center font-mono text-[10px] text-neutral-500 dark:bg-[#151515] dark:text-neutral-400">
                      {idx + 1}
                    </td>
                    <td className="p-0">
                      <input
                        type="text"
                        value={exp.title}
                        onChange={(e) => onUpdateExpense(exp.id, { title: e.target.value })}
                        className="excel-cell-input font-medium text-neutral-900 dark:text-neutral-100"
                      />
                    </td>
                    <td className="p-0">
                      <select
                        value={exp.category}
                        onChange={(e) => onUpdateExpense(exp.id, { category: e.target.value })}
                        className="excel-cell-input cursor-pointer text-[11px] text-neutral-700 dark:text-neutral-300"
                      >
                        {catList.map((c) => (
                          <option key={c} value={c} className="dark:bg-[#111111]">
                            {c}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-0">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={exp.amount}
                        onChange={(e) =>
                          onUpdateExpense(exp.id, {
                            amount: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="excel-cell-input text-right font-mono font-bold text-red-700 dark:text-red-400"
                      />
                    </td>
                    <td className="p-0 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        title="Delete expense"
                        className="flex h-full w-full items-center justify-center py-1.5 text-neutral-400 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const BucketExpenseGrid: React.FC<BucketExpenseGridProps> = ({
  monthKey,
  buckets,
  visibleBucketIds,
  maxVisibleTables,
  defaultExpenseStatus,
  bucketMap,
  expenses,
  categoriesByBucket,
  currency,
  isDark = false,
  searchInputRef,
  firstTableInputRef,
  onToggleVisibleBucket,
  onShiftVisibleWindow,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const [search, setSearch] = useState('');

  // Strictly enforce maxVisibleTables (default 3)
  const visibleBuckets = useMemo(() => {
    const cap = Math.max(1, Math.min(3, maxVisibleTables));
    const idSet = new Set(visibleBucketIds.slice(0, cap));
    const matched = buckets.filter((b) => idSet.has(b.id));
    if (matched.length > 0) return matched.slice(0, cap);
    return buckets.slice(0, cap);
  }, [buckets, visibleBucketIds, maxVisibleTables]);

  const gridColsClass =
    visibleBuckets.length === 1
      ? 'grid-cols-1'
      : visibleBuckets.length === 2
      ? 'grid-cols-1 lg:grid-cols-2'
      : 'grid-cols-1 lg:grid-cols-3';

  return (
    <section className="space-y-2.5">
      {/* Section Header + Table Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-neutral-300 bg-white px-3 py-1.5 dark:border-neutral-800 dark:bg-[#111111]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-neutral-800 dark:text-neutral-200">
            3. Expenses
          </span>

          {/* Bucket Selector Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {buckets.map((b) => {
              const theme = getBucketTheme(b.color);
              const active = visibleBuckets.some((vb) => vb.id === b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onToggleVisibleBucket(b.id)}
                  className={`flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-bold transition ${
                    active
                      ? theme.badgeClass
                      : 'border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-300 dark:hover:bg-[#262626]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${theme.dotClass}`} />
                  {b.name}
                  {active ? ' ✓' : ''}
                </button>
              );
            })}
          </div>

          {buckets.length > maxVisibleTables && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onShiftVisibleWindow(-1)}
                title="Previous tables"
                className="flex h-6 w-6 items-center justify-center rounded border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-300 dark:hover:bg-[#262626]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onShiftVisibleWindow(1)}
                title="Next tables"
                className="flex h-6 w-6 items-center justify-center rounded border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-300 dark:hover:bg-[#262626]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Search across all bucket tables */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all tables... (/)"
            className="h-7 w-48 rounded border border-neutral-300 bg-white pr-2 pl-7 text-xs text-neutral-900 placeholder-neutral-400 outline-none focus:border-green-600 focus:bg-yellow-50/40 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:border-emerald-500 dark:focus:bg-[#1a1a1a]"
          />
        </div>
      </div>

      {/* Individual Side-by-Side Bucket Expense Tables */}
      <div className={`grid gap-3 ${gridColsClass}`}>
        {visibleBuckets.map((bucket, idx) => (
          <SingleBucketTable
            key={bucket.id}
            monthKey={monthKey}
            bucket={bucket}
            defaultExpenseStatus={defaultExpenseStatus}
            metrics={bucketMap[bucket.id]}
            expenses={expenses.filter((e) => e.bucket === bucket.id)}
            categories={categoriesByBucket[bucket.id] || FALLBACK_CATEGORIES}
            currency={currency}
            isDark={isDark}
            searchQuery={search}
            titleInputRef={idx === 0 ? firstTableInputRef : undefined}
            onAddExpense={onAddExpense}
            onUpdateExpense={onUpdateExpense}
            onDeleteExpense={onDeleteExpense}
          />
        ))}
      </div>
    </section>
  );
};
