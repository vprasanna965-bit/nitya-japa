import { getMantraSlug } from './mantraKey.js';

export function isAndroidDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

function parseHHMM(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ''));
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function buildNativeAlarmList(profile, mantraGoalsBySlug, allMantras) {
  const alarms = [];

  if (profile?.notificationsEnabled) {
    const parsed = parseHHMM(profile.reminderTime || '06:30');
    if (parsed) {
      alarms.push({
        id: 100,
        title: 'Nitya Japa Reminder',
        body: String(profile.reminderMessage || 'Time for your daily japa.').slice(0, 160),
        hour: parsed.hour,
        minute: parsed.minute,
        enabled: true,
      });
    }
  }

  let nextId = 200;
  (allMantras || []).forEach((mantra) => {
    if (alarms.length >= 25) return;
    const entry = mantraGoalsBySlug?.[getMantraSlug(mantra)];
    if (!entry?.reminderEnabled || !entry?.reminderTime) return;
    const parsed = parseHHMM(entry.reminderTime);
    if (!parsed) return;
    const goal = Number(entry.dailyGoal) || Number(profile?.dailyGoal) || 108;
    alarms.push({
      id: nextId,
      title: `Time for ${String(mantra).slice(0, 60)}`,
      body: `Daily goal: ${goal.toLocaleString()} beads. Tap to begin chanting.`,
      hour: parsed.hour,
      minute: parsed.minute,
      enabled: true,
    });
    nextId += 1;
  });

  return alarms;
}

function launchDeepLink(url) {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = url;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    if (link.parentNode) link.parentNode.removeChild(link);
  }, 500);
}

export function syncAlarmsToAndroid(alarms) {
  const encoded = encodeURIComponent(JSON.stringify(alarms || []));
  launchDeepLink(`nityajapa://reminder?action=sync&data=${encoded}`);
}

export function testAndroidNotification(title, body) {
  const t = encodeURIComponent(String(title || 'Nitya Japa Reminder').slice(0, 80));
  const b = encodeURIComponent(String(body || 'Scheduled phone notifications are working!').slice(0, 160));
  launchDeepLink(`nityajapa://reminder?action=test&title=${t}&body=${b}`);
}
