import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { performHardAppRefresh } from './SettingsModal.jsx';

export default function FirstLaunchSplash({ open, onDone, onMarkSeen }) {
  const [progress, setProgress] = useState(20);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const t1 = setTimeout(() => setProgress(62), 280);
    const t2 = setTimeout(() => setProgress(100), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [open]);

  if (!open) return null;

  const handleRefresh = async () => {
    setRefreshing(true);
    onMarkSeen();
    await performHardAppRefresh();
  };

  const handleContinue = () => {
    onMarkSeen();
    onDone();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center p-6 text-center"
      style={{
        background: 'radial-gradient(circle at 50% 25%, var(--accent-soft) 0%, var(--bg) 60%)',
        backgroundColor: 'var(--bg)',
        color: 'var(--text)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="w-full max-w-xs space-y-5 animate-float-in">
        <div
          className="w-20 h-20 rounded-full mx-auto flex items-center justify-center shadow-lg"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--gold))' }}
        >
          <svg viewBox="0 0 24 24" className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth="1.7">
            <circle cx="12" cy="12" r="7" strokeDasharray="2.5 3.2" />
            <circle cx="12" cy="5" r="1.8" fill="currentColor" stroke="none" />
          </svg>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-serif-display text-3xl font-bold tracking-tight">Nitya Japa</h1>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Preparing your mala counter for first use. You can refresh once now to ensure you have the very latest version.
          </p>
        </div>

        <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: 'var(--bg-soft)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, var(--accent), var(--gold))',
            }}
          />
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="w-full py-3 rounded-2xl text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            style={{ background: 'var(--accent)' }}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing app…' : 'Refresh app'}
          </button>

          <button
            type="button"
            onClick={handleContinue}
            className="w-full py-2.5 rounded-2xl text-xs font-semibold cursor-pointer"
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
            }}
          >
            Continue to app
          </button>
        </div>

        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Shown once after downloading · Anytime later in Settings
        </p>
      </div>
    </div>
  );
}
