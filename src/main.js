import './style.css';
import { Capacitor } from '@capacitor/core';
import { SAMPLE_ROUTE } from './sampleData.js';
import { fetchAndExtractTrail, computeMetricsFromCoordinates } from './wikilocExtractor.js';
import { decodeTwkbBase64, buildGpxXml, downloadGpx, shareGpx } from './gpxExporter.js';
import {
  SELECTABLE_PROFILES,
  detectActivityProfile,
  estimateTimeForActivity,
  getActivityProfile
} from './activityProfile.js';
import {
  buildHistoryKey,
  getRouteHistory,
  saveRouteToHistory,
  updateHistoryEntryActivity,
  deleteHistoryEntry,
  clearRouteHistory,
  formatHistoryDate
} from './routeHistory.js';
import {
  renderRouteMap,
  renderElevationProfile,
  fitRouteBounds,
  focusPoi,
  toggleGpsTracking,
  toggleAutoCenter,
  stopGpsTracking,
  toggleMapFullscreen,
  isMapFullscreenActive,
  setFullscreenRouteInfo,
  toggleScreenOrientation,
  initScreenOrientation
} from './mapComponent.js';

// Application State
let currentTrailData = null;
let currentCoordinates = null;
let currentRouteMetrics = null;
let historyFilterCategory = 'all';
let historySearchQuery = '';
let recentHistoryUserToggled = false;

// DOM Elements
const urlForm = document.getElementById('urlForm');
const wikilocUrlInput = document.getElementById('wikilocUrlInput');
const btnClipboardPaste = document.getElementById('btnClipboardPaste');

const statusIndicator = document.getElementById('statusIndicator');
const statusMessage = document.getElementById('statusMessage');

const resultsSection = document.getElementById('resultsSection');
const routeActivityBadge = document.getElementById('routeActivityBadge');
const activityProfileSelect = document.getElementById('activityProfileSelect');
const routeTitle = document.getElementById('routeTitle');
const routeAuthor = document.getElementById('routeAuthor');
const routeLocation = document.getElementById('routeLocation');

const metricDist = document.getElementById('metricDist');
const metricGain = document.getElementById('metricGain');
const metricMaxEle = document.getElementById('metricMaxEle');
const metricTime = document.getElementById('metricTime');
const metricTimeLabel = document.getElementById('metricTimeLabel');
const metricTimeSub = document.getElementById('metricTimeSub');
const trackpointsCounter = document.getElementById('trackpointsCounter');
const poisCounterBadge = document.getElementById('poisCounterBadge');
const labelWptsCount = document.getElementById('labelWptsCount');

const btnDownloadGpx = document.getElementById('btnDownloadGpx');
const btnShareGpx = document.getElementById('btnShareGpx');
const chkIncludeWpts = document.getElementById('chkIncludeWpts');
const chkIncludeEle = document.getElementById('chkIncludeEle');

const poisCardsGrid = document.getElementById('poisCardsGrid');

// History DOM Elements
const btnHeaderHistory = document.getElementById('btnHeaderHistory');
const headerHistoryCount = document.getElementById('headerHistoryCount');
const recentHistorySection = document.getElementById('recentHistorySection');
const recentHistoryCount = document.getElementById('recentHistoryCount');
const recentHistoryList = document.getElementById('recentHistoryList');
const btnOpenAllHistory = document.getElementById('btnOpenAllHistory');
const btnToggleRecentHistory = document.getElementById('btnToggleRecentHistory');

const historyModal = document.getElementById('historyModal');
const historyModalCount = document.getElementById('historyModalCount');
const historyModalList = document.getElementById('historyModalList');
const historySearchInput = document.getElementById('historySearchInput');
const historyFilterChips = document.getElementById('historyFilterChips');
const btnCloseHistoryModal = document.getElementById('btnCloseHistoryModal');
const btnClearAllHistory = document.getElementById('btnClearAllHistory');

// Helper: Escape HTML for safe rendering
function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Helper to show/hide status
function showStatus(msg) {
  statusIndicator.classList.add('active');
  statusMessage.textContent = msg;
}

