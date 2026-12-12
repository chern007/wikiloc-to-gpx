/**
 * Activity profiles, Wikiloc activity detection (from page metadata & URL slugs),
 * and realistic activity-specific estimated time calculation.
 */

export const ACTIVITY_PROFILES = {
  moto_enduro: {
    key: 'moto_enduro',
    label: 'Enduro / Trial',
    shortLabel: 'Enduro',
    emoji: '🏍️',
    category: 'motor',
    baseSpeedKmh: 22,
    climbFactorMetersPerHour: 1800,
    keywords: [
      'enduro', 'hard-enduro', 'motocross', 'trial', 'moto-de-campo',
      'moto-campo', 'moto-offroad', 'moto-off-road', 'off-road-moto', 'dirt-bike', 'dirtbike'
    ]
  },
  moto_trail: {
    key: 'moto_trail',
    label: 'Moto Trail',
    shortLabel: 'Moto Trail',
    emoji: '🏍️',
    category: 'motor',
    baseSpeedKmh: 34,
    climbFactorMetersPerHour: 2600,
    keywords: [
      'moto-trail', 'mototrail', 'trail-bike', 'trailbike', 'moto-de-trail',
      'dual-sport', 'dualsport', 'moto-aventura', 'adventure-moto', 'scrambler',
      'quad', 'atv', 'buggy', 'utv', 'side-by-side', 'moto-de-nieve', 'snowmobile'
    ]
  },
  moto_road: {
    key: 'moto_road',
    label: 'Motociclismo',
    shortLabel: 'Moto Ctra.',
    emoji: '🏍️',
    category: 'motor',
    baseSpeedKmh: 58,
    climbFactorMetersPerHour: 4000,
    keywords: [
      'motociclismo', 'mototurismo', 'moto-carretera', 'moto-de-carretera',
      'motorcycle', 'motorcycling', 'motorbike', 'motorrad', 'motociclisme',
      'scooter', 'vespa', 'moto'
    ]
  },
  car_4x4: {
    key: 'car_4x4',
    label: '4x4 / Todoterreno',
    shortLabel: '4x4',
    emoji: '🚙',
    category: 'motor',
    baseSpeedKmh: 26,
    climbFactorMetersPerHour: 2800,
    keywords: [
      '4x4', 'todo-terreno', 'todoterreno', '4wd', 'offroading', 'off-roading',
      'overland', 'overlanding', 'offroad', 'suv'
    ]
  },
  car_road: {
    key: 'car_road',
    label: 'Coche / Camper',
    shortLabel: 'Coche',
    emoji: '🚗',
    category: 'motor',
    baseSpeedKmh: 62,
    climbFactorMetersPerHour: 4500,
    keywords: [
      'coche', 'automovil', 'autocaravana', 'camper', 'motorhome', 'caravana',
      'car', 'driving', 'roadtrip', 'road-trip', 'voiture'
    ]
  },
  ebike: {
    key: 'ebike',
    label: 'Bicicleta Eléctrica',
    shortLabel: 'e-Bike',
    emoji: '⚡',
    category: 'bike',
    baseSpeedKmh: 18,
    climbFactorMetersPerHour: 900,
    keywords: [
      'bici-electrica', 'bicicleta-electrica', 'e-bike', 'ebike', 'e-mtb',
      'emtb', 'pedelec', 'electric-bike', 'electric-bicycle', 'vae', 'btt-electrica'
    ]
  },
  mtb: {
    key: 'mtb',
    label: 'Mountain Bike (MTB)',
    shortLabel: 'MTB',
    emoji: '🚵',
    category: 'bike',
    baseSpeedKmh: 13,
    climbFactorMetersPerHour: 550,
    keywords: [
      'mountain-bike', 'mountain-biking', 'mtb', 'btt', 'vtt',
      'ciclismo-de-montana', 'bicicleta-de-montana', 'bici-de-montana',
      'descenso', 'downhill', 'fat-bike', 'fatbike', 'bike-park', 'all-mountain'
    ]
  },
  gravel: {
    key: 'gravel',
    label: 'Gravel / Cicloturismo',
    shortLabel: 'Gravel',
    emoji: '🚲',
    category: 'bike',
    baseSpeedKmh: 18,
    climbFactorMetersPerHour: 750,
    keywords: [
      'gravel', 'cicloturismo', 'bikepacking', 'ciclocross', 'cyclocross',
      'cycle-touring', 'touring-bike', 'bici-de-paseo', 'bicicleta-urbana'
    ]
  },
  road_bike: {
    key: 'road_bike',
    label: 'Ciclismo de Carretera',
    shortLabel: 'Ciclismo',
    emoji: '🚴',
    category: 'bike',
    baseSpeedKmh: 24,
    climbFactorMetersPerHour: 850,
    keywords: [
      'ciclismo', 'cycling', 'road-bike', 'road-cycling', 'bicicleta-de-carretera',
      'bici-de-carretera', 'velo-de-route', 'velo', 'rennrad', 'bicicleta', 'bici', 'bike'
    ]
  },
  running: {
    key: 'running',
    label: 'Trail Running / Carrera',
    shortLabel: 'Running',
    emoji: '🏃',
    category: 'foot',
    baseSpeedKmh: 8.0,
    climbFactorMetersPerHour: 500,
    keywords: [
      'trail-running', 'trailrunning', 'running', 'carrera-por-montana',
      'carrera', 'correr', 'skyrunning', 'canicros', 'canicross',
      'maraton', 'marathon', 'ultra-trail', 'ultratrail', 'footing', 'jogging'
    ]
  },
  hiking: {
    key: 'hiking',
    label: 'Senderismo / A pie',
    shortLabel: 'A pie',
    emoji: '🥾',
    category: 'foot',
    baseSpeedKmh: 4.0,
    climbFactorMetersPerHour: 400,
    keywords: [
      'senderismo', 'a-pie', 'hiking', 'walking', 'trekking', 'montanismo',
      'alpinismo', 'mountaineering', 'marcha-nordica', 'nordic-walking',
      'raquetas', 'raquetas-de-nieve', 'snowshoe', 'snowshoeing',
      'via-ferrata', 'ferrata', 'escalada', 'climbing', 'paseo', 'caminata',
      'randonnee', 'wandern', 'escursionismo', 'caminhada',
      'barranquismo', 'canyoning', 'espeleologia', 'orientacion', 'orienteering'
    ]
  },
  horse: {
    key: 'horse',
    label: 'A caballo',
    shortLabel: 'Caballo',
    emoji: '🐴',
    category: 'other',
    baseSpeedKmh: 6.0,
    climbFactorMetersPerHour: 500,
    keywords: [
      'a-caballo', 'caballo', 'horse', 'horse-riding', 'horseback', 'equitacion', 'ecuestre'
    ]
  },
  water: {
    key: 'water',
    label: 'Kayak / Agua',
    shortLabel: 'Kayak',
    emoji: '🛶',
    category: 'other',
    baseSpeedKmh: 5.0,
    climbFactorMetersPerHour: Infinity,
    keywords: [
      'kayak', 'kayaking', 'piraguismo', 'canoa', 'canoeing', 'paddle',
      'paddle-surf', 'sup', 'remo', 'rowing', 'vela', 'sailing', 'barco',
      'boat', 'natacion', 'swimming', 'rafting', 'kitesurf', 'windsurf'
    ]
  },
  ski: {
    key: 'ski',
    label: 'Esquí / Nieve',
    shortLabel: 'Esquí',
    emoji: '🎿',
    category: 'other',
    baseSpeedKmh: 6.5,
    climbFactorMetersPerHour: 450,
    keywords: [
      'esqui', 'esqui-de-travesia', 'esqui-de-fondo', 'esqui-alpino',
      'ski', 'ski-touring', 'skiing', 'snowboard', 'splitboard', 'trineo', 'mushing'
    ]
  }
};

