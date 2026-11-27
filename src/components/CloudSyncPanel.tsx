import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Copy,
  FolderSync,
  Loader2,
  Unlink,
} from 'lucide-react';
import { CloudStatus } from '../lib/cloud';

interface CloudSyncPanelProps {
  status: CloudStatus;
  syncing: boolean;
  onPickFolder: () => void;
  onConnectDetectedFolder: (dir: string) => void;
  onConnectGoogle: (clientId: string, clientSecret: string) => Promise<void>;
  onConnectOneDrive: (clientId: string) => Promise<void>;
  onPush: () => void;
  onPull: () => void;
  onDisconnect: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
}

type ApiTab = 'google' | 'onedrive';

export const CloudSyncPanel: React.FC<CloudSyncPanelProps> = ({
  status,
  syncing,
  onPickFolder,
  onConnectDetectedFolder,
  onConnectGoogle,
  onConnectOneDrive,
  onPush,
  onPull,
  onDisconnect,
  onToggleAutoSync,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [apiTab, setApiTab] = useState<ApiTab>('google');
  const [googleClientId, setGoogleClientId] = useState(status.googleClientId || '');
  const [googleClientSecret, setGoogleClientSecret] = useState('');
  const [onedriveClientId, setOnedriveClientId] = useState(status.onedriveClientId || '');
  const [connecting, setConnecting] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);

  React.useEffect(() => {
    if (status.googleClientId && !googleClientId) setGoogleClientId(status.googleClientId);
    if (status.onedriveClientId && !onedriveClientId) setOnedriveClientId(status.onedriveClientId);
  }, [status.googleClientId, status.onedriveClientId]);

  const copyRedirectUri = () => {
    navigator.clipboard?.writeText(status.redirectUri);
    setCopiedUri(true);
    window.setTimeout(() => setCopiedUri(false), 1800);
  };

  const handleGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleClientId.trim()) return;
    setConnecting(true);
    try {
      await onConnectGoogle(googleClientId.trim(), googleClientSecret.trim());
    } finally {
      setConnecting(false);
    }
  };

  const handleOneDriveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onedriveClientId.trim()) return;
    setConnecting(true);
    try {
      await onConnectOneDrive(onedriveClientId.trim());
    } finally {
      setConnecting(false);
    }
  };

  const providerLabel =
    status.provider === 'google'
      ? 'Google Drive'
      : status.provider === 'onedrive'
      ? 'OneDrive'
      : status.provider === 'folder'
      ? 'Sync Folder'
      : 'Local Only';

  const lastSyncedLabel = status.lastSyncedAt
    ? new Date(status.lastSyncedAt).toLocaleString()
    : 'Not synced yet';

  return (
    <section className="overflow-hidden border border-neutral-300 bg-white dark:border-neutral-800 dark:bg-[#111111]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-neutral-300 bg-neutral-100 px-3 py-2 dark:border-neutral-800 dark:bg-[#181818]/90">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-green-700 dark:text-emerald-400" />
          <span className="text-xs font-bold uppercase tracking-wide text-neutral-800 dark:text-neutral-200">
            Cloud Sync
          </span>
        </div>

        <span
          className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold ${
            status.connected
              ? 'bg-green-100 text-green-800 dark:bg-emerald-950/70 dark:text-emerald-300'
              : 'bg-neutral-200 text-neutral-600 dark:bg-[#222222] dark:text-neutral-400'
          }`}
        >
          {status.connected ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-green-600 dark:text-emerald-400" />
              {providerLabel}
            </>
          ) : (
            <>
              <CloudOff className="h-3 w-3" /> Local Only
            </>
          )}
        </span>
      </div>

      {/* CONNECTED STATE */}
      {status.connected ? (
        <div className="space-y-3 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-green-200 bg-green-50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="min-w-0 space-y-0.5">
              <div className="font-bold text-green-900 dark:text-emerald-200">
                Backed up to {providerLabel}
              </div>
              <div className="truncate text-[11px] text-neutral-600 dark:text-neutral-400">
                Last synced: <b className="text-neutral-800 dark:text-neutral-200">{lastSyncedLabel}</b>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded border border-green-300 bg-white px-2.5 py-1.5 font-bold text-neutral-800 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-200">
              <input
                type="checkbox"
                checked={status.autoSync}
                onChange={(e) => onToggleAutoSync(e.target.checked)}
                className="h-3.5 w-3.5 accent-green-700 dark:accent-emerald-500"
              />
              Auto-sync
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncing}
              onClick={onPush}
              className="flex items-center gap-1.5 rounded bg-green-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-green-700 disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CloudUpload className="h-3.5 w-3.5" />
              )}
              Sync Now
            </button>

            <button
              type="button"
              disabled={syncing}
              onClick={onPull}
              className="flex items-center gap-1.5 rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-60 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-200 dark:hover:bg-[#222222]"
            >
              <CloudDownload className="h-3.5 w-3.5" />
              Restore from Cloud
            </button>

            <button
              type="button"
              onClick={onDisconnect}
              className="ml-auto flex items-center gap-1.5 rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/60"
            >
              <Unlink className="h-3.5 w-3.5" />
              Disconnect
            </button>
          </div>
        </div>
      ) : (
        /* DISCONNECTED STATE — SIMPLE 1-CLICK FOLDER SYNC FIRST */
        <div className="space-y-3 p-3.5 text-xs">
          <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            Keep your budget backed up automatically by choosing your Google Drive, OneDrive, or Dropbox folder on this computer.
          </p>

          {status.detectedFolders.length > 0 && (
            <div className="space-y-1.5">
              {status.detectedFolders.map((f) => (
                <div
                  key={f.dir}
                  className="flex items-center justify-between gap-2 rounded border border-neutral-200 bg-neutral-50 px-2.5 py-2 dark:border-neutral-800 dark:bg-[#161616]"
                >
                  <span className="truncate font-bold text-neutral-800 dark:text-neutral-200">
                    {f.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => onConnectDetectedFolder(f.dir)}
                    className="shrink-0 rounded bg-green-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-green-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                  >
                    Connect
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onPickFolder}
            className="flex w-full items-center justify-center gap-2 rounded bg-green-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-green-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
          >
            <FolderSync className="h-4 w-4" />
            Choose Sync Folder
          </button>

          {/* Optional Advanced API Connection (hidden by default) */}
          <div className="border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex items-center gap-1 text-[11px] font-semibold text-neutral-500 transition hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              {showAdvanced ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              Advanced: Direct Google / OneDrive API
            </button>

            {showAdvanced && (
              <div className="mt-2.5 space-y-3 rounded border border-neutral-200 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-[#0d0d0d]">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setApiTab('google')}
                    className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                      apiTab === 'google'
                        ? 'bg-green-600 text-white dark:bg-emerald-600'
                        : 'bg-white text-neutral-600 hover:bg-neutral-100 dark:bg-[#181818] dark:text-neutral-400'
                    }`}
                  >
                    Google Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => setApiTab('onedrive')}
                    className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                      apiTab === 'onedrive'
                        ? 'bg-green-600 text-white dark:bg-emerald-600'
                        : 'bg-white text-neutral-600 hover:bg-neutral-100 dark:bg-[#181818] dark:text-neutral-400'
                    }`}
                  >
                    OneDrive
                  </button>
                </div>

                {apiTab === 'google' ? (
                  <form onSubmit={handleGoogleSubmit} className="space-y-2">
                    <input
                      type="text"
                      required
                      value={googleClientId}
                      onChange={(e) => setGoogleClientId(e.target.value)}
                      placeholder="Google OAuth Client ID"
                      className="h-8 w-full rounded border border-neutral-300 bg-white px-2.5 font-mono text-[11px] text-neutral-900 outline-none focus:border-green-600 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-100"
                    />
                    <input
                      type="password"
                      value={googleClientSecret}
                      onChange={(e) => setGoogleClientSecret(e.target.value)}
                      placeholder="Client Secret (optional)"
                      className="h-8 w-full rounded border border-neutral-300 bg-white px-2.5 font-mono text-[11px] text-neutral-900 outline-none focus:border-green-600 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-100"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={copyRedirectUri}
                        className="flex items-center gap-1 text-[10px] font-semibold text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedUri ? 'Copied Redirect URI!' : 'Copy Redirect URI'}
                      </button>
                      <button
                        type="submit"
                        disabled={connecting}
                        className="flex items-center gap-1.5 rounded bg-green-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-green-700 disabled:opacity-60 dark:bg-emerald-600"
                      >
                        {connecting && <Loader2 className="h-3 w-3 animate-spin" />}
                        Connect
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleOneDriveSubmit} className="space-y-2">
                    <input
                      type="text"
                      required
                      value={onedriveClientId}
                      onChange={(e) => setOnedriveClientId(e.target.value)}
                      placeholder="Microsoft Application (Client) ID"
                      className="h-8 w-full rounded border border-neutral-300 bg-white px-2.5 font-mono text-[11px] text-neutral-900 outline-none focus:border-green-600 dark:border-neutral-800 dark:bg-[#181818] dark:text-neutral-100"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={copyRedirectUri}
                        className="flex items-center gap-1 text-[10px] font-semibold text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedUri ? 'Copied Redirect URI!' : 'Copy Redirect URI'}
                      </button>
                      <button
                        type="submit"
                        disabled={connecting}
                        className="flex items-center gap-1.5 rounded bg-green-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-green-700 disabled:opacity-60 dark:bg-emerald-600"
                      >
                        {connecting && <Loader2 className="h-3 w-3 animate-spin" />}
                        Connect
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