function hideStatus() {
  statusIndicator.classList.remove('active');
}

/**
 * Populates the activity profile selector options once on startup
 */
function initActivityProfileSelect() {
  if (!activityProfileSelect) return;
  activityProfileSelect.innerHTML = '';
  SELECTABLE_PROFILES.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p.key;
    opt.textContent = `${p.emoji} ${p.shortLabel}`;
    activityProfileSelect.appendChild(opt);
  });
}

/**
 * Updates the activity badge and time metric card for the chosen profile
 */
function updateDisplayedActivityAndTime(profileKey, isManualOverride = false) {
  if (!currentTrailData || !currentRouteMetrics) return;

  const profile = getActivityProfile(profileKey);
  const { dist, gain, wikilocTime, originalActivityName, detectedProfileKey } = currentRouteMetrics;
  const est = estimateTimeForActivity(dist, gain, profile.key);

  const badgeName = isManualOverride && profile.key !== detectedProfileKey
    ? profile.label
    : (originalActivityName || profile.label);
  routeActivityBadge.textContent = `${profile.emoji} ${badgeName}${currentTrailData.isLoop ? ' • Circular' : ''}`;

  if (activityProfileSelect && activityProfileSelect.value !== profile.key) {
    activityProfileSelect.value = profile.key;
  }

  const useWikilocTime = !isManualOverride && Boolean(wikilocTime);
  let displayedTime = est.timeString;
  let timeSource = 'estimated';

  if (useWikilocTime) {
    displayedTime = wikilocTime;
    timeSource = 'wikiloc';
    if (metricTimeLabel) metricTimeLabel.textContent = 'Tiempo Wikiloc';
    metricTime.textContent = wikilocTime;
    if (metricTimeSub) {
      if (est.timeString && est.timeString !== '--' && est.timeString !== wikilocTime) {
        metricTimeSub.textContent = `Est. ${profile.shortLabel}: ${est.timeString}`;
        metricTimeSub.style.display = 'block';
      } else {
        metricTimeSub.style.display = 'none';
      }
    }
  } else {
    if (metricTimeLabel) metricTimeLabel.textContent = `Tiempo Est. (${profile.shortLabel})`;
    metricTime.textContent = est.timeString || 'N/A';
    if (metricTimeSub) {
      if (wikilocTime) {
        metricTimeSub.textContent = `Wikiloc: ${wikilocTime}`;
        metricTimeSub.style.display = 'block';
      } else {
        metricTimeSub.textContent = `Ritmo base ~${profile.baseSpeedKmh} km/h`;
        metricTimeSub.style.display = 'block';
      }
    }
  }

  currentRouteMetrics.activeProfileKey = profile.key;
  currentRouteMetrics.displayedTime = displayedTime;
  currentRouteMetrics.timeSource = timeSource;

  currentTrailData.activityProfile = profile.key;
  currentTrailData.activityEmoji = profile.emoji;

  return { displayedTime, timeSource, profile };
}

/**
 * Loads route data into the UI, decodes TWKB, renders map & POIs, and optionally records in history
 */