// Ordered from most specific to most general so e.g. "moto-trail" matches before "moto"
// and "motociclismo" matches before "ciclismo"
const PROFILE_MATCH_ORDER = [
  'moto_enduro',
  'moto_trail',
  'moto_road',
  'car_4x4',
  'car_road',
  'ebike',
  'mtb',
  'gravel',
  'road_bike',
  'running',
  'horse',
  'water',
  'ski',
  'hiking'
];

export const SELECTABLE_PROFILES = [
  ACTIVITY_PROFILES.hiking,
  ACTIVITY_PROFILES.moto_trail,
  ACTIVITY_PROFILES.moto_road,
  ACTIVITY_PROFILES.moto_enduro,
  ACTIVITY_PROFILES.car_4x4,
  ACTIVITY_PROFILES.car_road,
  ACTIVITY_PROFILES.mtb,
  ACTIVITY_PROFILES.ebike,
  ACTIVITY_PROFILES.gravel,
  ACTIVITY_PROFILES.road_bike,
  ACTIVITY_PROFILES.running,
  ACTIVITY_PROFILES.horse,
  ACTIVITY_PROFILES.water,
  ACTIVITY_PROFILES.ski
];

export function getActivityProfile(profileKey) {
  return ACTIVITY_PROFILES[profileKey] || ACTIVITY_PROFILES.hiking;
}

