import { addDays, getLocalDateKey } from './date.js';
import { getMantraSlug } from './mantraKey.js';

export const STREAK_MILESTONES = [
  { days: 1, label: 'First Step', description: 'Complete your first daily goal' },
  { days: 3, label: 'Steady Flame', description: '3 consecutive days' },
  { days: 7, label: 'Week of Peace', description: '7 consecutive days' },
  { days: 21, label: 'Sadhana Habit', description: '21 consecutive days' },
  { days: 40, label: 'Mandala', description: '40 consecutive days' },
  { days: 108, label: 'Maha Sadhana', description: '108 consecutive days' },
];

export function computeStreakStats(logsByDate, todayKey = getLocalDateKey()) {
  const metDates = Object.values(logsByDate || {})
    .filter((entry) => entry && entry.goalMet && entry.count > 0)
    .map((entry) => entry.date)
    .sort();

  const metSet = new Set(metDates);
  const totalDaysGoalMet = metDates.length;

  let currentStreak = 0;
  let cursor = metSet.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (metSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  let bestStreak = 0;
  let running = 0;
  let prevDate = null;
  for (const dateKey of metDates) {
    if (prevDate && addDays(prevDate, 1) === dateKey) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevDate = dateKey;
  }

  const allLogs = Object.values(logsByDate || {});
  const totalBeads = allLogs.reduce((sum, entry) => sum + (Number(entry.count) || 0), 0);
  const totalMalas = allLogs.reduce((sum, entry) => sum + (Number(entry.malas) || 0), 0);

  return {
    currentStreak,
    bestStreak,
    totalDaysGoalMet,
    totalBeads,
    totalMalas,
    todayCompleted: metSet.has(todayKey),
  };
}

// Build a per-date log map for a single mantra (merging legacy dailyLogs when no mantraLogs exist for a date)
export function getLogsByDateForMantra(mantra, mantraLogsByKey, logsByDate) {
  const slug = getMantraSlug(mantra);
  const suffix = `_${slug}`;
  const result = {};
  const datesWithMantraLogs = new Set();

  Object.entries(mantraLogsByKey || {}).forEach(([key, entry]) => {
    if (!entry || !entry.date) return;
    datesWithMantraLogs.add(entry.date);
    if (key.endsWith(suffix) || getMantraSlug(entry.mantra) === slug) {
      result[entry.date] = entry;
    }
  });

  Object.entries(logsByDate || {}).forEach(([dateKey, entry]) => {
    if (!datesWithMantraLogs.has(dateKey) && entry && entry.count > 0 && entry.mantra === mantra) {
      result[dateKey] = entry;
    }
  });

  return result;
}

export function computeMantraStats(mantra, mantraLogsByKey, logsByDate, todayKey = getLocalDateKey()) {
  const byDate = getLogsByDateForMantra(mantra, mantraLogsByKey, logsByDate);
  return {
    ...computeStreakStats(byDate, todayKey),
    logsByDate: byDate,
  };
}

// Days difference between two YYYY-MM-DD local dates (end - start)
export function diffDays(startKey, endKey) {
  if (!startKey || !endKey) return 0;
  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const s = Date.UTC(sy, sm - 1, sd);
  const e = Date.UTC(ey, em - 1, ed);
  return Math.round((e - s) / 86400000);
}

export function computeSankalpaProgress(goalEntry, mantraLogsByDate, todayKey = getLocalDateKey()) {
  const target = Number(goalEntry?.sankalpaTarget) || 0;
  const days = Number(goalEntry?.sankalpaDays) || 0;
  const startDate = goalEntry?.sankalpaStartDate || '';
  if (target < 1 || days < 1 || !startDate) return null;

  const endDate = addDays(startDate, days - 1);
  let completed = 0;
  Object.entries(mantraLogsByDate || {}).forEach(([dateKey, entry]) => {
    if (dateKey >= startDate && entry && Number(entry.count) > 0) {
      completed += Number(entry.count);
    }
  });

  const remaining = Math.max(0, target - completed);
  const pct = Math.min(100, Math.round((completed / target) * 100));
  const elapsedDays = Math.max(1, diffDays(startDate, todayKey) + 1);
  const daysLeft = Math.max(0, diffDays(todayKey, endDate) + 1);
  const neededPerDay = remaining === 0 ? 0 : daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
  const avgPerDay = elapsedDays > 0 ? Math.round(completed / elapsedDays) : 0;
  const estDaysToFinish = remaining === 0 ? 0 : avgPerDay > 0 ? Math.ceil(remaining / avgPerDay) : null;
  const forecastDate = estDaysToFinish !== null ? addDays(todayKey, estDaysToFinish) : null;

  return {
    target,
    days,
    startDate,
    endDate,
    completed,
    remaining,
    pct,
    elapsedDays,
    daysLeft,
    neededPerDay,
    avgPerDay,
    forecastDate,
    done: remaining === 0,
  };
}
