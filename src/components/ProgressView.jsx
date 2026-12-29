import React, { useState, useMemo } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Download,
  Flag,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  formatFriendlyDate,
  formatShortDate,
  formatWeekdayShort,
  getLastNDates,
  getLocalDateKey,
} from '../utils/date.js';
import {
  computeStreakStats,
  computeSankalpaProgress,
  getLogsByDateForMantra,
  STREAK_MILESTONES,
} from '../utils/streaks.js';

export default function ProgressView({
  profile,
  activeGoal,
  todayMantraEntries,
  allMantras,
  mantraGoalsBySlug,
  mantraLogsByKey,
  getMantraGoal,
  getMantraGoalEntry,
  getMantraLifetimeStats,
  onSelectMantra,
  logsByDate,
  stats,
  todayCount,
  onUpdateGoal,
  onRequireSignIn,
  user,
  streakRule,
  onChangeStreakRule,
  onExportCsv,
  onExportJson,
}) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalMode, setGoalMode] = useState('malas');
  const [goalInput, setGoalInput] = useState(
    String(Math.max(1, Math.round(activeGoal / profile.beadsPerMala)))
  );
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalError, setGoalError] = useState('');
  const [historyFilter, setHistoryFilter] = useState('all'); // 'all' or mantra text

  const todayKey = getLocalDateKey();
  const last14Dates = useMemo(() => getLastNDates(14, todayKey), [todayKey]);
  const last28Dates = useMemo(() => getLastNDates(28, todayKey), [todayKey]);

  const filterMantras = useMemo(() => {
    const set = new Set();
    (todayMantraEntries || []).forEach((e) => e?.mantra && set.add(e.mantra));
    Object.values(mantraLogsByKey || {}).forEach((e) => e?.mantra && set.add(e.mantra));
    Object.values(mantraGoalsBySlug || {}).forEach((e) => e?.mantra && set.add(e.mantra));
    if (profile?.activeMantra) set.add(profile.activeMantra);
    return Array.from(set);
  }, [todayMantraEntries, mantraLogsByKey, mantraGoalsBySlug, profile?.activeMantra]);

  const filteredLogsByDate = useMemo(() => {
    if (historyFilter === 'all') return logsByDate;
    return getLogsByDateForMantra(historyFilter, mantraLogsByKey, logsByDate);
  }, [historyFilter, logsByDate, mantraLogsByKey]);

  const filteredStats = useMemo(() => {
    if (historyFilter === 'all') return stats;
    return computeStreakStats(filteredLogsByDate, todayKey);
  }, [historyFilter, stats, filteredLogsByDate, todayKey]);

  const chartGoal = useMemo(() => {
    if (historyFilter === 'all') return activeGoal;
    return getMantraGoal ? getMantraGoal(historyFilter) : activeGoal;
  }, [historyFilter, activeGoal, getMantraGoal]);

  const activeSankalpas = useMemo(() => {
    const list = [];
    (allMantras || []).forEach((mantra) => {
      const entry = getMantraGoalEntry ? getMantraGoalEntry(mantra) : null;
      if (!entry || !(entry.sankalpaTarget > 0) || !(entry.sankalpaDays > 0) || !entry.sankalpaStartDate) {
        return;
      }
      const mLogs = getLogsByDateForMantra(mantra, mantraLogsByKey, logsByDate);
      const prog = computeSankalpaProgress(entry, mLogs, todayKey);
      if (prog) list.push({ mantra, ...prog });
    });
    return list;
  }, [allMantras, getMantraGoalEntry, mantraLogsByKey, logsByDate, todayKey]);

  const maxBar = useMemo(() => {
    const counts = last14Dates.map((d) => filteredLogsByDate[d]?.count || 0);
    return Math.max(chartGoal, ...counts, 1);
  }, [last14Dates, filteredLogsByDate, chartGoal]);

  const recentLogs = useMemo(() => {
    return Object.values(filteredLogsByDate)
      .filter((entry) => entry && entry.date && entry.count > 0)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 14);
  }, [filteredLogsByDate]);

  const openEditor = () => {
    setGoalError('');
    if (activeGoal % profile.beadsPerMala === 0) {
      setGoalMode('malas');
      setGoalInput(String(activeGoal / profile.beadsPerMala));
    } else {
      setGoalMode('beads');
      setGoalInput(String(activeGoal));
    }
    setEditingGoal(true);
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    setGoalError('');
    const num = Number(goalInput);
    if (!Number.isInteger(num) || num < 1) {
      setGoalError('Please enter a whole number of at least 1.');
      return;
    }
    const beads = goalMode === 'malas' ? num * profile.beadsPerMala : num;
    if (beads < 1 || beads > 108000) {
      setGoalError('Daily goal must be between 1 and 108,000 beads.');
      return;
    }
    if (!user) {
      onRequireSignIn();
      return;
    }
    setSavingGoal(true);
    try {
      await onUpdateGoal(beads);
      setEditingGoal(false);
    } catch {
      setGoalError('Could not save goal. Please try again.');
    } finally {
      setSavingGoal(false);
    }
  };

  const pct = activeGoal > 0 ? Math.min(100, Math.round((todayCount / activeGoal) * 100)) : 0;
  const remaining = Math.max(0, activeGoal - todayCount);
  const effectiveBest = Math.max(filteredStats.bestStreak, filteredStats.currentStreak);

  return (
    <div className="space-y-5 animate-float-in">
      {/* History Filter + Streak Rule */}
      <div
        className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setHistoryFilter('all')}
            className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
            style={{
              background: historyFilter === 'all' ? 'var(--accent)' : 'var(--bg-soft)',
              color: historyFilter === 'all' ? '#fff' : 'var(--text)',
            }}
          >
            All Mantras
          </button>
          {filterMantras.map((m) => {
            const active = historyFilter === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setHistoryFilter(m)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors max-w-[180px] truncate"
                style={{
                  background: active ? 'var(--accent)' : 'var(--bg-soft)',
                  color: active ? '#fff' : 'var(--text)',
                }}
              >
                {m}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
          <span style={{ color: 'var(--text-muted)' }}>Streak rule:</span>
          <button
            type="button"
            onClick={() => onChangeStreakRule('any')}
            className="px-2.5 py-1 rounded-full font-semibold cursor-pointer"
            style={{
              background: streakRule === 'any' ? 'var(--sage-soft)' : 'var(--bg-soft)',
              color: streakRule === 'any' ? 'var(--sage)' : 'var(--text-muted)',
            }}
          >
            Any met
          </button>
          <button
            type="button"
            onClick={() => onChangeStreakRule('all')}
            className="px-2.5 py-1 rounded-full font-semibold cursor-pointer"
            style={{
              background: streakRule === 'all' ? 'var(--sage-soft)' : 'var(--bg-soft)',
              color: streakRule === 'all' ? 'var(--sage)' : 'var(--text-muted)',
            }}
          >
            All met
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          className="rounded-2xl p-4"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <Flame className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            Current Streak
          </div>
          <div className="font-serif-display text-3xl font-semibold tabular-nums">
            {filteredStats.currentStreak}
            <span className="text-sm font-sans font-normal ml-1" style={{ color: 'var(--text-muted)' }}>
              {filteredStats.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        <div
          className="rounded-2xl p-4"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <Award className="w-3.5 h-3.5" style={{ color: 'var(--gold)' }} />
            Best Streak
          </div>
          <div className="font-serif-display text-3xl font-semibold tabular-nums">
            {filteredStats.bestStreak}
            <span className="text-sm font-sans font-normal ml-1" style={{ color: 'var(--text-muted)' }}>
              {filteredStats.bestStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        <div
          className="rounded-2xl p-4"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--sage)' }} />
            Goals Met
          </div>
          <div className="font-serif-display text-3xl font-semibold tabular-nums">
            {filteredStats.totalDaysGoalMet}
            <span className="text-sm font-sans font-normal ml-1" style={{ color: 'var(--text-muted)' }}>
              days
            </span>
          </div>
        </div>

        <div
          className="rounded-2xl p-4"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            Total Beads
          </div>
          <div className="font-serif-display text-3xl font-semibold tabular-nums">
            {filteredStats.totalBeads.toLocaleString()}
          </div>
          <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {filteredStats.totalMalas} {filteredStats.totalMalas === 1 ? 'mala' : 'malas'} total
          </div>
        </div>
      </div>

      {/* Active Sankalpa Challenges */}
      {activeSankalpas.length > 0 && (
        <div
          className="rounded-2xl p-4 sm:p-5 space-y-3"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Flag className="w-4 h-4" style={{ color: 'var(--gold)' }} />
              Active Sankalpas
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Edit in Mantras tab
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeSankalpas.map((s) => (
              <div
                key={s.mantra}
                className="rounded-xl p-3.5 space-y-2"
                style={{
                  background: s.done ? 'var(--sage-soft)' : 'var(--bg-soft)',
                  border: s.done ? '1px solid var(--sage)' : '1px solid transparent',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">{s.mantra}</span>
                  <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: s.done ? 'var(--sage)' : 'var(--gold)' }}>
                    {s.pct}%
                  </span>
                </div>
                <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {s.completed.toLocaleString()} / {s.target.toLocaleString()} beads ({s.days}d from {formatShortDate(s.startDate)})
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${s.pct}%`,
                      background: s.done ? 'var(--sage)' : 'linear-gradient(90deg, var(--gold), var(--accent))',
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {s.done ? (
                    <span className="font-semibold" style={{ color: 'var(--sage)' }}>Sankalpa complete!</span>
                  ) : (
                    <>
                      <span>{s.daysLeft}d left · ~{s.neededPerDay.toLocaleString()}/day needed</span>
                      <span>
                        {s.forecastDate
                          ? `Pace finish: ${formatShortDate(s.forecastDate)}`
                          : `${s.remaining.toLocaleString()} remaining`}
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Limit Progress & Editor */}
      <div
        className="rounded-2xl p-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              <Target className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              {profile.activeMantra}
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="font-serif-display text-3xl font-semibold">{todayCount.toLocaleString()}</span>
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                / {activeGoal.toLocaleString()} beads
              </span>
            </div>
          </div>

          {!editingGoal && (
            <button
              type="button"
              onClick={openEditor}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
              style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
            >
              Edit limit
            </button>
          )}
        </div>

        <div className="h-3 rounded-full overflow-hidden mb-2" style={{ background: 'var(--bg-soft)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              background: remaining === 0 ? 'var(--sage)' : 'linear-gradient(90deg, var(--accent), var(--gold))',
            }}
          />
        </div>
        <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="tabular-nums font-medium">{pct}% complete</span>
          <span className="tabular-nums">
            {remaining === 0
              ? 'Daily limit reached! Keep going if you wish.'
              : `${remaining.toLocaleString()} beads remaining`}
          </span>
        </div>

        {editingGoal && (
          <form onSubmit={handleSaveGoal} className="mt-4 pt-4 space-y-3" style={{ borderTop: '1px solid var(--border)' }}>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setGoalMode('malas');
                  setGoalInput(String(Math.max(1, Math.round((Number(goalInput) || 108) / profile.beadsPerMala))));
                }}
                className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  background: goalMode === 'malas' ? 'var(--accent)' : 'var(--bg-soft)',
                  color: goalMode === 'malas' ? '#fff' : 'var(--text-muted)',
                }}
              >
                By Malas ({profile.beadsPerMala} each)
              </button>
              <button
                type="button"
                onClick={() => {
                  setGoalMode('beads');
                  setGoalInput(String((Number(goalInput) || 1) * profile.beadsPerMala));
                }}
                className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  background: goalMode === 'beads' ? 'var(--accent)' : 'var(--bg-soft)',
                  color: goalMode === 'beads' ? '#fff' : 'var(--text-muted)',
                }}
              >
                By Beads
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={1}
                max={goalMode === 'malas' ? Math.floor(108000 / profile.beadsPerMala) : 108000}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="w-28 px-3 py-2 rounded-xl text-sm tabular-nums focus:outline-none"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
              />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {goalMode === 'malas'
                  ? `malas (${((Number(goalInput) || 0) * profile.beadsPerMala).toLocaleString()} beads)`
                  : 'beads per day'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 5, 10, 16].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setGoalMode('malas');
                    setGoalInput(String(m));
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                  style={{ background: 'var(--bg-soft)', color: 'var(--text-muted)' }}
                >
                  {m} {m === 1 ? 'mala' : 'malas'} ({m * profile.beadsPerMala})
                </button>
              ))}
            </div>

            {goalError && (
              <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                {goalError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingGoal}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                style={{ background: 'var(--accent)' }}
              >
                {savingGoal ? 'Saving…' : 'Save Daily Limit'}
              </button>
              <button
                type="button"
                onClick={() => setEditingGoal(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                style={{ background: 'var(--bg-soft)', color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Today by Mantra breakdown (with per-mantra streak & lifetime beads) */}
      {todayMantraEntries && todayMantraEntries.length > 0 && (
        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold">Today by Mantra</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Tap to switch
            </span>
          </div>
          <div className="space-y-3">
            {todayMantraEntries.map((entry) => {
              const entryPct = entry.goal > 0 ? Math.min(100, Math.round((entry.count / entry.goal) * 100)) : 0;
              const isCurrent = entry.mantra === profile.activeMantra;
              const life = getMantraLifetimeStats ? getMantraLifetimeStats(entry.mantra) : null;
              return (
                <button
                  key={entry.mantra}
                  type="button"
                  onClick={() => onSelectMantra(entry.mantra)}
                  className="w-full text-left rounded-xl p-3 cursor-pointer transition-colors"
                  style={{
                    background: isCurrent ? 'var(--accent-soft)' : 'var(--bg-soft)',
                    border: isCurrent ? '1px solid var(--accent)' : '1px solid transparent',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold truncate">{entry.mantra}</span>
                    <span
                      className="text-xs font-semibold tabular-nums shrink-0 flex items-center gap-1"
                      style={{ color: entry.goalMet ? 'var(--sage)' : 'var(--text)' }}
                    >
                      {entry.goalMet && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {entry.count.toLocaleString()} / {entry.goal.toLocaleString()}
                    </span>
                  </div>
                  {life && (life.currentStreak > 0 || life.totalBeads > 0) && (
                    <div className="text-[11px] tabular-nums mb-1.5 flex items-center gap-2.5" style={{ color: 'var(--text-muted)' }}>
                      <span>Streak: <strong style={{ color: 'var(--text)' }}>{life.currentStreak}d</strong></span>
                      <span>Lifetime: <strong style={{ color: 'var(--text)' }}>{life.totalBeads.toLocaleString()}</strong> beads</span>
                    </div>
                  )}
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${entryPct}%`,
                        background: entry.goalMet
                          ? 'var(--sage)'
                          : 'linear-gradient(90deg, var(--accent), var(--gold))',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 14-day Bar Chart */}
        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <TrendingUp className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Last 14 Days {historyFilter !== 'all' ? '· Filtered' : ''}
            </div>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Dashed line = daily limit ({chartGoal})
            </span>
          </div>

          <div className="space-y-2">
            <div className="relative h-32 flex items-end justify-between gap-1 sm:gap-1.5">
              <div
                className="absolute left-0 right-0 border-t border-dashed pointer-events-none"
                style={{
                  bottom: `${Math.min(100, (chartGoal / maxBar) * 100)}%`,
                  borderColor: 'var(--gold)',
                  opacity: 0.75,
                }}
              />

              {last14Dates.map((d) => {
                const log = filteredLogsByDate[d];
                const count = log?.count || 0;
                const heightPct = maxBar > 0 ? Math.max(count > 0 ? 8 : 3, Math.round((count / maxBar) * 100)) : 3;
                const met = log?.goalMet && count > 0;
                const isToday = d === todayKey;

                return (
                  <div
                    key={d}
                    className="flex-1 h-full flex items-end justify-center"
                    title={`${formatShortDate(d)}: ${count} beads${met ? ' (Goal met)' : ''}`}
                  >
                    <div
                      className="w-full max-w-[20px] rounded-t-md transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          count === 0
                            ? isToday
                              ? 'var(--accent)'
                              : 'var(--bg-soft)'
                            : met
                              ? 'var(--sage)'
                              : 'var(--accent)',
                        opacity: count === 0 && isToday ? 0.5 : 1,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-1 sm:gap-1.5">
              {last14Dates.map((d) => {
                const isToday = d === todayKey;
                return (
                  <div key={d} className="flex-1 text-center">
                    <span
                      className="text-[10px] leading-none tabular-nums inline-block"
                      style={{
                        color: isToday ? 'var(--accent)' : 'var(--text-muted)',
                        fontWeight: isToday ? 700 : 400,
                      }}
                    >
                      {formatWeekdayShort(d).slice(0, 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 28-day Consistency Grid */}
        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Calendar className="w-4 h-4" style={{ color: 'var(--sage)' }} />
              4-Week Rhythm
            </div>
            <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: 'var(--accent)' }} />
                Partial
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: 'var(--sage)' }} />
                Goal met
              </span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {last28Dates.map((d) => {
              const log = filteredLogsByDate[d];
              const count = log?.count || 0;
              const met = log?.goalMet && count > 0;
              const isToday = d === todayKey;
              return (
                <div
                  key={d}
                  title={`${formatFriendlyDate(d)} (${d}): ${count} beads`}
                  className="aspect-square rounded-lg flex items-center justify-center text-[10px] sm:text-[11px] tabular-nums font-medium transition-transform hover:scale-105"
                  style={{
                    background: count === 0 ? 'var(--bg-soft)' : met ? 'var(--sage)' : 'var(--accent-soft)',
                    color: met ? '#ffffff' : count > 0 ? 'var(--accent)' : 'var(--text-muted)',
                    border: isToday ? '2px solid var(--text)' : '1px solid transparent',
                  }}
                >
                  {Number(d.slice(-2))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Streak Milestones */}
      <div
        className="rounded-2xl p-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2 text-sm font-semibold mb-3">
          <Award className="w-4 h-4" style={{ color: 'var(--gold)' }} />
          Streak Milestones
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {STREAK_MILESTONES.map((m) => {
            const unlocked = effectiveBest >= m.days;
            return (
              <div
                key={m.days}
                className="rounded-xl p-3 flex items-start gap-2.5"
                style={{
                  background: unlocked ? 'var(--sage-soft)' : 'var(--bg-soft)',
                  border: unlocked ? '1px solid var(--sage)' : '1px solid transparent',
                  opacity: unlocked ? 1 : 0.72,
                }}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold tabular-nums"
                  style={{
                    background: unlocked ? 'var(--sage)' : 'var(--bg-elevated)',
                    color: unlocked ? '#fff' : 'var(--text-muted)',
                  }}
                >
                  {m.days}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{m.label}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {unlocked ? 'Unlocked' : m.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activity Log & Export */}
      <div
        className="rounded-2xl p-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h3 className="text-sm font-semibold">
            Recent Daily Logs {historyFilter !== 'all' ? `· ${historyFilter}` : ''}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportCsv}
              className="px-3 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
            >
              <Download className="w-3 h-3" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="px-3 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
            >
              <Download className="w-3 h-3" />
              Export JSON
            </button>
          </div>
        </div>
        {recentLogs.length === 0 ? (
          <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>
            Your chanting history will appear here once you begin.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {recentLogs.map((log) => (
              <div key={log.date} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{formatFriendlyDate(log.date)}</div>
                  <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {log.mantra}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-semibold">{log.count.toLocaleString()} beads</div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {log.malas} {log.malas === 1 ? 'mala' : 'malas'} · goal {log.goal}
                    </div>
                  </div>
                  {log.goalMet ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--sage)' }} />
                  ) : (
                    <span className="w-4 h-4 rounded-full inline-block shrink-0" style={{ border: '1.5px solid var(--border)' }} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
