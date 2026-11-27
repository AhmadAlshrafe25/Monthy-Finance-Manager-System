import React, { useMemo, useState } from 'react';
import { Plus, Scale, X } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  AllocationMode,
  BUCKET_COLOR_KEYS,
  BUCKET_COLORS,
  BucketColorKey,
  BucketConfig,
  CurrencyConfig,
  IncomeEntry,
  MonthSummary,
  getBucketTheme,
} from '../types/finance';
import { formatMoney, formatPercent, getDefaultDateForMonth } from '../lib/format';

interface SalaryAndSplitSheetProps {
  monthKey: string;
  buckets: BucketConfig[];
  incomes: IncomeEntry[];
  summary: MonthSummary;
  currency: CurrencyConfig;
  visibleBucketIds: string[];
  isDark?: boolean;
  salaryInputRef?: React.RefObject<HTMLInputElement | null>;
  onFocusBucketTable: (bucketId: string) => void;
  onSetSalary: (amount: number) => void;
  onAddIncome: (entry: Omit<IncomeEntry, 'id'>) => void;
  onUpdateIncome: (id: string, patch: Partial<IncomeEntry>) => void;
  onDeleteIncome: (id: string) => void;
  onAddBucket: (name: string, color: BucketColorKey, splitPercent: number) => void;
  onUpdateBucket: (bucketId: string, patch: Partial<BucketConfig>) => void;
  onDeleteBucket: (bucketId: string) => void;
  onAutoBalanceSplit: () => void;
}

