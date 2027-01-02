import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  Flame,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Timer,
  Undo2,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase.js';
import MalaRing from './components/MalaRing.jsx';
import ScrollBeads from './components/ScrollBeads.jsx';
import FocusOverlay from './components/FocusOverlay.jsx';
import BulkAddModal from './components/BulkAddModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import FirstLaunchSplash from './components/FirstLaunchSplash.jsx';
import ProgressView from './components/ProgressView.jsx';
import RemindersView from './components/RemindersView.jsx';
import MantrasView from './components/MantrasView.jsx';
import InstallModal from './components/InstallModal.jsx';
import { playBeadTap, playSingingBowl } from './utils/audio.js';
import { getCurrentHHMM, getLocalDateKey, formatTime12h } from './utils/date.js';
import {
  computeMantraStats,
  computeStreakStats,
  STREAK_MILESTONES,
} from './utils/streaks.js';
import { getMantraSlug } from './utils/mantraKey.js';
import { getMantraDisplay, PRESET_MANTRAS } from './utils/mantras.js';
import { exportHistoryAsCsv, exportHistoryAsJson } from './utils/export.js';
import {
  buildNativeAlarmList,
  isAndroidDevice,
  syncAlarmsToAndroid,
  testAndroidNotification,
} from './utils/nativeAlarms.js';

function readPref(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`nitya_japa_${key}`);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writePref(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`nitya_japa_${key}`, JSON.stringify(value));
  } catch {
    // Ignore restricted localStorage
  }
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function createDefaultProfile(user) {
  return {
    ownerId: user?.uid || '',
    displayName: (user?.displayName || user?.email?.split('@')[0] || 'Practitioner').slice(0, 100),
    dailyGoal: 108,
    beadsPerMala: 108,
    activeMantra: 'Om Namah Shivaya',
    customMantras: [],
    soundEnabled: true,
    hapticsEnabled: true,
    notificationsEnabled: false,
    reminderTime: '06:30',
    reminderMessage: 'Time for your daily japa.',
    notifyGoalComplete: true,
    notifyMalaComplete: true,
    notifyStreakMilestone: true,
    lastNotifiedDate: '',
    updatedAt: new Date().toISOString(),
  };
}

const POPUP_ERROR_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
]);

function getMantraGoalFromMaps(mantra, goalsMap, fallbackGoal) {
  const safeFallback = Math.max(1, Math.min(108000, Math.round(fallbackGoal || 108)));
  if (!mantra) return safeFallback;
  const slug = getMantraSlug(mantra);
  const custom = goalsMap?.[slug]?.dailyGoal;
  if (typeof custom === 'number' && Number.isFinite(custom) && custom >= 1) {
    return Math.max(1, Math.min(108000, Math.round(custom)));
  }
  return safeFallback;
}

function hasMantraLogsForDate(dateKey, mLogsMap) {
  const prefix = `${dateKey}_`;
  return Object.keys(mLogsMap || {}).some((k) => k.startsWith(prefix));
}

function getMantraCountFromMaps(mantra, dateKey, mLogsMap, dLogsMap) {
  if (!mantra || !dateKey) return 0;
  const slug = getMantraSlug(mantra);
  const entry = mLogsMap?.[`${dateKey}_${slug}`];
  if (entry && typeof entry.count === 'number') {
    return Math.max(0, Math.min(108000, Math.round(entry.count)));
  }
  if (!hasMantraLogsForDate(dateKey, mLogsMap)) {
    const legacy = dLogsMap?.[dateKey];
    if (legacy && legacy.count > 0 && legacy.mantra === mantra) {
      return Math.max(0, Math.min(108000, Math.round(legacy.count)));
    }
  }
  return 0;
}

function collectDateMantraEntries(dateKey, mLogsMap, dLogsMap, goalsMap, fallbackGoal, beadsPerMala) {
  const prefix = `${dateKey}_`;
  const bySlug = {};
  Object.entries(mLogsMap || {}).forEach(([k, v]) => {
    if (k.startsWith(prefix) && v && v.mantra) {
      const slug = getMantraSlug(v.mantra);
      bySlug[slug] = {
        mantra: v.mantra,
        count: Math.max(0, Math.min(108000, Math.round(v.count || 0))),
        malas: Math.max(0, Math.min(1000, Math.round(v.malas ?? Math.floor((v.count || 0) / Math.max(1, beadsPerMala))))),
        goal: Math.max(1, Math.min(108000, Math.round(v.goal || getMantraGoalFromMaps(v.mantra, goalsMap, fallbackGoal)))),
        goalMet: Boolean(v.goalMet),
      };
    }
  });
  if (Object.keys(bySlug).length === 0) {
    const legacy = dLogsMap?.[dateKey];
    if (legacy && legacy.count > 0 && legacy.mantra) {
      const slug = getMantraSlug(legacy.mantra);
      const count = Math.max(0, Math.min(108000, Math.round(legacy.count)));
      const goal = getMantraGoalFromMaps(legacy.mantra, goalsMap, legacy.goal || fallbackGoal);
      bySlug[slug] = {
        mantra: legacy.mantra,
        count,
        malas: Math.min(1000, Math.floor(count / Math.max(1, beadsPerMala))),
        goal,
        goalMet: count >= goal,
      };
    }
  }
  return bySlug;
}