async function displayRoute(trailData, options = {}) {
  const {
    saveToHistory = false,
    source = 'manual',
    originalUrl = '',
    preserveSourceIfExists = false
  } = options;

  try {
    showStatus('Decodificando trazado 3D de la ruta...');
    currentTrailData = { ...trailData };

    // 1. Decode TWKB geometry into coordinates [lon, lat, ele, time]
    currentCoordinates = decodeTwkbBase64(currentTrailData.geom);

    // 2. Resolve activity profile cleanly (from Wikiloc metadata, canonical URL, or fallback)
    const detected = currentTrailData.activityProfile
      ? {
          profileKey: currentTrailData.activityProfile,
          profile: getActivityProfile(currentTrailData.activityProfile),
          activityName: currentTrailData.activity || getActivityProfile(currentTrailData.activityProfile).label,
          emoji: currentTrailData.activityEmoji || getActivityProfile(currentTrailData.activityProfile).emoji
        }
      : detectActivityProfile({
          activity: currentTrailData.activity,
          url: currentTrailData.url || originalUrl,
          title: currentTrailData.name
        });

    currentTrailData.activity = detected.activityName;
    currentTrailData.activityProfile = detected.profileKey;
    currentTrailData.activityEmoji = detected.emoji;

    // 3. Populate Header & Metrics using activity-adapted time estimation
    routeTitle.textContent = currentTrailData.name;
    routeAuthor.textContent = `por ${currentTrailData.author || 'Usuario Wikiloc'}`;
    routeLocation.textContent = currentTrailData.location || 'Localización no especificada';

    const computed = computeMetricsFromCoordinates(currentCoordinates, detected.profileKey);
    const dist = (currentTrailData.distanceKm && currentTrailData.distanceKm > 0)
      ? currentTrailData.distanceKm
      : computed.distanceKm;
    const gain = (currentTrailData.elevationGainM && currentTrailData.elevationGainM > 0)
      ? currentTrailData.elevationGainM
      : computed.elevationGainM;
    const maxEle = (currentTrailData.maxElevationM && currentTrailData.maxElevationM > 0)
      ? currentTrailData.maxElevationM
      : computed.maxElevationM;
    const rawWikilocTime = (
      currentTrailData.timeString &&
      currentTrailData.timeString.trim().length > 0 &&
      currentTrailData.timeString !== 'N/A' &&
      currentTrailData.timeString !== '--'
    ) ? currentTrailData.timeString.trim() : '';

    currentRouteMetrics = {
      dist,
      gain,
      maxEle,
      wikilocTime: rawWikilocTime,
      originalActivityName: detected.activityName,
      detectedProfileKey: detected.profileKey,
      activeProfileKey: detected.profileKey,
      displayedTime: '',
      timeSource: rawWikilocTime ? 'wikiloc' : 'estimated'
    };

    metricDist.textContent = dist > 0 ? `${dist.toFixed(2)} km` : '--';
    metricGain.textContent = gain > 0 ? `+${gain} m` : (gain === 0 ? '0 m' : '+--');
    metricMaxEle.textContent = maxEle > 0 ? `${maxEle} m` : '--';

    const timeResult = updateDisplayedActivityAndTime(detected.profileKey, false);

    trackpointsCounter.textContent = `${currentCoordinates.length} puntos de track`;

    const wpts = currentTrailData.waypoints || [];
    poisCounterBadge.textContent = `${wpts.length} POIs`;
    labelWptsCount.textContent = `Incluir puntos de interés (${wpts.length} POIs)`;

    // 4. Record in persistent history when applicable
    if (saveToHistory) {
      saveRouteToHistory(
        currentTrailData,
        {
          distanceKm: dist,
          elevationGainM: gain,
          maxElevationM: maxEle,
          timeString: timeResult ? timeResult.displayedTime : computed.timeString,
          timeSource: timeResult ? timeResult.timeSource : 'estimated'
        },
        {
          source,
          originalUrl,
          preserveSourceIfExists
        }
      );
    }

    // Auto-collapse inline recent history when a route is active (unless user manually toggled it)
    if (recentHistorySection && !recentHistoryUserToggled) {
      recentHistorySection.classList.add('collapsed');
      if (btnToggleRecentHistory) btnToggleRecentHistory.setAttribute('aria-expanded', 'false');
    }
    renderHistoryUI();

    // Reveal results first so container is visible and Leaflet can measure dimensions!
    resultsSection.classList.add('visible');

    // 5. Render Leaflet Map & Elevation Profile
    renderRouteMap('routeMap', currentCoordinates, wpts);
    renderElevationProfile('elevationProfileContainer', currentCoordinates);
    setFullscreenRouteInfo(currentTrailData.name, dist > 0 ? dist.toFixed(2) : null, gain > 0 ? gain : null);

    // 6. Render POIs Grid
    renderPoisCards(wpts);

    hideStatus();

    // Trigger fit bounds with cascading timeouts to ensure the full route is completely visible
    fitRouteBounds();
    setTimeout(fitRouteBounds, 120);
    setTimeout(fitRouteBounds, 350);
    setTimeout(fitRouteBounds, 750);

    // Scroll smoothly to results
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    hideStatus();
    console.error('Error al procesar la ruta:', err);
    alert('Error al procesar la ruta: ' + err.message);
  }
}

