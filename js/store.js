const STORAGE_KEY = 'cosmic_terminal_trackers_v2';
const LEGACY_STORAGE_KEY = 'cosmic_terminal_trackers_v1';
const LEGACY_DEMO_IDS = new Set([
  'trk-deep-work',
  'trk-workout',
  'trk-reading',
  'trk-zero-distraction',
]);

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateKey(key, deltaDays) {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function formatShortDate(key) {
  const dt = parseDateKey(key);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getRecentDateKeys(endKey, count) {
  const keys = [];
  for (let i = count - 1; i >= 0; i--) {
    keys.push(shiftDateKey(endKey, -i));
  }
  return keys;
}

export function getTrackerStartDate(tracker) {
  if (tracker.startDate && /^\d{4}-\d{2}-\d{2}$/.test(tracker.startDate)) {
    return tracker.startDate;
  }
  if (tracker.createdAt) {
    return getLocalDateKey(new Date(tracker.createdAt));
  }
  return getLocalDateKey();
}

/**
 * Returns chronological date keys from max(startDate, anchorDate - (maxDays - 1))
 * up through anchorDateKey. Returns [] if anchorDateKey is before startDate.
 */
export function getActivityDateKeys(tracker, anchorDateKey, maxRangeDays = 14) {
  const startKey = getTrackerStartDate(tracker);
  if (anchorDateKey < startKey) return [];

  const windowStart = shiftDateKey(anchorDateKey, -(maxRangeDays - 1));
  const effectiveStart = startKey > windowStart ? startKey : windowStart;

  const keys = [];
  let cursor = effectiveStart;
  let guard = 0;
  while (cursor <= anchorDateKey && guard < 366) {
    keys.push(cursor);
    cursor = shiftDateKey(cursor, 1);
    guard++;
  }
  return keys;
}

export function loadTrackers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.map((t) => ({ ...t, startDate: getTrackerStartDate(t) }))
        : [];
    }

    // Migrate only custom user-created activities from v1 (discard old pre-filled demo items)
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed)) {
        const customOnly = legacyParsed
          .filter((t) => t && !LEGACY_DEMO_IDS.has(t.id))
          .map((t) => ({ ...t, startDate: getTrackerStartDate(t) }));
        saveTrackers(customOnly);
        return customOnly;
      }
    }

    saveTrackers([]);
    return [];
  } catch {
    return [];
  }
}

export function saveTrackers(trackers) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trackers));
  } catch {
    // Ignore storage quota errors
  }
}

export function isDaySuccess(tracker, val) {
  if (tracker.type === 'boolean') return val === true;
  if (typeof val !== 'number' || val < 0) return false;
  if (tracker.direction === 'less') {
    return tracker.goal > 0 ? val <= tracker.goal : val === 0;
  }
  if (val <= 0) return false;
  return tracker.goal > 0 ? val >= tracker.goal : val > 0;
}

export function computeTrackerStats(tracker, anchorDateKey, rangeDays = 14) {
  const keys = getActivityDateKeys(tracker, anchorDateKey, rangeDays);
  const startKey = getTrackerStartDate(tracker);
  const activeSpan = keys.length;

  let totalHours = 0;
  let loggedDays = 0;
  let successDays = 0;

  for (const k of keys) {
    const v = tracker.logs?.[k];
    if (tracker.type === 'hours' || tracker.type === 'sleep' || tracker.type === 'count') {
      const num = typeof v === 'number' ? v : 0;
      totalHours += num;
      if (num > 0) loggedDays++;
      if (isDaySuccess(tracker, num)) successDays++;
    } else {
      if (v !== undefined) loggedDays++;
      if (v === true) successDays++;
    }
  }

  // Current streak (only counting from startKey onward)
  let currentStreak = 0;
  let cursor = anchorDateKey;
  const anchorVal = tracker.logs?.[anchorDateKey];
  const anchorActive =
    tracker.type === 'boolean' ? anchorVal === true : typeof anchorVal === 'number' && anchorVal > 0;
  if (!anchorActive) {
    cursor = shiftDateKey(anchorDateKey, -1);
  }
  for (let i = 0; i < 365 && cursor >= startKey; i++) {
    const val = tracker.logs?.[cursor];
    const ok =
      tracker.type === 'boolean' ? val === true : typeof val === 'number' && val > 0;
    if (!ok) break;
    currentStreak++;
    cursor = shiftDateKey(cursor, -1);
  }

  // Best streak across logged dates from startKey onward
  const allKeys = Object.keys(tracker.logs || {})
    .filter((k) => k >= startKey)
    .sort();
  let bestStreak = 0;
  let run = 0;
  let prevKey = null;
  for (const k of allKeys) {
    const val = tracker.logs[k];
    const ok =
      tracker.type === 'boolean' ? val === true : typeof val === 'number' && val > 0;
    if (!ok) {
      run = 0;
      prevKey = k;
      continue;
    }
    if (prevKey && shiftDateKey(prevKey, 1) === k) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevKey = k;
  }

  const avgHours = activeSpan > 0 ? totalHours / activeSpan : 0;
  const completionRate = activeSpan > 0 ? Math.round((successDays / activeSpan) * 100) : 0;

  return {
    totalHours,
    avgHours,
    loggedDays,
    successDays,
    activeSpan,
    completionRate,
    currentStreak,
    bestStreak,
  };
}
