import React, { useState } from 'react';
import { CircleDot, Maximize2, Minimize2, RefreshCw, Rows3, Settings, X } from 'lucide-react';

export async function performHardAppRefresh() {
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith('nitya-japa-')).map((k) => caches.delete(k))
      );
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => {})));
    }
  } finally {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }
}

export default function SettingsModal({
  open,
  onClose,
  theme,
  onCycleTheme,
  counterStyle = 'ring',
  onChangeCounterStyle,
  isFullscreen = false,
  onToggleFullscreen,
}) {
  const [refreshing, setRefreshing] = useState(false);

  if (!open) return null;

  const handleRefresh = async () => {
    setRefreshing(true);
    await performHardAppRefresh();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.55)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-sm rounded-3xl p-5 space-y-4 animate-float-in max-h-[90vh] overflow-y-auto"
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 id="settings-modal-title" className="text-base font-semibold flex items-center gap-2">
            <Settings className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Settings
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-full cursor-pointer"
            style={{ background: 'var(--bg-soft)', color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Counter Style selector: keep circular Ring tap + add vertical Scroll Beads */}
        <div
          className="rounded-2xl p-3.5 space-y-2.5"
          style={{ background: 'var(--bg-soft)' }}
        >
          <div>
            <div className="text-sm font-medium">Counter Style</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {counterStyle === 'scroll'
                ? 'Vertical 5-bead strand — swipe up to count'
                : 'Classic circular mala ring — tap to count'}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeCounterStyle && onChangeCounterStyle('ring')}
              className="py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              style={{
                background: counterStyle === 'ring' ? 'var(--accent)' : 'var(--bg-elevated)',
                color: counterStyle === 'ring' ? '#fff' : 'var(--text)',
                border: counterStyle === 'ring' ? '1px solid var(--accent)' : '1px solid var(--border)',
              }}
            >
              <CircleDot className="w-3.5 h-3.5" />
              Mala Ring
            </button>
            <button
              type="button"
              onClick={() => onChangeCounterStyle && onChangeCounterStyle('scroll')}
              className="py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              style={{
                background: counterStyle === 'scroll' ? 'var(--accent)' : 'var(--bg-elevated)',
                color: counterStyle === 'scroll' ? '#fff' : 'var(--text)',
                border: counterStyle === 'scroll' ? '1px solid var(--accent)' : '1px solid var(--border)',
              }}
            >
              <Rows3 className="w-3.5 h-3.5" />
              Scroll Beads
            </button>
          </div>
        </div>

        {/* Full Screen toggle to hide Android status/notification panel */}
        <div
          className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
          style={{ background: 'var(--bg-soft)' }}
        >
          <div>
            <div className="text-sm font-medium">Full Screen</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {isFullscreen ? 'Status & nav bars hidden' : 'Hide top status & bottom bars'}
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
            style={{
              background: isFullscreen ? 'var(--sage)' : 'var(--accent)',
              color: '#fff',
            }}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {isFullscreen ? 'Exit' : 'Hide'}
          </button>
        </div>

        {/* Display theme quick cycle */}
        <div
          className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
          style={{ background: 'var(--bg-soft)' }}
        >
          <div>
            <div className="text-sm font-medium">Display Theme</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {theme === 'amoled' ? 'AMOLED Pure Black' : theme === 'dark' ? 'Dark' : 'Light'}
            </div>
          </div>
          <button
            type="button"
            onClick={onCycleTheme}
            className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text)', border: '1px solid var(--border)' }}
          >
            Switch
          </button>
        </div>

        {/* Separate Refresh App action */}
        <div
          className="rounded-2xl p-4 space-y-2.5"
          style={{ background: 'var(--bg-soft)' }}
        >
          <div>
            <div className="text-sm font-semibold">Refresh app</div>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Clears cached app files and loads the latest update without touching your chanting history or streaks.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="w-full py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            style={{ background: 'var(--accent)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh app'}
          </button>
        </div>

        {/* Creator Credit */}
        <div
          className="rounded-2xl px-4 py-3 text-center"
          style={{ background: 'var(--bg-soft)' }}
        >
          <div className="text-[10px] uppercase tracking-[0.18em] font-semibold" style={{ color: 'var(--text-muted)' }}>
            Created by
          </div>
          <div className="text-xs font-semibold tracking-wide mt-0.5" style={{ color: 'var(--text)' }}>
            KULKARNI PRASANNA VENKATA
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] pt-1" style={{ color: 'var(--text-muted)' }}>
          <span>Nitya Japa · v1.6.0</span>
          <span>Offline ready</span>
        </div>
      </div>
    </div>
  );
}