/**
 * Renders POI cards grid
 */
function renderPoisCards(waypoints) {
  poisCardsGrid.innerHTML = '';
  if (!waypoints || waypoints.length === 0) {
    poisCardsGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 30px; color: var(--text-muted); background: white; border-radius: var(--radius-card);">
        Esta ruta no tiene puntos de interés (POIs) específicos registrados.
      </div>
    `;
    return;
  }

  waypoints.forEach((wp, index) => {
    const card = document.createElement('div');
    card.className = 'poi-card';
    card.title = 'Pulsar para centrar y ver en el mapa';

    const iconType = escapeHtml(wp.pictogramName || 'POI');
    const safeName = escapeHtml(wp.name || 'Punto de interés');
    const eleText = wp.elevation != null ? `⛰️ ${wp.elevation} m` : '';

    card.innerHTML = `
      <div class="poi-card-img-wrap" data-poi-idx="${index}">
        ${wp.photoUrl
          ? `<img src="${escapeHtml(wp.photoUrl)}" alt="${safeName}" class="poi-card-img" loading="lazy" />`
          : `<div class="poi-card-img-placeholder">🏔️</div>`
        }
        <span class="poi-pill-tag">${iconType}</span>
        <span class="poi-zoom-badge">🔍 Zoom mapa</span>
      </div>
      <div class="poi-card-body">
        <h4 class="poi-card-title">${safeName}</h4>
        <div class="poi-card-footer">
          <span class="poi-card-ele">${eleText}</span>
          <span class="poi-card-action">Ver en mapa 📍</span>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      focusPoi(index);
    });

    poisCardsGrid.appendChild(card);
  });
}

/**
 * Builds a single interactive route history card element
 */
function createHistoryCardElement(entry, activeKey) {
  const card = document.createElement('div');
  card.className = 'history-card' + (activeKey && entry.key === activeKey ? ' active-route' : '');
  card.title = 'Pulsar para abrir esta ruta';

  const profile = getActivityProfile(entry.activityProfile);
  const emoji = entry.activityEmoji || profile.emoji;
  const actLabel = escapeHtml(entry.activity || profile.label);
  const safeName = escapeHtml(entry.name || 'Ruta Wikiloc');
  const distStr = entry.distanceKm > 0 ? `${Number(entry.distanceKm).toFixed(1)} km` : '-- km';
  const gainStr = entry.elevationGainM > 0 ? `+${Math.round(entry.elevationGainM)} m` : '0 m';
  const timeStr = escapeHtml(entry.timeString || '--');
  const dateStr = escapeHtml(formatHistoryDate(entry.timestamp));
  const sourceLabel = entry.source === 'intent' ? '📲 Compartida' : '🔗 Enlace';

  card.innerHTML = `
    <div class="history-card-top">
      <span class="history-activity-pill">${emoji} ${actLabel}</span>
      <div class="history-card-btns">
        <button type="button" class="history-icon-btn btn-history-refresh" title="Actualizar desde Wikiloc">🔄</button>
        <button type="button" class="history-icon-btn danger btn-history-delete" title="Eliminar del historial">🗑️</button>
      </div>
    </div>
    <div class="history-card-title">${safeName}</div>
    <div class="history-card-stats">
      <span class="history-stat-chip">📏 ${distStr}</span>
      <span class="history-stat-chip">📈 ${gainStr}</span>
      <span class="history-stat-chip">⏱️ ${timeStr}</span>
    </div>
    <div class="history-card-footer">
      <span class="history-date-tag">${dateStr}</span>
      <span class="history-source-tag">${sourceLabel}</span>
    </div>
  `;

  // Open route when clicking the card
  card.addEventListener('click', async () => {
    closeHistoryModal();
    if (entry.url) {
      wikilocUrlInput.value = entry.url;
      wikilocUrlInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    if (entry.cachedTrailData && entry.cachedTrailData.geom) {
      await displayRoute(entry.cachedTrailData, {
        saveToHistory: true,
        preserveSourceIfExists: true,
        originalUrl: entry.url || ''
      });
    } else if (entry.url) {
      await processRouteUrl(entry.url, entry.source || 'manual');
    }
  });

  // Refresh from Wikiloc
  const btnRefresh = card.querySelector('.btn-history-refresh');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!entry.url) return;
      closeHistoryModal();
      await processRouteUrl(entry.url, entry.source || 'manual');
    });
  }

  // Delete single entry
  const btnDelete = card.querySelector('.btn-history-delete');
  if (btnDelete) {
    btnDelete.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteHistoryEntry(entry.key);
      renderHistoryUI();
    });
  }

  return card;
}

