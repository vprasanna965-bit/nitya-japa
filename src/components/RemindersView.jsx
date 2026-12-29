import React, { useState, useEffect } from 'react';
import { Bell, BellOff, Clock, Send, Smartphone, Volume2 } from 'lucide-react';
import { formatTime12h } from '../utils/date.js';

export default function RemindersView({
  profile,
  onSavePreferences,
  onTestNotification,
  onRequireSignIn,
  user,
  notificationPermission,
  onRequestNotificationPermission,
}) {
  const [reminderTime, setReminderTime] = useState(profile.reminderTime);
  const [reminderMessage, setReminderMessage] = useState(profile.reminderMessage);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setReminderTime(profile.reminderTime);
    setReminderMessage(profile.reminderMessage);
  }, [profile.reminderTime, profile.reminderMessage]);

  const supportsNotifications = typeof window !== 'undefined' && 'Notification' in window;

  const handleToggle = async (field, nextVal) => {
    if (!user) {
      onRequireSignIn();
      return;
    }
    if (field === 'notificationsEnabled' && nextVal) {
      if (supportsNotifications && Notification.permission !== 'granted') {
        const perm = await onRequestNotificationPermission();
        if (perm !== 'granted') {
          return;
        }
      }
    }
    await onSavePreferences({ [field]: nextVal });
  };

  const handleSaveReminder = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireSignIn();
      return;
    }
    setSaving(true);
    setSavedMsg('');
    try {
      const cleanedTime = /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(reminderTime)
        ? reminderTime
        : '06:30';
      const cleanedMessage = (reminderMessage || 'Time for your daily japa.')
        .trim()
        .slice(0, 160);
      await onSavePreferences({
        reminderTime: cleanedTime,
        reminderMessage: cleanedMessage || 'Time for your daily japa.',
      });
      setSavedMsg('Reminder saved');
      setTimeout(() => setSavedMsg(''), 2500);
    } finally {
      setSaving(false);
    }
  };

  const permissionLabel = !supportsNotifications
    ? 'Not supported in this browser (in-app alerts still work)'
    : notificationPermission === 'granted'
      ? 'Allowed'
      : notificationPermission === 'denied'
        ? 'Blocked — enable in browser site settings'
        : 'Not enabled yet';

  return (
    <div className="space-y-5 animate-float-in">
      {/* Browser Notifications Card */}
      <div
        className="rounded-2xl p-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: profile.notificationsEnabled && notificationPermission === 'granted' ? 'var(--sage-soft)' : 'var(--accent-soft)',
                color: profile.notificationsEnabled && notificationPermission === 'granted' ? 'var(--sage)' : 'var(--accent)',
              }}
            >
              {profile.notificationsEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-semibold">Daily Reminders & Notifications</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Browser status: <strong style={{ color: 'var(--text)' }}>{permissionLabel}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggle('notificationsEnabled', !profile.notificationsEnabled)}
            className="relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0"
            aria-label="Toggle daily reminder notifications"
            style={{ background: profile.notificationsEnabled ? 'var(--sage)' : 'var(--border)' }}
          >
            <span
              className="absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform"
              style={{ left: profile.notificationsEnabled ? '24px' : '4px' }}
            />
          </button>
        </div>

        <form onSubmit={handleSaveReminder} className="space-y-4 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="flex items-center gap-1.5 text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <Clock className="w-3.5 h-3.5" />
                Reminder Time ({formatTime12h(reminderTime)})
              </span>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm tabular-nums focus:outline-none"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Reminder Message
              </span>
              <input
                type="text"
                maxLength={160}
                value={reminderMessage}
                onChange={(e) => setReminderMessage(e.target.value)}
                placeholder="Time for your daily japa"
                className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              style={{ background: 'var(--accent)' }}
            >
              {saving ? 'Saving…' : 'Save Reminder'}
            </button>
            <button
              type="button"
              onClick={onTestNotification}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
            >
              <Send className="w-3.5 h-3.5" />
              Send Test Notification
            </button>
            {savedMsg && (
              <span className="text-xs font-medium" style={{ color: 'var(--sage)' }}>
                {savedMsg}
              </span>
            )}
          </div>

          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Scheduled browser reminders trigger automatically while this app is open in a browser tab. If you haven&apos;t met your daily limit by {formatTime12h(profile.reminderTime)}, you&apos;ll receive one gentle reminder for the day.
          </p>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Milestone & Alert Toggles */}
      <div
        className="rounded-2xl p-4 sm:p-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <h3 className="text-sm font-semibold mb-3">Alerts & Milestones</h3>
        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {[
            {
              key: 'notifyGoalComplete',
              title: 'Daily limit completed',
              desc: 'Celebrate when you reach your target bead count for the day.',
            },
            {
              key: 'notifyMalaComplete',
              title: 'Each mala completed',
              desc: `Gentle alert every ${profile.beadsPerMala} beads.`,
            },
            {
              key: 'notifyStreakMilestone',
              title: 'Streak milestones',
              desc: 'Notify on 1, 3, 7, 21, 40, and 108-day streak achievements.',
            },
          ].map((item) => (
            <div key={item.key} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium">{item.title}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {item.desc}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleToggle(item.key, !profile[item.key])}
                className="relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0"
                style={{ background: profile[item.key] ? 'var(--accent)' : 'var(--border)' }}
                aria-label={`Toggle ${item.title}`}
              >
                <span
                  className="absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform"
                  style={{ left: profile[item.key] ? '24px' : '4px' }}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Sensory Feedback */}
      <div
        className="rounded-2xl p-4 sm:p-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <h3 className="text-sm font-semibold mb-3">Chanting Feedback</h3>
        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          <div className="py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <div>
                <div className="text-sm font-medium">Soft bead & chime audio</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Quiet click per bead and a singing bowl chime at each mala.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggle('soundEnabled', !profile.soundEnabled)}
              className="relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0"
              style={{ background: profile.soundEnabled ? 'var(--accent)' : 'var(--border)' }}
              aria-label="Toggle sound"
            >
              <span
                className="absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform"
                style={{ left: profile.soundEnabled ? '24px' : '4px' }}
              />
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <div>
                <div className="text-sm font-medium">Haptic vibration</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Subtle pulse on supported mobile devices with every tap.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggle('hapticsEnabled', !profile.hapticsEnabled)}
              className="relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0"
              style={{ background: profile.hapticsEnabled ? 'var(--accent)' : 'var(--border)' }}
              aria-label="Toggle haptics"
            >
              <span
                className="absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform"
                style={{ left: profile.hapticsEnabled ? '24px' : '4px' }}
              />
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* App Version & Manual Refresh */}
      <div
        className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
      >
        <span>Nitya Japa · v1.2</span>
        <button
          type="button"
          onClick={async () => {
            try {
              if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.filter((k) => k.startsWith('nitya-japa-')).map((k) => caches.delete(k)));
              }
              if ('serviceWorker' in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((r) => r.update().catch(() => {})));
              }
            } finally {
              window.location.reload();
            }
          }}
          className="px-3 py-1.5 rounded-full font-semibold cursor-pointer"
          style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
        >
          Refresh app
        </button>
      </div>
    </div>
  );
}
