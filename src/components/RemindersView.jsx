import React, { useState, useEffect } from 'react';
import { AlarmClock, Bell, BellOff, Clock, Lock, Send, Smartphone, Timer, Volume2 } from 'lucide-react';
import { formatTime12h } from '../utils/date.js';
import { SOUND_PACKS, playBeadTap, playSingingBowl } from '../utils/audio.js';

export default function RemindersView({
  profile,
  allMantras,
  getMantraGoalEntry,
  onUpdateMantraMeta,
  onSavePreferences,
  onTestNotification,
  onSyncPhoneAlarms,
  onTestPhoneNotification,
  scheduledAlarmCount = 0,
  isAndroid = false,
  onRequireSignIn,
  user,
  notificationPermission,
  onRequestNotificationPermission,
  soundPack,
  onChangeSoundPack,
  restIntervalMin,
  onChangeRestInterval,
  wakeLockEnabled,
  onToggleWakeLock,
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
  const supportsWakeLock = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const handleToggle = async (field, nextVal) => {
    if (!user) {
      onRequireSignIn();
      return;
    }
    if (field === 'notificationsEnabled' && nextVal) {
      if (supportsNotifications && Notification.permission !== 'granted') {
        const perm = await onRequestNotificationPermission();
        if (perm !== 'granted') return;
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

  const handleMantraReminderToggle = async (mantra, nextEnabled) => {
    if (!user) {
      onRequireSignIn();
      return;
    }
    if (nextEnabled && supportsNotifications && Notification.permission !== 'granted') {
      const perm = await onRequestNotificationPermission();
      if (perm !== 'granted') return;
    }
    const existing = getMantraGoalEntry ? getMantraGoalEntry(mantra) : null;
    await onUpdateMantraMeta(mantra, {
      reminderEnabled: nextEnabled,
      reminderTime: existing?.reminderTime || profile.reminderTime || '06:30',
    });
  };

  const handleMantraReminderTime = async (mantra, newTime) => {
    if (!user) {
      onRequireSignIn();
      return;
    }
    if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(newTime)) return;
    await onUpdateMantraMeta(mantra, { reminderTime: newTime });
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
      {/* Main Daily Reminder Card */}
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
              <h2 className="text-base font-semibold">Daily Reminders &amp; Notifications</h2>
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
                Default Reminder Time ({formatTime12h(reminderTime)})
              </span>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm tabular-nums focus:outline-none"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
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
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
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
            In a web browser, reminders fire while the app is open. On Android with the <strong>Nitya Japa v1.5.0 APK</strong>, tap <strong>Sync Alarms to Phone</strong> below so reminders fire right on time even when the app is completely closed or offline.
          </p>
        </form>
      </div>

      {/* Native Android AlarmManager Sync */}
      {isAndroid && (
        <div
          className="rounded-2xl p-4 sm:p-5 space-y-3"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--accent)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <AlarmClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Scheduled Phone Alarms (Works When Closed)</h3>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {scheduledAlarmCount > 0
                  ? `${scheduledAlarmCount} active ${scheduledAlarmCount === 1 ? 'reminder' : 'reminders'} ready to sync to your phone’s alarm clock.`
                  : 'Turn on the default reminder or any per-mantra reminder, then sync here.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSyncPhoneAlarms}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              <AlarmClock className="w-3.5 h-3.5" />
              Sync Alarms to Phone
            </button>
            <button
              type="button"
              onClick={onTestPhoneNotification}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
            >
              <Send className="w-3.5 h-3.5" />
              Test Phone Alert
            </button>
          </div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Tap <strong>Sync Alarms to Phone</strong> whenever you change reminder times or toggle reminders on/off.
          </p>
        </div>
      )}

      {/* Per-Mantra Reminder Schedules */}
      <div
        className="rounded-2xl p-4 sm:p-5 space-y-3"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Per-Mantra Reminder Times</h3>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Set separate times (e.g. morning &amp; evening)
          </span>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {(allMantras || []).map((mantra) => {
            const entry = getMantraGoalEntry ? getMantraGoalEntry(mantra) : null;
            const enabled = Boolean(entry?.reminderEnabled);
            const time = entry?.reminderTime || profile.reminderTime || '06:30';
            return (
              <div key={mantra} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{mantra}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {enabled ? `Daily at ${formatTime12h(time)}` : 'Off'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="time"
                    value={time}
                    aria-label={`Reminder time for ${mantra}`}
                    onChange={(e) => handleMantraReminderTime(mantra, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg text-xs tabular-nums focus:outline-none"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleMantraReminderToggle(mantra, !enabled)}
                    className="relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0"
                    aria-label={`Toggle reminder for ${mantra}`}
                    style={{ background: enabled ? 'var(--sage)' : 'var(--border)' }}
                  >
                    <span
                      className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                      style={{ left: enabled ? '22px' : '2px' }}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Milestone & Alert Toggles */}
        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <h3 className="text-sm font-semibold mb-3">Alerts &amp; Milestones</h3>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {[
              {
                key: 'notifyGoalComplete',
                title: 'Daily limit completed',
                desc: 'Celebrate when you reach a mantra’s target count for the day.',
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

        {/* Sensory Feedback & Sound Packs */}
        <div
          className="rounded-2xl p-4 sm:p-5 space-y-3"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <h3 className="text-sm font-semibold">Chanting Feedback &amp; Session</h3>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <div>
                  <div className="text-sm font-medium">Tap &amp; chime sounds</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Feedback on each tap &amp; mala completion.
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

            <div className="py-3 space-y-2">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Sound Pack
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SOUND_PACKS.map((sp) => {
                  const active = soundPack === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        onChangeSoundPack(sp.id);
                        playBeadTap(sp.id);
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                      style={{
                        background: active ? 'var(--accent)' : 'var(--bg-soft)',
                        color: active ? '#fff' : 'var(--text)',
                      }}
                    >
                      {sp.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => playSingingBowl(true, soundPack)}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  Preview Chime
                </button>
              </div>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <div>
                  <div className="text-sm font-medium">Haptic vibration</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Subtle pulse on supported phones.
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

            <div className="py-2.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <div>
                  <div className="text-sm font-medium">Keep screen awake</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {supportsWakeLock
                      ? 'Prevents screen sleep while chanting.'
                      : 'Not supported on this browser.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleWakeLock(!wakeLockEnabled)}
                className="relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0"
                style={{ background: wakeLockEnabled ? 'var(--sage)' : 'var(--border)' }}
                aria-label="Toggle keep screen awake"
              >
                <span
                  className="absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform"
                  style={{ left: wakeLockEnabled ? '24px' : '4px' }}
                />
              </button>
            </div>

            <div className="py-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Timer className="w-3.5 h-3.5" />
                Session rest reminder
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[0, 10, 15, 20, 30].map((min) => {
                  const active = restIntervalMin === min;
                  return (
                    <button
                      key={min}
                      type="button"
                      onClick={() => onChangeRestInterval(min)}
                      className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer tabular-nums"
                      style={{
                        background: active ? 'var(--accent)' : 'var(--bg-soft)',
                        color: active ? '#fff' : 'var(--text)',
                      }}
                    >
                      {min === 0 ? 'Off' : `${min}m`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Version note — Refresh app lives in Settings */}
      <div
        className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
      >
        <span>Nitya Japa · v1.5.0</span>
        <span>Refresh app anytime in Settings</span>
      </div>
    </div>
  );
}