/**
 * Renders both the inline Recent History section and the Full History Modal
 */
function renderHistoryUI() {
  const history = getRouteHistory();
  const activeKey = currentTrailData ? buildHistoryKey(currentTrailData) : null;

  // Header badge count
  if (headerHistoryCount) {
    if (history.length > 0) {
      headerHistoryCount.textContent = String(history.length);
      headerHistoryCount.style.display = 'inline-flex';
    } else {
      headerHistoryCount.style.display = 'none';
    }
  }

  // Inline Recent History Section
  if (recentHistorySection && recentHistoryList) {
    if (history.length === 0) {
      recentHistorySection.style.display = 'none';
    } else {
      recentHistorySection.style.display = 'block';
      if (recentHistoryCount) {
        recentHistoryCount.textContent = `${history.length} ${history.length === 1 ? 'ruta' : 'rutas'}`;
      }
      recentHistoryList.innerHTML = '';
      history.slice(0, 4).forEach((entry) => {
        recentHistoryList.appendChild(createHistoryCardElement(entry, activeKey));
      });
    }
  }

  // Full History Modal
  if (historyModalList) {
    if (historyModalCount) {
      historyModalCount.textContent = `${history.length} ${history.length === 1 ? 'ruta' : 'rutas'}`;
    }

    if (btnClearAllHistory) {
      btnClearAllHistory.style.display = history.length > 0 ? 'inline-flex' : 'none';
    }

    const q = historySearchQuery.trim().toLowerCase();
    const filtered = history.filter((item) => {
      if (historyFilterCategory !== 'all') {
        const cat = item.activityCategory || getActivityProfile(item.activityProfile).category;
        if (cat !== historyFilterCategory) return false;
      }
      if (q) {
        const haystack = `${item.name || ''} ${item.location || ''} ${item.activity || ''} ${item.author || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    historyModalList.innerHTML = '';
    if (history.length === 0) {
      historyModalList.innerHTML = `
        <div class="history-empty-state">
          <div class="history-empty-icon">🧭</div>
          <div class="history-empty-title">Tu historial está vacío</div>
          <div class="history-empty-desc">
            Cada ruta que abras pegando su enlace o compartiéndola desde la app de Wikiloc (u otra app) quedará guardada aquí automáticamente.
          </div>
        </div>
      `;
    } else if (filtered.length === 0) {
      historyModalList.innerHTML = `
        <div class="history-empty-state">
          <div class="history-empty-icon">🔍</div>
          <div class="history-empty-title">Sin coincidencias</div>
          <div class="history-empty-desc">
            No se encontraron rutas en el historial con ese filtro o búsqueda.
          </div>
        </div>
      `;
    } else {
      filtered.forEach((entry) => {
        historyModalList.appendChild(createHistoryCardElement(entry, activeKey));
      });
    }
  }
}

function openHistoryModal() {
  if (!historyModal) return;
  renderHistoryUI();
  historyModal.classList.add('open');
  historyModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeHistoryModal() {
  if (!historyModal) return;
  historyModal.classList.remove('open');
  historyModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

/**
 * Extracts clean Wikiloc URL from shared or pasted text,
 * resolving shortened loc.wiki links to canonical Wikiloc URLs.
 */
export function extractWikilocUrl(text) {
  if (!text) return '';

  // 1. Check loc.wiki short URL: https://loc.wiki/t/4071494?h=...
  const locWikiMatch = text.match(/https?:\/\/(?:[a-zA-Z0-9-]+\.)*loc\.wiki\/t\/(\d+)(\?[^"'\s]*)?/i);
  if (locWikiMatch) {
    const id = locWikiMatch[1];
    const query = locWikiMatch[2] ? locWikiMatch[2].replace(/^\?/, '') : '';
    if (query) {
      return `https://www.wikiloc.com/wikiloc/open-trail-link.do?id=${id}&${query}`;
    }
    return `https://es.wikiloc.com/wikiloc/view.do?id=${id}`;
  }

  // 2. Standard wikiloc.com or loc.wiki matching
  const match = text.match(/https?:\/\/(?:[a-zA-Z0-9-]+\.)*(?:wikiloc\.com|loc\.wiki)\/[^\s"'<>]+/i);
  if (match) {
    return match[0].replace(/[.,;:!?()\]>]+$/, '');
  }

  // 3. Numeric ID
  const idMatch = text.match(/\b\d{6,11}\b/);
  if (idMatch && !text.includes('http')) {
    return `https://es.wikiloc.com/wikiloc/view.do?id=${idMatch[0]}`;
  }

  // 4. Any generic URL
  const genMatch = text.match(/https?:\/\/[^\s"'<>]+/i);
  if (genMatch) {
    return genMatch[0].replace(/[.,;:!?()\]>]+$/, '');
  }

  return text.trim();
}

/**
 * Loads and displays a route from a Wikiloc URL, recording it in the persistent history.
 * @param {string} url - Raw or clean Wikiloc URL
 * @param {'manual'|'intent'} source - How the route was triggered
 */
export async function processRouteUrl(url, source = 'manual') {
  if (!url) return;
  const cleanUrl = extractWikilocUrl(url) || url.trim();
  if (!cleanUrl) return;

  wikilocUrlInput.value = cleanUrl;
  wikilocUrlInput.dispatchEvent(new Event('input', { bubbles: true }));

  try {
    showStatus('Extrayendo ruta de Wikiloc...');
    const trailData = await fetchAndExtractTrail(cleanUrl, (status) => showStatus(status));
    await displayRoute(trailData, {
      saveToHistory: true,
      source,
      originalUrl: cleanUrl
    });
  } catch (err) {
    hideStatus();
    console.error('Error al extraer ruta:', err);
    alert('No se pudo extraer la ruta: ' + err.message);
  }
}

// Event: Change activity time calculation profile
if (activityProfileSelect) {
  activityProfileSelect.addEventListener('change', () => {
    const newProfileKey = activityProfileSelect.value;
    const res = updateDisplayedActivityAndTime(newProfileKey, true);
    if (res && currentTrailData) {
      updateHistoryEntryActivity(currentTrailData, newProfileKey, res.displayedTime, res.timeSource);
      renderHistoryUI();
    }
  });
}

// Event: Submit URL Form
urlForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = wikilocUrlInput.value.trim();
  if (!url) return;
  await processRouteUrl(url, 'manual');
});

/**
 * Reads clipboard text safely via native Android plugin or Web Clipboard API
 */
async function readClipboardText() {
  if (Capacitor && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.WikilocExtractor) {
    try {
      const res = await Capacitor.Plugins.WikilocExtractor.readClipboard();
      if (res && res.value && typeof res.value === 'string' && res.value.trim().length > 0) {
        return res.value.trim();
      }
    } catch (e) {
      console.warn('Fallo leyendo portapapeles nativo:', e);
    }
  }

  if (navigator.clipboard && navigator.clipboard.readText) {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim().length > 0) {
        return text.trim();
      }
    } catch (e) {
      console.warn('Fallo leyendo navigator.clipboard:', e);
    }
  }

  return '';
}

