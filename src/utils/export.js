import { getLocalDateKey } from './date.js';

function sanitizeCsvCell(value) {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportHistoryAsCsv({ mantraLogsByKey, logsByDate }) {
  const headers = ['Date', 'Mantra', 'Beads', 'Malas', 'Daily Limit', 'Limit Met', 'Source'];
  const rows = [];
  const coveredDates = new Set();

  Object.values(mantraLogsByKey || {})
    .filter((e) => e && e.date && e.mantra)
    .sort((a, b) => (a.date === b.date ? a.mantra.localeCompare(b.mantra) : b.date.localeCompare(a.date)))
    .forEach((entry) => {
      coveredDates.add(entry.date);
      rows.push([
        entry.date,
        entry.mantra,
        entry.count ?? 0,
        entry.malas ?? 0,
        entry.goal ?? 0,
        entry.goalMet ? 'Yes' : 'No',
        'Per-Mantra',
      ]);
    });

  // Include legacy daily logs for dates without per-mantra entries
  Object.values(logsByDate || {})
    .filter((e) => e && e.date && !coveredDates.has(e.date))
    .sort((a, b) => b.date.localeCompare(a.date))
    .forEach((entry) => {
      rows.push([
        entry.date,
        entry.mantra || '',
        entry.count ?? 0,
        entry.malas ?? 0,
        entry.goal ?? 0,
        entry.goalMet ? 'Yes' : 'No',
        'Combined',
      ]);
    });

  rows.sort((a, b) => (a[0] === b[0] ? String(a[1]).localeCompare(String(b[1])) : String(b[0]).localeCompare(String(a[0]))));

  const csvLines = [headers.map(sanitizeCsvCell).join(',')];
  rows.forEach((r) => csvLines.push(r.map(sanitizeCsvCell).join(',')));
  const dateStamp = getLocalDateKey();
  triggerDownload(`nitya-japa-history-${dateStamp}.csv`, csvLines.join('\n'), 'text/csv;charset=utf-8;');
  return rows.length;
}

export function exportHistoryAsJson({ profile, logsByDate, mantraLogsByKey, mantraGoalsBySlug }) {
  const dateStamp = getLocalDateKey();
  const payload = {
    app: 'Nitya Japa',
    version: '1.4',
    exportedAt: new Date().toISOString(),
    profile: {
      displayName: profile?.displayName || '',
      dailyGoal: profile?.dailyGoal || 108,
      beadsPerMala: profile?.beadsPerMala || 108,
      activeMantra: profile?.activeMantra || 'Om Namah Shivaya',
      customMantras: profile?.customMantras || [],
    },
    mantraGoals: Object.values(mantraGoalsBySlug || {}),
    dailyLogs: Object.values(logsByDate || {}).sort((a, b) => (a.date < b.date ? 1 : -1)),
    mantraLogs: Object.values(mantraLogsByKey || {}).sort((a, b) =>
      a.date === b.date ? a.mantra.localeCompare(b.mantra) : a.date < b.date ? 1 : -1
    ),
  };
  triggerDownload(`nitya-japa-backup-${dateStamp}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8;');
}
