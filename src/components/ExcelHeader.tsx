import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Moon,
  Sun,
} from 'lucide-react';
import { CURRENCY_PRESETS, CurrencyConfig, ThemeMode } from '../types/finance';
import { getMonthLabel } from '../lib/calculations';

interface ExcelHeaderProps {
  activeMonth: string;
  availableMonths: string[];
  currency: CurrencyConfig;
  theme?: ThemeMode;
  isDark?: boolean;
  onToggleTheme?: () => void;
  onSelectMonth: (monthKey: string) => void;
  onShiftMonth: (delta: number) => void;
  onChangeCurrency: (currency: CurrencyConfig) => void;
  onExportCsv: () => void;
}

export const ExcelHeader: React.FC<ExcelHeaderProps> = ({
  activeMonth,
  availableMonths,
  currency,
  theme = 'system',
  isDark = false,
  onToggleTheme,
  onSelectMonth,
  onShiftMonth,
  onChangeCurrency,
  onExportCsv,
}) => {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b-2 border-green-800 bg-green-700 px-4 text-white transition-colors duration-200 select-none dark:border-neutral-800 dark:bg-[#0c0c0c]">
      {/* Brand */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded bg-white text-green-700 shadow-sm dark:bg-neutral-900 dark:text-emerald-400 dark:ring-1 dark:ring-neutral-800">
          <FileSpreadsheet className="h-4 w-4" strokeWidth={2.5} />
        </div>
        <span className="text-sm font-bold tracking-tight dark:text-neutral-100">
          Monthly Finance Sheet
        </span>
      </div>

      {/* Center: Month Navigation */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          className="flex h-7 w-7 items-center justify-center rounded bg-green-800/80 text-white transition hover:bg-green-900 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-1 dark:ring-neutral-800 dark:hover:bg-neutral-800 dark:hover:text-white"
          title="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <select
          value={activeMonth}
          onChange={(e) => onSelectMonth(e.target.value)}
          className="h-7 cursor-pointer rounded border border-green-500 bg-white px-2.5 text-xs font-bold text-neutral-900 outline-none focus:ring-2 focus:ring-yellow-300 dark:border-neutral-800 dark:bg-[#141414] dark:text-neutral-100 dark:focus:ring-emerald-500/40"
        >
          {availableMonths.map((mk) => (
            <option key={mk} value={mk}>
              {getMonthLabel(mk)}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          className="flex h-7 w-7 items-center justify-center rounded bg-green-800/80 text-white transition hover:bg-green-900 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-1 dark:ring-neutral-800 dark:hover:bg-neutral-800 dark:hover:text-white"
          title="Next month (carries over recurring salary & splits if new)"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Right: Currency + Demo Reset + Theme Toggle + Export CSV */}
      <div className="flex items-center gap-2">
        <select
          value={currency.code}
          onChange={(e) => {
            const found = CURRENCY_PRESETS.find((c) => c.code === e.target.value);
            if (found) onChangeCurrency(found);
          }}
          title="Currency"
          className="h-7 cursor-pointer rounded border border-green-500 bg-white px-2 text-xs font-bold text-neutral-900 outline-none focus:ring-2 focus:ring-yellow-300 dark:border-neutral-800 dark:bg-[#141414] dark:text-neutral-100 dark:focus:ring-emerald-500/40"
        >
          {CURRENCY_PRESETS.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.symbol.trim()})
            </option>
          ))}
        </select>

        {/* 1-Click Dark/Light Mode Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex h-7 items-center gap-1.5 rounded bg-green-800/80 px-2.5 text-xs font-bold text-white transition hover:bg-green-900 dark:bg-[#161616] dark:text-neutral-200 dark:ring-1 dark:ring-neutral-800 dark:hover:bg-neutral-800"
          title={`Theme: currently ${theme} mode (Click to toggle)`}
        >
          {isDark ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-neutral-100" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          className="flex h-7 items-center gap-1 rounded bg-white px-2.5 text-xs font-bold text-green-800 transition hover:bg-green-50 dark:bg-[#161616] dark:text-emerald-400 dark:ring-1 dark:ring-neutral-800 dark:hover:bg-neutral-800"
          title="Download this month as Excel CSV"
        >
          <Download className="h-3.5 w-3.5" /> CSV
        </button>
      </div>
    </header>
  );
};