// Event: Paste from Clipboard
btnClipboardPaste.addEventListener('click', async () => {
  try {
    const rawText = await readClipboardText();
    if (rawText) {
      const cleanUrl = extractWikilocUrl(rawText);
      wikilocUrlInput.value = cleanUrl || rawText;
      wikilocUrlInput.dispatchEvent(new Event('input', { bubbles: true }));
      wikilocUrlInput.focus();
    } else {
      wikilocUrlInput.focus();
    }
  } catch (e) {
    wikilocUrlInput.focus();
  }
});

// Event: Load Sample Route button
const btnLoadSampleRoute = document.getElementById('btnLoadSampleRoute');
if (btnLoadSampleRoute) {
  btnLoadSampleRoute.addEventListener('click', async () => {
    wikilocUrlInput.value = 'https://es.wikiloc.com/rutas-senderismo/janela-do-inferno-prc37-smi-sao-miguel-azores-238235570';
    await displayRoute(SAMPLE_ROUTE, { saveToHistory: false });
  });
}

// Event: Download GPX button
btnDownloadGpx.addEventListener('click', async () => {
  if (!currentTrailData || !currentCoordinates) {
    alert('Primero debes extraer una ruta.');
    return;
  }

  try {
    const options = {
      includeWaypoints: chkIncludeWpts.checked,
      includeElevation: chkIncludeEle.checked
    };

    const xml = buildGpxXml(currentTrailData, currentCoordinates, options);
    const safeFilename = `${(currentTrailData.name || 'ruta_wikiloc').replace(/[^a-zA-Z0-9_\-áéíóúÁÉÍÓÚñÑ ]/g, '')}.gpx`;

    showStatus('Guardando archivo GPX en Descargas...');
    const result = await downloadGpx(safeFilename, xml);
    hideStatus();

    if (result && result.method === 'native') {
      showStatus('✅ GPX guardado con éxito en Descargas');
      setTimeout(hideStatus, 3500);
    }
  } catch (err) {
    hideStatus();
    console.error('Error al descargar GPX:', err);
    alert('No se pudo guardar el archivo GPX: ' + err.message);
  }
});

