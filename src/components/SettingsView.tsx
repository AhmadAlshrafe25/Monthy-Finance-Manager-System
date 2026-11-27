import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  Globe,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AppSettings,
  BucketConfig,
  CURRENCY_PRESETS,
  CurrencyConfig,
  getBucketTheme,
} from '../types/finance';
import {
  DEFAULT_EXCHANGE_RATES,
  fetchLiveExchangeRates,
} from '../lib/currency';
import { FALLBACK_CATEGORIES } from '../lib/seed';
import { CloudStatus } from '../lib/cloud';
import { CloudSyncPanel } from './CloudSyncPanel';

interface SettingsViewProps {
  buckets: BucketConfig[];
  settings: AppSettings;
  stats: {
    monthCount: number;
    incomeCount: number;
    expenseCount: number;
  };
  cloudStatus: CloudStatus;
  cloudSyncing: boolean;
  onUpdateSettings: (next: AppSettings) => void;
  onChangeCurrency: (currency: CurrencyConfig) => void;
  onSaveBucketsAsDefault: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportJson: () => void;
  onResetAllData: () => void;
  onPickCloudFolder: () => void;
  onConnectCloudFolder: (dir: string) => void;
  onConnectGoogle: (clientId: string, clientSecret: string) => Promise<void>;
  onConnectOneDrive: (clientId: string) => Promise<void>;
  onCloudPush: () => void;
  onCloudPull: () => void;
  onCloudDisconnect: () => void;
  onCloudToggleAutoSync: (enabled: boolean) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  buckets,
  settings,
  stats,
  cloudStatus,
  cloudSyncing,
  onUpdateSettings,
  onChangeCurrency,
  onSaveBucketsAsDefault,
  onExportJson,
  onExportCsv,
  onImportJson,
  onResetAllData,
  onPickCloudFolder,
  onConnectCloudFolder,
  onConnectGoogle,
  onConnectOneDrive,
  onCloudPush,
  onCloudPull,
  onCloudDisconnect,
  onCloudToggleAutoSync,
}) => {
  const [selectedBucketId, setSelectedBucketId] = useState<string>(buckets[0]?.id || 'mandatory');
  const [newCategory, setNewCategory] = useState('');
  const [showRates, setShowRates] = useState(false);
  const [fetchingRates, setFetchingRates] = useState(false);
  const [rateFeedback, setRateFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!buckets.some((b) => b.id === selectedBucketId) && buckets[0]) {
      setSelectedBucketId(buckets[0].id);
    }
  }, [buckets, selectedBucketId]);

  const rates = settings.exchangeRates || DEFAULT_EXCHANGE_RATES;
  const autoConvert = settings.autoConvertOnCurrencySwitch ?? true;
  const autoCarry = settings.autoCarryOverNextMonth ?? true;
  const maxTables = settings.maxVisibleTables ?? 3;
  const currentTheme = settings.theme || 'system';

  const handleRateChange = (code: string, raw: string) => {
    const num = parseFloat(raw);
    if (Number.isNaN(num) || num <= 0) return;
    onUpdateSettings({
      ...settings,
      exchangeRates: {
        ...rates,
        [code]: num,
      },
    });
  };

  const handleFetchLiveRates = async () => {
    setFetchingRates(true);
    setRateFeedback(null);
    const live = await fetchLiveExchangeRates();
    setFetchingRates(false);
    if (live) {
      onUpdateSettings({ ...settings, exchangeRates: live });
      setRateFeedback('Rates updated');
    } else {
      setRateFeedback('Offline — using saved rates');
    }
    window.setTimeout(() => setRateFeedback(null), 3500);
  };

  const handleResetRates = () => {
    onUpdateSettings({
      ...settings,
      exchangeRates: { ...DEFAULT_EXCHANGE_RATES },
    });
    setRateFeedback('Reset to defaults');
    window.setTimeout(() => setRateFeedback(null), 2500);
  };

  const activeBucket = buckets.find((b) => b.id === selectedBucketId) || buckets[0];
  const activeCategories = activeBucket
    ? settings.categories[activeBucket.id] || FALLBACK_CATEGORIES
    : FALLBACK_CATEGORIES;

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBucket) return;
    const val = newCategory.trim();
    if (!val || activeCategories.includes(val)) return;
    onUpdateSettings({
      ...settings,
      categories: {
        ...settings.categories,
        [activeBucket.id]: [...activeCategories, val],
      },
    });
    setNewCategory('');
  };

  const handleRemoveCategory = (cat: string) => {
    if (!activeBucket || activeCategories.length <= 1) return;
    onUpdateSettings({
      ...settings,
      categories: {
        ...settings.categories,
        [activeBucket.id]: activeCategories.filter((c) => c !== cat),
      },
    });
  };

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 lg:grid-cols-12">
      {/* LEFT COLUMN: GENERAL + EXPENSE CATEGORIES */}
      <div className="space-y-4 lg:col-span-7">
        {/* 1. General Preferences */}
        <section className="overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#111111]">
          <div className="flex items-center gap-2 border-b border-neutral-300 bg-neutral-100 px-3 py-2 dark:border-neutral-800 dark:bg-[#181818]/90">
            <Sliders className="h-4 w-4 text-green-700 dark:text-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-wide text-neutral-800 dark:text-neutral-200">
              General
            </span>
          </div>

          <div className="divide-y divide-neutral-200 text-xs dark:divide-neutral-800">
            {/* Appearance */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
              <div>
                <div className="font-bold text-neutral-900 dark:text-neutral-100">Theme</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Choose light mode, smooth black, or match your PC
                </div>
              </div>
              <div className="inline-flex overflow-hidden rounded border border-neutral-300 dark:border-neutral-800">
                {(['light', 'dark', 'system'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, theme: m })}
                    className={`px-3 py-1 text-[11px] font-bold transition ${
                      currentTheme === m
                        ? 'bg-green-600 text-white dark:bg-emerald-600'
                        : 'bg-white text-neutral-600 hover:bg-neutral-50 dark:bg-[#181818] dark:text-neutral-300 dark:hover:bg-[#222222]'
                    }`}
                  >
                    {m === 'light' ? 'Light' : m === 'dark' ? 'Dark' : 'System'}
                  </button>
                ))}
              </div>
            </div>

            {/* Currency */}
            <div className="space-y-2.5 px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-neutral-900 dark:text-neutral-100">Currency</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Pick your currency for all salaries and expenses
                  </div>
                </div>
                <select
                  value={settings.currency.code}
                  onChange={(e) => {
                    const found = CURRENCY_PRESETS.find((c) => c.code === e.target.value);
                    if (found) onChangeCurrency(found);
                  }}
                  className="h-8 cursor-pointer rounded border border-neutral-300 bg-white px-2.5 text-xs font-bold text-neutral-900 outline-none focus:border-green-600 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-100"
                >
                  {CURRENCY_PRESETS.map((c) => (
                    <option key={c.code} value={c.code} className="dark:bg-[#111111]">
                      {c.code} ({c.symbol.trim()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                  <input
                    type="checkbox"
                    checked={autoConvert}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        autoConvertOnCurrencySwitch: e.target.checked,
                      })
                    }
                    className="h-3.5 w-3.5 accent-green-700 dark:accent-emerald-500"
                  />
                  Convert existing amounts when switching currency
                </label>

                <button
                  type="button"
                  onClick={() => setShowRates((v) => !v)}
                  className="flex items-center gap-1 text-[11px] font-semibold text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                >
                  {showRates ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  Edit exchange rates
                </button>
              </div>

              {showRates && (
                <div className="space-y-2 rounded border border-neutral-200 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-[#0d0d0d]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                      Value per 1 USD
                    </span>
                    <div className="flex items-center gap-1.5">
                      {rateFeedback && (
                        <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {rateFeedback}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={fetchingRates}
                        onClick={handleFetchLiveRates}
                        className="flex items-center gap-1 rounded border border-neutral-300 bg-white px-2 py-0.5 text-[10px] font-bold text-neutral-700 hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:bg-[#181818] dark:text-neutral-200"
                      >
                        <Globe className={`h-3 w-3 ${fetchingRates ? 'animate-spin' : ''}`} />
                        {fetchingRates ? 'Updating...' : 'Refresh Live'}
                      </button>
                      <button
                        type="button"
                        onClick={handleResetRates}
                        className="flex items-center gap-1 rounded border border-neutral-300 bg-white px-2 py-0.5 text-[10px] font-bold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-[#181818] dark:text-neutral-200"
                      >
                        <RotateCcw className="h-3 w-3" /> Reset
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {CURRENCY_PRESETS.filter((c) => c.code !== 'USD').map((curr) => (
                      <label
                        key={curr.code}
                        className="flex items-center justify-between gap-1 rounded border border-neutral-200 bg-white px-2 py-1 dark:border-neutral-800 dark:bg-[#141414]"
                      >
                        <span className="font-mono text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                          {curr.code}
                        </span>
                        <input
                          type="number"
                          step="0.001"
                          min="0.0001"
                          value={rates[curr.code] ?? DEFAULT_EXCHANGE_RATES[curr.code] ?? 1}
                          onChange={(e) => handleRateChange(curr.code, e.target.value)}
                          className="w-16 bg-transparent text-right font-mono text-[11px] font-semibold text-neutral-900 outline-none dark:text-neutral-100"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* New Months */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
              <div>
                <div className="font-bold text-neutral-900 dark:text-neutral-100">
                  Carry Over to New Months
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Automatically copy your salary and budget splits when starting a new month
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    autoCarryOverNextMonth: !autoCarry,
                  })
                }
                className={`rounded border px-3 py-1 text-[11px] font-bold transition ${
                  autoCarry
                    ? 'border-green-700 bg-green-600 text-white dark:border-emerald-700 dark:bg-emerald-600'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-300'
                }`}
              >
                {autoCarry ? 'On' : 'Off'}
              </button>
            </div>

            {/* Tables Shown at Once */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
              <div>
                <div className="font-bold text-neutral-900 dark:text-neutral-100">
                  Expense Tables per Row
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  How many expense tables to show side-by-side
                </div>
              </div>
              <div className="inline-flex overflow-hidden rounded border border-neutral-300 dark:border-neutral-800">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, maxVisibleTables: n })
                    }
                    className={`px-3 py-1 font-mono text-xs font-bold transition ${
                      maxTables === n
                        ? 'bg-green-600 text-white dark:bg-emerald-600'
                        : 'bg-white text-neutral-700 hover:bg-neutral-50 dark:bg-[#181818] dark:text-neutral-300 dark:hover:bg-[#222222]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Save Default Splits */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
              <div>
                <div className="font-bold text-neutral-900 dark:text-neutral-100">
                  Default Budget Splits
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Save your current {buckets.length} splits &amp; colors as the default for future months
                </div>
              </div>
              <button
                type="button"
                onClick={onSaveBucketsAsDefault}
                className="inline-flex items-center gap-1.5 rounded border border-green-700 bg-green-50 px-3 py-1.5 text-[11px] font-bold text-green-800 transition hover:bg-green-600 hover:text-white dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-700 dark:hover:text-white"
              >
                <Save className="h-3.5 w-3.5" /> Save Default
              </button>
            </div>
          </div>
        </section>

        {/* 2. Expense Categories */}
        <section className="overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#111111]">
          <div className="flex items-center justify-between border-b border-neutral-300 bg-neutral-100 px-3 py-2 dark:border-neutral-800 dark:bg-[#181818]/90">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-green-700 dark:text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wide text-neutral-800 dark:text-neutral-200">
                Expense Categories
              </span>
            </div>
            <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {activeCategories.length} items
            </span>
          </div>

          {/* Bucket selector tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-neutral-200 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-[#0d0d0d]">
            {buckets.map((b) => {
              const theme = getBucketTheme(b.color);
              const selected = activeBucket?.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBucketId(b.id)}
                  className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition ${
                    selected
                      ? theme.headerBgClass + ' border-transparent shadow-xs'
                      : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-300 dark:hover:bg-[#222222]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      selected ? 'bg-white' : theme.dotClass
                    }`}
                  />
                  {b.name}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleAddCategory}
            className="flex border-b border-neutral-300 bg-yellow-50 dark:border-neutral-800 dark:bg-yellow-950/20"
          >
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder={`Add a category to ${activeBucket?.name || 'this budget'}...`}
              className="excel-cell-input flex-1 text-xs text-neutral-900 placeholder-neutral-500 dark:text-neutral-100 dark:placeholder-neutral-500"
            />
            <button
              type="submit"
              className="flex items-center gap-1 bg-green-600 px-3 text-xs font-bold text-white transition hover:bg-green-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="max-h-52 overflow-y-auto">
            <table className="excel-table text-xs">
              <tbody>
                {activeCategories.map((cat, idx) => (
                  <tr key={cat} className="hover:bg-yellow-50/40 dark:hover:bg-[#191919]">
                    <td className="w-8 bg-neutral-50 py-1.5 text-center font-mono text-[11px] text-neutral-500 dark:bg-[#151515] dark:text-neutral-400">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-1.5 font-medium text-neutral-800 dark:text-neutral-200">
                      {cat}
                    </td>
                    <td className="w-9 p-0 text-center">
                      <button
                        type="button"
                        disabled={activeCategories.length <= 1}
                        onClick={() => handleRemoveCategory(cat)}
                        title="Remove category"
                        className="flex h-full w-full items-center justify-center py-1.5 text-neutral-400 transition hover:bg-red-100 hover:text-red-600 disabled:opacity-25 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* RIGHT COLUMN: CLOUD SYNC + YOUR DATA & BACKUPS */}
      <div className="space-y-4 lg:col-span-5">
        <CloudSyncPanel
          status={cloudStatus}
          syncing={cloudSyncing}
          onPickFolder={onPickCloudFolder}
          onConnectDetectedFolder={onConnectCloudFolder}
          onConnectGoogle={onConnectGoogle}
          onConnectOneDrive={onConnectOneDrive}
          onPush={onCloudPush}
          onPull={onCloudPull}
          onDisconnect={onCloudDisconnect}
          onToggleAutoSync={onCloudToggleAutoSync}
        />

        {/* 3. Your Data & Backups */}
        <section className="overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#111111]">
          <div className="flex items-center gap-2 border-b border-neutral-300 bg-neutral-100 px-3 py-2 dark:border-neutral-800 dark:bg-[#181818]/90">
            <Database className="h-4 w-4 text-green-700 dark:text-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-wide text-neutral-800 dark:text-neutral-200">
              Data &amp; Backups
            </span>
          </div>

          {/* Clean stats strip */}
          <div className="grid grid-cols-3 border-b border-neutral-200 bg-neutral-50 text-center tabular-nums dark:border-neutral-800 dark:bg-[#141414]">
            <div className="border-r border-neutral-200 py-2.5 dark:border-neutral-800">
              <div className="font-mono text-base font-bold text-neutral-900 dark:text-neutral-100">
                {stats.monthCount}
              </div>
              <div className="text-[10px] font-semibold uppercase text-neutral-500 dark:text-neutral-400">
                Months
              </div>
            </div>
            <div className="border-r border-neutral-200 py-2.5 dark:border-neutral-800">
              <div className="font-mono text-base font-bold text-green-700 dark:text-emerald-400">
                {stats.incomeCount}
              </div>
              <div className="text-[10px] font-semibold uppercase text-neutral-500 dark:text-neutral-400">
                Income
              </div>
            </div>
            <div className="py-2.5">
              <div className="font-mono text-base font-bold text-neutral-900 dark:text-neutral-100">
                {stats.expenseCount}
              </div>
              <div className="text-[10px] font-semibold uppercase text-neutral-500 dark:text-neutral-400">
                Expenses
              </div>
            </div>
          </div>

          <div className="space-y-3 p-3.5">
            <button
              type="button"
              onClick={onExportCsv}
              className="flex w-full items-center justify-center gap-1.5 rounded bg-green-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-green-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" /> Export to Excel
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="flex items-center justify-center gap-1.5 rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-bold text-neutral-800 transition hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-200 dark:hover:bg-[#222222]"
              >
                <Download className="h-3.5 w-3.5 text-green-700 dark:text-emerald-400" /> Save Backup
              </button>
              <button
                type="button"
                onClick={onImportJson}
                className="flex items-center justify-center gap-1.5 rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-bold text-neutral-800 transition hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-200 dark:hover:bg-[#222222]"
              >
                <Upload className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /> Restore Backup
              </button>
            </div>

            <div className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/60"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Start Fresh (Clear All Data)
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded border border-red-300 bg-red-50 px-3 py-2 dark:border-red-900/60 dark:bg-red-950/50">
                  <span className="text-xs font-bold text-red-800 dark:text-red-300">
                    Clear all months?
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllData();
                        setConfirmReset(false);
                      }}
                      className="rounded bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700"
                    >
                      Yes, Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