/**
 * Normalizes a string into lowercase ASCII kebab-case tokens for reliable boundary matching.
 */
function normalizeSlugText(text) {
  if (!text) return '';
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Checks whether a keyword appears as a full hyphen-delimited token sequence inside a normalized string.
 */
function hasTokenSequence(normalizedText, keyword) {
  if (!normalizedText || !keyword) return false;
  const padded = `-${normalizedText}-`;
  const needle = `-${normalizeSlugText(keyword)}-`;
  return needle.length > 2 && padded.includes(needle);
}

/**
 * Matches a normalized string against our ordered activity profiles.
 * Returns profileKey or null if no match.
 */
export function matchActivityProfileKey(rawText) {
  const norm = normalizeSlugText(rawText);
  if (!norm) return null;

  for (const key of PROFILE_MATCH_ORDER) {
    const profile = ACTIVITY_PROFILES[key];
    for (const kw of profile.keywords) {
      if (hasTokenSequence(norm, kw)) {
        return key;
      }
    }
  }

  return null;
}

/**
 * Extracts the activity slug from a Wikiloc canonical/pretty URL path.
 * Examples:
 *  - https://es.wikiloc.com/rutas-moto-trail/piedrasecha-123 -> "moto-trail"
 *  - https://www.wikiloc.com/motorcycle-trails/alps-pass-123 -> "motorcycle"
 *  - https://fr.wikiloc.com/itineraires-moto-trail/col-123 -> "moto-trail"
 *  - https://it.wikiloc.com/percorsi-moto/dolomiti-123 -> "moto"
 *  - https://pt.wikiloc.com/trilhas-moto-trail/serra-123 -> "moto-trail"
 *  - https://de.wikiloc.com/routen-motorrad/alpen-123 -> "motorrad"
 *  - https://ca.wikiloc.com/rutes-moto-trail/pirineus-123 -> "moto-trail"
 */
export function extractActivitySlugFromUrl(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    let pathname = url;
    if (/^https?:\/\//i.test(url)) {
      pathname = new URL(url).pathname;
    }
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return '';

    const first = decodeURIComponent(segments[0]).toLowerCase();

    // Prefix patterns: rutas-*, rutes-*, routes-*, routen-*, itineraires-*, percorsi-*, trilhas-*
    const prefixMatch = first.match(/^(?:rutas|rutes|routes|routen|itineraires|percorsi|trilhas|trasy)-(.+)$/i);
    if (prefixMatch && prefixMatch[1]) {
      return prefixMatch[1];
    }

    // Suffix patterns: *-trails, *-routes
    const suffixMatch = first.match(/^(.+)-(?:trails|routes)$/i);
    if (suffixMatch && suffixMatch[1]) {
      return suffixMatch[1];
    }

    // Category listing style: /trails/<activity> or /rutas/<activity>
    if (/^(?:trails|rutas|rutes|routes|itineraires|percorsi|trilhas)$/i.test(first) && segments[1]) {
      return decodeURIComponent(segments[1]).toLowerCase();
    }
  } catch (e) {
    // Fallback regex if URL constructor fails on partial/relative path
    const m = url.match(/\/(?:rutas|rutes|routes|routen|itineraires|percorsi|trilhas)-([^/?#]+)/i)
      || url.match(/\/([^/?#]+)-trails\//i);
    if (m && m[1]) return m[1].toLowerCase();
  }
  return '';
}

/**
 * Formats a URL slug nicely into a human-readable Spanish/title-cased label
 * (used only when Wikiloc didn't expose an explicit activity display text).
 */
function formatSlugToLabel(slug) {
  if (!slug) return '';
  return slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/**
 * Detects the best activity profile and clean display name using all available Wikiloc signals.
 * Priority:
 *  1. Explicit Wikiloc activity string (e.g. from trailPictogramText or DOM activity badge)
 *  2. Activity slug in canonical/final/pretty/original URL (authoritative in Wikiloc!)
 *  3. Wikiloc pictogram CSS class (e.g. pictogram-moto-trail, activity-motorcycle)
 *  4. Meta description / page title (fallback)
 *  5. Default: hiking (Senderismo)
 */
export function detectActivityProfile({
  activity = '',
  url = '',
  prettyUrl = '',
  finalUrl = '',
  canonicalUrl = '',
  pictogramClass = '',
  title = '',
  metaDescription = ''
} = {}) {
  const cleanActivity = (activity || '').trim();
  const isGenericDefault = !cleanActivity || /^ruta(\s+wikiloc)?$/i.test(cleanActivity);

  // Gather URL activity slugs in priority order
  const urlsToCheck = [canonicalUrl, finalUrl, prettyUrl, url].filter(Boolean);
  let urlSlug = '';
  for (const u of urlsToCheck) {
    const slug = extractActivitySlugFromUrl(u);
    if (slug) {
      urlSlug = slug;
      break;
    }
  }

  let matchedKey = null;

  // 1. Try explicit Wikiloc activity name first (if not empty)
  if (!isGenericDefault) {
    matchedKey = matchActivityProfileKey(cleanActivity);
  }

  // 2. Try authoritative Wikiloc URL slug (e.g. /rutas-moto-trail/...)
  if (!matchedKey && urlSlug) {
    matchedKey = matchActivityProfileKey(urlSlug);
  }

  // 3. Try pictogram CSS class
  if (!matchedKey && pictogramClass) {
    matchedKey = matchActivityProfileKey(pictogramClass);
  }

  // 4. Fallback: meta description or page title (only if explicit activity & URL slug gave nothing)
  if (!matchedKey && !urlSlug) {
    if (metaDescription) {
      matchedKey = matchActivityProfileKey(metaDescription);
    }
    if (!matchedKey && title) {
      matchedKey = matchActivityProfileKey(title);
    }
  }

  const profile = getActivityProfile(matchedKey || 'hiking');

  // Decide display label: keep Wikiloc's exact text if present, else use profile label or formatted slug
  let displayName = cleanActivity;
  if (isGenericDefault) {
    displayName = matchedKey ? profile.label : (urlSlug ? formatSlugToLabel(urlSlug) : profile.label);
  }

  return {
    profileKey: profile.key,
    profile,
    activityName: displayName,
    emoji: profile.emoji,
    detectedFrom: !isGenericDefault && matchActivityProfileKey(cleanActivity)
      ? 'metadata'
      : (urlSlug && matchActivityProfileKey(urlSlug)
        ? 'url'
        : (pictogramClass && matchActivityProfileKey(pictogramClass)
          ? 'pictogram'
          : (matchedKey ? 'text' : 'default')))
  };
}

/**
 * Formats total minutes into a readable Spanish duration string (e.g. "2h 35min", "42min")
 */
export function formatDurationMinutes(totalMinutes) {
  if (!totalMinutes || totalMinutes <= 0 || !isFinite(totalMinutes)) return '--';
  const rounded = Math.max(1, Math.round(totalMinutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h > 0 && m > 0) return `${h}h ${m}min`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
}

/**
 * Calculates estimated route duration adapted to the activity profile.
 * Combines flat horizontal speed with an elevation gain penalty calibrated per sport/vehicle.
 */
export function estimateTimeForActivity(distanceKm, elevationGainM = 0, profileKey = 'hiking') {
  if (!distanceKm || distanceKm <= 0 || isNaN(distanceKm)) {
    return { hours: 0, minutes: 0, timeString: '--' };
  }

  const profile = getActivityProfile(profileKey);
  const gain = Math.max(0, Number(elevationGainM) || 0);

  const flatHours = distanceKm / profile.baseSpeedKmh;
  const climbHours = (profile.climbFactorMetersPerHour && isFinite(profile.climbFactorMetersPerHour))
    ? (gain / profile.climbFactorMetersPerHour)
    : 0;

  const hours = flatHours + climbHours;
  const minutes = Math.max(1, Math.round(hours * 60));

  return {
    hours,
    minutes,
    timeString: formatDurationMinutes(minutes)
  };
}