// Event: Share GPX button
btnShareGpx.addEventListener('click', async () => {
  if (!currentTrailData || !currentCoordinates) {
    alert('Primero debes extraer una ruta.');
    return;
  }

  try {
    const options = {
      includeWaypoints: chkIncludeWpts.checked,
      includeElevation: chkIncludeEle.checked
    };

    const xml = buildGpxXml(currentTrailData, currentCoordinates, options);
    const safeFilename = `${(currentTrailData.name || 'ruta_wikiloc').replace(/[^a-zA-Z0-9_\-áéíóúÁÉÍÓÚñÑ ]/g, '')}.gpx`;

    showStatus('Preparando archivo para compartir...');
    await shareGpx(safeFilename, xml);
    hideStatus();
  } catch (err) {
    hideStatus();
    console.error('Error al compartir GPX:', err);
    alert('No se pudo compartir el archivo GPX: ' + err.message);
  }
});

// History UI Events
if (btnHeaderHistory) {
  btnHeaderHistory.addEventListener('click', openHistoryModal);
}
if (btnOpenAllHistory) {
  btnOpenAllHistory.addEventListener('click', openHistoryModal);
}
if (btnToggleRecentHistory && recentHistorySection) {
  btnToggleRecentHistory.addEventListener('click', () => {
    recentHistoryUserToggled = true;
    const isCollapsed = recentHistorySection.classList.toggle('collapsed');
    btnToggleRecentHistory.setAttribute('aria-expanded', String(!isCollapsed));
  });
}
if (btnCloseHistoryModal) {
  btnCloseHistoryModal.addEventListener('click', closeHistoryModal);
}
if (historyModal) {
  historyModal.addEventListener('click', (e) => {
    if (e.target === historyModal) closeHistoryModal();
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && historyModal && historyModal.classList.contains('open')) {
    closeHistoryModal();
  }
});
if (historySearchInput) {
  historySearchInput.addEventListener('input', (e) => {
    historySearchQuery = e.target.value || '';
    renderHistoryUI();
  });
}
if (historyFilterChips) {
  historyFilterChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.history-chip');
    if (!chip) return;
    historyFilterCategory = chip.dataset.filter || 'all';
    historyFilterChips.querySelectorAll('.history-chip').forEach((btn) => {
      btn.classList.toggle('active', btn === chip);
    });
    renderHistoryUI();
  });
}
if (btnClearAllHistory) {
  btnClearAllHistory.addEventListener('click', () => {
    if (confirm('¿Seguro que quieres borrar todo el historial de rutas?')) {
      clearRouteHistory();
      renderHistoryUI();
    }
  });
}

