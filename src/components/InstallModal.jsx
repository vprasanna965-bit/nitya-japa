import React, { useEffect } from 'react';
import { Check, Download, Share, Smartphone, WifiOff, X } from 'lucide-react';

export default function InstallModal({
  open,
  onClose,
  onInstall,
  canPromptNative,
  isIos,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ background: 'rgba(20, 16, 13, 0.56)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-modal-title"
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[90dvh] overflow-y-auto relative animate-float-in"
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          boxShadow: '0 24px 60px -16px rgba(0, 0, 0, 0.35)',
          color: 'var(--text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle bottom-sheet handle on mobile */}
        <div
          className="sm:hidden w-10 h-1 rounded-full mx-auto mb-4 opacity-50"
          style={{ background: 'var(--border)' }}
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close install pop-up"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
          style={{ background: 'var(--bg-soft)', color: 'var(--text-muted)' }}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 mb-4 pr-8">
          <img
            src="/icons/icon-192.png"
            alt="Nitya Japa app icon"
            className="w-14 h-14 rounded-2xl shrink-0 shadow-md"
          />
          <div>
            <h2
              id="install-modal-title"
              className="font-serif-display text-2xl font-bold leading-tight"
            >
              Install Nitya Japa
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Add it to your home screen like a native app
            </p>
          </div>
        </div>

        <ul className="space-y-2 mb-5 text-xs" style={{ color: 'var(--text-muted)' }}>
          <li className="flex items-center gap-2.5">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--sage-soft)', color: 'var(--sage)' }}
            >
              <WifiOff className="w-3.5 h-3.5" />
            </span>
            <span>Works completely <strong style={{ color: 'var(--text)' }}>offline</strong> — chants sync automatically later</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </span>
            <span>Opens full-screen with <strong style={{ color: 'var(--text)' }}>fast, distraction-free</strong> chanting</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--sage-soft)', color: 'var(--sage)' }}
            >
              <Check className="w-3.5 h-3.5" />
            </span>
            <span>No app store needed and uses minimal space</span>
          </li>
        </ul>

        {canPromptNative ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onInstall}
              className="w-full py-3 rounded-2xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-95"
              style={{ background: 'linear-gradient(135deg, var(--accent), var(--gold))' }}
            >
              <Download className="w-4 h-4" />
              Download &amp; Install App
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 rounded-xl text-xs font-medium cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              Maybe later
            </button>
          </div>
        ) : isIos ? (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-3.5 text-xs space-y-2"
              style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--text)' }}>
                <Share className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                Install on iPhone or iPad
              </div>
              <ol className="list-decimal list-inside space-y-1" style={{ color: 'var(--text-muted)' }}>
                <li>Tap the <strong style={{ color: 'var(--text)' }}>Share</strong> button in Safari.</li>
                <li>Choose <strong style={{ color: 'var(--text)' }}>Add to Home Screen</strong>.</li>
                <li>Tap <strong style={{ color: 'var(--text)' }}>Add</strong> to launch it like an app.</li>
              </ol>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-2xl text-xs font-semibold text-white cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              Got it
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-3.5 text-xs space-y-1.5"
              style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--text)' }}>
                <Download className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                Add to your device
              </div>
              <p className="leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Open your browser&apos;s menu (⋮ or address bar icon) and select{' '}
                <strong style={{ color: 'var(--text)' }}>Install app</strong> or{' '}
                <strong style={{ color: 'var(--text)' }}>Add to Home Screen</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-2xl text-xs font-semibold text-white cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              Got it
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