function buildDailySummaryPayload(uid, dateKey, entries, activeMantra, activeGoal) {
  const list = Object.values(entries || {});
  const totalCount = Math.min(108000, list.reduce((sum, e) => sum + (e.count || 0), 0));
  const totalMalas = Math.min(1000, list.reduce((sum, e) => sum + (e.malas || 0), 0));
  const anyMantraMet = list.some((e) => e.count > 0 && e.count >= e.goal);

  let summaryGoal;
  if (anyMantraMet) {
    summaryGoal = Math.max(1, Math.min(totalCount, activeGoal || 1));
  } else if (totalCount === 0) {
    summaryGoal = Math.max(1, Math.min(108000, activeGoal || 108));
  } else {
    const sumGoals = list.reduce((sum, e) => sum + (e.goal || 0), 0);
    summaryGoal = Math.min(108000, Math.max(totalCount + 1, sumGoals || activeGoal || totalCount + 1));
  }
  const goalMet = totalCount >= summaryGoal;

  return {
    ownerId: uid,
    date: dateKey,
    count: totalCount,
    malas: totalMalas,
    goal: summaryGoal,
    goalMet,
    mantra: String(activeMantra || 'Om Namah Shivaya').slice(0, 120),
    updatedAt: new Date().toISOString(),
  };
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showOpenInBrowser, setShowOpenInBrowser] = useState(false);

  const [theme, setTheme] = useState(() => {
    const saved = readPref('theme', null);
    if (saved === 'light' || saved === 'dark' || saved === 'amoled') return saved;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const [malaTheme, setMalaTheme] = useState(() => readPref('malaTheme', 'classic'));
  const [counterStyle, setCounterStyle] = useState(() => {
    const saved = readPref('counterStyle', 'ring');
    return saved === 'scroll' ? 'scroll' : 'ring';
  });
  const [soundPack, setSoundPack] = useState(() => readPref('soundPack', 'bowl'));
  const [script, setScript] = useState(() => readPref('script', 'devanagari'));
  const [showMeaning, setShowMeaning] = useState(() => readPref('showMeaning', true));
  const [streakRule, setStreakRule] = useState(() => readPref('streakRule', 'any'));
  const [wakeLockEnabled, setWakeLockEnabled] = useState(() => readPref('wakeLockEnabled', true));
  const [restIntervalMin, setRestIntervalMin] = useState(() => Number(readPref('restIntervalMin', 0)) || 0);

  const [activeTab, setActiveTab] = useState('chant');
  const [focusOpen, setFocusOpen] = useState(false);
  const [bulkAddOpen, setBulkAddOpen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const focusEnteredFsRef = useRef(false);

  // Sitting session timer & pace
  const [sessionRunning, setSessionRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sessionBeads, setSessionBeads] = useState(0);
  const lastRestNotifiedRef = useRef(0);

  const [profile, setProfile] = useState(() => createDefaultProfile(null));
  const [logsByDate, setLogsByDate] = useState({});
  const [mantraGoalsBySlug, setMantraGoalsBySlug] = useState({});
  const [mantraLogsByKey, setMantraLogsByKey] = useState({});
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey());
  const [todayCount, setTodayCount] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [syncState, setSyncState] = useState('idle');
  const [toast, setToast] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator?.standalone === true
    );
  });
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showFirstLaunchSplash, setShowFirstLaunchSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator?.standalone === true;
    return standalone && !readPref('installed_refresh_splash_seen', false);
  });

  const handleMarkFirstLaunchSeen = useCallback(() => {
    writePref('installed_refresh_splash_seen', true);
  }, []);

  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  const isAndroid = useMemo(() => isAndroidDevice(), []);

  const isIos = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  }, []);

  const pendingFlushRef = useRef(null);
  const pendingFlushMetaRef = useRef(null);
  const latestCountRef = useRef(0);
  const profileRef = useRef(profile);
  const userRef = useRef(user);
  const todayKeyRef = useRef(todayKey);
  const logsByDateRef = useRef(logsByDate);
  const mantraGoalsRef = useRef(mantraGoalsBySlug);
  const mantraLogsRef = useRef(mantraLogsByKey);
  const soundPackRef = useRef(soundPack);
  const toastTimerRef = useRef(null);
  const wakeLockSentinelRef = useRef(null);

  useEffect(() => { profileRef.current = profile; }, [profile]);
  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { todayKeyRef.current = todayKey; }, [todayKey]);
  useEffect(() => { logsByDateRef.current = logsByDate; }, [logsByDate]);
  useEffect(() => { mantraGoalsRef.current = mantraGoalsBySlug; }, [mantraGoalsBySlug]);
  useEffect(() => { mantraLogsRef.current = mantraLogsByKey; }, [mantraLogsByKey]);
  useEffect(() => { soundPackRef.current = soundPack; }, [soundPack]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writePref('theme', theme);
  }, [theme]);

  const cycleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : prev === 'dark' ? 'amoled' : 'light'));
  }, []);

  const handleChangeMalaTheme = useCallback((id) => {
    setMalaTheme(id);
    writePref('malaTheme', id);
  }, []);

  const handleChangeCounterStyle = useCallback((style) => {
    const next = style === 'scroll' ? 'scroll' : 'ring';
    setCounterStyle(next);
    writePref('counterStyle', next);
  }, []);

  const handleChangeSoundPack = useCallback((id) => {
    setSoundPack(id);
    writePref('soundPack', id);
  }, []);

  const handleChangeScript = useCallback((id) => {
    setScript(id);
    writePref('script', id);
  }, []);

  const handleToggleShowMeaning = useCallback((val) => {
    setShowMeaning(val);
    writePref('showMeaning', val);
  }, []);

  const handleChangeStreakRule = useCallback((rule) => {
    setStreakRule(rule);
    writePref('streakRule', rule);
  }, []);

  const handleToggleWakeLock = useCallback((val) => {
    setWakeLockEnabled(val);
    writePref('wakeLockEnabled', val);
  }, []);

  const handleChangeRestInterval = useCallback((min) => {
    setRestIntervalMin(min);
    lastRestNotifiedRef.current = 0;
    writePref('restIntervalMin', min);
  }, []);

  // Guard 127.0.0.1 -> localhost so Firebase Auth popup domains match
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
    }
  }, []);

  // Connectivity & install prompt listeners
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOnline(true);
      setSyncState((prev) => (prev === 'offline' ? 'saved' : prev));
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncState('offline');
    };
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      setShowInstallModal(false);
      if (!readPref('installed_refresh_splash_seen', false)) {
        setShowFirstLaunchSplash(true);
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Show install pop-up shortly after opening when not already installed
  useEffect(() => {
    if (typeof window === 'undefined' || isStandalone) return undefined;
    try {
      if (window.sessionStorage.getItem('nitya_japa_install_dismissed') === '1') {
        return undefined;
      }
    } catch {
      // Ignore restricted sessionStorage
    }
    const timer = setTimeout(() => setShowInstallModal(true), 850);
    return () => clearTimeout(timer);
  }, [isStandalone]);

  // Screen Wake Lock while chanting or in Focus Mode
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return undefined;
    const shouldHold = focusOpen || (wakeLockEnabled && activeTab === 'chant');

    const release = async () => {
      if (wakeLockSentinelRef.current) {
        try {
          await wakeLockSentinelRef.current.release();
        } catch {
          // Ignore release errors
        }
        wakeLockSentinelRef.current = null;
        setWakeLockActive(false);
      }
    };

    const request = async () => {
      if (!shouldHold || document.visibilityState !== 'visible') return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinelRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener('release', () => {
          setWakeLockActive(false);
        });
      } catch {
        setWakeLockActive(false);
      }
    };

    if (shouldHold) request();
    else release();

    const onVis = () => {
      if (document.visibilityState === 'visible' && shouldHold) request();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      release();
    };
  }, [wakeLockEnabled, activeTab, focusOpen]);

  const showToast = useCallback((message, tone = 'default') => {
    setToast({ message, tone, id: Date.now() });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  // Sitting session timer + optional rest reminder
  useEffect(() => {
    if (!sessionRunning) return undefined;
    const id = setInterval(() => {
      setSessionSeconds((prev) => {
        const next = prev + 1;
        if (restIntervalMin > 0) {
          const intervalSec = restIntervalMin * 60;
          const bucket = Math.floor(next / intervalSec);
          if (bucket > 0 && bucket > lastRestNotifiedRef.current) {
            lastRestNotifiedRef.current = bucket;
            if (profileRef.current.soundEnabled) playSingingBowl(false, soundPackRef.current);
            showToast(`Gentle pause: ${bucket * restIntervalMin} minutes of japa complete.`, 'success');
          }
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [sessionRunning, restIntervalMin, showToast]);

  const resetSessionTimer = useCallback(() => {
    setSessionRunning(false);
    setSessionSeconds(0);
    setSessionBeads(0);
    lastRestNotifiedRef.current = 0;
  }, []);

  // Track Fullscreen API state (hides Android top status/notification panel on tap)
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const syncFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    };
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const enterFullscreen = useCallback(async ({ silent = false } = {}) => {
    if (typeof document === 'undefined') return false;
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) {
      if (!silent) showToast('Full screen is not supported in this browser.');
      return false;
    }
    try {
      await req.call(el, { navigationUI: 'hide' });
      return true;
    } catch {
      try {
        await req.call(el);
        return true;
      } catch {
        if (!silent) showToast('Could not enter full screen here. Try opening in Chrome.');
        return false;
      }
    }
  }, [showToast]);

  const exitFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) return;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (!exit) return;
    try {
      await exit.call(document);
    } catch {
      // Ignore exit errors
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      focusEnteredFsRef.current = false;
      await exitFullscreen();
    } else {
      await enterFullscreen({ silent: false });
    }
  }, [enterFullscreen, exitFullscreen]);

  const handleOpenFocusMode = useCallback(() => {
    setFocusOpen(true);
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      enterFullscreen({ silent: true }).then((ok) => {
        if (ok) focusEnteredFsRef.current = true;
      });
    }
  }, [enterFullscreen]);

  const handleCloseFocusMode = useCallback(() => {
    setFocusOpen(false);
    if (focusEnteredFsRef.current) {
      focusEnteredFsRef.current = false;
      exitFullscreen();
    }
  }, [exitFullscreen]);

  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
  const standaloneHref = useMemo(() => {
    if (typeof window === 'undefined') return '#';
    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') url.hostname = 'localhost';
    return url.toString();
  }, []);

  const fireBrowserNotification = useCallback(
    (title, body) => {
      showToast(`${title} — ${body}`, 'success');
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const options = {
          body,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
        };
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready
            .then((reg) => reg.showNotification(title, options))
            .catch(() => {
              try {
                new Notification(title, options);
              } catch {
                // Ignore restricted environments
              }
            });
          return;
        }
        try {
          new Notification(title, options);
        } catch {
          // Ignore restricted environments
        }
      }
    },
    [showToast]
  );

  const allMantras = useMemo(() => {
    const presetTexts = PRESET_MANTRAS.map((p) => p.text);
    const seen = new Set(presetTexts);
    const combined = [...presetTexts];
    (profile.customMantras || []).forEach((m) => {
      if (m && !seen.has(m)) {
        seen.add(m);
        combined.push(m);
      }
    });
    return combined;
  }, [profile.customMantras]);

  const getMantraGoal = useCallback(
    (mantra) => getMantraGoalFromMaps(mantra, mantraGoalsBySlug, profile.dailyGoal),
    [mantraGoalsBySlug, profile.dailyGoal]
  );

  const getMantraGoalEntry = useCallback(
    (mantra) => mantraGoalsBySlug[getMantraSlug(mantra)] || null,
    [mantraGoalsBySlug]
  );

  const getTodayMantraCount = useCallback(
    (mantra) => getMantraCountFromMaps(mantra, todayKey, mantraLogsByKey, logsByDate),
    [todayKey, mantraLogsByKey, logsByDate]
  );

  const getMantraLifetimeStats = useCallback(
    (mantra) => computeMantraStats(mantra, mantraLogsByKey, logsByDate, todayKey),
    [mantraLogsByKey, logsByDate, todayKey]
  );

  // Flush a mantra's log and combined daily summary to Firestore
  const flushDailyLog = useCallback(
    async (countOverride = null, goalOverride = null, mantraOverride = null, dateOverride = null) => {
      const currentUser = userRef.current;
      if (!currentUser) return;

      const meta = pendingFlushMetaRef.current;
      if (pendingFlushRef.current) {
        clearTimeout(pendingFlushRef.current);
        pendingFlushRef.current = null;
      }
      pendingFlushMetaRef.current = null;

      const activeProfile = profileRef.current;
      const dateKey = dateOverride ?? meta?.dateKey ?? todayKeyRef.current;
      const mantra = String(mantraOverride ?? meta?.mantra ?? activeProfile.activeMantra ?? 'Om Namah Shivaya').slice(0, 120);
      const count = Math.max(0, Math.min(108000, Math.round(countOverride ?? meta?.count ?? latestCountRef.current)));
      const goal = Math.max(
        1,
        Math.min(
          108000,
          Math.round(
            goalOverride ??
              meta?.goal ??
              getMantraGoalFromMaps(mantra, mantraGoalsRef.current, activeProfile.dailyGoal)
          )
        )
      );
      const beadsPerMala = Math.max(1, activeProfile.beadsPerMala);
      const malas = Math.min(1000, Math.floor(count / beadsPerMala));
      const goalMet = count >= goal;
      const slug = getMantraSlug(mantra);
      const nowIso = new Date().toISOString();

      const mantraPayload = {
        ownerId: currentUser.uid,
        date: dateKey,
        mantra,
        count,
        malas,
        goal,
        goalMet,
        updatedAt: nowIso,
      };

      let legacyMigration = null;
      const currentMLogs = mantraLogsRef.current;
      if (!hasMantraLogsForDate(dateKey, currentMLogs)) {
        const legacy = logsByDateRef.current[dateKey];
        if (legacy && legacy.count > 0 && legacy.mantra && getMantraSlug(legacy.mantra) !== slug) {
          const legacySlug = getMantraSlug(legacy.mantra);
          const legacyCount = Math.max(0, Math.min(108000, Math.round(legacy.count)));
          const legacyGoal = getMantraGoalFromMaps(legacy.mantra, mantraGoalsRef.current, legacy.goal || activeProfile.dailyGoal);
          legacyMigration = {
            key: `${dateKey}_${legacySlug}`,
            docId: `${currentUser.uid}_${dateKey}_${legacySlug}`,
            payload: {
              ownerId: currentUser.uid,
              date: dateKey,
              mantra: String(legacy.mantra).slice(0, 120),
              count: legacyCount,
              malas: Math.min(1000, Math.floor(legacyCount / beadsPerMala)),
              goal: legacyGoal,
              goalMet: legacyCount >= legacyGoal,
              updatedAt: nowIso,
            },
          };
        }
      }

      const nextMLogs = {
        ...currentMLogs,
        ...(legacyMigration ? { [legacyMigration.key]: legacyMigration.payload } : {}),
        [`${dateKey}_${slug}`]: mantraPayload,
      };
      mantraLogsRef.current = nextMLogs;
      setMantraLogsByKey(nextMLogs);

      const dateEntries = collectDateMantraEntries(
        dateKey,
        nextMLogs,
        logsByDateRef.current,
        mantraGoalsRef.current,
        activeProfile.dailyGoal,
        beadsPerMala
      );
      const summaryPayload = buildDailySummaryPayload(
        currentUser.uid,
        dateKey,
        dateEntries,
        activeProfile.activeMantra,
        getMantraGoalFromMaps(activeProfile.activeMantra, mantraGoalsRef.current, activeProfile.dailyGoal)
      );

      const nextDLogs = { ...logsByDateRef.current, [dateKey]: summaryPayload };
      logsByDateRef.current = nextDLogs;
      setLogsByDate(nextDLogs);

      const mantraDocId = `${currentUser.uid}_${dateKey}_${slug}`;
      const dailyDocId = `${currentUser.uid}_${dateKey}`;
      const writes = [
        setDoc(doc(db, 'mantraLogs', mantraDocId), mantraPayload),
        setDoc(doc(db, 'dailyLogs', dailyDocId), summaryPayload),
      ];
      if (legacyMigration) {
        writes.unshift(setDoc(doc(db, 'mantraLogs', legacyMigration.docId), legacyMigration.payload));
      }

      const writePromise = Promise.all(writes)
        .then(() => setSyncState('saved'))
        .catch((err) => {
          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            setSyncState('offline');
            return;
          }
          setSyncState('idle');
          handleFirestoreError(err, OperationType.WRITE, `mantraLogs/${mantraDocId}`);
        });

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncState('offline');
        return;
      }

      setSyncState('saving');
      await writePromise;
    },
    []
  );

  const scheduleFlush = useCallback(
    (immediate = false, meta = null) => {
      if (pendingFlushRef.current) {
        clearTimeout(pendingFlushRef.current);
        pendingFlushRef.current = null;
      }
      if (meta) {
        pendingFlushMetaRef.current = meta;
      } else {
        const activeMantra = profileRef.current.activeMantra;
        pendingFlushMetaRef.current = {
          mantra: activeMantra,
          dateKey: todayKeyRef.current,
          count: latestCountRef.current,
          goal: getMantraGoalFromMaps(activeMantra, mantraGoalsRef.current, profileRef.current.dailyGoal),
        };
      }
      if (immediate) {
        flushDailyLog().catch(() => {});
      } else {
        setSyncState('saving');
        pendingFlushRef.current = setTimeout(() => flushDailyLog().catch(() => {}), 750);
      }
    },
    [flushDailyLog]
  );

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && pendingFlushRef.current) {
        flushDailyLog().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [flushDailyLog]);

  useEffect(() => {
    const timer = setInterval(() => {
      const nowKey = getLocalDateKey();
      if (nowKey !== todayKeyRef.current) {
        if (pendingFlushRef.current) flushDailyLog().catch(() => {});
        todayKeyRef.current = nowKey;
        setTodayKey(nowKey);
        const existing = getMantraCountFromMaps(
          profileRef.current.activeMantra,
          nowKey,
          mantraLogsRef.current,
          logsByDateRef.current
        );
        latestCountRef.current = existing;
        setTodayCount(existing);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [flushDailyLog]);

  const saveProfile = useCallback(async (patch) => {
    const currentUser = userRef.current;
    if (!currentUser) return null;
    const base = profileRef.current;
    const next = {
      ...base,
      ...patch,
      ownerId: currentUser.uid,
      displayName: (patch.displayName ?? base.displayName ?? currentUser.displayName ?? 'Practitioner').slice(0, 100),
      updatedAt: new Date().toISOString(),
    };
    profileRef.current = next;
    setProfile(next);

    const writePromise = setDoc(doc(db, 'profiles', currentUser.uid), next)
      .then(() => setSyncState('saved'))
      .catch((err) => {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setSyncState('offline');
          return;
        }
        setSyncState('idle');
        handleFirestoreError(err, OperationType.WRITE, `profiles/${currentUser.uid}`);
      });

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState('offline');
      return next;
    }

    setSyncState('saving');
    await writePromise;
    return next;
  }, []);

  // Upsert mantraGoals document preserving existing dailyGoal / sankalpa / reminder fields
  const upsertMantraGoalDoc = useCallback(async (mantra, patch) => {
    const currentUser = userRef.current;
    if (!currentUser) return null;
    const cleanMantra = String(mantra || profileRef.current.activeMantra).slice(0, 120);
    const slug = getMantraSlug(cleanMantra);
    const existing = mantraGoalsRef.current[slug] || {};
    const goalDocId = `${currentUser.uid}_${slug}`;

    const merged = {
      ownerId: currentUser.uid,
      mantra: cleanMantra,
      dailyGoal: Math.max(
        1,
        Math.min(108000, Math.round(patch.dailyGoal ?? existing.dailyGoal ?? profileRef.current.dailyGoal ?? 108))
      ),
      updatedAt: new Date().toISOString(),
    };

    const optFields = [
      'sankalpaTarget',
      'sankalpaDays',
      'sankalpaStartDate',
      'reminderEnabled',
      'reminderTime',
      'lastNotifiedDate',
    ];
    optFields.forEach((f) => {
      if (f in patch) merged[f] = patch[f];
      else if (f in existing) merged[f] = existing[f];
    });

    const nextGoals = { ...mantraGoalsRef.current, [slug]: merged };
    mantraGoalsRef.current = nextGoals;
    setMantraGoalsBySlug(nextGoals);

    const writePromise = setDoc(doc(db, 'mantraGoals', goalDocId), merged)
      .then(() => setSyncState('saved'))
      .catch((err) => {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setSyncState('offline');
          return;
        }
        setSyncState('idle');
        handleFirestoreError(err, OperationType.WRITE, `mantraGoals/${goalDocId}`);
      });

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState('offline');
      return merged;
    }

    setSyncState('saving');
    await writePromise;
    return merged;
  }, []);

  // Auth & Firestore listeners
  useEffect(() => {
    let unsubProfile = null;
    let unsubLogs = null;
    let unsubMantraGoals = null;
    let unsubMantraLogs = null;

    const cleanupListeners = () => {
      if (unsubProfile) { unsubProfile(); unsubProfile = null; }
      if (unsubLogs) { unsubLogs(); unsubLogs = null; }
      if (unsubMantraGoals) { unsubMantraGoals(); unsubMantraGoals = null; }
      if (unsubMantraLogs) { unsubMantraLogs(); unsubMantraLogs = null; }
    };

    const syncActiveCountFromRefs = () => {
      if (pendingFlushRef.current) return;
      const c = getMantraCountFromMaps(
        profileRef.current.activeMantra,
        todayKeyRef.current,
        mantraLogsRef.current,
        logsByDateRef.current
      );
      latestCountRef.current = c;
      setTodayCount(c);
    };

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      cleanupListeners();
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        const def = createDefaultProfile(null);
        profileRef.current = def;
        logsByDateRef.current = {};
        mantraGoalsRef.current = {};
        mantraLogsRef.current = {};
        setProfile(def);
        setLogsByDate({});
        setMantraGoalsBySlug({});
        setMantraLogsByKey({});
        setTodayCount(0);
        latestCountRef.current = 0;
        setSyncState('idle');
        return;
      }

      const profilePath = `profiles/${currentUser.uid}`;
      unsubProfile = onSnapshot(
        doc(db, 'profiles', currentUser.uid),
        (snap) => {
          if (snap.exists()) {
            const merged = { ...createDefaultProfile(currentUser), ...snap.data() };
            profileRef.current = merged;
            setProfile(merged);
            syncActiveCountFromRefs();
          } else {
            const initial = createDefaultProfile(currentUser);
            profileRef.current = initial;
            setProfile(initial);
            setDoc(doc(db, 'profiles', currentUser.uid), initial).catch((err) => {
              handleFirestoreError(err, OperationType.CREATE, profilePath);
            });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, profilePath)
      );

      unsubLogs = onSnapshot(
        query(collection(db, 'dailyLogs'), where('ownerId', '==', currentUser.uid)),
        (snap) => {
          const map = {};
          snap.forEach((docSnap) => {
            const data = docSnap.data();
            if (data?.date) map[data.date] = data;
          });
          logsByDateRef.current = map;
          setLogsByDate(map);
          syncActiveCountFromRefs();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'dailyLogs')
      );

      unsubMantraGoals = onSnapshot(
        query(collection(db, 'mantraGoals'), where('ownerId', '==', currentUser.uid)),
        (snap) => {
          const map = {};
          snap.forEach((docSnap) => {
            const data = docSnap.data();
            if (data?.mantra) map[getMantraSlug(data.mantra)] = data;
          });
          mantraGoalsRef.current = map;
          setMantraGoalsBySlug(map);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'mantraGoals')
      );

      unsubMantraLogs = onSnapshot(
        query(collection(db, 'mantraLogs'), where('ownerId', '==', currentUser.uid)),
        (snap) => {
          const map = {};
          snap.forEach((docSnap) => {
            const data = docSnap.data();
            if (data?.date && data?.mantra) {
              map[`${data.date}_${getMantraSlug(data.mantra)}`] = data;
            }
          });
          mantraLogsRef.current = map;
          setMantraLogsByKey(map);
          syncActiveCountFromRefs();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'mantraLogs')
      );
    });

    return () => {
      cleanupListeners();
      unsubAuth();
    };
  }, []);

  // Scheduled default + per-mantra reminder checker (also fires immediately when reopening app)
  useEffect(() => {
    if (!user) return undefined;
    const checkReminders = () => {
      const nowKey = getLocalDateKey();
      const nowHHMM = getCurrentHHMM();
      const p = profileRef.current;

      // Default daily reminder
      if (p.notificationsEnabled) {
        const activeGoal = getMantraGoalFromMaps(p.activeMantra, mantraGoalsRef.current, p.dailyGoal);
        if (
          nowHHMM >= p.reminderTime &&
          p.lastNotifiedDate !== nowKey &&
          latestCountRef.current < activeGoal
        ) {
          saveProfile({ lastNotifiedDate: nowKey }).catch(() => {});
          fireBrowserNotification('Nitya Japa Reminder', p.reminderMessage || 'Time for your daily japa.');
        }
      }

      // Per-mantra reminder schedules
      Object.values(mantraGoalsRef.current || {}).forEach((g) => {
        if (!g?.reminderEnabled || !g?.reminderTime || !g?.mantra) return;
        if (g.lastNotifiedDate === nowKey) return;
        if (nowHHMM < g.reminderTime) return;
        const mCount = getMantraCountFromMaps(g.mantra, nowKey, mantraLogsRef.current, logsByDateRef.current);
        const mGoal = getMantraGoalFromMaps(g.mantra, mantraGoalsRef.current, p.dailyGoal);
        if (mCount < mGoal) {
          upsertMantraGoalDoc(g.mantra, { lastNotifiedDate: nowKey }).catch(() => {});
          fireBrowserNotification(
            `Time for ${g.mantra}`,
            `${mCount.toLocaleString()} / ${mGoal.toLocaleString()} beads completed today.`
          );
        }
      });
    };

    checkReminders();
    const timer = setInterval(checkReminders, 30000);
    const onVis = () => {
      if (document.visibilityState === 'visible') checkReminders();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [user, profile.notificationsEnabled, profile.reminderTime, profile.lastNotifiedDate, profile.dailyGoal, profile.reminderMessage, saveProfile, upsertMantraGoalDoc, fireBrowserNotification]);

  const handleSignIn = useCallback(async () => {
    setAuthError('');
    setShowOpenInBrowser(false);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('You appear to be offline. Connect once to sign in with Google, then you can chant offline anytime.');
      return null;
    }
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return auth.currentUser;
    } catch (err) {
      const code = err?.code || '';
      if (POPUP_ERROR_CODES.has(code) || isEmbedded) setShowOpenInBrowser(true);
      if (code === 'auth/unauthorized-domain') {
        setAuthError('Sign-in domain is still propagating. Please wait a moment and reload.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup was blocked by your browser. Allow popups or open in a new tab.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError('Could not complete Google Sign-In. Please try again.');
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, [isEmbedded]);

  const handleCloseInstallModal = useCallback(() => {
    setShowInstallModal(false);
    try {
      window.sessionStorage.setItem('nitya_japa_install_dismissed', '1');
    } catch {
      // Ignore restricted sessionStorage
    }
  }, []);

  const handleNativeInstall = useCallback(async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try {
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') setShowInstallModal(false);
    } finally {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const handleSignOut = async () => {
    if (pendingFlushRef.current) await flushDailyLog().catch(() => {});
    await signOut(auth);
  };

  const activeMantraGoal = useMemo(
    () => getMantraGoalFromMaps(profile.activeMantra, mantraGoalsBySlug, profile.dailyGoal),
    [profile.activeMantra, mantraGoalsBySlug, profile.dailyGoal]
  );

  const mantraDisplay = useMemo(
    () => getMantraDisplay(profile.activeMantra, script),
    [profile.activeMantra, script]
  );

  const todayDateEntries = useMemo(
    () =>
      collectDateMantraEntries(
        todayKey,
        mantraLogsByKey,
        logsByDate,
        mantraGoalsBySlug,
        profile.dailyGoal,
        profile.beadsPerMala
      ),
    [todayKey, mantraLogsByKey, logsByDate, mantraGoalsBySlug, profile.dailyGoal, profile.beadsPerMala]
  );

  const todayMantraEntries = useMemo(() => {
    const bySlug = { ...todayDateEntries };
    const activeSlug = getMantraSlug(profile.activeMantra);
    bySlug[activeSlug] = {
      mantra: profile.activeMantra,
      count: todayCount,
      malas: Math.floor(todayCount / Math.max(1, profile.beadsPerMala)),
      goal: activeMantraGoal,
      goalMet: todayCount >= activeMantraGoal && todayCount > 0,
    };
    Object.entries(mantraGoalsBySlug).forEach(([slug, g]) => {
      if (g?.mantra && !bySlug[slug]) {
        const goal = getMantraGoalFromMaps(g.mantra, mantraGoalsBySlug, profile.dailyGoal);
        bySlug[slug] = {
          mantra: g.mantra,
          count: 0,
          malas: 0,
          goal,
          goalMet: false,
        };
      }
    });
    return Object.values(bySlug).sort((a, b) => {
      if (a.mantra === profile.activeMantra) return -1;
      if (b.mantra === profile.activeMantra) return 1;
      return b.count - a.count;
    });
  }, [todayDateEntries, profile.activeMantra, todayCount, profile.beadsPerMala, activeMantraGoal, mantraGoalsBySlug, profile.dailyGoal]);

  const combinedTodayCount = useMemo(
    () => todayMantraEntries.reduce((sum, e) => sum + (e.count || 0), 0),
    [todayMantraEntries]
  );

  // Overall stats honoring streakRule ('any' vs 'all')
  const stats = useMemo(() => {
    const merged = { ...logsByDate };
    if (streakRule === 'all') {
      const trackedSlugs = Object.keys(mantraGoalsBySlug);
      const allDates = new Set(Object.keys(merged));
      Object.values(mantraLogsByKey).forEach((e) => e?.date && allDates.add(e.date));
      allDates.add(todayKey);

      allDates.forEach((d) => {
        const entries = collectDateMantraEntries(
          d,
          mantraLogsByKey,
          logsByDate,
          mantraGoalsBySlug,
          profile.dailyGoal,
          profile.beadsPerMala
        );
        if (d === todayKey) {
          const activeSlug = getMantraSlug(profile.activeMantra);
          entries[activeSlug] = {
            mantra: profile.activeMantra,
            count: todayCount,
            malas: Math.floor(todayCount / Math.max(1, profile.beadsPerMala)),
            goal: activeMantraGoal,
            goalMet: todayCount >= activeMantraGoal && todayCount > 0,
          };
        }
        const requiredList = trackedSlugs.length > 0
          ? trackedSlugs.map((slug) => {
              const g = mantraGoalsBySlug[slug];
              const existing = entries[slug];
              return existing ? existing.count >= existing.goal && existing.count > 0 : false;
            })
          : Object.values(entries).map((e) => e.count >= e.goal && e.count > 0);
        const allMet = requiredList.length > 0 && requiredList.every(Boolean);
        const count = Object.values(entries).reduce((s, e) => s + (e.count || 0), 0);
        if (merged[d] || count > 0) {
          merged[d] = {
            ...(merged[d] || {}),
            date: d,
            count,
            malas: Object.values(entries).reduce((s, e) => s + (e.malas || 0), 0),
            goal: merged[d]?.goal || activeMantraGoal,
            goalMet: allMet,
          };
        }
      });
    } else if (combinedTodayCount > 0) {
      const anyMet = todayMantraEntries.some((e) => e.count > 0 && e.count >= e.goal);
      const totalMalasToday = todayMantraEntries.reduce((sum, e) => sum + (e.malas || 0), 0);
      merged[todayKey] = {
        ...(merged[todayKey] || {}),
        date: todayKey,
        count: combinedTodayCount,
        malas: totalMalasToday,
        goal: anyMet ? Math.max(1, Math.min(combinedTodayCount, activeMantraGoal)) : Math.max(combinedTodayCount + 1, activeMantraGoal),
        goalMet: anyMet,
      };
    }
    return computeStreakStats(merged, todayKey);
  }, [logsByDate, mantraLogsByKey, mantraGoalsBySlug, streakRule, combinedTodayCount, todayMantraEntries, todayKey, todayCount, profile.activeMantra, profile.dailyGoal, profile.beadsPerMala, activeMantraGoal]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      return perm;
    } catch {
      return 'denied';
    }
  }, []);

  const addBeads = useCallback(
    async (delta, { isBulk = false } = {}) => {
      if (!userRef.current) {
        const signedIn = await handleSignIn();
        if (!signedIn) return;
      }
      const amount = Math.max(1, Math.round(delta));
      const activeProfile = profileRef.current;
      const activeMantra = activeProfile.activeMantra;
      const mantraGoal = getMantraGoalFromMaps(activeMantra, mantraGoalsRef.current, activeProfile.dailyGoal);
      const prev = latestCountRef.current;
      if (prev >= 108000) return;
      const next = Math.min(108000, prev + amount);
      latestCountRef.current = next;
      setTodayCount(next);
      setPulseKey((k) => k + 1);

      if (!isBulk) {
        if (!sessionRunning) setSessionRunning(true);
        setSessionBeads((b) => b + amount);
      }

      const malaSize = Math.max(1, activeProfile.beadsPerMala);
      const prevMalas = Math.floor(prev / malaSize);
      const nextMalas = Math.floor(next / malaSize);
      const completedMala = nextMalas > prevMalas;
      const justMetGoal = prev < mantraGoal && next >= mantraGoal;

      if (activeProfile.soundEnabled) {
        if (justMetGoal || completedMala) {
          playSingingBowl(justMetGoal, soundPackRef.current);
        } else {
          playBeadTap(soundPackRef.current);
        }
      }

      if (activeProfile.hapticsEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(justMetGoal ? [40, 60, 80] : completedMala ? [30, 40, 30] : 15);
      }

      if (justMetGoal) {
        const projectedLogs = {
          ...logsByDateRef.current,
          [todayKeyRef.current]: { date: todayKeyRef.current, count: next, goalMet: true },
        };
        const projectedStreak = computeStreakStats(projectedLogs, todayKeyRef.current).currentStreak;
        const hitMilestone = STREAK_MILESTONES.find((m) => m.days === projectedStreak);
        if (activeProfile.notifyGoalComplete) {
          fireBrowserNotification(
            'Daily Limit Complete!',
            `"${activeMantra}" reached ${next.toLocaleString()} beads today. Streak: ${projectedStreak} ${projectedStreak === 1 ? 'day' : 'days'}.`
          );
        }
        if (hitMilestone && activeProfile.notifyStreakMilestone) {
          setTimeout(() => {
            fireBrowserNotification(
              `${hitMilestone.days}-Day Streak Milestone!`,
              `${hitMilestone.label} unlocked. Beautiful consistency.`
            );
          }, 600);
        }
      } else if (completedMala && activeProfile.notifyMalaComplete) {
        showToast(`Mala ${nextMalas} complete (${next.toLocaleString()} beads today)`, 'success');
      } else if (isBulk) {
        showToast(`Added +${amount.toLocaleString()} beads to "${activeMantra}"`, 'success');
      }

      scheduleFlush(isBulk || completedMala || justMetGoal, {
        mantra: activeMantra,
        dateKey: todayKeyRef.current,
        count: next,
        goal: mantraGoal,
      });
    },
    [handleSignIn, sessionRunning, fireBrowserNotification, showToast, scheduleFlush]
  );

  const handleCount = useCallback(() => addBeads(1, { isBulk: false }), [addBeads]);
  const handleBulkAdd = useCallback((amount) => addBeads(amount, { isBulk: true }), [addBeads]);

  const handleUndo = useCallback(async () => {
    if (!userRef.current) {
      await handleSignIn();
      return;
    }
    if (latestCountRef.current <= 0) return;
    const activeProfile = profileRef.current;
    const activeMantra = activeProfile.activeMantra;
    const mantraGoal = getMantraGoalFromMaps(activeMantra, mantraGoalsRef.current, activeProfile.dailyGoal);
    const next = latestCountRef.current - 1;
    latestCountRef.current = next;
    setTodayCount(next);
    setSessionBeads((b) => Math.max(0, b - 1));
    scheduleFlush(true, {
      mantra: activeMantra,
      dateKey: todayKeyRef.current,
      count: next,
      goal: mantraGoal,
    });
  }, [handleSignIn, scheduleFlush]);

  const handleResetToday = useCallback(async () => {
    if (!userRef.current) return;
    const activeMantra = profileRef.current.activeMantra;
    const mantraGoal = getMantraGoalFromMaps(activeMantra, mantraGoalsRef.current, profileRef.current.dailyGoal);
    latestCountRef.current = 0;
    setTodayCount(0);
    setConfirmReset(false);
    await flushDailyLog(0, mantraGoal, activeMantra, todayKeyRef.current);
    showToast(`Reset today's count for "${activeMantra}"`);
  }, [flushDailyLog, showToast]);

  // Keyboard shortcut: Space to chant
  useEffect(() => {
    const onKeyDown = (e) => {
      if (activeTab !== 'chant' && !focusOpen) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'button' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleCount();
      } else if (e.code === 'Escape' && focusOpen) {
        handleCloseFocusMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, focusOpen, handleCount, handleCloseFocusMode]);

  const handleUpdateMantraGoal = useCallback(
    async (mantra, newGoalBeads) => {
      const cleanMantra = String(mantra || profileRef.current.activeMantra).slice(0, 120);
      const goal = Math.max(1, Math.min(108000, Math.round(newGoalBeads)));
      const slug = getMantraSlug(cleanMantra);
      await upsertMantraGoalDoc(cleanMantra, { dailyGoal: goal });

      const countForMantra =
        cleanMantra === profileRef.current.activeMantra
          ? latestCountRef.current
          : getMantraCountFromMaps(cleanMantra, todayKeyRef.current, mantraLogsRef.current, logsByDateRef.current);
      if (countForMantra > 0 || mantraLogsRef.current[`${todayKeyRef.current}_${slug}`]) {
        await flushDailyLog(countForMantra, goal, cleanMantra, todayKeyRef.current);
      }
      showToast(`Daily limit for "${cleanMantra}" set to ${goal.toLocaleString()} beads`, 'success');
    },
    [upsertMantraGoalDoc, flushDailyLog, showToast]
  );

  const handleUpdateMantraMeta = useCallback(
    async (mantra, patch) => {
      await upsertMantraGoalDoc(mantra, patch);
      if ('sankalpaTarget' in patch) {
        showToast(
          patch.sankalpaTarget > 0
            ? `Sankalpa saved for "${mantra}"`
            : `Sankalpa cleared for "${mantra}"`,
          'success'
        );
      } else if ('reminderEnabled' in patch || 'reminderTime' in patch) {
        showToast(`Reminder updated for "${mantra}"`, 'success');
      }
    },
    [upsertMantraGoalDoc, showToast]
  );

  const handleUpdateGoal = async (newGoalBeads) => {
    await handleUpdateMantraGoal(profileRef.current.activeMantra, newGoalBeads);
  };

  const handleUpdateBeadsPerMala = async (newBeadsPerMala) => {
    await saveProfile({ beadsPerMala: newBeadsPerMala });
    const activeMantra = profileRef.current.activeMantra;
    const goal = getMantraGoalFromMaps(activeMantra, mantraGoalsRef.current, profileRef.current.dailyGoal);
    await flushDailyLog(latestCountRef.current, goal, activeMantra, todayKeyRef.current);
    showToast(`Mala cycle set to ${newBeadsPerMala} beads`);
  };

  const handleSelectMantra = async (mantra) => {
    if (mantra === profileRef.current.activeMantra) {
      showToast(`Already chanting "${mantra}"`);
      return;
    }
    if (pendingFlushRef.current) await flushDailyLog().catch(() => {});
    setConfirmReset(false);
    const nextCount = getMantraCountFromMaps(
      mantra,
      todayKeyRef.current,
      mantraLogsRef.current,
      logsByDateRef.current
    );
    latestCountRef.current = nextCount;
    setTodayCount(nextCount);
    await saveProfile({ activeMantra: mantra });
    showToast(`Switched to "${mantra}"`);
  };

  const handleAddCustomMantra = async (mantra, initialGoal = null) => {
    if (pendingFlushRef.current) await flushDailyLog().catch(() => {});
    setConfirmReset(false);
    const existing = profileRef.current.customMantras.includes(mantra)
      ? profileRef.current.customMantras
      : [...profileRef.current.customMantras, mantra];
    const nextCount = getMantraCountFromMaps(
      mantra,
      todayKeyRef.current,
      mantraLogsRef.current,
      logsByDateRef.current
    );
    latestCountRef.current = nextCount;
    setTodayCount(nextCount);
    await saveProfile({ customMantras: existing, activeMantra: mantra });
    if (initialGoal && Number.isInteger(initialGoal) && initialGoal >= 1) {
      await handleUpdateMantraGoal(mantra, initialGoal);
    } else {
      showToast(`Added "${mantra}"`, 'success');
    }
  };

  const handleRemoveCustomMantra = async (mantra) => {
    const nextList = profileRef.current.customMantras.filter((m) => m !== mantra);
    const patch = { customMantras: nextList };
    if (profileRef.current.activeMantra === mantra) {
      if (pendingFlushRef.current) await flushDailyLog().catch(() => {});
      const fallback = 'Om Namah Shivaya';
      patch.activeMantra = fallback;
      const fallbackCount = getMantraCountFromMaps(
        fallback,
        todayKeyRef.current,
        mantraLogsRef.current,
        logsByDateRef.current
      );
      latestCountRef.current = fallbackCount;
      setTodayCount(fallbackCount);
    }
    await saveProfile(patch);
  };

  const handleTestNotification = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted') {
      await requestNotificationPermission();
    }
    fireBrowserNotification('Nitya Japa', profile.reminderMessage || 'Time for your daily japa.');
  };

  const nativeAlarmList = useMemo(
    () => buildNativeAlarmList(profile, mantraGoalsBySlug, allMantras),
    [profile, mantraGoalsBySlug, allMantras]
  );

  const handleSyncPhoneAlarms = useCallback(() => {
    if (!userRef.current) {
      handleSignIn();
      return;
    }
    syncAlarmsToAndroid(nativeAlarmList);
    showToast(
      nativeAlarmList.length > 0
        ? `Syncing ${nativeAlarmList.length} ${nativeAlarmList.length === 1 ? 'alarm' : 'alarms'} to phone…`
        : 'Clearing scheduled phone alarms…',
      'success'
    );
  }, [nativeAlarmList, handleSignIn, showToast]);

  const handleTestPhoneNotification = useCallback(() => {
    testAndroidNotification(
      'Nitya Japa',
      profile.reminderMessage || 'Scheduled phone notifications are active!'
    );
  }, [profile.reminderMessage]);

  const handleExportCsv = useCallback(() => {
    const count = exportHistoryAsCsv({ mantraLogsByKey, logsByDate });
    showToast(`Exported ${count} rows to CSV`, 'success');
  }, [mantraLogsByKey, logsByDate, showToast]);

  const handleExportJson = useCallback(() => {
    exportHistoryAsJson({ profile, logsByDate, mantraLogsByKey, mantraGoalsBySlug });
    showToast('Backup exported to JSON', 'success');
  }, [profile, logsByDate, mantraLogsByKey, mantraGoalsBySlug, showToast]);

  const beadsPerMala = Math.max(1, profile.beadsPerMala);
  const completedMalasToday = Math.floor(todayCount / beadsPerMala);
  const beadsInMala = todayCount === 0 ? 0 : todayCount % beadsPerMala === 0 ? beadsPerMala : todayCount % beadsPerMala;
  const goalPct = activeMantraGoal > 0 ? Math.min(100, Math.round((todayCount / activeMantraGoal) * 100)) : 0;
  const goalMet = todayCount >= activeMantraGoal && todayCount > 0;
  const remaining = Math.max(0, activeMantraGoal - todayCount);
  const pace = sessionSeconds >= 10 ? Math.round((sessionBeads / sessionSeconds) * 60) : 0;

  return (
    <div>
      {/* Header */}
      <header
        className="fixed top-0 left-0 right-0 z-30 backdrop-blur-md safe-top"
        style={{
          background: 'color-mix(in srgb, var(--bg) 90%, transparent)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="max-w-5xl mx-auto safe-x h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--accent), var(--gold))' }}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="7" strokeDasharray="2.5 3.2" />
                <circle cx="12" cy="5" r="1.8" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="font-serif-display text-lg sm:text-xl font-bold leading-none tracking-tight truncate">
                Nitya Japa
              </div>
              <div className="text-[10px] sm:text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {!isOnline || syncState === 'offline'
                  ? 'Offline · saved on device'
                  : syncState === 'saving'
                    ? 'Saving…'
                    : syncState === 'saved'
                      ? 'Synced'
                      : `${stats.currentStreak} day streak`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isStandalone && (
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                aria-label="Install app"
                className="h-9 px-2.5 sm:px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Switch theme (current: ${theme})`}
              title={`Theme: ${theme.toUpperCase()} (tap to cycle Light / Dark / AMOLED)`}
              className="h-9 px-2.5 rounded-full flex items-center justify-center gap-1 cursor-pointer transition-colors text-[11px] font-semibold"
              style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : theme === 'dark' ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
              <span className="hidden md:inline capitalize">{theme === 'amoled' ? 'OLED' : theme}</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              title="Settings"
              className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors"
              style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
            >
              <Settings className="w-4 h-4" />
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2 pl-1 pr-1.5 sm:pr-2 py-1 rounded-full" style={{ background: 'var(--bg-soft)' }}>
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    onError={() => setAvatarFailed(true)}
                    className="w-7 h-7 rounded-full object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ background: 'var(--accent)' }}
                  >
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-medium max-w-[110px] truncate">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="p-1.5 rounded-full cursor-pointer opacity-70 hover:opacity-100"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn || !authReady}
                className="h-9 px-3 sm:px-3.5 rounded-full text-xs font-semibold text-white cursor-pointer disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap"
                style={{ background: 'var(--accent)' }}
              >
                {signingIn ? (
                  'Signing in…'
                ) : (
                  <>
                    <span className="sm:hidden">Sign in</span>
                    <span className="hidden sm:inline">Sign in with Google</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto safe-x main-safe-pad">
        {!isOnline && (
          <div
            role="status"
            className="mb-4 rounded-2xl px-4 py-2.5 text-xs flex items-center gap-2 font-medium"
            style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--gold)' }} />
            <span>You&apos;re offline — keep chanting. Your counts and settings save locally and sync when you&apos;re back online.</span>
          </div>
        )}

        {(authError || (showOpenInBrowser && !user)) && (
          <div
            className="mb-4 rounded-2xl p-3.5 text-xs flex flex-wrap items-center justify-between gap-2"
            style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', color: 'var(--text)' }}
          >
            <span>{authError || 'Sign in works best in a full browser tab.'}</span>
            {showOpenInBrowser && (
              <a
                href={standaloneHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold underline"
                style={{ color: 'var(--accent)' }}
              >
                Open in Browser to Sign In
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Tablet & Desktop Tabs */}
        <nav
          className="hidden sm:grid grid-cols-4 gap-1 p-1 rounded-2xl mb-6 max-w-xl mx-auto"
          style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)' }}
        >
          {[
            { id: 'chant', label: 'Chant', icon: Flame },
            { id: 'progress', label: 'Progress', icon: BarChart3 },
            { id: 'reminders', label: 'Reminders', icon: Bell },
            { id: 'mantras', label: 'Mantras', icon: BookOpen },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                style={{
                  background: active ? 'var(--bg-elevated)' : 'transparent',
                  color: active ? 'var(--text)' : 'var(--text-muted)',
                  boxShadow: active ? '0 2px 8px rgba(44,32,23,0.08)' : 'none',
                }}
              >
                <Icon className="w-3.5 h-3.5" style={{ color: active ? 'var(--accent)' : undefined }} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {activeTab === 'chant' && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] gap-5 lg:gap-10 items-center animate-float-in lg:pt-2">
            {/* Counter: Classic Mala Ring or Vertical Scroll Beads */}
            <div className="flex flex-col items-center order-2 lg:order-1 w-full">
              {counterStyle === 'scroll' ? (
                <ScrollBeads
                  beadsInMala={beadsInMala}
                  beadsPerMala={beadsPerMala}
                  todayCount={todayCount}
                  dailyGoal={activeMantraGoal}
                  onTap={handleCount}
                  onUndo={handleUndo}
                  goalMet={goalMet}
                  malaTheme={malaTheme}
                  onSwitchToRing={() => handleChangeCounterStyle('ring')}
                />
              ) : (
                <MalaRing
                  beadsInMala={beadsInMala}
                  beadsPerMala={beadsPerMala}
                  todayCount={todayCount}
                  dailyGoal={activeMantraGoal}
                  onTap={handleCount}
                  pulseKey={pulseKey}
                  goalMet={goalMet}
                  malaTheme={malaTheme}
                />
              )}
            </div>

            {/* Right Column: Mantra + Timer + Controls */}
            <div className="flex flex-col items-center lg:items-stretch space-y-4 order-1 lg:order-2 w-full max-w-md mx-auto lg:max-w-none">
              {/* Active Mantra Card with script & optional meaning */}
              <button
                type="button"
                onClick={() => setActiveTab('mantras')}
                className="w-full text-center lg:text-left px-5 py-3.5 rounded-2xl cursor-pointer transition-colors"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-center lg:justify-between gap-2">
                  <div className="text-[10px] uppercase tracking-[0.2em] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Active Mantra
                  </div>
                  {wakeLockActive && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold" style={{ color: 'var(--sage)' }}>
                      <Lock className="w-2.5 h-2.5" />
                      Awake
                    </span>
                  )}
                </div>
                <div className="font-serif-display text-xl sm:text-2xl font-semibold truncate mt-0.5">
                  {mantraDisplay.primary}
                </div>
                {mantraDisplay.subtitle && (
                  <div className="text-xs font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                    {mantraDisplay.subtitle}
                  </div>
                )}
                {showMeaning && mantraDisplay.meaning && (
                  <div className="text-[11px] italic mt-1 line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                    {mantraDisplay.meaning}
                  </div>
                )}
              </button>

              {/* Sitting Timer & Pace Pill */}
              <div
                className="w-full rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs tabular-nums"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Timer className="w-3.5 h-3.5 shrink-0" style={{ color: sessionRunning ? 'var(--sage)' : 'var(--text-muted)' }} />
                  <span className="font-semibold">{formatTimer(sessionSeconds)}</span>
                  <span className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {sessionBeads} beads{pace > 0 ? ` · ${pace}/min` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSessionRunning((r) => !r)}
                    aria-label={sessionRunning ? 'Pause session timer' : 'Start session timer'}
                    className="p-1.5 rounded-lg cursor-pointer"
                    style={{ background: 'var(--bg-soft)', color: 'var(--text)' }}
                  >
                    {sessionRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={resetSessionTimer}
                    aria-label="Reset session timer"
                    className="p-1.5 rounded-lg cursor-pointer"
                    style={{ background: 'var(--bg-soft)', color: 'var(--text-muted)' }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Guest Sign-In Card */}
              {authReady && !user && (
                <div
                  className="w-full rounded-2xl p-4 text-center lg:text-left"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  <p className="text-sm font-medium">Sign in with Google to save your daily limits, progress, streaks, sankalpas, and reminders.</p>
                  <button
                    type="button"
                    onClick={handleSignIn}
                    disabled={signingIn}
                    className="mt-3 px-5 py-2.5 rounded-full text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                    style={{ background: 'var(--accent)' }}
                  >
                    {signingIn ? 'Signing in…' : 'Continue with Google'}
                  </button>
                  {isEmbedded && (
                    <div className="mt-2">
                      <a
                        href={standaloneHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs underline"
                        style={{ color: 'var(--accent)' }}
                      >
                        Open in Browser to Sign In
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Desktop Goal Card */}
              <div
                className="hidden lg:block w-full rounded-2xl p-4 space-y-3"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    {goalMet ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--sage)' }} />
                    ) : (
                      <Flame className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    )}
                    <span className="tabular-nums">
                      {todayCount.toLocaleString()} / {activeMantraGoal.toLocaleString()} today
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('progress')}
                    className="font-semibold underline cursor-pointer shrink-0"
                    style={{ color: 'var(--accent)' }}
                  >
                    {goalPct}% · {remaining === 0 ? 'Limit met' : `${remaining} left`}
                  </button>
                </div>

                <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-soft)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${goalPct}%`,
                      background: goalMet ? 'var(--sage)' : 'linear-gradient(90deg, var(--accent), var(--gold))',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  <span>
                    {completedMalasToday} {completedMalasToday === 1 ? 'mala' : 'malas'} completed
                  </span>
                  <span>
                    Streak: <strong style={{ color: 'var(--text)' }}>{stats.currentStreak}d</strong>
                    {stats.currentStreak > 0 && !stats.todayCompleted ? ' (finish today to keep)' : ''}
                  </span>
                </div>

                {combinedTodayCount > todayCount && (
                  <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    All mantras today: <strong style={{ color: 'var(--text)' }}>{combinedTodayCount.toLocaleString()} beads</strong>
                  </div>
                )}
              </div>

              {/* Desktop Quick Controls */}
              <div className="hidden lg:flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenFocusMode}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white"
                  style={{ background: 'var(--accent)' }}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Focus Mode
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    background: isFullscreen ? 'var(--sage-soft)' : 'var(--bg-elevated)',
                    border: isFullscreen ? '1px solid var(--sage)' : '1px solid var(--border)',
                    color: isFullscreen ? 'var(--sage)' : 'var(--text)',
                  }}
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                </button>
                <button
                  type="button"
                  onClick={() => setBulkAddOpen(true)}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  +1 Mala / Add
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={todayCount === 0}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => (user ? saveProfile({ soundEnabled: !profile.soundEnabled }) : handleSignIn())}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  {profile.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  {profile.soundEnabled ? 'Sound' : 'Muted'}
                </button>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    disabled={todayCount === 0}
                    className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleResetToday}
                      className="px-3 py-2 rounded-full text-xs font-semibold text-white cursor-pointer"
                      style={{ background: 'var(--danger)' }}
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-2 rounded-full text-xs font-medium cursor-pointer"
                      style={{ background: 'var(--bg-soft)' }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {profile.notificationsEnabled && (
                <div className="hidden lg:flex text-[11px] items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                  <Bell className="w-3 h-3" style={{ color: 'var(--sage)' }} />
                  Daily reminder active for {formatTime12h(profile.reminderTime)}
                </div>
              )}
            </div>

            {/* Mobile & Tablet Goal Card + Quick Controls */}
            <div className="lg:hidden order-3 w-full max-w-md mx-auto space-y-4">
              <div
                className="w-full rounded-2xl p-4 space-y-3"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    {goalMet ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--sage)' }} />
                    ) : (
                      <Flame className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    )}
                    <span className="tabular-nums">
                      {todayCount.toLocaleString()} / {activeMantraGoal.toLocaleString()} today
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('progress')}
                    className="font-semibold underline cursor-pointer shrink-0"
                    style={{ color: 'var(--accent)' }}
                  >
                    {goalPct}% · {remaining === 0 ? 'Limit met' : `${remaining} left`}
                  </button>
                </div>

                <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-soft)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${goalPct}%`,
                      background: goalMet ? 'var(--sage)' : 'linear-gradient(90deg, var(--accent), var(--gold))',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  <span>
                    {completedMalasToday} {completedMalasToday === 1 ? 'mala' : 'malas'} completed
                  </span>
                  <span>
                    Streak: <strong style={{ color: 'var(--text)' }}>{stats.currentStreak}d</strong>
                    {stats.currentStreak > 0 && !stats.todayCompleted ? ' (finish today to keep)' : ''}
                  </span>
                </div>

                {combinedTodayCount > todayCount && (
                  <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    All mantras today: <strong style={{ color: 'var(--text)' }}>{combinedTodayCount.toLocaleString()} beads</strong>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenFocusMode}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white"
                  style={{ background: 'var(--accent)' }}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Focus
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    background: isFullscreen ? 'var(--sage-soft)' : 'var(--bg-elevated)',
                    border: isFullscreen ? '1px solid var(--sage)' : '1px solid var(--border)',
                    color: isFullscreen ? 'var(--sage)' : 'var(--text)',
                  }}
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  {isFullscreen ? 'Exit FS' : 'Full Screen'}
                </button>
                <button
                  type="button"
                  onClick={() => setBulkAddOpen(true)}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  + Add
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={todayCount === 0}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => (user ? saveProfile({ soundEnabled: !profile.soundEnabled }) : handleSignIn())}
                  className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  {profile.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  {profile.soundEnabled ? 'Sound' : 'Muted'}
                </button>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    disabled={todayCount === 0}
                    className="px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleResetToday}
                      className="px-3 py-2 rounded-full text-xs font-semibold text-white cursor-pointer"
                      style={{ background: 'var(--danger)' }}
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-2 rounded-full text-xs font-medium cursor-pointer"
                      style={{ background: 'var(--bg-soft)' }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {profile.notificationsEnabled && (
                <div className="text-[11px] flex items-center justify-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                  <Bell className="w-3 h-3" style={{ color: 'var(--sage)' }} />
                  Daily reminder active for {formatTime12h(profile.reminderTime)}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'progress' && (
          <ProgressView
            profile={profile}
            activeGoal={activeMantraGoal}
            todayMantraEntries={todayMantraEntries}
            allMantras={allMantras}
            mantraGoalsBySlug={mantraGoalsBySlug}
            mantraLogsByKey={mantraLogsByKey}
            getMantraGoal={getMantraGoal}
            getMantraGoalEntry={getMantraGoalEntry}
            getMantraLifetimeStats={getMantraLifetimeStats}
            onSelectMantra={handleSelectMantra}
            logsByDate={logsByDate}
            stats={stats}
            todayCount={todayCount}
            onUpdateGoal={handleUpdateGoal}
            onRequireSignIn={handleSignIn}
            user={user}
            streakRule={streakRule}
            onChangeStreakRule={handleChangeStreakRule}
            onExportCsv={handleExportCsv}
            onExportJson={handleExportJson}
          />
        )}

        {activeTab === 'reminders' && (
          <RemindersView
            profile={profile}
            allMantras={allMantras}
            getMantraGoalEntry={getMantraGoalEntry}
            onUpdateMantraMeta={handleUpdateMantraMeta}
            onSavePreferences={saveProfile}
            onTestNotification={handleTestNotification}
            onSyncPhoneAlarms={handleSyncPhoneAlarms}
            onTestPhoneNotification={handleTestPhoneNotification}
            scheduledAlarmCount={nativeAlarmList.length}
            isAndroid={isAndroid}
            onRequireSignIn={handleSignIn}
            user={user}
            notificationPermission={notificationPermission}
            onRequestNotificationPermission={requestNotificationPermission}
            soundPack={soundPack}
            onChangeSoundPack={handleChangeSoundPack}
            restIntervalMin={restIntervalMin}
            onChangeRestInterval={handleChangeRestInterval}
            wakeLockEnabled={wakeLockEnabled}
            onToggleWakeLock={handleToggleWakeLock}
          />
        )}

        {activeTab === 'mantras' && (
          <MantrasView
            profile={profile}
            getMantraGoal={getMantraGoal}
            getMantraGoalEntry={getMantraGoalEntry}
            getTodayMantraCount={getTodayMantraCount}
            getMantraLifetimeStats={getMantraLifetimeStats}
            onSelectMantra={handleSelectMantra}
            onAddCustomMantra={handleAddCustomMantra}
            onRemoveCustomMantra={handleRemoveCustomMantra}
            onUpdateMantraGoal={handleUpdateMantraGoal}
            onUpdateMantraMeta={handleUpdateMantraMeta}
            onUpdateBeadsPerMala={handleUpdateBeadsPerMala}
            onRequireSignIn={handleSignIn}
            user={user}
            script={script}
            onChangeScript={handleChangeScript}
            showMeaning={showMeaning}
            onToggleShowMeaning={handleToggleShowMeaning}
            malaTheme={malaTheme}
            onChangeMalaTheme={handleChangeMalaTheme}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--bg-elevated) 92%, transparent)',
          borderTop: '1px solid var(--border)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div className="grid grid-cols-4 h-16 px-2">
          {[
            { id: 'chant', label: 'Chant', icon: Flame },
            { id: 'progress', label: 'Progress', icon: BarChart3 },
            { id: 'reminders', label: 'Reminders', icon: Bell },
            { id: 'mantras', label: 'Mantras', icon: BookOpen },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="flex flex-col items-center justify-center gap-1 rounded-xl cursor-pointer transition-colors"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span
                  className="px-3 py-1 rounded-full transition-colors"
                  style={{ background: active ? 'var(--accent-soft)' : 'transparent' }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[10px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full-Screen Eyes-Closed Focus Overlay */}
      <FocusOverlay
        open={focusOpen}
        onClose={handleCloseFocusMode}
        onTap={handleCount}
        onUndo={handleUndo}
        onQuickAddMala={() => handleBulkAdd(beadsPerMala)}
        mantraDisplay={mantraDisplay}
        showMeaning={showMeaning}
        beadsInMala={beadsInMala}
        beadsPerMala={beadsPerMala}
        todayCount={todayCount}
        dailyGoal={activeMantraGoal}
        completedMalasToday={completedMalasToday}
        goalMet={goalMet}
        pulseKey={pulseKey}
        wakeLockActive={wakeLockActive}
        malaTheme={malaTheme}
        sessionSeconds={sessionSeconds}
        sessionBeads={sessionBeads}
      />

      {/* Quick-Add Mala / Bulk Count Modal */}
      <BulkAddModal
        open={bulkAddOpen}
        onClose={() => setBulkAddOpen(false)}
        mantra={profile.activeMantra}
        beadsPerMala={beadsPerMala}
        onAddCount={handleBulkAdd}
      />

      {/* Install App Pop-up */}
      <InstallModal
        open={showInstallModal && !isStandalone && !showFirstLaunchSplash}
        onClose={handleCloseInstallModal}
        onInstall={handleNativeInstall}
        canPromptNative={Boolean(installPrompt)}
        isIos={isIos}
      />

      {/* Separate Settings Modal (with Counter Style, Full Screen & Refresh app) */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onCycleTheme={cycleTheme}
        counterStyle={counterStyle}
        onChangeCounterStyle={handleChangeCounterStyle}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* One-Time First-Launch Loading Screen (after downloading/installing) */}
      <FirstLaunchSplash
        open={showFirstLaunchSplash}
        onDone={() => setShowFirstLaunchSplash(false)}
        onMarkSeen={handleMarkFirstLaunchSeen}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg animate-float-in max-w-[90vw] truncate"
          style={{
            background: toast.tone === 'success' ? 'var(--sage)' : 'var(--text)',
            color: '#fff',
          }}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