// Screen Orientation & Fullscreen Top Bar Events
const btnHeaderOrientation = document.getElementById('btnHeaderOrientation');
if (btnHeaderOrientation) {
  btnHeaderOrientation.addEventListener('click', toggleScreenOrientation);
}

const btnFullscreenAutoCenter = document.getElementById('btnFullscreenAutoCenter');
if (btnFullscreenAutoCenter) {
  btnFullscreenAutoCenter.addEventListener('click', () => {
    toggleAutoCenter();
  });
}

const btnFullscreenOrientation = document.getElementById('btnFullscreenOrientation');
if (btnFullscreenOrientation) {
  btnFullscreenOrientation.addEventListener('click', toggleScreenOrientation);
}

const btnExitFullscreenTop = document.getElementById('btnExitFullscreenTop');
if (btnExitFullscreenTop) {
  btnExitFullscreenTop.addEventListener('click', () => {
    if (isMapFullscreenActive()) toggleMapFullscreen();
  });
}

// Initialize UI controls on app start
initActivityProfileSelect();
initScreenOrientation();
renderHistoryUI();

/**
 * Handles incoming shared URLs from official Wikiloc app or Android system share sheet
 */
async function initSharedIntentListener() {
  // 1. Check URL parameters (useful for Web Share Target or browser testing)
  try {
    const params = new URLSearchParams(window.location.search);
    const sharedParam = params.get('url') || params.get('text');
    if (sharedParam) {
      console.log('Ruta recibida por parámetro URL:', sharedParam);
      await processRouteUrl(sharedParam, 'intent');
    } else if (params.get('sample') === 'true' || params.get('demo') === 'true') {
      console.log('Cargando ruta de muestra...');
      wikilocUrlInput.value = 'https://es.wikiloc.com/rutas-senderismo/janela-do-inferno-prc37-smi-sao-miguel-azores-238235570';
      await displayRoute(SAMPLE_ROUTE, { saveToHistory: false });
    }
  } catch (e) {}

  // 2. Native Capacitor WikilocExtractor Plugin
  if (Capacitor && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.WikilocExtractor) {
    const plugin = Capacitor.Plugins.WikilocExtractor;

    // A. Dynamic listener if app was already running when user shared from Wikiloc
    if (typeof plugin.addListener === 'function') {
      try {
        await plugin.addListener('sharedUrlReceived', async (data) => {
          if (data && data.url) {
            console.log('Intent recibido en caliente desde Wikiloc:', data.url);
            await processRouteUrl(data.url, 'intent');
          }
        });
      } catch (e) {
        console.warn('No se pudo registrar listener sharedUrlReceived:', e);
      }
    }

    // B. Check if app was cold-started by sharing from Wikiloc
    try {
      if (typeof plugin.getSharedUrl === 'function') {
        const res = await plugin.getSharedUrl();
        if (res && res.hasUrl && res.url) {
          console.log('Intent recibido al iniciar app desde Wikiloc:', res.url);
          await processRouteUrl(res.url, 'intent');
        }
      }
    } catch (e) {
      console.warn('Error al verificar getSharedUrl:', e);
    }
  }
}

initSharedIntentListener();

// Expose for testing & dev inspection
window.processRouteUrl = processRouteUrl;
window.displayRoute = displayRoute;
window.SAMPLE_ROUTE = SAMPLE_ROUTE;
