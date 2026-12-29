import { addDays, getLocalDateKey } from './date.js';

export const STREAK_MILESTONES = [
  { days: 1, label: 'First Step', description: 'Complete your first daily goal' },
  { days: 3, label: 'Steady Flame', description: '3 consecutive days' },
  { days: 7, label: 'Week of Peace', description: '7 consecutive days' },
  { days: 21, label: 'Sadhana Habit', description: '21 consecutive days' },
  { days: 40, label: 'Mandala', description: '40 consecutive days' },
  { days: 108, label: 'Maha Sadhana', description: '108 consecutive days' },
];

export function computeStreakStats(logsByDate, todayKey = getLocalDateKey()) {
  const metDates = Object.values(logsByDate)
    .filter((entry) => entry && entry.goalMet && entry.count > 0)
    .map((entry) => entry.date)
    .sort();

  const metSet = new Set(metDates);
  const totalDaysGoalMet = metDates.length;

  // Current streak: counts back from today if met, otherwise from yesterday so an
  // active streak stays visible until the end of today.
  let currentStreak = 0;
  let cursor = metSet.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (metSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Best streak across all history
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

  const allLogs = Object.values(logsByDate);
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
