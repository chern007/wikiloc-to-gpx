/**
 * Persistent Route History store (localStorage) with deduplication,
 * offline trail caching, and automatic QuotaExceededError graceful pruning.
 */

import { detectActivityProfile, getActivityProfile } from './activityProfile.js';

const STORAGE_KEY = 'wikiloc_route_history_v1';
const MAX_HISTORY_ITEMS = 50;

/**
 * Computes a stable deduplication key for a trail
 */
export function buildHistoryKey(trailData, fallbackUrl = '') {
  if (trailData && trailData.id && String(trailData.id).trim().length > 0) {
    return `id:${String(trailData.id).trim()}`;
  }
  const url = (trailData && trailData.url) || fallbackUrl || '';
  const idFromUrl = url.match(/(?:-|id=)(\d{6,11})(?:[/?#]|$)/);
  if (idFromUrl && idFromUrl[1]) {
    return `id:${idFromUrl[1]}`;
  }
  return `url:${url.trim().toLowerCase()}`;
}

/**
 * Safely reads the route history array from localStorage
 */
export function getRouteHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  } catch (err) {
    console.warn('Error leyendo historial de rutas:', err);
    return [];
  }
}

/**
 * Persists history array to localStorage with QuotaExceededError fallback:
 * if full, drops cachedTrailData from oldest items first so metadata + URL always remain saved.
 */
function persistHistory(items) {
  const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    return trimmed;
  } catch (err) {
    // Prune cached geometry/waypoints from oldest entries until it fits
    const pruned = trimmed.map(item => ({ ...item }));
    for (let i = pruned.length - 1; i >= 0; i--) {
      if (pruned[i].cachedTrailData) {
        delete pruned[i].cachedTrailData;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
          return pruned;
        } catch (_) {
          // keep pruning older caches
        }
      }
    }
    // Last resort: keep fewer entries
    while (pruned.length > 5) {
      pruned.pop();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
        return pruned;
      } catch (_) {}
    }
    console.warn('No se pudo guardar historial en localStorage:', err);
    return trimmed;
  }
}

/**
 * Saves or updates a route in the persistent history.
 * Moves existing route to top and updates its metadata & timestamp.
 */
export function saveRouteToHistory(trailData, metrics = {}, options = {}) {
  if (!trailData) return getRouteHistory();

  const {
    source = 'manual',
    originalUrl = '',
    preserveSourceIfExists = false
  } = options;

  const key = buildHistoryKey(trailData, originalUrl);
  const existingList = getRouteHistory();
  const existingIdx = existingList.findIndex(item => item.key === key);
  const existingItem = existingIdx >= 0 ? existingList[existingIdx] : null;

  const detected = trailData.activityProfile
    ? {
        profileKey: trailData.activityProfile,
        profile: getActivityProfile(trailData.activityProfile),
        activityName: trailData.activity || getActivityProfile(trailData.activityProfile).label,
        emoji: trailData.activityEmoji || getActivityProfile(trailData.activityProfile).emoji
      }
    : detectActivityProfile({
        activity: trailData.activity,
        url: trailData.url || originalUrl,
        title: trailData.name
      });

  const resolvedSource = (preserveSourceIfExists && existingItem && existingItem.source)
    ? existingItem.source
    : source;

  const entry = {
    key,
    id: String(trailData.id || ''),
    url: trailData.url || originalUrl || (existingItem ? existingItem.url : ''),
    name: trailData.name || 'Ruta Wikiloc',
    activity: detected.activityName,
    activityProfile: detected.profileKey,
    activityCategory: detected.profile.category,
    activityEmoji: detected.emoji,
    author: trailData.author || 'Autor Wikiloc',
    location: trailData.location || '',
    distanceKm: Number(metrics.distanceKm ?? trailData.distanceKm ?? 0),
    elevationGainM: Number(metrics.elevationGainM ?? trailData.elevationGainM ?? 0),
    maxElevationM: Number(metrics.maxElevationM ?? trailData.maxElevationM ?? 0),
    timeString: metrics.timeString || trailData.timeString || '--',
    timeSource: metrics.timeSource || trailData.timeSource || 'estimated',
    isLoop: !!trailData.isLoop,
    waypointsCount: Array.isArray(trailData.waypoints) ? trailData.waypoints.length : 0,
    source: resolvedSource, // 'manual' | 'intent'
    timestamp: Date.now(),
    cachedTrailData: {
      ...trailData,
      activity: detected.activityName,
      activityProfile: detected.profileKey,
      activityEmoji: detected.emoji,
      url: trailData.url || originalUrl || (existingItem ? existingItem.url : '')
    }
  };

  const nextList = existingList.filter(item => item.key !== key);
  nextList.unshift(entry);
  return persistHistory(nextList);
}

/**
 * Updates the activity profile and estimated time of an already-saved history entry
 * when the user switches the activity mode on an open route.
 */
export function updateHistoryEntryActivity(trailData, newProfileKey, newTimeString, newTimeSource = 'estimated') {
  if (!trailData) return getRouteHistory();
  const key = buildHistoryKey(trailData);
  const list = getRouteHistory();
  const idx = list.findIndex(item => item.key === key);
  if (idx < 0) return list;

  const profile = getActivityProfile(newProfileKey);
  const updated = {
    ...list[idx],
    activityProfile: profile.key,
    activityCategory: profile.category,
    activityEmoji: profile.emoji,
    timeString: newTimeString || list[idx].timeString,
    timeSource: newTimeSource,
    cachedTrailData: list[idx].cachedTrailData
      ? {
          ...list[idx].cachedTrailData,
          activityProfile: profile.key,
          activityEmoji: profile.emoji
        }
      : undefined
  };

  list[idx] = updated;
  return persistHistory(list);
}

/**
 * Deletes a single route from history by key
 */
export function deleteHistoryEntry(key) {
  const list = getRouteHistory().filter(item => item.key !== key);
  return persistHistory(list);
}

/**
 * Clears the entire route history
 */
export function clearRouteHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
  return [];
}

/**
 * Formats a timestamp into a concise Spanish relative/date string
 */
export function formatHistoryDate(ts) {
  if (!ts) return '';
  const date = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  if (diffMs < 60 * 1000) return 'Hace un momento';
  if (diffMs < 60 * 60 * 1000) {
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    return `Hace ${mins} min`;
  }

  const timeStr = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isSameDay) return `Hoy, ${timeStr}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return `Ayer, ${timeStr}`;

  const dayMonth = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return `${dayMonth}, ${timeStr}`;
}