export const SalaryAndSplitSheet: React.FC<SalaryAndSplitSheetProps> = ({
  monthKey,
  buckets,
  incomes,
  summary,
  currency,
  visibleBucketIds,
  isDark = false,
  salaryInputRef,
  onFocusBucketTable,
  onSetSalary,
  onAddIncome,
  onUpdateIncome,
  onDeleteIncome,
  onAddBucket,
  onUpdateBucket,
  onDeleteBucket,
  onAutoBalanceSplit,
}) => {
  const primarySalary = useMemo(
    () => incomes.find((i) => i.type === 'salary') || null,
    [incomes]
  );

  const otherIncomes = useMemo(
    () => incomes.filter((i) => !primarySalary || i.id !== primarySalary.id),
    [incomes, primarySalary]
  );

  // Quick-add extra income OR salary cut (just type "-" in amount!)
  const [extraTitle, setExtraTitle] = useState('');
  const [extraAlloc, setExtraAlloc] = useState<AllocationMode>('split');
  const [extraAmount, setExtraAmount] = useState('');
  const [showAddSuggestion, setShowAddSuggestion] = useState(false);
  const extraAmountRef = React.useRef<HTMLInputElement | null>(null);

  const incomePieData = useMemo(() => {
    const posColors = ['#16a34a', '#10b981', '#06b6d4', '#3b82f6', '#84cc16'];
    const cutColors = ['#ef4444', '#f43f5e', '#dc2626', '#f97316'];
    const nonZero = incomes.filter((inc) => inc.amount !== 0);
    const totalAbs = nonZero.reduce((sum, inc) => sum + Math.abs(inc.amount), 0);

    let posIdx = 0;
    let cutIdx = 0;

    const items = nonZero.map((inc) => {
      const isCut = inc.amount < 0;
      const absVal = Math.abs(inc.amount);
      const color = isCut
        ? cutColors[cutIdx++ % cutColors.length]
        : posColors[posIdx++ % posColors.length];
      return {
        id: inc.id,
        name: inc.title,
        value: absVal,
        signedAmount: inc.amount,
        isCut,
        pct: totalAbs > 0 ? Math.round((absVal / totalAbs) * 1000) / 10 : 0,
        color,
        isPlaceholder: false,
      };
    });

    if (items.length === 0) {
      items.push({
        id: '__empty__',
        name: 'No income yet',
        value: 1,
        signedAmount: 0,
        isCut: false,
        pct: 0,
        color: isDark ? '#222222' : '#e5e5e5',
        isPlaceholder: true,
      });
    }

    return items;
  }, [incomes, isDark]);

  const [hoveredIncomeIdx, setHoveredIncomeIdx] = useState<number | null>(null);
  const hoveredIncome =
    hoveredIncomeIdx !== null && !incomePieData[hoveredIncomeIdx]?.isPlaceholder
      ? incomePieData[hoveredIncomeIdx] ?? null
      : null;

  const splitSum = useMemo(
    () =>
      Math.round(
        buckets.reduce((sum, b) => sum + (Number(b.splitPercent) || 0), 0) * 100
      ) / 100,
    [buckets]
  );
  const availablePct = Math.max(0, Math.round((100 - splitSum) * 100) / 100);
  const splitBalanced = splitSum === 100;
  const [splitPieMode, setSplitPieMode] = useState<'actual' | 'planned'>('actual');
  const effectiveSplitPieMode = summary.totalSpent > 0 ? splitPieMode : 'planned';

  const splitPieData = useMemo(() => {
    if (effectiveSplitPieMode === 'actual') {
      const denominator =
        summary.totalIncome > 0
          ? Math.max(summary.totalIncome, summary.totalSpent)
          : summary.totalSpent;

      const items = buckets
        .map((b) => {
          const spent = summary.bucketMap[b.id]?.spent ?? 0;
          return {
            id: b.id,
            name: b.name,
            value: denominator > 0 ? Math.round((spent / denominator) * 1000) / 10 : 0,
            amount: spent,
            color: BUCKET_COLORS[b.color]?.hex || '#16a34a',
            isUnallocated: false,
            isExtra: false,
          };
        })
        .filter((item) => item.amount > 0);

      if (summary.totalRemaining > 0) {
        items.push({
          id: '__extra_left__',
          name: 'Extra / Left',
          value:
            denominator > 0
              ? Math.round((summary.totalRemaining / denominator) * 1000) / 10
              : 100,
          amount: summary.totalRemaining,
          color: '#10b981',
          isUnallocated: false,
          isExtra: true,
        });
      }

      return items;
    }

    const items = buckets
      .filter((b) => (Number(b.splitPercent) || 0) > 0)
      .map((b) => ({
        id: b.id,
        name: b.name,
        value: Number(b.splitPercent) || 0,
        amount: summary.bucketMap[b.id]?.allocated ?? 0,
        color: BUCKET_COLORS[b.color]?.hex || '#16a34a',
        isUnallocated: false,
        isExtra: false,
      }));
    if (availablePct > 0) {
      items.push({
        id: '__unallocated__',
        name: 'Unallocated',
        value: availablePct,
        amount: Math.round(((summary.totalIncome * availablePct) / 100) * 100) / 100,
        color: isDark ? '#262626' : '#e5e5e5',
        isUnallocated: true,
        isExtra: false,
      });
    }
    return items;
  }, [
    effectiveSplitPieMode,
    buckets,
    summary.bucketMap,
    summary.totalIncome,
    summary.totalSpent,
    summary.totalRemaining,
    availablePct,
    isDark,
  ]);

  const [hoveredSplitIdx, setHoveredSplitIdx] = useState<number | null>(null);
  const hoveredSplit = hoveredSplitIdx !== null ? splitPieData[hoveredSplitIdx] ?? null : null;

  // Quick-add new budget split bucket (capped at remaining availablePct so total never exceeds 100%)
  const [newBucketName, setNewBucketName] = useState('');
  const [newBucketPct, setNewBucketPct] = useState(() => String(Math.min(10, availablePct)));
  const nextDefaultColor: BucketColorKey = useMemo(() => {
    const used = new Set(buckets.map((b) => b.color));
    return BUCKET_COLOR_KEYS.find((c) => !used.has(c)) || 'blue';
  }, [buckets]);
  const [newBucketColor, setNewBucketColor] = useState<BucketColorKey>('blue');

  React.useEffect(() => {
    setNewBucketColor(nextDefaultColor);
  }, [nextDefaultColor]);

  React.useEffect(() => {
    const currentVal = parseFloat(newBucketPct) || 0;
    if (currentVal > availablePct) {
      setNewBucketPct(String(availablePct));
    } else if (currentVal === 0 && availablePct > 0) {
      setNewBucketPct(String(Math.min(10, availablePct)));
    }
  }, [availablePct]);

  const handleAddExtraOrCut = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    const num = parseFloat(extraAmount);
    if (Number.isNaN(num) || num === 0) return;

    const cleanTitle =
      extraTitle.trim() || (num < 0 ? 'Salary Cut' : 'Extra Income');

    onAddIncome({
      date: getDefaultDateForMonth(monthKey),
      title: cleanTitle,
      type: num < 0 ? 'cut' : 'extra',
      amount: num,
      allocationMode: extraAlloc,
      recurring: false,
    });
    setExtraTitle('');
    setExtraAmount('');
  };

  const handleCreateBucket = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    const name = newBucketName.trim() || `Budget ${buckets.length + 1}`;
    const desired = Math.max(0, parseFloat(newBucketPct) || 0);
    const pct = Math.min(desired, availablePct);
    onAddBucket(name, newBucketColor, pct);
    setNewBucketName('');
    setNewBucketPct(String(Math.min(10, Math.max(0, availablePct - pct))));
  };

  const cycleBucketColor = (bucket: BucketConfig) => {
    const idx = BUCKET_COLOR_KEYS.indexOf(bucket.color);
    const nextColor = BUCKET_COLOR_KEYS[(idx + 1) % BUCKET_COLOR_KEYS.length];
    onUpdateBucket(bucket.id, { color: nextColor });
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* LEFT: 1. SALARY, EXTRA INCOME & SALARY CUTS (Just type "-" to deduct!) */}
      <div className="xl:col-span-5">
        <div className="overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#111111]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 bg-green-50 px-3 py-1.5 dark:border-neutral-800 dark:bg-emerald-950/40">
            <span className="text-xs font-bold uppercase tracking-wide text-green-900 dark:text-emerald-300">
              1. Salary &amp; Income
            </span>
            <div className="flex items-center gap-2 font-mono text-xs font-bold tabular-nums">
              {summary.salaryCuts > 0 && (
                <span className="text-red-600 dark:text-red-400">
                  Cuts: -{formatMoney(summary.salaryCuts, currency)}
                </span>
              )}
              <span className={summary.totalIncome >= 0 ? 'text-green-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}>
                Net: {formatMoney(summary.totalIncome, currency)}
              </span>
            </div>
          </div>

          {/* Salary & Income Pie Chart (hover any slice) */}
          <div className="flex flex-col items-center justify-center border-b border-neutral-300 bg-neutral-50/70 px-4 py-3 dark:border-neutral-800 dark:bg-[#0b0b0b]">
            <div className="relative h-[210px] w-full max-w-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={incomePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={90}
                    paddingAngle={incomePieData.length > 1 ? 2.5 : 0}
                    isAnimationActive={false}
                    onMouseEnter={(_, idx) => setHoveredIncomeIdx(idx)}
                    onMouseLeave={() => setHoveredIncomeIdx(null)}
                  >
                    {incomePieData.map((entry, idx) => (
                      <Cell
                        key={entry.id}
                        fill={entry.color}
                        stroke={isDark ? '#0b0b0b' : '#ffffff'}
                        strokeWidth={2.5}
                        fillOpacity={
                          hoveredIncomeIdx === null || hoveredIncomeIdx === idx ? 1 : 0.35
                        }
                        style={{ cursor: entry.isPlaceholder ? 'default' : 'pointer', outline: 'none' }}
                      />
                    ))}
                  </Pie>
                  {!incomePieData[0]?.isPlaceholder && (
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
                      formatter={(_value: number, name: string, item: { payload?: { signedAmount?: number; pct?: number } }) => {
                        const signed = item?.payload?.signedAmount ?? 0;
                        const prefix = signed < 0 ? '-' : '+';
                        return [
                          `${prefix}${formatMoney(Math.abs(signed), currency)} (${item?.payload?.pct ?? 0}%)`,
                          name,
                        ];
                      }}
                    />
                  )}
                </PieChart>
              </ResponsiveContainer>

              {/* Dynamic Center Readout (updates live on hover) */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                {hoveredIncome ? (
                  <>
                    <span className="max-w-[96px] truncate text-[11px] font-bold text-neutral-700 dark:text-neutral-200">
                      {hoveredIncome.name}
                    </span>
                    <span
                      className="font-mono text-sm font-extrabold tabular-nums"
                      style={{ color: hoveredIncome.color }}
                    >
                      {hoveredIncome.isCut ? '-' : '+'}
                      {formatMoney(Math.abs(hoveredIncome.signedAmount), currency)}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-neutral-500 tabular-nums dark:text-neutral-400">
                      {hoveredIncome.pct}%
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className={`font-mono text-sm font-extrabold tabular-nums ${
                        summary.totalIncome >= 0
                          ? 'text-green-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatMoney(summary.totalIncome, currency)}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Net Income
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <table className="excel-table text-xs tabular-nums">
            <thead>
              <tr className="bg-neutral-100 text-[11px] font-bold text-neutral-600 dark:bg-[#181818] dark:text-neutral-300">
                <th className="w-8 py-1.5 text-center">#</th>
                <th className="px-2 py-1.5 text-left">Source / Deduction</th>
                <th className="w-28 px-2 py-1.5 text-left">Applies To</th>
                <th className="w-28 px-2 py-1.5 text-right">Amount ({currency.symbol.trim()})</th>
                <th className="w-8 py-1.5 text-center"></th>
              </tr>
            </thead>

            <tbody>
              {/* ROW 1: MONTHLY SALARY */}
              <tr className="bg-green-50/70 dark:bg-emerald-950/30">
                <td className="bg-green-100 text-center font-mono text-[11px] font-bold text-green-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  1
                </td>
                <td className="px-2 py-1.5 font-bold text-green-950 dark:text-emerald-200">Monthly Salary</td>
                <td className="px-2 py-1.5 text-[11px] font-semibold text-green-800 dark:text-emerald-400">
                  Auto Split
                </td>
                <td className="p-0">
                  <input
                    ref={salaryInputRef}
                    type="number"
                    step="0.01"
                    placeholder="Type salary..."
                    value={primarySalary ? primarySalary.amount : ''}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      onSetSalary(Number.isNaN(val) ? 0 : val);
                    }}
                    className="excel-cell-input bg-green-100/80 text-right font-mono text-sm font-bold text-green-900 placeholder-green-600/60 dark:bg-emerald-950/60 dark:text-emerald-200 dark:placeholder-emerald-500/50"
                  />
                </td>
                <td className="bg-green-50 text-center text-[10px] font-bold text-green-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                  ★
                </td>
              </tr>

              {/* EXTRA INCOMES & SALARY CUTS (negative numbers auto-highlight red!) */}
              {otherIncomes.map((inc, idx) => {
                const isCut = inc.amount < 0;
                return (
                  <tr
                    key={inc.id}
                    className={
                      isCut
                        ? 'bg-red-50/50 hover:bg-red-50 dark:bg-red-950/30 dark:hover:bg-red-950/50'
                        : 'hover:bg-yellow-50/40 dark:hover:bg-[#191919]'
                    }
                  >
                    <td className="bg-neutral-50 text-center font-mono text-[11px] text-neutral-500 dark:bg-[#151515] dark:text-neutral-400">
                      {idx + 2}
                    </td>
                    <td className="p-0">
                      <input
                        type="text"
                        value={inc.title}
                        onChange={(e) => onUpdateIncome(inc.id, { title: e.target.value })}
                        className={`excel-cell-input font-medium ${
                          isCut ? 'text-red-800 dark:text-red-400' : 'text-neutral-900 dark:text-neutral-100'
                        }`}
                      />
                    </td>
                    <td className="p-0">
                      <select
                        value={inc.allocationMode}
                        onChange={(e) =>
                          onUpdateIncome(inc.id, {
                            allocationMode: e.target.value as AllocationMode,
                          })
                        }
                        className="excel-cell-input cursor-pointer text-[11px] text-neutral-700 dark:text-neutral-300"
                      >
                        <option value="split" className="dark:bg-[#111111]">Auto Split</option>
                        {buckets.map((b) => (
                          <option key={b.id} value={b.id} className="dark:bg-[#111111]">
                            100% {b.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-0">
                      <input
                        type="number"
                        step="0.01"
                        value={inc.amount}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          const parsed = Number.isNaN(val) ? 0 : val;
                          onUpdateIncome(inc.id, {
                            amount: parsed,
                            type: parsed < 0 ? 'cut' : inc.type === 'cut' ? 'extra' : inc.type,
                          });
                        }}
                        className={`excel-cell-input text-right font-mono font-bold ${
                          isCut ? 'text-red-700 dark:text-red-400' : 'text-green-700 dark:text-emerald-400'
                        }`}
                      />
                    </td>
                    <td className="p-0 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteIncome(inc.id)}
                        title="Remove row"
                        className="flex h-full w-full items-center justify-center py-1.5 text-neutral-400 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {/* YELLOW QUICK-ADD ROW: WORKS FOR BOTH +EXTRA INCOME AND -SALARY CUT */}
              <tr
                className="bg-yellow-50 dark:bg-yellow-950/20"
                onFocus={() => setShowAddSuggestion(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setShowAddSuggestion(false);
                  }
                }}
              >
                <td className="bg-yellow-100 text-center font-mono text-xs font-bold text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-300">
                  +
                </td>
                <td className="p-0">
                  <input
                    type="text"
                    placeholder="Add income or cut..."
                    value={extraTitle}
                    onChange={(e) => setExtraTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddExtraOrCut(e);
                    }}
                    className="excel-cell-input text-neutral-900 placeholder-neutral-500 dark:text-neutral-100 dark:placeholder-neutral-500"
                  />
                </td>
                <td className="p-0">
                  <select
                    value={extraAlloc}
                    onChange={(e) => setExtraAlloc(e.target.value as AllocationMode)}
                    className="excel-cell-input cursor-pointer text-[11px] text-neutral-700 dark:text-neutral-300"
                  >
                    <option value="split" className="dark:bg-[#111111]">Auto Split</option>
                    {buckets.map((b) => (
                      <option key={b.id} value={b.id} className="dark:bg-[#111111]">
                        100% {b.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-0">
                  <input
                    ref={extraAmountRef}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={extraAmount}
                    onChange={(e) => setExtraAmount(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddExtraOrCut(e);
                    }}
                    className={`excel-cell-input text-right font-mono font-bold placeholder-neutral-400 dark:placeholder-neutral-500 ${
                      parseFloat(extraAmount) < 0
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-green-800 dark:text-emerald-400'
                    }`}
                  />
                </td>
                <td className="p-0 text-center">
                  <button
                    type="button"
                    onClick={() => handleAddExtraOrCut()}
                    title="Add entry (Enter)"
                    className={`flex h-full w-full items-center justify-center py-1.5 text-white transition ${
                      parseFloat(extraAmount) < 0
                        ? 'bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800'
                        : 'bg-green-600 hover:bg-green-700 dark:bg-emerald-600 dark:hover:bg-emerald-700'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>

          {/* On-focus Suggestion Box (appears only when adding to salary) */}
          {showAddSuggestion && (
            <div
              onMouseDown={(e) => e.preventDefault()}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 bg-neutral-50 px-3 py-2 text-[11px] dark:border-neutral-800 dark:bg-[#141414]"
            >
              <span className="text-neutral-600 dark:text-neutral-400">
                Tip: Prefix with <b className="font-mono text-red-600 dark:text-red-400">-</b> to deduct (e.g.{' '}
                <code className="font-mono text-red-600 dark:text-red-400">-50</code>)
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {[
                  { label: '+ Bonus', title: 'Bonus', cut: false },
                  { label: '+ Freelance', title: 'Freelance', cut: false },
                  { label: '- Advance', title: 'Advance', cut: true },
                  { label: '- Deduction', title: 'Deduction', cut: true },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setExtraTitle(s.title);
                      if (s.cut) {
                        const clean = extraAmount.replace(/^-/, '');
                        setExtraAmount(clean ? `-${clean}` : '-');
                      } else if (extraAmount.startsWith('-')) {
                        setExtraAmount(extraAmount.slice(1));
                      }
                      extraAmountRef.current?.focus();
                    }}
                    className={`rounded border px-2 py-0.5 text-[10px] font-bold transition ${
                      s.cut
                        ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/80'
                        : 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/80'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: 2. DYNAMIC BUDGET SPLIT & LIVE BALANCES */}
      <div className="xl:col-span-7">
        <div className="overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#111111]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 bg-neutral-100 px-3 py-1.5 dark:border-neutral-800 dark:bg-[#181818]/90">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-neutral-800 dark:text-neutral-200">
                2. Budget Splits
              </span>
              {!splitBalanced && (
                <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  Total {splitSum}% ≠ 100%
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {summary.totalSpent > 0 && (
                <div className="flex overflow-hidden rounded border border-neutral-300 bg-white text-[10px] font-bold dark:border-neutral-700 dark:bg-[#111111]">
                  <button
                    type="button"
                    onClick={() => {
                      setSplitPieMode('actual');
                      setHoveredSplitIdx(null);
                    }}
                    className={`px-2 py-0.5 transition ${
                      effectiveSplitPieMode === 'actual'
                        ? 'bg-green-700 text-white dark:bg-emerald-600'
                        : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#1c1c1c]'
                    }`}
                  >
                    Actual
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSplitPieMode('planned');
                      setHoveredSplitIdx(null);
                    }}
                    className={`px-2 py-0.5 transition ${
                      effectiveSplitPieMode === 'planned'
                        ? 'bg-green-700 text-white dark:bg-emerald-600'
                        : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#1c1c1c]'
                    }`}
                  >
                    Planned
                  </button>
                </div>
              )}

              {!splitBalanced && (
                <button
                  type="button"
                  onClick={onAutoBalanceSplit}
                  className="flex items-center gap-1 rounded border border-green-700 bg-green-600 px-2 py-0.5 text-[11px] font-bold text-white transition hover:bg-green-700 dark:border-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                  title="Automatically scale all splits to equal 100%"
                >
                  <Scale className="h-3 w-3" /> Auto-Balance 100%
                </button>
              )}
            </div>
          </div>

          {/* Category Percentage Pie Chart above the Percentages Table */}
          <div className="flex flex-col items-center justify-center border-b border-neutral-300 bg-neutral-50/70 px-4 py-3 dark:border-neutral-800 dark:bg-[#0b0b0b]">
            <div className="relative h-[210px] w-full max-w-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={splitPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={90}
                    paddingAngle={splitPieData.length > 1 ? 2.5 : 0}
                    isAnimationActive={false}
                    onMouseEnter={(_, idx) => setHoveredSplitIdx(idx)}
                    onMouseLeave={() => setHoveredSplitIdx(null)}
                    onClick={(_, idx) => {
                      const target = splitPieData[idx];
                      if (target && !target.isUnallocated && !target.isExtra) {
                        onFocusBucketTable(target.id);
                      }
                    }}
                  >
                    {splitPieData.map((entry, idx) => (
                      <Cell
                        key={entry.id}
                        fill={entry.color}
                        stroke={isDark ? '#0b0b0b' : '#ffffff'}
                        strokeWidth={2.5}
                        fillOpacity={
                          hoveredSplitIdx === null || hoveredSplitIdx === idx ? 1 : 0.35
                        }
                        style={{
                          cursor: entry.isUnallocated || entry.isExtra ? 'default' : 'pointer',
                          outline: 'none',
                        }}
                      />
                    ))}
                  </Pie>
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
                    formatter={(value: number, name: string, item: { payload?: { amount?: number } }) => [
                      `${value}% · ${formatMoney(item?.payload?.amount ?? 0, currency)}`,
                      name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Dynamic Center Readout (updates live on hover) */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                {hoveredSplit ? (
                  <>
                    <span className="max-w-[96px] truncate text-[11px] font-bold text-neutral-700 dark:text-neutral-200">
                      {hoveredSplit.name}
                    </span>
                    <span
                      className="font-mono text-base font-extrabold tabular-nums"
                      style={{
                        color: hoveredSplit.isUnallocated
                          ? isDark
                            ? '#a3a3a3'
                            : '#525252'
                          : hoveredSplit.color,
                      }}
                    >
                      {hoveredSplit.value}%
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-neutral-500 tabular-nums dark:text-neutral-400">
                      {formatMoney(hoveredSplit.amount, currency)}
                    </span>
                  </>
                ) : effectiveSplitPieMode === 'actual' ? (
                  <>
                    <span
                      className={`font-mono text-sm font-extrabold tabular-nums ${
                        summary.totalRemaining >= 0
                          ? 'text-green-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatMoney(summary.totalRemaining, currency)}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      {summary.totalRemaining >= 0 ? 'Extra Left' : 'Over Budget'}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className={`font-mono text-lg font-extrabold tabular-nums ${
                        splitBalanced
                          ? 'text-green-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {splitSum}%
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Allocated
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <table className="excel-table text-xs tabular-nums">
            <thead>
              <tr className="bg-neutral-50 text-[11px] font-bold text-neutral-600 dark:bg-[#181818] dark:text-neutral-300">
                <th className="w-8 py-1.5 text-center" title="Click dot to change color">
                  Clr
                </th>
                <th className="px-2 py-1.5 text-left">Bucket Name (Editable)</th>
                <th className="w-20 px-2 py-1.5 text-center">Split %</th>
                <th className="w-24 px-2 py-1.5 text-right">Budget</th>
                <th className="w-24 px-2 py-1.5 text-right">Cut</th>
                <th className="w-24 px-2 py-1.5 text-right">Left</th>
                <th className="w-28 px-2 py-1.5 text-left">Used</th>
                <th className="w-8 py-1.5 text-center"></th>
              </tr>
            </thead>

            <tbody>
              {buckets.map((b) => {
                const m = summary.bucketMap[b.id];
                const theme = getBucketTheme(b.color);
                const isVisible = visibleBucketIds.includes(b.id);
                const pctUsed = m ? m.utilizationPct : 0;
                const barWidth = Math.min(100, Math.max(0, pctUsed));
                const othersSum = splitSum - (Number(b.splitPercent) || 0);
                const maxAllowed = Math.max(0, Math.round((100 - othersSum) * 100) / 100);

                return (
                  <tr
                    key={b.id}
                    className={
                      m?.isOverBudget
                        ? 'bg-red-50/70 dark:bg-red-950/40'
                        : 'hover:bg-neutral-50 dark:hover:bg-[#191919]'
                    }
                  >
                    {/* Color Dot (Click to cycle visibility colors!) */}
                    <td className="p-0 text-center">
                      <button
                        type="button"
                        onClick={() => cycleBucketColor(b)}
                        title={`Color: ${theme.label} — click to change color`}
                        className="flex h-full w-full items-center justify-center py-1.5 hover:bg-neutral-100 dark:hover:bg-[#1c1c1c]"
                      >
                        <span
                          className={`h-4 w-4 rounded-sm border border-neutral-400 shadow-xs dark:border-neutral-500 ${theme.dotClass}`}
                        />
                      </button>
                    </td>

                    {/* Editable Bucket Name + View Table Shortcut */}
                    <td className={`p-0 ${theme.bgClass}`}>
                      <div className="flex items-center">
                        <input
                          type="text"
                          value={b.name}
                          onChange={(e) => onUpdateBucket(b.id, { name: e.target.value })}
                          className={`excel-cell-input font-bold ${theme.textClass}`}
                        />
                        <button
                          type="button"
                          onClick={() => onFocusBucketTable(b.id)}
                          title={isVisible ? 'Table currently shown below' : 'Show this bucket table below'}
                          className={`mr-1.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                            isVisible
                              ? 'bg-white/80 text-neutral-700 dark:bg-[#181818] dark:text-neutral-200'
                              : 'bg-neutral-800 text-white hover:bg-neutral-700 dark:bg-[#222222] dark:hover:bg-neutral-600'
                          }`}
                        >
                          {isVisible ? 'Shown' : 'View'}
                        </button>
                      </div>
                    </td>

                    {/* Editable Split % (Strictly capped so total <= 100%) */}
                    <td className="p-0">
                      <div className="flex items-center justify-center">
                        <input
                          type="number"
                          min={0}
                          max={maxAllowed}
                          value={b.splitPercent}
                          title={`Max allowed right now: ${maxAllowed}%`}
                          onChange={(e) => {
                            const raw = Number(e.target.value) || 0;
                            const clamped = Math.max(0, Math.min(maxAllowed, raw));
                            onUpdateBucket(b.id, { splitPercent: clamped });
                          }}
                          className="excel-cell-input w-12 text-center font-mono font-bold text-neutral-900 dark:text-neutral-100"
                        />
                        <span className="pr-1.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">%</span>
                      </div>
                    </td>

                    <td className="px-2 py-1.5 text-right font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatMoney(m?.allocated ?? 0, currency)}
                    </td>

                    <td className="px-2 py-1.5 text-right font-mono font-semibold text-red-600 dark:text-red-400">
                      -{formatMoney(m?.spent ?? 0, currency)}
                    </td>

                    <td
                      className={`px-2 py-1.5 text-right font-mono font-bold ${
                        m?.isOverBudget
                          ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                          : 'bg-green-50 text-green-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      }`}
                    >
                      {formatMoney(m?.remaining ?? 0, currency)}
                    </td>

                    {/* Used % — the ONLY % allowed to exceed 100% to alert overspending! */}
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 flex-1 overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#181818]">
                          <div
                            className={`h-full transition-all duration-200 ${
                              m?.isOverBudget ? 'bg-red-600' : theme.barClass
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span
                          className={`w-10 text-right font-mono text-[10px] font-bold ${
                            pctUsed > 100 ? 'text-red-700 dark:text-red-400' : 'text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {formatPercent(pctUsed, 0)}
                        </span>
                      </div>
                    </td>

                    {/* Delete Bucket */}
                    <td className="p-0 text-center">
                      <button
                        type="button"
                        disabled={buckets.length <= 1}
                        onClick={() => onDeleteBucket(b.id)}
                        title={
                          buckets.length <= 1
                            ? 'Must keep at least 1 budget split'
                            : `Delete "${b.name}" bucket`
                        }
                        className="flex h-full w-full items-center justify-center py-1.5 text-neutral-400 transition hover:bg-red-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-25 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {/* ADD NEW BUCKET SPLIT ROW (YELLOW) */}
              <tr className="bg-yellow-50 dark:bg-yellow-950/20">
                <td className="p-0 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      const idx = BUCKET_COLOR_KEYS.indexOf(newBucketColor);
                      setNewBucketColor(
                        BUCKET_COLOR_KEYS[(idx + 1) % BUCKET_COLOR_KEYS.length]
                      );
                    }}
                    title={`New bucket color: ${BUCKET_COLORS[newBucketColor].label} (click to cycle)`}
                    className="flex h-full w-full items-center justify-center py-1.5"
                  >
                    <span
                      className={`h-4 w-4 rounded-sm border border-neutral-500 ${BUCKET_COLORS[newBucketColor].dotClass}`}
                    />
                  </button>
                </td>
                <td className="p-0">
                  <input
                    type="text"
                    placeholder="+ Add new split (e.g. Car, Travel, Family)..."
                    value={newBucketName}
                    onChange={(e) => setNewBucketName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateBucket(e);
                    }}
                    className="excel-cell-input text-neutral-900 placeholder-neutral-500 dark:text-neutral-100 dark:placeholder-neutral-500"
                  />
                </td>
                <td className="p-0">
                  <div className="flex items-center justify-center">
                    <input
                      type="number"
                      min={0}
                      max={availablePct}
                      value={newBucketPct}
                      title={`Available unallocated split: ${availablePct}%`}
                      onChange={(e) => {
                        const raw = parseFloat(e.target.value);
                        if (Number.isNaN(raw)) {
                          setNewBucketPct('');
                          return;
                        }
                        setNewBucketPct(String(Math.max(0, Math.min(availablePct, raw))));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCreateBucket(e);
                      }}
                      className="excel-cell-input w-12 text-center font-mono font-bold text-neutral-900 dark:text-neutral-100"
                    />
                    <span className="pr-1.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">%</span>
                  </div>
                </td>
                <td colSpan={4} className="px-2 py-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                  {availablePct > 0
                    ? `${availablePct}% available to assign`
                    : '100% allocated — lower another split to assign % here'}
                </td>
                <td className="p-0 text-center">
                  <button
                    type="button"
                    onClick={() => handleCreateBucket()}
                    title="Add new budget split (Enter)"
                    className="flex h-full w-full items-center justify-center bg-green-600 py-1.5 text-white transition hover:bg-green-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>
                </td>
              </tr>

              {/* TOTAL SUMMARY ROW */}
              <tr className="bg-neutral-100 font-bold dark:bg-[#181818]/90">
                <td className="text-center text-[11px] text-neutral-500 dark:text-neutral-400">Σ</td>
                <td className="px-2 py-2 text-neutral-900 dark:text-neutral-100">TOTAL MONTH</td>
                <td
                  className={`px-2 py-2 text-center font-mono ${
                    splitBalanced ? 'text-green-700 dark:text-emerald-400' : 'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/60 dark:text-yellow-300'
                  }`}
                >
                  {splitSum}%
                </td>
                <td className="px-2 py-2 text-right font-mono text-green-800 dark:text-emerald-300">
                  {formatMoney(summary.totalIncome, currency)}
                </td>
                <td className="px-2 py-2 text-right font-mono text-red-700 dark:text-red-400">
                  -{formatMoney(summary.totalSpent, currency)}
                </td>
                <td
                  className={`px-2 py-2 text-right font-mono ${
                    summary.totalRemaining < 0
                      ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                      : 'bg-green-100 text-green-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {formatMoney(summary.totalRemaining, currency)}
                </td>
                <td colSpan={2} className="px-2 py-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                  {availablePct > 0 ? `${availablePct}% unallocated` : `${buckets.length} buckets`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
