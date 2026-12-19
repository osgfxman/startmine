/**
 * @module App
 * @description Main application entry point. Initializes DB, handles primary UI rendering.
 * @namespace SM
 * @depends All other modules (must load last)
 * @provides window.renderAll, window.buildCols, window.saveAllBackups, window.openSnapshotModal
 * @safety NEVER create duplicate function declarations here that override window aliases.
 */
console.log('[APP.JS] ✅ Loaded at', new Date().toISOString());
// Firebase initialization and token logic moved to js/data/firebase.js

const ENGINES = [
  { k: 'bm', ic: '🔖', name: 'Bookmarks (local)', url: '' },
  { k: 'g', ic: '🔍', name: 'Google', url: 'https://www.google.com/search?q=' },
  { k: 'dd', ic: '🦆', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  { k: 'bi', ic: '🔷', name: 'Bing', url: 'https://bing.com/search?q=' },
  { k: 'br', ic: '🦁', name: 'Brave', url: 'https://search.brave.com/search?q=' },
  { k: 'yt', ic: '▶️', name: 'YouTube', url: 'https://youtube.com/results?search_query=' },
];
const SWATCHES = [
  '#ff0000',
  '#00ff00',
  '#0000ff',
  '#ffff00',
  '#ff00ff',
  '#00ffff',
  '#000000',
  '#ffffff',
  '#6c8fff',
  '#e8c97a',
  '#7ed4a4',
  '#ff8fa3',
  '#c4a0ff',
  '#ff9f6b',
  '#4dd0e1',
  '#f06292',
];
const TAB_COLORS = [
  '#ff0000',
  '#00ff00',
  '#0000ff',
  '#ffff00',
  '#ff00ff',
  '#00ffff',
  '#000000',
  '#ffffff',
  '#6c8fff',
  '#e8c97a',
  '#7ed4a4',
  '#ff8fa3',
  '#c4a0ff',
  '#ff9f6b',
  '#4dd0e1',
  '#f06292',
  '#90caf9',
  '#a5d6a7',
];
function isPagePayloadEqual(p1, p2) {
  if (!p1 || !p2) return false;
  const _arr = (v) => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
  const fields = [
    'widgets', 'miroCards', 'vGuides', 'hGuides', '_guidesMode', 'lockedGuides',
    'cellStates', 'mergedCells', 'customCells', 'cellGuides', '_layoutGuidesMode',
    'gridRows', 'gridCols', 'cellPages', 'slicerColSizes', 'slicerRowSizes'
  ];
  for (const f of fields) {
    let val1 = p1[f];
    let val2 = p2[f];
    if (f === 'widgets' || f === 'miroCards' || f === 'vGuides' || f === 'hGuides' || f === 'customCells' || f === 'mergedCells') {
      val1 = _arr(val1);
      val2 = _arr(val2);
    }
    const v1 = JSON.stringify(val1 || (f === 'cellStates' ? {} : (f === '_guidesMode' || f === '_layoutGuidesMode' ? false : [])));
    const v2 = JSON.stringify(val2 || (f === 'cellStates' ? {} : (f === '_guidesMode' || f === '_layoutGuidesMode' ? false : [])));
    if (v1 !== v2) return false;
  }
  return true;
}
window.isPagePayloadEqual = isPagePayloadEqual;
const DEF_COLOR = { r: 255, g: 255, b: 255, a: 0.94 };
const WIDGET_COLOR_SWATCHES = [
  '#121420', '#0f172a', '#1e293b', '#334155',
  '#ffffff', '#f8fafc', '#f1f5f9', '#e2e8f0',
  '#1e3a8a', '#2563eb', '#0284c7', '#064e3b',
  '#059669', '#0d9488', '#4c0519', '#dc2626',
  '#ea580c', '#78350f', '#ca8a04', '#2e1065',
  '#7c3aed', '#9333ea', '#18181b', '#000000',
];
function buildWidgetColSwatches() {
  const container = document.getElementById('col-swatches');
  if (!container) return;
  container.innerHTML = '';
  WIDGET_COLOR_SWATCHES.forEach((hex) => {
    const s = document.createElement('div');
    s.className = 'col-sw';
    s.dataset.hex = hex;
    s.style.background = hex;
    s.title = hex;
    s.onclick = () => {
      const norm = typeof normalizeColor === 'function' ? normalizeColor(hex) : { r: 255, g: 255, b: 255, a: 1 };
      const curAlpha = clamp(+document.getElementById('as').value || 94, 0, 100);
      setSl(norm.r, norm.g, norm.b, curAlpha);
    };
    container.appendChild(s);
  });
}
window.buildWidgetColSwatches = buildWidgetColSwatches;
const BG_SOLID_SWATCHES = [
  '#ffffff',
  '#f5f5f5',
  '#e0e0e0',
  '#ff0000',
  '#00ff00',
  '#0000ff',
  '#ffff00',
  '#ff00ff',
  '#00ffff',
  '#000000',
  '#0d0f18',
  '#0f172a',
  '#1a0a2e',
  '#0a1f2e',
  '#1a1200',
  '#0d1a10',
  '#1e1b2e',
  '#2d1b2e',
  '#0a0a0a',
  '#1a1a2e',
  '#16213e',
  '#0f3460',
  '#1a2a1a',
  '#2a1a1a',
  '#1a2a2a',
  '#2a2a1a',
];

const BG_GRADIENTS = [
  'linear-gradient(135deg,#0d0f18 0%,#1a1040 100%)',
  'linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)',
  'linear-gradient(135deg,#1a0a2e 0%,#0d0f18 50%,#0a1f2e 100%)',
  'linear-gradient(180deg,#0d0f18 0%,#1a2a1a 100%)',
  'linear-gradient(135deg,#0d0f18 0%,#2a1a1a 100%)',
  'radial-gradient(ellipse at top,#1a1040 0%,#0d0f18 70%)',
  'radial-gradient(ellipse at bottom,#0a1f2e 0%,#0d0f18 70%)',
  'linear-gradient(135deg,#0a0a0a 0%,#1a1a2e 100%)',
  'linear-gradient(160deg,#0d0f18 0%,#16213e 50%,#0f3460 100%)',
];

window.DEF = {
  settings: { engine: 'bm', accent: '#6c8fff' },
  cur: 'p0',
  curEnv: 'e0',
  curGroup: 'g0',
  environments: [{ id: 'e0', name: 'Main Env' }],
  groups: [{ id: 'g0', name: 'Main Group', envId: 'e0' }],
  inbox: [],
  pages: [
    {
      id: 'p0',
      groupId: 'g0',
      name: 'Home',
      pageType: 'miro',
      miroCards: [],
      zoom: 100,
      panX: 0,
      panY: 0,
      bg: '',
      bgType: 'none',
      widgets: [],
    },
  ],
};

window.D = JSON.parse(JSON.stringify(window.DEF));
window.pColIdx = null;
window.pWidId = null;
window.renWid = null;
window.colWid = null;
window.dispWid = null;
let dragWid = null,
  pvTimer = null,
  _skipColor = false,
  tcPid = null;
window._bgTempType = 'solid';
window._bgTempValue = '';
window.isFirstLoad = true;
window._svTimer = null;
window._lastSyncedPageData = null;
window._lastSyncedPagesMetaStr = null;
window._lastSyncedMetaStr = null;
window._pendingDeletePageIds = [];

/* ─── Offline Mode Stubs ─── */
var setOfflineMode = window.SM?.data?.setOfflineMode || window.setOfflineMode;
var updateOfflineUI = window.SM?.data?.updateOfflineUI || window.updateOfflineUI;
var markDirtyOffline = window.SM?.data?.markDirtyOffline || window.markDirtyOffline;
var toggleOfflineMode = window.SM?.data?.toggleOfflineMode || window.toggleOfflineMode;
var detachAllListeners = window.SM?.data?.detachAllListeners || window.detachAllListeners;

var syncNow = window.SM?.data?.syncNow || window.syncNow;

/* ─── LocalStorage + IndexedDB Cache (Delegated to canonical SM.data / offline.js) ─── */
const LS_META = 'sm_meta';
const LS_PAGES_META = 'sm_pages_meta';
const LS_CUR_PAGE = 'sm_cur_page';
window._memoryPageCache = window._memoryPageCache || new Map();
const _memoryPageCache = window._memoryPageCache;

var lsPageKey = window.SM?.data?.lsPageKey || window.lsPageKey;
var cacheMeta = window.SM?.data?.cacheMeta || window.cacheMeta;
var cachePagesMeta = window.SM?.data?.cachePagesMeta || window.cachePagesMeta;
var getCachedMeta = window.SM?.data?.getCachedMeta || window.getCachedMeta;
var getCachedPagesMeta = window.SM?.data?.getCachedPagesMeta || window.getCachedPagesMeta;
var openIDB = window.SM?.data?.openIDB || window.openIDB;
var idbSet = window.SM?.data?.idbSet || window.idbSet;
var idbGet = window.SM?.data?.idbGet || window.idbGet;
var cachePageDataSafe = window.SM?.data?.cachePageDataSafe || window.cachePageDataSafe;
var cachePageData = window.SM?.data?.cachePageData || window.cachePageData;
var getCachedPageDataAsync = window.SM?.data?.getCachedPageDataAsync || window.getCachedPageDataAsync;
var getCachedPageDataSync = window.SM?.data?.getCachedPageDataSync || window.getCachedPageDataSync;
var getCachedPageData = window.SM?.data?.getCachedPageData || window.getCachedPageData;
var getLsUsage = window.SM?.data?.getLsUsage || window.getLsUsage;
var getLsCapacity = window.SM?.data?.getLsCapacity || window.getLsCapacity;
var pruneLocalStorageCache = window.SM?.data?.pruneLocalStorageCache || window.pruneLocalStorageCache;
var prewarmPageCache = window.SM?.data?.prewarmPageCache || window.prewarmPageCache;

// ═══════════════════════════════════════════════════════════════
// ██  LAYER 6: beforeunload — verify ALL data is cached before tab closes  ██
// ═══════════════════════════════════════════════════════════════
window.addEventListener('beforeunload', () => {
  // Emergency: cache EVERY page that has data in memory
  if (typeof D !== 'undefined' && D.pages) {
    D.pages.forEach(p => {
      const wc = (p.widgets || []).length;
      const mc = (p.miroCards || []).length;
      const hc = (p.vGuides || []).length + (p.hGuides || []).length + (p.customCells || []).length;
      if (wc > 0 || mc > 0 || hc > 0 || p._guidesMode || p.pageType === 'slicer') {
        const payload = {
          widgets: p.widgets || [],
          miroCards: p.miroCards || [],
          vGuides: p.vGuides || [],
          hGuides: p.hGuides || [],
          _guidesMode: p._guidesMode || false,
          lockedGuides: p.lockedGuides || [],
          cellStates: p.cellStates || {},
          mergedCells: p.mergedCells || [],
          customCells: p.customCells || [],
          ts: p.ts || Date.now(),
          gridRows: p.gridRows || null,
          gridCols: p.gridCols || null,
          cellPages: p.cellPages || null,
          slicerColSizes: p.slicerColSizes || null,
          slicerRowSizes: p.slicerRowSizes || null
        };
        try {
          localStorage.setItem(lsPageKey(p.id), JSON.stringify(payload));
        } catch(e) { /* localStorage full, IDB already has it */ }
        // IndexedDB async — browser WILL finish this even after tab close
        idbSet('page_' + p.id, payload);
      }
    });
  }
});

// ═══════════════════════════════════════════════════════════════
// ██  LAYER 7: Auto-Snapshot — full backup to IndexedDB every 15 min  ██
// ═══════════════════════════════════════════════════════════════
let _lastSnapshotTime = 0;
async function autoSnapshot() {
  if (!USER_ID || typeof D === 'undefined') return;
  const now = Date.now();
  if (now - _lastSnapshotTime < 15 * 60 * 1000) return; // Skip if < 15 min
  _lastSnapshotTime = now;

  try {
    const fullData = typeof buildFullExportDataAsync === 'function' ? await buildFullExportDataAsync() : null;
    if (!fullData || !Array.isArray(fullData.pages) || fullData.pages.length === 0) return;

    let totalItems = 0;
    fullData.pages.forEach(p => {
      totalItems += (p.widgets || []).length + (p.miroCards || []).length + (p.customCells || []).length;
    });
    if (totalItems === 0 && (fullData.inbox || []).length === 0) return;

    const snapshot = {
      timestamp: now,
      ts: now,
      itemCount: totalItems,
      pageCount: fullData.pages.length,
      userId: USER_ID,
      meta: { settings: fullData.settings, curEnv: fullData.curEnv, curGroup: fullData.curGroup, environments: fullData.environments, groups: fullData.groups, inbox: fullData.inbox },
      pagesMeta: fullData.pages.map(p => ({
        id: p.id, name: p.name, groupId: p.groupId, pageType: p.pageType,
        zoom: p.zoom !== undefined ? p.zoom : 100, panX: p.panX || 0, panY: p.panY || 0,
        bg: p.bg || '', bgType: p.bgType || 'none', tabColor: p.tabColor || '',
        cols: p.cols !== undefined ? p.cols : 3,
        itemCount: (p.widgets || []).length + (p.miroCards || []).length
      })),
      activePage: fullData.cur,
      pages: {}
    };

    fullData.pages.forEach(p => {
      snapshot.pages[p.id] = {
        widgets: p.widgets || [],
        miroCards: p.miroCards || [],
        vGuides: p.vGuides || [],
        hGuides: p.hGuides || [],
        _guidesMode: p._guidesMode || false,
        lockedGuides: p.lockedGuides || [],
        cellStates: p.cellStates || {},
        mergedCells: p.mergedCells || [],
        customCells: p.customCells || [],
        cellGuides: p.cellGuides || {},
        _layoutGuidesMode: p._layoutGuidesMode || false,
        gridRows: p.gridRows || null,
        gridCols: p.gridCols || null,
        cellPages: p.cellPages || null,
        slicerColSizes: p.slicerColSizes || null,
        slicerRowSizes: p.slicerRowSizes || null,
        cols: p.cols !== undefined ? p.cols : 3,
        ts: p.ts || now
      };
    });

    // Keep timestamped snapshots and latest snapshot in local IndexedDB
    idbSet('snapshot_latest', snapshot);
    idbSet('snapshot_' + now, snapshot).then(() => {
      console.log(`[AUTO-SNAPSHOT ✅] Full backup saved to IndexedDB (${Object.keys(snapshot.pages).length} pages, ${totalItems} items, ${new Date(now).toLocaleTimeString()})`);
    });
    // Only push automated snapshot to Firebase once every 2 hours to avoid pruning user's manual snapshots
    if (typeof saveSnapshot === 'function' && (now - (_lastSnapshotTs || 0) > 2 * 60 * 60 * 1000)) {
      saveSnapshot(true).catch(() => {});
    }
  } catch (e) {
    console.warn('[AUTO-SNAPSHOT WARNING]', e);
  }
}
// Run every 5 minutes (snapshot logic internally checks 15-min cooldown)
setInterval(autoSnapshot, 5 * 60 * 1000);

// ═══════════════════════════════════════════════════════════════
// ██  LAYER 8: Page Version Tracking — never go backwards  ██
// ═══════════════════════════════════════════════════════════════
function getPageItemsCount(widgets, miroCards) {
  let count = 0;
  (widgets || []).forEach(w => {
    if (w && Array.isArray(w.items)) count += w.items.length;
    else if (w) count++;
  });
  count += (miroCards || []).length;
  return count;
}

const _pageVersions = {}; // { pageId: { count, timestamp } }
function trackPageVersion(pageId, widgets, miroCards) {
  const count = getPageItemsCount(widgets, miroCards);
  _pageVersions[pageId] = { count, ts: Date.now() };
}
function isVersionRegression(pageId, newWidgets, newMiroCards) {
  const pg = typeof D !== 'undefined' && D.pages ? D.pages.find(p => p && p.id === pageId) : null;
  if (pg && pg._bypassVersionGuard) {
    console.log(`[VERSION GUARD] Bypassing regression guard for page "${pg.name}" (${pageId}) due to user action.`);
    delete pg._bypassVersionGuard;
    return false;
  }
  let prev = _pageVersions[pageId];
  if (!prev) {
    const cached = typeof getCachedPageData === 'function' ? getCachedPageData(pageId) : null;
    if (cached) {
      const cachedCount = getPageItemsCount(cached.widgets, cached.miroCards);
      if (cachedCount > 0) {
        prev = { count: cachedCount, ts: cached.ts || 0 };
      }
    }
  }
  if (!prev) return false;

  const newCount = getPageItemsCount(newWidgets, newMiroCards);
  // Regression = new count is 0 while previous was > 0
  if (newCount === 0 && prev.count > 0) {
    console.error(`[VERSION GUARD ⛔] Page ${pageId}: count went from ${prev.count} → ${newCount} — REGRESSION BLOCKED!`);
    return true;
  }
  // Drop of >30% of items
  if (newCount < prev.count * 0.7 && prev.count > 3) {
    console.error(`[VERSION GUARD ⚠️] Page ${pageId}: drop from ${prev.count} → ${newCount} items — REGRESSION BLOCKED!`);
    return true;
  }
  return false;
}

// ═══════════════════════════════════════════════════════════════
// ██  LAYER 9: Periodic Integrity Check  ██
// ═══════════════════════════════════════════════════════════════
function runIntegrityCheck() {
  if (!USER_ID || typeof D === 'undefined') return;
  const pg = typeof cp === 'function' ? cp() : null;
  if (!pg) return;
  const localW = (pg.widgets || []).length;
  const localC = (pg.miroCards || []).length;
  // Check if cache agrees with memory
  const cached = getCachedPageData(pg.id);
  if (cached) {
    const cacheW = (cached.widgets || []).length;
    const cacheC = (cached.miroCards || []).length;
    if (localW > 0 && cacheW === 0) {
      console.warn(`[INTEGRITY ⚠️] "${pg.name}": Memory has ${localW}w but cache has 0w!`);
      cachePageData(pg.id, {
        widgets: pg.widgets,
        miroCards: pg.miroCards,
        vGuides: pg.vGuides || [],
        hGuides: pg.hGuides || [],
        _guidesMode: pg._guidesMode || false,
        lockedGuides: pg.lockedGuides || [],
        cellStates: pg.cellStates || {},
        mergedCells: pg.mergedCells || [],
        customCells: pg.customCells || [],
        gridRows: pg.gridRows || null,
        gridCols: pg.gridCols || null,
        cellPages: pg.cellPages || null,
        slicerColSizes: pg.slicerColSizes || null,
        slicerRowSizes: pg.slicerRowSizes || null,
        cellGuides: pg.cellGuides || {},
        _layoutGuidesMode: pg._layoutGuidesMode || false,
        ts: pg.ts || Date.now()
      });
    }
    if (localC > 0 && cacheC === 0) {
      console.warn(`[INTEGRITY ⚠️] "${pg.name}": Memory has ${localC}c but cache has 0c!`);
      cachePageData(pg.id, {
        widgets: pg.widgets,
        miroCards: pg.miroCards,
        vGuides: pg.vGuides || [],
        hGuides: pg.hGuides || [],
        _guidesMode: pg._guidesMode || false,
        lockedGuides: pg.lockedGuides || [],
        cellStates: pg.cellStates || {},
        mergedCells: pg.mergedCells || [],
        customCells: pg.customCells || [],
        gridRows: pg.gridRows || null,
        gridCols: pg.gridCols || null,
        cellPages: pg.cellPages || null,
        slicerColSizes: pg.slicerColSizes || null,
        slicerRowSizes: pg.slicerRowSizes || null,
        cellGuides: pg.cellGuides || {},
        _layoutGuidesMode: pg._layoutGuidesMode || false,
        ts: pg.ts || Date.now()
      });
    }
  }
  // Track version
  trackPageVersion(pg.id, pg.widgets, pg.miroCards);
  // Storage capacity check
  const cap = getLsCapacity();
  if (cap.pct > 85) {
    if (typeof pruneLocalStorageCache === 'function') pruneLocalStorageCache(true);
    const refreshedCap = getLsCapacity();
    if (refreshedCap.pct > 95 && typeof showToast === 'function') {
      showToast('⚠️ Browser storage 95%+ full — consider clearing old data', 6000);
    }
  }
}
// Run every 2 minutes
setInterval(runIntegrityCheck, 2 * 60 * 1000);

document.getElementById('login-btn').onclick = () => {
    localStorage.setItem('sm_remember_me', 'true');
    localStorage.removeItem('sm_explicit_logout');
    sessionStorage.removeItem('sm_auth_redirected');
    try {
      provider.setCustomParameters({ login_hint: localStorage.getItem('sm_saved_email') || 'osgfxman@gmail.com' });
    } catch (e) {}
    auth.signInWithPopup(provider).then((result) => {
      if (result && result.user) {
        try {
          localStorage.setItem('sm_saved_uid', result.user.uid);
          localStorage.setItem('sm_saved_email', result.user.email || 'osgfxman@gmail.com');
        } catch (e) {}
      }
      var cred = result.credential || (firebase.auth.GoogleAuthProvider.credentialFromResult && firebase.auth.GoogleAuthProvider.credentialFromResult(result));
      if (cred && cred.accessToken) {
        cacheGoogleToken(cred.accessToken);
      }
    }).catch((e) => {
      console.warn('[AUTH] Popup failed, trying redirect:', e.code, e.message);
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request' || e.code === 'auth/internal-error') {
        auth.signInWithRedirect(provider);
      } else {
        alert(e.message);
      }
    });
  };

  // Handle redirect result (for Edge and browsers that block popups)
  auth.getRedirectResult().then(function(result) {
    if (result && result.user) {
      localStorage.setItem('sm_remember_me', 'true');
      localStorage.removeItem('sm_explicit_logout');
      try {
        localStorage.setItem('sm_saved_uid', result.user.uid);
        localStorage.setItem('sm_saved_email', result.user.email || 'osgfxman@gmail.com');
      } catch (e) {}
      var cred = result.credential || (firebase.auth.GoogleAuthProvider.credentialFromResult && firebase.auth.GoogleAuthProvider.credentialFromResult(result));
      if (cred && cred.accessToken) {
        cacheGoogleToken(cred.accessToken);
      }
      sessionStorage.removeItem('sm_auth_redirected');
    }
  }).catch(function(e) {
    console.warn('[AUTH] Redirect result error:', e.code, e.message);
  });
document.getElementById('logout-btn').onclick = () => {
  localStorage.removeItem('sm_remember_me');
  localStorage.removeItem('sm_saved_uid');
  localStorage.setItem('sm_explicit_logout', 'true');
  sessionStorage.removeItem('sm_auth_redirected');
  auth.signOut();
};

let _dbInitializedForUid = null;
let _dbInitializedWithAuthForUid = null;
function _activateUserWorkspace(uid, email, hasRealAuth = false) {
  if (!uid) return;
  USER_ID = uid;
  DB_REF = 'users/' + USER_ID + '/startmine_data';
  const emailEl = document.getElementById('user-email');
  if (emailEl) emailEl.textContent = '👤 ' + (email || 'osgfxman@gmail.com');
  const loginScr = document.getElementById('login-screen');
  if (loginScr) loginScr.style.display = 'none';
  const rootEl = document.getElementById('root');
  if (rootEl) rootEl.style.display = 'flex';
  if (!_googleAccessToken) {
    restoreGoogleToken();
  }
  if (hasRealAuth && (!_googleAccessToken || isGoogleTokenExpired()) && typeof window.syncGoogleTokenFromCloud === 'function') {
    window.syncGoogleTokenFromCloud().catch(() => {});
  }
  if (hasRealAuth) {
    if (_dbInitializedWithAuthForUid !== uid) {
      _dbInitializedWithAuthForUid = uid;
      _dbInitializedForUid = uid;
      window._cloudHealRanForUid = null;
      if (SM.core.runHealthCheck) SM.core.runHealthCheck();
      initDB();
    }
  } else if (_dbInitializedForUid !== uid) {
    _dbInitializedForUid = uid;
    if (SM.core.runHealthCheck) SM.core.runHealthCheck();
    initDB();
  }
}

// Instant Remember-Me Boot: if owner already signed in before and has local cache, render cache immediately while Auth initializes
(function instantRememberMeBoot() {
  try {
    if (localStorage.getItem('sm_explicit_logout') === 'true') return;
    const savedUid = localStorage.getItem('sm_saved_uid');
    const savedEmail = localStorage.getItem('sm_saved_email') || 'osgfxman@gmail.com';
    const hasCachedWorkspace = Boolean(typeof getCachedPagesMeta === 'function' && getCachedPagesMeta());
    if (savedUid && hasCachedWorkspace) {
      localStorage.setItem('sm_remember_me', 'true');
      setTimeout(() => {
        if (!USER_ID) {
          console.log('[AUTH] Instant Remember-Me cache boot for saved owner:', savedEmail);
          _activateUserWorkspace(savedUid, savedEmail, false);
        }
      }, 0);
    }
  } catch (e) {}
})();

auth.onAuthStateChanged((user) => {
  if (user) {
    try {
      localStorage.setItem('sm_saved_uid', user.uid);
      localStorage.setItem('sm_saved_email', user.email || 'osgfxman@gmail.com');
      localStorage.setItem('sm_remember_me', 'true');
      localStorage.removeItem('sm_explicit_logout');
    } catch (e) {}
    _activateUserWorkspace(user.uid, user.email, true);
  } else {
    // Remember User: if owner is saved and has local cached pages, keep workspace active!
    const savedUid = localStorage.getItem('sm_saved_uid');
    const savedEmail = localStorage.getItem('sm_saved_email') || 'osgfxman@gmail.com';
    const hasCachedWorkspace = Boolean(typeof getCachedPagesMeta === 'function' && getCachedPagesMeta());
    if (savedUid && hasCachedWorkspace && localStorage.getItem('sm_explicit_logout') !== 'true') {
      console.log('[AUTH] Keeping remembered owner session active from cache:', savedEmail);
      _activateUserWorkspace(savedUid, savedEmail, false);
      return;
    }
    USER_ID = null;
    DB_REF = null;
    _dbInitializedForUid = null;
    _dbInitializedWithAuthForUid = null;
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('root').style.display = 'none';
    const spinner = document.getElementById('splash-spinner');
    if (spinner) spinner.style.display = 'none';
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) loginBtn.style.display = 'flex';
    db.ref().off();
  }
});

function setSyncStatus(state, msg) {
  const dot = document.getElementById('sync-dot');
  const msgEl = document.getElementById('sync-msg');
  dot.className = state;
  msgEl.textContent = msg;
}

function sanitizeData(d) {
  if (!d) return d;
  // Smart snapshot: strip empty arrays and sort keys to prevent key ordering changes from triggering updates
  function _snapForCompare(obj) {
    function sortAndFilter(val) {
      if (val === null || typeof val !== 'object') {
        return val;
      }
      if (Array.isArray(val)) {
        if (val.length === 0) return undefined;
        return val.map(sortAndFilter);
      }
      const keys = Object.keys(val).sort();
      const res = {};
      let hasKeys = false;
      for (const k of keys) {
        const v = sortAndFilter(val[k]);
        if (v !== undefined) {
          res[k] = v;
          hasKeys = true;
        }
      }
      return hasKeys ? res : undefined;
    }
    return JSON.stringify(sortAndFilter(obj));
  }
  const beforeStr = _snapForCompare(d);

  if (!d.settings) d.settings = { engine: 'bm', accent: '#6c8fff' };
  if (!d.settings.defaultPageType) d.settings.defaultPageType = 'miro';

  if (!d.environments || !Array.isArray(d.environments) || d.environments.length === 0) {
    d.environments = [{ id: 'e0', name: 'Main Env' }];
  }
  if (!d.environments.some(e => e.id === 'env_time')) {
    d.environments.push({ id: 'env_time', name: 'Time', tabColor: '#ff8fa3' });
  }
  if (!d.curEnv) d.curEnv = d.environments[0].id;

  if (!d.groups || !Array.isArray(d.groups) || d.groups.length === 0) {
    d.groups = [{ id: 'g0', name: 'Main Group', envId: d.environments[0].id }];
  }
  if (!d.groups.some(g => g.id === 'group_time')) {
    d.groups.push({ id: 'group_time', name: 'Current', envId: 'env_time' });
  } else {
    const gt = d.groups.find(g => g.id === 'group_time');
    gt.envId = 'env_time';
    if (!gt.name || gt.name === 'TIme Group') gt.name = 'Current';
  }
  // Backwards compatibility: ensure all groups have an envId
  d.groups.forEach(g => {
    if (!g.envId) g.envId = d.environments[0].id;
  });

  if (!d.curGroup) d.curGroup = d.groups[0].id;
  if (!d.pages) d.pages = JSON.parse(JSON.stringify(DEF.pages));
  
  const timePageDefaults = [
    { id: 'time_today', name: 'Today' },
    { id: 'time_gantt', name: 'Gantt Chart' },
    { id: 'time_stats', name: 'Statistics' },
    { id: 'time_fruit', name: 'Fruit Tracker' },
    { id: 'time_zooper', name: 'Zooper' },
    { id: 'time_life', name: 'Life' }
  ];
  timePageDefaults.forEach(tp => {
    let existing = d.pages.find(p => p.id === tp.id);
    if (!existing) {
      existing = {
        id: tp.id,
        groupId: 'group_time',
        name: tp.name,
        pageType: 'web',
        zoom: 100,
        panX: 0,
        panY: 0
      };
      d.pages.push(existing);
    } else {
      // Only fix groupId and pageType; preserve user-set name, zoom, pan, tabColor
      existing.groupId = 'group_time';
      if (!existing.pageType || existing.pageType === 'miro' || existing.pageType === 'bookmarks') {
        existing.pageType = 'web';
      }
      // Migrate old lowercase names to Title Case (one-time)
      if (!existing.name || existing.name === tp.name.toLowerCase()) {
        existing.name = tp.name;
      }
    }
  });

  d.pages.forEach((p) => {
    if (!p.groupId) p.groupId = d.groups[0].id;
    if (!p.name) p.name = 'Untitled Page';
    if (!p.pageType) p.pageType = 'miro';
    if (p.zoom === undefined) p.zoom = 100;
    if (p.panX === undefined) p.panX = 0;
    if (p.panY === undefined) p.panY = 0;
    if (p.bg === undefined) p.bg = '';
    if (p.bgType === undefined) p.bgType = 'none';
    if (p.tabColor === undefined) p.tabColor = '';
    if (!p.widgets) p.widgets = [];
    p.widgets.forEach((w) => {
      if (w.type !== 'note' && !w.items) w.items = [];
      if (!w.color) {
        w.color = { ...DEF_COLOR };
      } else if (typeof normalizeColor === 'function') {
        w.color = normalizeColor(w.color);
      }
    });
    (p.miroCards || []).forEach((c) => {
      if (c && c.type === 'bwidget') {
        if (!c.color) c.color = { ...DEF_COLOR };
        else if (typeof normalizeColor === 'function') c.color = normalizeColor(c.color);
      }
    });
    if (p.pageType === 'miro') {
      if (!p.miroCards) p.miroCards = [];
    }
  });
  if (!d.cur) d.cur = d.pages[0]?.id || 'p0';
  if (!d.inbox) d.inbox = [];

  const afterStr = _snapForCompare(d);
  if (beforeStr !== afterStr) {
    console.warn('[SANITIZE] Data modified. Before:', beforeStr.length, 'After:', afterStr.length);
    d.__modified = true;
  }
  return d;
}
window.sanitizeData = sanitizeData;

function initDB() {
  if (window.__miroBuildersOk) window.__miroBuildersOk();
  isFirstLoad = true;

  // If in offline mode, just load from cache and render
  if (_offlineMode) {
    const cachedMeta = getCachedMeta();
    const cachedPagesMeta = getCachedPagesMeta();
    if (cachedMeta && cachedPagesMeta) {
      D.settings = cachedMeta.settings || D.settings;
      D.curEnv = cachedMeta.curEnv || D.curEnv;
      D.curGroup = cachedMeta.curGroup || D.curGroup;
      D.environments = cachedMeta.environments || D.environments;
      D.groups = cachedMeta.groups || D.groups;
      D.inbox = cachedMeta.inbox || D.inbox;
      D.pages = cachedPagesMeta;
      // Restore last page from localStorage
      const dg = D.settings.defaultGroup || '__last__';
      const dp = D.settings.defaultPage || '__last__';
      if (dg !== '__last__' && D.groups.some((g) => g.id === dg)) D.curGroup = dg;
      if (dp !== '__last__' && D.pages.some((p) => p.id === dp)) D.cur = dp;
      else {
        try {
          const lastPid = localStorage.getItem(LS_CUR_PAGE);
          if (lastPid && D.pages.some(p => p.id === lastPid)) D.cur = lastPid;
        } catch(e) {}
      }
      if (!D.cur && D.pages.length > 0) D.cur = D.pages[0].id;
      // Ensure curGroup and curEnv match the restored page
      const restoredPage = D.pages.find(p => p.id === D.cur);
      if (restoredPage && restoredPage.groupId) {
        D.curGroup = restoredPage.groupId;
        const restoredGrp = D.groups.find(g => g.id === restoredPage.groupId);
        if (restoredGrp && restoredGrp.envId) {
          D.curEnv = restoredGrp.envId;
        }
      }
      sanitizeData(D);
      if (D.__modified) {
        delete D.__modified;
        sv(true, true);
      }
      const cachedPage = getCachedPageData(D.cur);
      const pg = cp();
      if (pg && cachedPage) {
        pg.widgets = cachedPage.widgets || [];
        pg.miroCards = cachedPage.miroCards || [];
        pg.vGuides = cachedPage.vGuides || [];
        pg.hGuides = cachedPage.hGuides || [];
        pg._guidesMode = cachedPage._guidesMode || false;
        pg.lockedGuides = cachedPage.lockedGuides || [];
        pg.cellStates = cachedPage.cellStates || {};
        pg.mergedCells = cachedPage.mergedCells || [];
        pg.customCells = cachedPage.customCells || [];
        pg.gridRows = cachedPage.gridRows || null;
        pg.gridCols = cachedPage.gridCols || null;
        pg.cellPages = cachedPage.cellPages || null;
        pg.slicerColSizes = cachedPage.slicerColSizes || null;
        pg.slicerRowSizes = cachedPage.slicerRowSizes || null;
      }
      isFirstLoad = false;
      renderMeta();
      buildCols();
      updateOfflineUI();
      if (typeof window.prewarmPageCache === 'function') {
        window.prewarmPageCache();
      }
    }
    return;
  }

  // Fast-path: ALWAYS setup sharded listeners immediately! (Loads local cache instantly without waiting for network)
  setupShardedListeners();

  // Background check for legacy monolithic data migration (non-blocking)
  const migrationKey = 'sm_sharded_migrated_' + USER_ID;
  if (!localStorage.getItem(migrationKey)) {
    db.ref(DB_REF).once('value').then((snap) => {
      const rawData = snap.val();
      if (rawData && rawData.pages && Array.isArray(rawData.pages)) {
        console.log('[MIGRATION] Monolithic legacy layout found. Migrating to sharded layout...');
        const meta = {
          settings: rawData.settings || { engine: 'bm', accent: '#6c8fff' },
          curEnv: rawData.curEnv || 'e0',
          curGroup: rawData.curGroup || (rawData.groups && rawData.groups[0] ? rawData.groups[0].id : 'g0'),
          environments: rawData.environments || [{ id: 'e0', name: 'Main Env' }],
          groups: rawData.groups || [{ id: 'g0', name: 'Main Group', envId: 'e0' }],
          inbox: rawData.inbox || []
        };

        // Legacy group mapping
        meta.groups.forEach(g => {
          if (!g.envId) g.envId = meta.environments[0].id;
        });

        const pagesMeta = [];
        const updates = {};

        rawData.pages.forEach(p => {
          pagesMeta.push({
            id: p.id,
            groupId: p.groupId || meta.curGroup,
            name: p.name || 'Page',
            pageType: p.pageType || 'miro',
            zoom: p.zoom || 100,
            panX: p.panX || 0,
            panY: p.panY || 0,
            bg: p.bg || '',
            bgType: p.bgType || 'none',
            tabColor: p.tabColor || ''
          });

          updates[`users/${USER_ID}/startmine_pages/${p.id}`] = {
            widgets: p.widgets || [],
            miroCards: p.miroCards || []
          };
        });

        updates[`users/${USER_ID}/startmine_meta`] = meta;
        updates[`users/${USER_ID}/startmine_pages_meta`] = pagesMeta;

        // Clear the old monolith
        updates[DB_REF] = null;

        return db.ref().update(updates).then(() => {
          console.log('[MIGRATION] Legacy data migration complete!');
          localStorage.setItem(migrationKey, 'true');
        });
      } else {
        localStorage.setItem(migrationKey, 'true');
      }
    }).catch((err) => {
      console.warn('[MIGRATION] Monolithic layout check ignored:', err.message);
    });
  }
}

let _activePageListener = null;

function setupShardedListeners() {
  return window.SM.data.setupShardedListeners();
}

function renderMeta() {
  buildEnvs();
  buildGroups();
  buildTabs();
  applyBG();
  applyContrast();
  buildEP();
  buildAcPop();
  buildBgSwatches();
  buildInbox();
  document.documentElement.style.setProperty('--ac', D.settings.accent || '#6c8fff');
  document.getElementById('ac-dot').style.background = D.settings.accent || '#6c8fff';

  if (typeof updatePageTypeToggleUI === 'function') {
    updatePageTypeToggleUI(D.curEnv);
  } else {
    const cb = document.getElementById('page-type-toggle-cb');
    const lbl = document.getElementById('page-type-label');
    if (cb && lbl) {
      const isStartMe = (D.settings.defaultPageType === 'web' || D.settings.defaultPageType === 'startme');
      cb.checked = isStartMe;
      lbl.textContent = isStartMe ? 'StartMe' : 'Miro';
    }
  }
}

// Switch the active synchronized payload
function switchActivePage(pageId) {
  // Flush any pending debounced save on the previous active page BEFORE switching D.cur
  if (typeof _svTimer !== 'undefined' && _svTimer) {
    clearTimeout(_svTimer);
    _svTimer = null;
    if (typeof sv === 'function') sv(false, true);
  }
  window._lastSyncedPageData = null;

  // Clear any existing subpage listeners
  if (window._activeSubPageListeners) {
    window._activeSubPageListeners.forEach(item => {
      try {
        db.ref(item.path).off('value', item.callback);
      } catch(e) { console.warn('[SYNC SUB DETACH]', e); }
    });
  }
  window._activeSubPageListeners = [];

  // ─── Safe Eviction: ONLY clear memory after verified cache write ───
  const prevPg = cp();
  if (prevPg && prevPg.id !== pageId) {
    // Save all subpages of the Slicer page to local cache
    if (prevPg.pageType === 'slicer' && prevPg.cellPages) {
      Object.values(prevPg.cellPages).forEach(subPid => {
        const subPg = D.pages.find(p => p && p.id === subPid);
        if (subPg) {
          cachePageDataSafe(subPid, {
            widgets: subPg.widgets || [],
            miroCards: subPg.miroCards || [],
            vGuides: subPg.vGuides || [],
            hGuides: subPg.hGuides || [],
            _guidesMode: subPg._guidesMode || false,
            lockedGuides: subPg.lockedGuides || [],
            cellStates: subPg.cellStates || {},
            mergedCells: subPg.mergedCells || [],
            customCells: subPg.customCells || [],
            cellGuides: subPg.cellGuides || {},
            _layoutGuidesMode: subPg._layoutGuidesMode || false,
            gridRows: subPg.gridRows || null,
            gridCols: subPg.gridCols || null,
            cellPages: subPg.cellPages || null,
            slicerColSizes: subPg.slicerColSizes || null,
            slicerRowSizes: subPg.slicerRowSizes || null,
            ts: subPg.ts || Date.now()
          });
        }
      });
    }

    const prevItemCount = (prevPg.widgets || []).length + (prevPg.miroCards || []).length;
    if (prevItemCount > 0 || prevPg.pageType === 'slicer') {
      // Always persist to IndexedDB + localStorage safely
      cachePageDataSafe(prevPg.id, {
        widgets: prevPg.widgets || [],
        miroCards: prevPg.miroCards || [],
        vGuides: prevPg.vGuides || [],
        hGuides: prevPg.hGuides || [],
        _guidesMode: prevPg._guidesMode || false,
        lockedGuides: prevPg.lockedGuides || [],
        cellStates: prevPg.cellStates || {},
        mergedCells: prevPg.mergedCells || [],
        customCells: prevPg.customCells || [],
        ts: prevPg.ts || Date.now(),
        gridRows: prevPg.gridRows || null,
        gridCols: prevPg.gridCols || null,
        cellPages: prevPg.cellPages || null,
        slicerColSizes: prevPg.slicerColSizes || null,
        slicerRowSizes: prevPg.slicerRowSizes || null,
        cellGuides: prevPg.cellGuides || {},
        _layoutGuidesMode: prevPg._layoutGuidesMode || false
      });
      // ⛔ NEVER EVICT FROM MEMORY:
      // prevPg.widgets and prevPg.miroCards MUST REMAIN IN MEMORY!
      // In-memory data for 9,000 bookmarks takes negligible RAM (<10MB).
      // Evicting memory caused silent page drops during backups and exports.
    }
  }
  D.cur = pageId;
  window._lastBuildPageId = null;
  const activePg = D.pages.find(p => p && p.id === pageId);
  if (activePg && activePg.groupId) {
    D.curGroup = activePg.groupId;
    const activeGrp = D.groups.find(g => g && g.id === activePg.groupId);
    if (activeGrp && activeGrp.envId) {
      D.curEnv = activeGrp.envId;
    }
  }
  const envMode = typeof getEnvPageType === 'function' ? getEnvPageType(D.curEnv) : null;
  if (envMode && activePg && activePg.pageType && activePg.pageType !== envMode && activePg.pageType !== 'slicer' && !activePg.id.startsWith('time_')) {
    activePg.pageType = envMode;
  }

  // Immediately purge previous page DOM from both #cw and #miro-canvas so pages never overlap during transition
  const _cwPre = document.getElementById('cw');
  if (_cwPre && (!activePg || !activePg.id.startsWith('time_'))) {
    const _rfPre = document.getElementById('miro-sel-frame');
    const _hbPre = document.getElementById('miro-board');
    if (_rfPre && _hbPre && _rfPre.parentNode !== _hbPre) _hbPre.appendChild(_rfPre);
    if (_rfPre) _rfPre.style.display = 'none';
    _cwPre.innerHTML = '';
    _cwPre.classList.remove('cw-slicer', 'embedded-overlay');
  }
  const _bdPre = document.getElementById('miro-board');
  if (_bdPre) {
    _bdPre.querySelectorAll('[data-cid], .miro-card, .miro-life, .miro-life-widget, .miro-dyntitle, .miro-sticky, .miro-image, .miro-img, .miro-text, .miro-shape, .miro-pen, .miro-grid, .miro-grid-card, .miro-mindmap, .miro-trello, .miro-widget, .miro-array, .miro-calendar, .miro-gantt, .miro-embed, .miro-overlay-widget').forEach(el => el.remove());
  }
  const _plPre = document.getElementById('miro-pinned-layer');
  if (_plPre) _plPre.innerHTML = '';
  const _cvPre = document.getElementById('miro-canvas');
  if (_cvPre) {
    _cvPre.classList.remove('miro-slices-mobile-scroll');
    _cvPre.querySelectorAll('.miro-cell-viewport, .miro-guide-v, .miro-guide-h, .miro-ruler, .miro-sb').forEach(el => el.remove());
  }
  try { localStorage.setItem(LS_CUR_PAGE, pageId); } catch(e) {}
  if (activePg) {
    document.title = `${activePg.name} - QuranGFX Backyard`;
  } else {
    document.title = 'QuranGFX Backyard';
  }
  renderMeta();
  if (window.SM && window.SM.events) {
    window.SM.events.emit('page:changed', { pageId, page: activePg, prevPageId: prevPg ? prevPg.id : null });
  }

  if (_activePageListener) {
    db.ref(_activePageListener).off();
  }

  const pageDataRef = `users/${USER_ID}/startmine_pages/${pageId}`;
  _activePageListener = pageDataRef;

  // ─── Instant render from in-memory / cache, IndexedDB fallback ───
  const livePg = cp();
  const hasSlicerCellsInRam = Boolean(livePg && livePg.pageType === 'slicer' && ((livePg.cellPages && Object.keys(livePg.cellPages).length > 0) || livePg.gridRows));
  const isUnhydratedSlicer = Boolean(livePg && livePg.pageType === 'slicer' && !hasSlicerCellsInRam);
  const hasLiveInMemory = Boolean(livePg && livePg._hasBeenLoaded && !isUnhydratedSlicer);

  if (hasLiveInMemory) {
    // Page is already fully loaded in RAM — render immediately without risking overwrite from stale cache!
    _lastSyncedPageData = {
      widgets: JSON.stringify(livePg.widgets || []),
      miroCards: JSON.stringify(livePg.miroCards || [])
    };
    livePg._hasBeenLoaded = true;
    if (livePg.pageType === 'slicer') {
      setupSlicerSubPageListeners(livePg);
    }
    buildCols();
  } else {
    // Immediate canvas transition: prepare board coordinates and clear old cards
    const isMiroPage = (activePg && activePg.pageType === 'miro') || (!activePg || !activePg.pageType);
    const board = document.getElementById('miro-board');
    if (board && activePg) {
      const zoom = (activePg.zoom || 100) / 100;
      const px = activePg.panX || 0, py = activePg.panY || 0;
      board.style.transform = `translate(${px}px,${py}px) scale(${zoom})`;
      board.style.setProperty('--inv-zoom', Math.min(3, Math.max(0.25, 1 / zoom)));
      const mzSlider = document.getElementById('mz-slider');
      if (mzSlider) mzSlider.value = activePg.zoom || 100;
      const mzPct = document.getElementById('mz-pct');
      if (mzPct) mzPct.textContent = (activePg.zoom || 100) + '%';
    }

    const _ensureArr = (v) => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
    const cachedPage = getCachedPageData(pageId);
    const cachedHasSlicer = cachedPage && ((cachedPage.cellPages && Object.keys(cachedPage.cellPages).length > 0) || Boolean(cachedPage.gridRows));
    if (cachedPage && (_ensureArr(cachedPage.widgets).length > 0 || _ensureArr(cachedPage.miroCards).length > 0 || (cachedPage.vGuides || []).length > 0 || (cachedPage.hGuides || []).length > 0 || (cachedPage.customCells || []).length > 0 || cachedHasSlicer)) {
      const pg = cp();
      if (pg) {
        pg.widgets = _ensureArr(cachedPage.widgets);
        pg.miroCards = _ensureArr(cachedPage.miroCards);
        pg.vGuides = cachedPage.vGuides || [];
        pg.hGuides = cachedPage.hGuides || [];
        pg._guidesMode = cachedPage._guidesMode || false;
        pg.lockedGuides = cachedPage.lockedGuides || [];
        pg.cellStates = cachedPage.cellStates || {};
        pg.mergedCells = cachedPage.mergedCells || [];
        pg.customCells = cachedPage.customCells || [];
        pg.ts = cachedPage.ts || 0;
        pg.gridRows = cachedPage.gridRows || null;
        pg.gridCols = cachedPage.gridCols || null;
        pg.cellPages = cachedPage.cellPages || null;
        pg.slicerColSizes = cachedPage.slicerColSizes || null;
        pg.slicerRowSizes = cachedPage.slicerRowSizes || null;
        if (cachedPage.cols !== undefined) pg.cols = cachedPage.cols;
        const fakeD = { pages: [pg] };
        sanitizeData(fakeD);
        _lastSyncedPageData = {
          widgets: JSON.stringify(pg.widgets),
          miroCards: JSON.stringify(pg.miroCards)
        };
        pg._hasBeenLoaded = true;
        if (pg.pageType === 'slicer') {
          setupSlicerSubPageListeners(pg);
        }
      }
      buildCols();
    } else {
      if (board && isMiroPage) {
        const _pl = document.getElementById('miro-pinned-layer');
        if (_pl) _pl.innerHTML = '';
        board.querySelectorAll('.miro-card, .miro-sticky, .miro-widget, .miro-img, .miro-text, .miro-shape, .miro-pen, .miro-grid-card, .miro-mindmap, .miro-trello, .miro-array, .miro-gantt, .miro-embed, .miro-overlay-widget, .miro-life-widget, .miro-dyntitle').forEach(el => el.remove());
      }
      // Try IndexedDB async (larger, more reliable cache)
      getCachedPageDataAsync(pageId).then(idbCached => {
      const _ensureArr = (v) => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
      const idbHasSlicer = idbCached && ((idbCached.cellPages && Object.keys(idbCached.cellPages).length > 0) || Boolean(idbCached.gridRows));
      if (idbCached && (_ensureArr(idbCached.widgets).length > 0 || _ensureArr(idbCached.miroCards).length > 0 || (idbCached.vGuides || []).length > 0 || (idbCached.hGuides || []).length > 0 || (idbCached.customCells || []).length > 0 || idbHasSlicer)) {
        const pg = cp();
        if (pg && pg.id === pageId) { // Make sure we're still on same page
          // ⛔ RACE CONDITION GUARD: Only reject if local memory ACTUALLY has data AND newer timestamp!
          const localHasData = (_ensureArr(pg.widgets).length > 0) || (_ensureArr(pg.miroCards).length > 0) || ((pg.customCells || []).length > 0);
          const localTs = pg.ts || 0;
          const cachedTs = idbCached.ts || 0;
          if (localHasData && localTs > cachedTs) {
            console.warn(`[IDB RESTORE GUARD ⛔] Page "${pg.name}" already has newer local data (${localTs}) than IndexedDB cache (${cachedTs}) — skipping overwrite.`);
            return;
          }
          pg.widgets = _ensureArr(idbCached.widgets);
          pg.miroCards = _ensureArr(idbCached.miroCards);
          pg.vGuides = idbCached.vGuides || [];
          pg.hGuides = idbCached.hGuides || [];
          pg._guidesMode = idbCached._guidesMode || false;
          pg.lockedGuides = idbCached.lockedGuides || [];
          pg.cellStates = idbCached.cellStates || {};
          pg.mergedCells = idbCached.mergedCells || [];
          pg.customCells = idbCached.customCells || [];
          pg.ts = cachedTs || localTs || Date.now();
          pg.gridRows = idbCached.gridRows || null;
          pg.gridCols = idbCached.gridCols || null;
          pg.cellPages = idbCached.cellPages || null;
          pg.slicerColSizes = idbCached.slicerColSizes || null;
          pg.slicerRowSizes = idbCached.slicerRowSizes || null;
          if (idbCached.cols !== undefined) pg.cols = idbCached.cols;
          const fakeD = { pages: [pg] };
          sanitizeData(fakeD);
          _lastSyncedPageData = {
            widgets: JSON.stringify(pg.widgets),
            miroCards: JSON.stringify(pg.miroCards)
          };
          pg._hasBeenLoaded = true;
          if (pg.pageType === 'slicer') {
            setupSlicerSubPageListeners(pg);
          }
          window._lastBuildPageId = null;
          buildCols();
          console.log(`[IDB RESTORE] Page "${pg.name}" loaded from IndexedDB (${(pg.widgets||[]).length}w + ${(pg.miroCards||[]).length}c)`);
        }
      }
    });
    // Render columns (+ Add Widget button) immediately so new/empty pages are never stuck on "Loading page data..."
    buildCols();
    }
  }

  // In offline mode, just load from cache, don't attach Firebase listener
  if (_offlineMode) {
    buildCols();
    return;
  }

  db.ref(pageDataRef).on('value', (snap) => {
    const pgCheck = D.pages.find(p => p && p.id === pageId);
    if (pgCheck && pgCheck._hasBeenLoaded && isOwnWrite()) return;
    if (window._isActivelyUpgradingMiroImages) {
      console.warn('[FIREBASE GUARD] Actively localizing Miro images, ignoring incoming update.');
      return;
    }
    const pData = snap.val() || { widgets: [], miroCards: [] };
    
    // ⛔ RACE CONDITION GUARD: Find the actual page by pageId instead of cp(),
    // to prevent writing data of pageId into the wrong active page object if we switched pages.
    const pg = D.pages.find(p => p && p.id === pageId);
    if (pg) {
      // ⛔ DIRTY PAGE GUARD: If this page has unsaved changes, do NOT overwrite it!
      const isDirty = window._dirtyPages && window._dirtyPages[pageId];
      if (isDirty && window._syncMode === 'saveUpload') {
        console.warn(`[FIREBASE GUARD ⛔] Server sent update for dirty page "${pg.name}" (${pg.id}) — ignoring update to protect unsaved local changes.`);
        if (typeof showToast === 'function') {
          showToast(`⚠️ تم إجراء تعديلات سحابية على صفحة "${pg.name}". يرجى الحفظ (Ctrl+S) لدمج تعديلاتك أو التحديث للإلغاء.`, 6000);
        }
        return;
      }

      if (pg._hasBeenLoaded && isPagePayloadEqual(pg, pData)) {
        pg.ts = pData.ts || 0;
        return;
      }
      const _ensureArr = (v) => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
      const incomingW = _ensureArr(pData.widgets).length;
      const incomingC = _ensureArr(pData.miroCards).length;
      const incomingSlicer = (pData.cellPages && Object.keys(pData.cellPages).length) || (pData.gridRows ? 1 : 0);
      const incomingG = (pData.vGuides || []).length + (pData.hGuides || []).length + (pData.customCells || []).length + incomingSlicer;
      const localW = _ensureArr(pg.widgets).length;
      const localC = _ensureArr(pg.miroCards).length;
      const localSlicer = (pg.cellPages && Object.keys(pg.cellPages).length) || (pg.gridRows ? 1 : 0);
      const localG = (pg.vGuides || []).length + (pg.hGuides || []).length + (pg.customCells || []).length + localSlicer;
      const localHasData = (localW > 0 || localC > 0 || localG > 0);

      // ⛔ TIMESTAMP GUARD: Only ignore incoming server data if local page actually has unsaved local edits (_localDirtyTs) that are newer!
      const incomingTs = pData.ts || 0;
      const localTs = pg.ts || 0;
      if (localHasData && pg._localDirtyTs && localTs > incomingTs) {
        console.warn(`[FIREBASE GUARD ⛔] Local dirty data for "${pg.name}" is newer (${localTs}) than incoming (${incomingTs}) — ignoring update.`);
        sv(false, true);
        return;
      }

      // ⛔ GUARD: If Firebase sends empty but local has data or cache/snapshot has data, refuse the overwrite unconditionally
      const incomingEmpty = (incomingW === 0 && incomingC === 0 && incomingG === 0);
      if (incomingEmpty) {
        if (localHasData) {
          console.warn(`[FIREBASE GUARD ⛔] Incoming data for "${pg.name}" is EMPTY but local memory has data — IGNORING Firebase update!`);
          return;
        }
        const cached = typeof getCachedPageData === 'function' ? getCachedPageData(pageId) : null;
        const cachedHasData = cached && (((cached.widgets || []).length > 0) || ((cached.miroCards || []).length > 0) || (cached.cellPages && Object.keys(cached.cellPages).length > 0));
        if (cachedHasData) {
          console.warn(`[FIREBASE GUARD ⛔] Incoming data for "${pg.name}" is EMPTY but cache has data — restoring from cache!`);
          pg.widgets = cached.widgets || [];
          pg.miroCards = cached.miroCards || [];
          if (cached.cellPages) pg.cellPages = cached.cellPages;
          if (cached.gridRows) pg.gridRows = cached.gridRows;
          if (cached.gridCols) pg.gridCols = cached.gridCols;
          pg._hasBeenLoaded = true;
          buildCols();
          return;
        }
        if (typeof window.healWorkspaceFromCloud === 'function' && window._cloudHealRanForUid !== USER_ID) {
          window.healWorkspaceFromCloud();
        }
      }

      pg.widgets = _ensureArr(pData.widgets);
      pg.miroCards = _ensureArr(pData.miroCards);
      if (pData.vGuides !== undefined) pg.vGuides = pData.vGuides;
      else if (pg.vGuides === undefined) pg.vGuides = [];
      
      if (pData.hGuides !== undefined) pg.hGuides = pData.hGuides;
      else if (pg.hGuides === undefined) pg.hGuides = [];
      
      if (pData._guidesMode !== undefined) pg._guidesMode = pData._guidesMode;
      else if (pg._guidesMode === undefined) pg._guidesMode = false;
      
      if (pData.lockedGuides !== undefined) pg.lockedGuides = pData.lockedGuides;
      else if (pg.lockedGuides === undefined) pg.lockedGuides = [];
      
      if (pData.cellStates !== undefined) pg.cellStates = pData.cellStates;
      else if (pg.cellStates === undefined) pg.cellStates = {};
      
      if (pData.mergedCells !== undefined) pg.mergedCells = pData.mergedCells;
      else if (pg.mergedCells === undefined) pg.mergedCells = [];
      
      if (pData.customCells !== undefined) pg.customCells = pData.customCells;
      else if (pg.customCells === undefined) pg.customCells = [];
      
      if (pData.gridRows !== undefined) pg.gridRows = pData.gridRows;
      else if (pg.gridRows === undefined) pg.gridRows = null;
      
      if (pData.gridCols !== undefined) pg.gridCols = pData.gridCols;
      else if (pg.gridCols === undefined) pg.gridCols = null;
      
      if (pData.cellPages !== undefined) pg.cellPages = pData.cellPages;
      else if (pg.cellPages === undefined) pg.cellPages = null;
      
      if (pData.slicerColSizes !== undefined) pg.slicerColSizes = pData.slicerColSizes;
      else if (pg.slicerColSizes === undefined) pg.slicerColSizes = null;
      
      if (pData.slicerRowSizes !== undefined) pg.slicerRowSizes = pData.slicerRowSizes;
      else if (pg.slicerRowSizes === undefined) pg.slicerRowSizes = null;
      
      if (pData.cellGuides !== undefined) pg.cellGuides = pData.cellGuides;
      else if (pg.cellGuides === undefined) pg.cellGuides = {};
      
      if (pData._layoutGuidesMode !== undefined) pg._layoutGuidesMode = pData._layoutGuidesMode;
      else if (pg._layoutGuidesMode === undefined) pg._layoutGuidesMode = false;
      
      pg.ts = incomingTs;
      pg._hasBeenLoaded = true;
      window._initialSyncCompleted = true;

      // Cache to BOTH localStorage and IndexedDB
      cachePageData(pageId, {
        widgets: pg.widgets,
        miroCards: pg.miroCards,
        vGuides: pg.vGuides,
        hGuides: pg.hGuides,
        _guidesMode: pg._guidesMode,
        lockedGuides: pg.lockedGuides,
        cellStates: pg.cellStates,
        mergedCells: pg.mergedCells,
        customCells: pg.customCells,
        gridRows: pg.gridRows,
        gridCols: pg.gridCols,
        cellPages: pg.cellPages,
        slicerColSizes: pg.slicerColSizes,
        slicerRowSizes: pg.slicerRowSizes,
        cellGuides: pg.cellGuides,
        _layoutGuidesMode: pg._layoutGuidesMode,
        ts: pg.ts
      });

      // ONLY sanitize, update lastSyncedPageData, and rebuild columns if it's the current active page
      if (pageId === D.cur) {
        const fakeD = { pages: [pg] };
        sanitizeData(fakeD);
        _lastSyncedPageData = {
          widgets: JSON.stringify(pg.widgets),
          miroCards: JSON.stringify(pg.miroCards)
        };
        if (pg.pageType === 'slicer') {
          setupSlicerSubPageListeners(pg);
        }
        window._lastBuildPageId = null;
        buildCols();
      }
    }
  });
}


var sv = (saveAll = false, immediate = false) => (window.SM?.data?.sv ? window.SM.data.sv(saveAll, immediate) : window.sv(saveAll, immediate));

// ─── Save Guards: force-save to localStorage on tab close ───
var forceLocalSave = () => (window.SM?.data?.forceLocalSave ? window.SM.data.forceLocalSave() : window.forceLocalSave());

window.addEventListener('beforeunload', (e) => {
  // Always force-save to localStorage first (guarantees no data loss)
  forceLocalSave();
  if (_svTimer) { clearTimeout(_svTimer); sv(false, true); }
  // Auto-snapshot on browser close (skip if sv just fired within 3s)
  if (Date.now() - _lastSvTs > 3000) saveSnapshotBeacon();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    forceLocalSave();
    if (_svTimer) { clearTimeout(_svTimer); sv(false, true); }
    // Do NOT call synchronous saveSnapshotBeacon() on tab switch (it misses >120KB IDB pages if not in memory).
  }
});

// ─── Versioned Snapshot Backup System ───
const SNAPSHOT_MAX = 100;
let _snapshotSaving = false;
let _lastSnapshotTs = 0;

// Toast notification helper
var showToast = (typeof SM !== 'undefined' && SM.ui && SM.ui.showToast) ? SM.ui.showToast : function(msg, duration = 2000) {
  let toast = document.getElementById('sm-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'sm-toast';
    toast.style.cssText = 'position:fixed;top:18px;left:50%;transform:translateX(-50%) translateY(-60px);background:rgba(20,20,30,.95);color:#fff;padding:12px 28px;border-radius:14px;font-size:.92rem;z-index:999999;pointer-events:none;opacity:0;transition:all .35s cubic-bezier(.4,0,.2,1);backdrop-filter:blur(12px);border:1px solid rgba(108,143,255,.35);box-shadow:0 4px 24px rgba(0,0,0,.4);font-weight:500;';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';
  clearTimeout(toast._tmr);
  toast._tmr = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(-60px)';
  }, duration);
};

// ═══════════════════════════════════════════════════════════════
// ██  DATA INTEGRITY GUARD & ASYNC EXPORT ENGINE  ██
// ═══════════════════════════════════════════════════════════════

function checkDataIntegrity(exportData, operationName = 'Backup') {
  if (!exportData || !exportData.pages || !Array.isArray(exportData.pages) || exportData.pages.length === 0) {
    console.warn(`[DATA INTEGRITY] Empty data structure detected for ${operationName}`);
    return false;
  }
  let totalItems = 0;
  exportData.pages.forEach(p => {
    if (!p) return;
    totalItems += (p.widgets || []).length + (p.miroCards || []).length + (p.customCells || []).length;
  });
  if (totalItems === 0 && (exportData.inbox || []).length === 0) {
    console.warn(`[DATA INTEGRITY] Zero items detected across all pages for ${operationName} — blocking empty backup!`);
    return false;
  }
  return true;
}

// ─── Build Full Export Data ASYNC (Multi-Tier Richest/Newest Resolution across RAM, IndexedDB & Firebase) ───
async function buildFullExportDataAsync() {
  const exportPages = [];
  for (const p of D.pages) {
    if (!p) continue;
    let widgets = p.widgets || [];
    let miroCards = p.miroCards || [];
    let vGuides = p.vGuides || [];
    let hGuides = p.hGuides || [];
    let _guidesMode = p._guidesMode || false;
    let lockedGuides = p.lockedGuides || [];
    let cellStates = p.cellStates || {};
    let mergedCells = p.mergedCells || [];
    let customCells = p.customCells || [];
    let cellGuides = p.cellGuides || {};
    let _layoutGuidesMode = p._layoutGuidesMode || false;
    let gridRows = p.gridRows || null;
    let gridCols = p.gridCols || null;
    let cellPages = p.cellPages || null;
    let slicerColSizes = p.slicerColSizes || null;
    let slicerRowSizes = p.slicerRowSizes || null;
    let cols = p.cols !== undefined ? p.cols : 3;
    let ts = p.ts || 0;

    // Multi-tier comparison: always check IndexedDB/Memory Cache to ensure we never export a stale or unhydrated page
    const cached = await getCachedPageDataAsync(p.id);
    if (cached && !p._bypassVersionGuard) {
      const memCount = (typeof getPageItemsCount === 'function' ? getPageItemsCount(widgets, miroCards) : (widgets.length + miroCards.length)) + (customCells || []).length;
      const cacheCount = (typeof getPageItemsCount === 'function' ? getPageItemsCount(cached.widgets, cached.miroCards) : ((cached.widgets || []).length + (cached.miroCards || []).length)) + (cached.customCells || []).length;
      const cacheTs = cached.ts || 0;
      if ((cacheCount > 0 && memCount === 0) || (cacheTs > ts && cacheCount > 0) || (cacheTs === ts && cacheCount > memCount)) {
        widgets = cached.widgets || [];
        miroCards = cached.miroCards || [];
        vGuides = cached.vGuides || vGuides;
        hGuides = cached.hGuides || hGuides;
        _guidesMode = cached._guidesMode || _guidesMode;
        lockedGuides = cached.lockedGuides || lockedGuides;
        cellStates = cached.cellStates || cellStates;
        mergedCells = cached.mergedCells || mergedCells;
        customCells = cached.customCells || customCells;
        cellGuides = cached.cellGuides || cellGuides;
        _layoutGuidesMode = cached._layoutGuidesMode || _layoutGuidesMode;
        gridRows = cached.gridRows || gridRows;
        gridCols = cached.gridCols || gridCols;
        cellPages = cached.cellPages || cellPages;
        slicerColSizes = cached.slicerColSizes || slicerColSizes;
        slicerRowSizes = cached.slicerRowSizes || slicerRowSizes;
        if (cached.cols !== undefined) cols = cached.cols;
        if (cached.ts) ts = cached.ts;
        // Self-heal memory in D.pages
        p.widgets = widgets;
        p.miroCards = miroCards;
        p.cols = cols;
        p.ts = ts;
      }
    }

    // Fallback: if still empty in both RAM and IndexedDB, read once from Firebase if connected
    if (widgets.length === 0 && miroCards.length === 0 && (customCells || []).length === 0 && p.pageType !== 'slicer' && !p._bypassVersionGuard && window.db && USER_ID) {
      try {
        const snap = await db.ref(`users/${USER_ID}/startmine_pages/${p.id}`).once('value');
        const fbData = snap.val();
        if (fbData && ((fbData.widgets || []).length > 0 || (fbData.miroCards || []).length > 0 || (fbData.customCells || []).length > 0)) {
          widgets = fbData.widgets || [];
          miroCards = fbData.miroCards || [];
          vGuides = fbData.vGuides || vGuides;
          hGuides = fbData.hGuides || hGuides;
          _guidesMode = fbData._guidesMode || _guidesMode;
          lockedGuides = fbData.lockedGuides || lockedGuides;
          cellStates = fbData.cellStates || cellStates;
          mergedCells = fbData.mergedCells || mergedCells;
          customCells = fbData.customCells || customCells;
          cellGuides = fbData.cellGuides || cellGuides;
          _layoutGuidesMode = fbData._layoutGuidesMode || _layoutGuidesMode;
          gridRows = fbData.gridRows || gridRows;
          gridCols = fbData.gridCols || gridCols;
          cellPages = fbData.cellPages || cellPages;
          slicerColSizes = fbData.slicerColSizes || slicerColSizes;
          slicerRowSizes = fbData.slicerRowSizes || slicerRowSizes;
          if (fbData.cols !== undefined) cols = fbData.cols;
          if (fbData.ts) ts = fbData.ts;
          p.widgets = widgets;
          p.miroCards = miroCards;
          p.cols = cols;
          p.ts = ts;
          cachePageDataSafe(p.id, fbData);
        }
      } catch(e) {}
    }

    exportPages.push({
      id: p.id, groupId: p.groupId, name: p.name,
      pageType: p.pageType, zoom: p.zoom, panX: p.panX, panY: p.panY,
      bg: p.bg, bgType: p.bgType, tabColor: p.tabColor || '',
      cols, ts: ts || Date.now(),
      widgets, miroCards, vGuides, hGuides, _guidesMode, lockedGuides, cellStates, mergedCells, customCells,
      cellGuides, _layoutGuidesMode, gridRows, gridCols, cellPages, slicerColSizes, slicerRowSizes
    });
  }

  return {
    settings: D.settings,
    curEnv: D.curEnv,
    curGroup: D.curGroup,
    cur: D.cur,
    environments: D.environments,
    groups: D.groups,
    inbox: D.inbox,
    recycleBin: D.recycleBin || [],
    pages: exportPages
  };
}

// Full snapshot save to Firebase with Data Integrity Guard and Golden Snapshot Protection
async function saveSnapshot(silent = false) {
  if (!USER_ID || _snapshotSaving) return Promise.resolve();
  const now = Date.now();
  if (now - _lastSnapshotTs < 10000) return Promise.resolve();
  _snapshotSaving = true;
  _lastSnapshotTs = now;

  try {
    const fullData = await buildFullExportDataAsync();
    
    // Check integrity before saving snapshot!
    if (!checkDataIntegrity(fullData, 'Firebase Snapshot')) {
      _snapshotSaving = false;
      return;
    }

    let totalItems = 0;
    fullData.pages.forEach(p => {
      totalItems += (p.widgets || []).length + (p.miroCards || []).length;
    });

    const snapshot = {
      ts: now,
      itemCount: totalItems,
      pageCount: fullData.pages.length,
      meta: {
        settings: fullData.settings,
        curEnv: fullData.curEnv,
        curGroup: fullData.curGroup,
        environments: fullData.environments,
        groups: fullData.groups,
        inbox: fullData.inbox
      },
      pagesMeta: fullData.pages.map(p => ({
        id: p.id || '',
        groupId: p.groupId || '',
        name: p.name || 'Untitled Page',
        pageType: p.pageType || 'miro',
        zoom: p.zoom !== undefined ? p.zoom : 100,
        panX: p.panX !== undefined ? p.panX : 0,
        panY: p.panY !== undefined ? p.panY : 0,
        bg: p.bg || '',
        bgType: p.bgType || 'none',
        tabColor: p.tabColor || '',
        cols: p.cols !== undefined ? p.cols : 3,
        itemCount: (p.widgets || []).length + (p.miroCards || []).length
      })),
      pages: {}
    };

    fullData.pages.forEach(p => {
      snapshot.pages[p.id] = {
        widgets: p.widgets || [],
        miroCards: p.miroCards || [],
        vGuides: p.vGuides || [],
        hGuides: p.hGuides || [],
        _guidesMode: p._guidesMode || false,
        lockedGuides: p.lockedGuides || [],
        cellStates: p.cellStates || {},
        mergedCells: p.mergedCells || [],
        customCells: p.customCells || [],
        cellGuides: p.cellGuides || {},
        _layoutGuidesMode: p._layoutGuidesMode || false,
        gridRows: p.gridRows || null,
        gridCols: p.gridCols || null,
        cellPages: p.cellPages || null,
        slicerColSizes: p.slicerColSizes || null,
        slicerRowSizes: p.slicerRowSizes || null,
        cols: p.cols !== undefined ? p.cols : 3,
        ts: p.ts || now
      };
    });

    const snapRef = `users/${USER_ID}/startmine_snapshots/${now}`;
    await db.ref(snapRef).set(snapshot);
    // Also persist safety snapshot locally in IndexedDB
    try {
      idbSet(`safety_snapshot_${now}`, snapshot);
    } catch(e) {}
    _snapshotSaving = false;
    if (!silent) showToast(`✅ Snapshot saved (${totalItems} items, ${fullData.pages.length} pages)`);

    // Smart Rotation: Top 15 snapshots with the highest item count are NEVER deleted (Golden Snapshots)
    // Snapshots created within the last 48 hours are also NEVER deleted
    try {
      const snap = await db.ref(`users/${USER_ID}/startmine_snapshots`).orderByKey().once('value');
      if (snap && snap.exists()) {
        const allSnaps = [];
        snap.forEach(child => {
          const val = child.val() || {};
          let items = val.itemCount;
          if (items === undefined && val.pages) {
            items = 0;
            Object.values(val.pages).forEach(pg => {
              items += ((pg && pg.widgets) || []).length + ((pg && pg.miroCards) || []).length;
            });
          }
          allSnaps.push({ key: child.key, itemCount: items || 0, ts: val.ts || parseInt(child.key) });
        });

        if (allSnaps.length > SNAPSHOT_MAX) {
          // Protect top 15 snapshots with highest item count forever
          const sortedByItems = [...allSnaps].sort((a, b) => b.itemCount - a.itemCount);
          const protectedKeys = new Set(sortedByItems.slice(0, 15).map(s => s.key));

          // Never delete snapshots taken within the last 48 hours
          const recentCutoff = Date.now() - (48 * 3600 * 1000);

          // Delete only from older, non-golden snapshots
          const deletable = allSnaps.filter(s => !protectedKeys.has(s.key) && s.ts < recentCutoff).sort((a, b) => a.ts - b.ts);
          const excess = allSnaps.length - SNAPSHOT_MAX;
          const toDelete = deletable.slice(0, Math.min(excess, deletable.length));

          if (toDelete.length > 0) {
            const updates = {};
            toDelete.forEach(s => { updates[`users/${USER_ID}/startmine_snapshots/${s.key}`] = null; });
            await db.ref().update(updates);
            console.log(`[SNAPSHOT ROTATION] Pruned ${toDelete.length} old snapshots; golden and recent 48h snapshots preserved.`);
          }
        }
      }
    } catch(rotErr) {
      console.warn('[SNAPSHOT ROTATION WARNING]', rotErr);
    }
  } catch (err) {
    _snapshotSaving = false;
    console.error('[SNAPSHOT ERROR]', err);
    if (!silent) showToast('❌ Snapshot failed: ' + (err.message || err));
  }
}

// Beacon-based snapshot for beforeunload (fire-and-forget, hardened against unhydrated pages)
function saveSnapshotBeacon() {
  if (!USER_ID || !D || !Array.isArray(D.pages) || D.pages.length === 0) return;
  const now = Date.now();
  if (now - _lastSnapshotTs < 30000) return; // Don't beacon if snapshotted recently
  try {
    let totalItems = 0;
    let hasUnhydratedPage = false;
    const pagesPayload = {};
    const pagesMetaPayload = [];

    for (const p of D.pages) {
      if (!p) continue;
      let src = p;
      if (((p.widgets || []).length === 0 && (p.miroCards || []).length === 0) && !p._bypassVersionGuard) {
        const cached = typeof getCachedPageDataSync === 'function' ? getCachedPageDataSync(p.id) : getCachedPageData(p.id);
        if (cached && ((cached.widgets || []).length > 0 || (cached.miroCards || []).length > 0 || (cached.customCells || []).length > 0)) {
          src = cached;
        } else if (_pageVersions[p.id] && _pageVersions[p.id].count > 0) {
          hasUnhydratedPage = true;
          break;
        }
      }
      const widgets = src.widgets || [];
      const miroCards = src.miroCards || [];
      const pageItems = widgets.length + miroCards.length;
      totalItems += pageItems;
      pagesMetaPayload.push({
        id: p.id || '',
        groupId: p.groupId || '',
        name: p.name || 'Untitled Page',
        pageType: p.pageType || 'miro',
        zoom: p.zoom !== undefined ? p.zoom : 100,
        panX: p.panX !== undefined ? p.panX : 0,
        panY: p.panY !== undefined ? p.panY : 0,
        bg: p.bg || '',
        bgType: p.bgType || 'none',
        tabColor: p.tabColor || '',
        cols: p.cols !== undefined ? p.cols : 3,
        itemCount: pageItems
      });
      pagesPayload[p.id] = {
        widgets,
        miroCards,
        vGuides: src.vGuides || p.vGuides || [],
        hGuides: src.hGuides || p.hGuides || [],
        _guidesMode: src._guidesMode || p._guidesMode || false,
        lockedGuides: src.lockedGuides || p.lockedGuides || [],
        cellStates: src.cellStates || p.cellStates || {},
        mergedCells: src.mergedCells || p.mergedCells || [],
        customCells: src.customCells || p.customCells || [],
        cellGuides: src.cellGuides || p.cellGuides || {},
        _layoutGuidesMode: src._layoutGuidesMode || p._layoutGuidesMode || false,
        gridRows: src.gridRows || p.gridRows || null,
        gridCols: src.gridCols || p.gridCols || null,
        cellPages: src.cellPages || p.cellPages || null,
        slicerColSizes: src.slicerColSizes || p.slicerColSizes || null,
        slicerRowSizes: src.slicerRowSizes || p.slicerRowSizes || null,
        cols: src.cols !== undefined ? src.cols : (p.cols !== undefined ? p.cols : 3)
      };
    }

    if (hasUnhydratedPage || totalItems === 0) {
      return;
    }

    _lastSnapshotTs = now;
    const snapshot = {
      ts: now,
      itemCount: totalItems,
      pageCount: pagesMetaPayload.length,
      meta: {
        settings: D.settings,
        curEnv: D.curEnv,
        curGroup: D.curGroup,
        environments: D.environments,
        groups: D.groups,
        inbox: D.inbox
      },
      pagesMeta: pagesMetaPayload,
      pages: pagesPayload
    };
    // Use fetch with keepalive + PUT for Firebase REST API (sendBeacon only does POST)
    const url = `${firebaseConfig.databaseURL}/users/${USER_ID}/startmine_snapshots/${now}.json`;
    fetch(url, { method: 'PUT', body: JSON.stringify(snapshot), keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
  } catch (e) { console.error('[BEACON SNAPSHOT ERROR]', e); }
}

// Load all snapshots for restore UI (combines Firebase and local IndexedDB snapshots)
async function loadSnapshots() {
  const list = [];
  const seenKeys = new Set();
  const seenTimestamps = new Set();

  // 1. Try Firebase with 5s timeout
  if (USER_ID && window.db) {
    try {
      const fbPromise = db.ref(`users/${USER_ID}/startmine_snapshots`).orderByKey().once('value');
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Firebase timeout')), 5000));
      const snap = await Promise.race([fbPromise, timeoutPromise]);
      if (snap && snap.exists()) {
        snap.forEach(child => {
          const v = child.val() || {};
          const pageNames = (v.pagesMeta || []).map(p => p.name || 'Untitled');
          let count = v.itemCount;
          if (count === undefined && v.pages) {
            count = 0;
            Object.values(v.pages).forEach(pg => {
              count += ((pg && pg.widgets) || []).length + ((pg && pg.miroCards) || []).length;
            });
          }
          const ts = v.ts || parseInt(child.key) || Date.now();
          seenKeys.add(child.key);
          seenTimestamps.add(ts);
          list.push({
            key: child.key,
            source: 'firebase',
            ts: ts,
            itemCount: count !== undefined ? count : '—',
            pageCount: (v.pagesMeta || []).length || (v.pages ? Object.keys(v.pages).length : 0),
            pageNames: pageNames
          });
        });
      }
    } catch (err) {
      console.warn('[LOAD SNAPSHOTS] Firebase fetch warning:', err);
    }
  }

  // 2. Also retrieve safety and auto snapshots from IndexedDB
  try {
    const idbInstance = await openIDB();
    if (idbInstance) {
      const tx = idbInstance.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAllKeys ? store.getAllKeys() : null;
      if (req) {
        const keys = await new Promise(res => { req.onsuccess = () => res(req.result || []); req.onerror = () => res([]); });
        for (const k of keys) {
          if (typeof k === 'string' && (k.startsWith('snapshot_') || k.startsWith('safety_snapshot_')) && k !== 'snapshot_latest') {
            const rawTs = parseInt(k.replace('snapshot_', '').replace('safety_snapshot_', ''));
            if (!seenKeys.has(k) && (!rawTs || !seenTimestamps.has(rawTs))) {
              const val = await idbGet(k);
              if (val) {
                let count = val.itemCount;
                if (count === undefined && val.pages) {
                  count = 0;
                  Object.values(val.pages).forEach(pg => {
                    count += ((pg && pg.widgets) || []).length + ((pg && pg.miroCards) || []).length;
                  });
                }
                const pageNames = (val.pagesMeta || []).map(p => p.name || 'Untitled');
                const snapTs = val.timestamp || val.ts || rawTs || Date.now();
                list.push({
                  key: k,
                  source: 'idb',
                  ts: snapTs,
                  itemCount: count !== undefined ? count : '—',
                  pageCount: (val.pagesMeta || []).length || (val.pages ? Object.keys(val.pages).length : 0),
                  pageNames: pageNames
                });
                seenKeys.add(k);
                if (rawTs) seenTimestamps.add(rawTs);
              }
            }
          }
        }
      }
    }
  } catch (idbErr) {
    console.warn('[LOAD SNAPSHOTS] IDB scan warning:', idbErr);
  }

  return list.sort((a, b) => b.ts - a.ts);
}

// Restore a specific snapshot with integrity verification (supports Firebase & IndexedDB)
async function restoreSnapshot(key) {
  if (!key) return;

  try {
    let data = null;
    const isIdbKey = key.startsWith('snapshot_') || key.startsWith('safety_snapshot_');

    if (isIdbKey) {
      data = await idbGet(key);
    }
    if (!data && USER_ID && window.db) {
      try {
        const snap = await db.ref(`users/${USER_ID}/startmine_snapshots/${key}`).once('value');
        data = snap.val();
      } catch(e) {}
    }
    if (!data && !isIdbKey) {
      data = (await idbGet('safety_snapshot_' + key)) || (await idbGet('snapshot_' + key));
    }
    if (!data) { showToast('❌ Snapshot not found'); return; }

    // Count items in the snapshot
    let snapshotItemCount = data.itemCount;
    if (snapshotItemCount === undefined && data.pages) {
      snapshotItemCount = 0;
      Object.values(data.pages).forEach(pg => {
        snapshotItemCount += ((pg && pg.widgets) || []).length + ((pg && pg.miroCards) || []).length;
      });
    }

    // Count current items in memory
    let currentItemCount = 0;
    if (D && D.pages) {
      D.pages.forEach(p => {
        currentItemCount += (p.widgets || []).length + (p.miroCards || []).length;
      });
    }

    if (currentItemCount > 50 && snapshotItemCount < Math.floor(currentItemCount * 0.85)) {
      const drop = currentItemCount - snapshotItemCount;
      const confirmMsg = `⚠️ تنبيه استعادة نسخة احتياطية (RESTORE INTEGRITY GUARD):\n\n` +
        `أنت على وشك استعادة نسخة تحتوي على (${snapshotItemCount}) عنصر فقط،\n` +
        `بينما بياناتك الحالية تحتوي على (${currentItemCount}) عنصر!\n` +
        `هذا الإجراء سيؤدي إلى فقدان (${drop}) عنصر.\n\n` +
        `هل أنت متأكد تماماً من رغبتك في الاستعادة؟`;
      if (!confirm(confirmMsg)) {
        showToast('🛡️ تم إلغاء الاستعادة لحماية بياناتك الحالية', 4000);
        return;
      }
    }

    // Safety: save current state first
    showToast('💾 Saving current state before restore...');
    await saveSnapshot(true);

    // Restore meta
    if (data.meta) {
      D.settings = data.meta.settings || D.settings;
      D.curEnv = data.meta.curEnv || D.curEnv;
      D.curGroup = data.meta.curGroup || D.curGroup;
      D.environments = data.meta.environments || D.environments;
      D.groups = data.meta.groups || D.groups;
      D.inbox = data.meta.inbox || D.inbox;
    }

    // Restore pages
    if (data.pagesMeta && data.pages) {
      D.pages = data.pagesMeta.map(pm => {
        const pageData = data.pages[pm.id] || {};
        const pObj = {
          ...pm,
          widgets: pageData.widgets || [],
          miroCards: pageData.miroCards || [],
          vGuides: pageData.vGuides || [],
          hGuides: pageData.hGuides || [],
          _guidesMode: pageData._guidesMode || false,
          lockedGuides: pageData.lockedGuides || [],
          cellStates: pageData.cellStates || {},
          mergedCells: pageData.mergedCells || [],
          customCells: pageData.customCells || [],
          cellGuides: pageData.cellGuides || {},
          _layoutGuidesMode: pageData._layoutGuidesMode || false,
          gridRows: pageData.gridRows || null,
          gridCols: pageData.gridCols || null,
          cellPages: pageData.cellPages || null,
          slicerColSizes: pageData.slicerColSizes || null,
          slicerRowSizes: pageData.slicerRowSizes || null,
          cols: pageData.cols !== undefined ? pageData.cols : (pm.cols !== undefined ? pm.cols : 3),
          ts: Date.now()
        };
        // Immediately persist to memory cache and IndexedDB
        cachePageDataSafe(pm.id, pObj);
        return pObj;
      });
      // Ensure cur points to a valid page
      if (!D.pages.find(p => p.id === D.cur)) {
        D.cur = D.pages[0]?.id || D.cur;
      }
      switchActivePage(D.cur);
    }

    // Save restored state to Firebase and rebuild UI
    sv(true, true);
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
    if (typeof buildOutline === 'function') buildOutline();
    if (typeof buildCols === 'function') buildCols();
    if (typeof buildTabs === 'function') buildTabs();

    showToast(`✅ Restored successfully! (${snapshotItemCount} items)`);
    closeSnapshotModal();
  } catch (err) {
    console.error('[RESTORE ERROR]', err);
    showToast('❌ Restore failed: ' + (err.message || err));
  }
}

// Snapshot Modal UI
function openSnapshotModal() {
  let modal = document.getElementById('snapshot-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'snapshot-modal';
    modal.innerHTML = `
      <div class="snap-overlay" onclick="closeSnapshotModal()"></div>
      <div class="snap-dialog">
        <div class="snap-header">
          <span>📸 Saved Snapshots</span>
          <button class="snap-close" onclick="closeSnapshotModal()">✕</button>
        </div>
        <div class="snap-body" id="snap-list">
          <div style="text-align:center;padding:20px;color:rgba(255,255,255,.5)">Loading...</div>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }
  modal.style.display = 'flex';

  // Load snapshots
  const listEl = document.getElementById('snap-list');
  listEl.innerHTML = '<div style="text-align:center;padding:20px;color:rgba(255,255,255,.5)">Loading...</div>';
  loadSnapshots().then(snapshots => {
    if (!snapshots || snapshots.length === 0) {
      listEl.innerHTML = '<div style="text-align:center;padding:30px;color:rgba(255,255,255,.5)">No snapshots found yet.<br>Press <b>Ctrl+S</b> to create one.</div>';
      return;
    }
    listEl.innerHTML = '';
    snapshots.forEach(s => {
      const date = new Date(s.ts);
      const timeStr = date.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) + ' ' +
                      date.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
      const srcTag = s.source === 'idb' ? '<span style="margin-left:6px;background:rgba(52,211,153,0.18);color:#34d399;padding:1px 6px;border-radius:6px;font-size:0.7rem;">💾 Local</span>' : '<span style="margin-left:6px;background:rgba(96,165,250,0.18);color:#60a5fa;padding:1px 6px;border-radius:6px;font-size:0.7rem;">🔥 Firebase</span>';
      const row = document.createElement('div');
      row.className = 'snap-row';
      row.innerHTML = `
        <div class="snap-info">
          <div class="snap-time">${timeStr} ${srcTag} <span style="margin-left:8px;background:rgba(108,143,255,0.2);color:#93b5ff;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:bold;">📦 ${s.itemCount} items</span></div>
          <div class="snap-pages">${s.pageCount} page${s.pageCount !== 1 ? 's' : ''}: ${s.pageNames.slice(0, 5).join(', ')}${s.pageNames.length > 5 ? '...' : ''}</div>
        </div>
        <button class="snap-restore-btn" title="Restore this version">Restore</button>`;
      row.querySelector('.snap-restore-btn').onclick = () => {
        if (confirm('Are you sure you want to restore this snapshot?\nCurrent state will be saved first as a safety backup.')) {
          restoreSnapshot(s.key);
        }
      };
      listEl.appendChild(row);
    });
  }).catch(err => {
    console.error('[OPEN SNAPSHOT MODAL ERROR]', err);
    listEl.innerHTML = `
      <div style="text-align:center;padding:25px;color:rgba(255,255,255,.7)">
        <div style="font-size:1.5rem;margin-bottom:8px">⚠️</div>
        <div>تعذر تحميل النسخ الاحتياطية (${err.message || 'خطأ في الاتصال'})</div>
        <button onclick="openSnapshotModal()" class="snap-restore-btn" style="margin-top:14px;padding:6px 16px;background:#6c8fff;color:#fff;border:none;border-radius:6px;cursor:pointer">🔄 إعادة المحاولة</button>
      </div>`;
  });
}

function closeSnapshotModal() {
  const modal = document.getElementById('snapshot-modal');
  if (modal) modal.style.display = 'none';
}

// ─── Google Drive Backup System ───
const GDRIVE_FOLDER_NAME = 'StartMe-Miro';
const GDRIVE_BACKUP_PREFIX = 'startmine_backup_';



// Find or create the StartMe-Miro folder on Google Drive
async function getOrCreateDriveFolder(token) {
  // Search for existing folder
  const searchResp = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent("name='" + GDRIVE_FOLDER_NAME + "' and mimeType='application/vnd.google-apps.folder' and trashed=false")}&fields=files(id,name)`,
    { headers: { 'Authorization': 'Bearer ' + token } }
  );
  if (!searchResp.ok) {
    const errText = await searchResp.text();
    const err = new Error('Google Drive search failed: ' + errText);
    err.status = searchResp.status;
    err.isAuthError = searchResp.status === 401;
    throw err;
  }
  const searchData = await searchResp.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // Create folder
  const createResp = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: GDRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder'
    })
  });
  if (!createResp.ok) {
    const errText = await createResp.text();
    const err = new Error('Google Drive folder creation failed: ' + errText);
    err.status = createResp.status;
    err.isAuthError = createResp.status === 401;
    throw err;
  }
  const folder = await createResp.json();
  if (!folder.id) {
    throw new Error('Google Drive folder creation returned no ID: ' + JSON.stringify(folder));
  }
  return folder.id;
}

// Build full export data including cached page data for non-active pages (synchronous version)
function buildFullExportData() {
  const exportPages = [];
  D.pages.forEach(p => {
    if (!p) return;
    let widgets = p.widgets || [];
    let miroCards = p.miroCards || [];
    let vGuides = p.vGuides || [];
    let hGuides = p.hGuides || [];
    let _guidesMode = p._guidesMode || false;
    let lockedGuides = p.lockedGuides || [];
    let cellStates = p.cellStates || {};
    let mergedCells = p.mergedCells || [];
    let customCells = p.customCells || [];
    let cellGuides = p.cellGuides || {};
    let _layoutGuidesMode = p._layoutGuidesMode || false;
    let gridRows = p.gridRows || null;
    let gridCols = p.gridCols || null;
    let cellPages = p.cellPages || null;
    let slicerColSizes = p.slicerColSizes || null;
    let slicerRowSizes = p.slicerRowSizes || null;

    if (widgets.length === 0 && miroCards.length === 0 && (customCells || []).length === 0) {
      const cached = getCachedPageDataSync(p.id);
      if (cached) {
        widgets = cached.widgets || [];
        miroCards = cached.miroCards || [];
        vGuides = cached.vGuides || vGuides;
        hGuides = cached.hGuides || hGuides;
        _guidesMode = cached._guidesMode || _guidesMode;
        lockedGuides = cached.lockedGuides || lockedGuides;
        cellStates = cached.cellStates || cellStates;
        mergedCells = cached.mergedCells || mergedCells;
        customCells = cached.customCells || customCells;
        cellGuides = cached.cellGuides || cellGuides;
        _layoutGuidesMode = cached._layoutGuidesMode || _layoutGuidesMode;
        gridRows = cached.gridRows || gridRows;
        gridCols = cached.gridCols || gridCols;
        cellPages = cached.cellPages || cellPages;
        slicerColSizes = cached.slicerColSizes || slicerColSizes;
        slicerRowSizes = cached.slicerRowSizes || slicerRowSizes;
        // Self heal in-memory
        p.widgets = widgets;
        p.miroCards = miroCards;
      }
    }
    exportPages.push({
      id: p.id, groupId: p.groupId, name: p.name,
      pageType: p.pageType, zoom: p.zoom, panX: p.panX, panY: p.panY,
      bg: p.bg, bgType: p.bgType, tabColor: p.tabColor || '',
      cols: p.cols !== undefined ? p.cols : 3,
      ts: p.ts || Date.now(),
      widgets, miroCards, vGuides, hGuides, _guidesMode, lockedGuides, cellStates, mergedCells, customCells,
      cellGuides, _layoutGuidesMode, gridRows, gridCols, cellPages, slicerColSizes, slicerRowSizes
    });
  });

  return {
    settings: D.settings,
    curEnv: D.curEnv,
    curGroup: D.curGroup,
    cur: D.cur,
    environments: D.environments,
    groups: D.groups,
    inbox: D.inbox,
    pages: exportPages
  };
}

// ═══════════════════════════════════════════════════════════════
// ██  SELECTIVE EXPORT / IMPORT SYSTEM  ██
// ═══════════════════════════════════════════════════════════════

let _selIOData = null; // Holds import data when importing
let _selIOMode = 'export'; // 'export' or 'import'

function openSelIO(mode = 'export', data = null) {
  _selIOMode = mode;
  _selIOData = data;
  const modal = document.getElementById('sel-io-modal');
  const title = document.getElementById('sel-io-title');
  const expBtn = document.getElementById('sel-io-export-btn');
  const impBtn = document.getElementById('sel-io-import-btn');
  const drvBtn = document.getElementById('sel-io-drive-btn');
  
  if (mode === 'export') {
    title.textContent = (data && data.environments && data.environments.length === 1)
      ? `📤 تصدير / حفظ بيئة: ${data.environments[0].name}`
      : '📤 Export Data';
    expBtn.style.display = '';
    impBtn.style.display = '';
    drvBtn.style.display = '';
    buildSelIOTree(data || D);
  } else {
    title.textContent = '📥 Import Data — Select items to add';
    expBtn.style.display = 'none';
    impBtn.style.display = 'none';
    drvBtn.style.display = 'none';
    // Add confirm button
    const footer = drvBtn.parentNode;
    let confirmBtn = document.getElementById('sel-io-confirm');
    if (!confirmBtn) {
      confirmBtn = document.createElement('button');
      confirmBtn.id = 'sel-io-confirm';
      confirmBtn.style.cssText = 'flex:1;padding:8px;border-radius:8px;border:none;background:linear-gradient(135deg,#34d399,#10b981);color:#fff;font-weight:600;font-size:.75rem;cursor:pointer';
      confirmBtn.textContent = '✅ Import Selected';
      confirmBtn.onclick = () => doMergeImport();
      footer.appendChild(confirmBtn);
    }
    confirmBtn.style.display = '';
    buildSelIOTree(data);
  }
  modal.style.display = 'flex';
}

function closeSelIO() {
  document.getElementById('sel-io-modal').style.display = 'none';
  const c = document.getElementById('sel-io-confirm');
  if (c) c.style.display = 'none';
}

function buildSelIOTree(data) {
  const tree = document.getElementById('sel-io-tree');
  tree.innerHTML = '';
  if (!data || !data.environments) return;
  
  const envs = data.environments || [];
  const groups = data.groups || [];
  const pages = data.pages || [];
  
  envs.forEach(env => {
    const envDiv = document.createElement('div');
    envDiv.style.cssText = 'margin-bottom:8px;';
    
    const envLabel = document.createElement('label');
    envLabel.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:.8rem;color:#e4e4e4;cursor:pointer;padding:4px 0';
    const envCb = document.createElement('input');
    envCb.type = 'checkbox';
    envCb.checked = true;
    envCb.dataset.type = 'env';
    envCb.dataset.id = env.id;
    envCb.onchange = () => {
      // Cascade to children
      envDiv.querySelectorAll('input[type=checkbox]').forEach(c => c.checked = envCb.checked);
    };
    envLabel.appendChild(envCb);
    envLabel.appendChild(document.createTextNode('🌍 ' + (env.name || 'Environment')));
    envDiv.appendChild(envLabel);
    
    const envGroups = groups.filter(g => g.envId === env.id);
    envGroups.forEach(grp => {
      const grpDiv = document.createElement('div');
      grpDiv.style.cssText = 'margin-left:20px;';
      
      const grpLabel = document.createElement('label');
      grpLabel.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:.75rem;color:#bbb;cursor:pointer;padding:3px 0';
      const grpCb = document.createElement('input');
      grpCb.type = 'checkbox';
      grpCb.checked = true;
      grpCb.dataset.type = 'group';
      grpCb.dataset.id = grp.id;
      grpCb.onchange = () => {
        grpDiv.querySelectorAll('input[data-type=page]').forEach(c => c.checked = grpCb.checked);
      };
      grpLabel.appendChild(grpCb);
      grpLabel.appendChild(document.createTextNode('📁 ' + (grp.name || 'Group')));
      grpDiv.appendChild(grpLabel);
      
      const grpPages = pages.filter(p => p.groupId === grp.id);
      grpPages.forEach(pg => {
        const wc = (pg.widgets || []).length;
        const mc = (pg.miroCards || []).length;
        // Try cache for evicted pages
        let count = wc + mc;
        if (count === 0 && _selIOMode === 'export') {
          const cached = getCachedPageData(pg.id);
          if (cached) count = (cached.widgets || []).length + (cached.miroCards || []).length;
        }
        const pgLabel = document.createElement('label');
        pgLabel.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:.7rem;color:#999;cursor:pointer;padding:2px 0;margin-left:40px';
        const pgCb = document.createElement('input');
        pgCb.type = 'checkbox';
        pgCb.checked = true;
        pgCb.dataset.type = 'page';
        pgCb.dataset.id = pg.id;
        pgLabel.appendChild(pgCb);
        pgLabel.appendChild(document.createTextNode('📄 ' + (pg.name || 'Page') + (count > 0 ? ` (${count} items)` : '')));
        grpDiv.appendChild(pgLabel);
      });
      
      envDiv.appendChild(grpDiv);
    });
    
    tree.appendChild(envDiv);
  });
}

function selIOSelectAll(checked) {
  document.querySelectorAll('#sel-io-tree input[type=checkbox]').forEach(c => c.checked = checked);
}

function getSelIOChecked() {
  const envIds = new Set(), groupIds = new Set(), pageIds = new Set();
  document.querySelectorAll('#sel-io-tree input[type=checkbox]:checked').forEach(c => {
    if (c.dataset.type === 'env') envIds.add(c.dataset.id);
    if (c.dataset.type === 'group') groupIds.add(c.dataset.id);
    if (c.dataset.type === 'page') pageIds.add(c.dataset.id);
  });
  return { envIds, groupIds, pageIds };
}

async function doSelectiveExport() {
  const { envIds, groupIds, pageIds } = getSelIOChecked();
  if (pageIds.size === 0 && groupIds.size === 0 && envIds.size === 0) {
    showToast('⚠️ Nothing selected to export', 3000);
    return;
  }
  
  const rawPages = D.pages.filter(p => pageIds.has(p.id));
  const exportPages = [];

  for (const p of rawPages) {
    let widgets = p.widgets || [];
    let miroCards = p.miroCards || [];
    let vGuides = p.vGuides || [];
    let hGuides = p.hGuides || [];
    let _guidesMode = p._guidesMode || false;
    let lockedGuides = p.lockedGuides || [];
    let cellStates = p.cellStates || {};
    let mergedCells = p.mergedCells || [];
    let customCells = p.customCells || [];
    let cellGuides = p.cellGuides || {};
    let _layoutGuidesMode = p._layoutGuidesMode || false;
    let gridRows = p.gridRows || null;
    let gridCols = p.gridCols || null;
    let cellPages = p.cellPages || null;
    let slicerColSizes = p.slicerColSizes || null;
    let slicerRowSizes = p.slicerRowSizes || null;

    if (widgets.length === 0 && miroCards.length === 0 && (customCells || []).length === 0) {
      const cached = await getCachedPageDataAsync(p.id);
      if (cached) {
        widgets = cached.widgets || [];
        miroCards = cached.miroCards || [];
        vGuides = cached.vGuides || vGuides;
        hGuides = cached.hGuides || hGuides;
        _guidesMode = cached._guidesMode || _guidesMode;
        lockedGuides = cached.lockedGuides || lockedGuides;
        cellStates = cached.cellStates || cellStates;
        mergedCells = cached.mergedCells || mergedCells;
        customCells = cached.customCells || customCells;
        cellGuides = cached.cellGuides || cellGuides;
        _layoutGuidesMode = cached._layoutGuidesMode || _layoutGuidesMode;
        gridRows = cached.gridRows || gridRows;
        gridCols = cached.gridCols || gridCols;
        cellPages = cached.cellPages || cellPages;
        slicerColSizes = cached.slicerColSizes || slicerColSizes;
        slicerRowSizes = cached.slicerRowSizes || slicerRowSizes;
        p.widgets = widgets;
        p.miroCards = miroCards;
      }
    }
    exportPages.push({
      ...p,
      widgets, miroCards, vGuides, hGuides, _guidesMode, lockedGuides, cellStates, mergedCells, customCells,
      cellGuides, _layoutGuidesMode, gridRows, gridCols, cellPages, slicerColSizes, slicerRowSizes
    });
  }

  const exportData = {
    _selectiveExport: true,
    exportDate: new Date().toISOString(),
    settings: D.settings,
    environments: D.environments.filter(e => envIds.has(e.id)),
    groups: D.groups.filter(g => groupIds.has(g.id)),
    pages: exportPages
  };

  // If exporting all or most pages, run integrity check
  if (exportPages.length >= (D.pages.length * 0.7)) {
    if (!checkDataIntegrity(exportData, 'Selective Export')) return;
  }

  let totalItems = 0;
  exportPages.forEach(p => { totalItems += (p.widgets || []).length + (p.miroCards || []).length; });
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const envNames = exportData.environments.map(e => e.name).join('_') || 'selected';
  a.download = `startmine_${envNames}_${new Date().toISOString().slice(0,10)}_${totalItems}_items.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  closeSelIO();
  showToast(`📤 Exported ${exportData.pages.length} pages (${totalItems} items), ${exportData.groups.length} groups`, 3500);
}

// Export selected environments/groups/pages (or current environment) directly to Google Drive folder StartMe-Miro
async function doExportSelectedToDrive(toRoot = false) {
  const modal = document.getElementById('sel-io-modal');
  const isModalOpen = modal && modal.style.display !== 'none';

  let targetEnvs = [];
  let targetGroups = [];
  let targetPages = [];

  if (isModalOpen) {
    const { envIds, groupIds, pageIds } = getSelIOChecked();
    if (pageIds.size === 0 && groupIds.size === 0 && envIds.size === 0) {
      showToast('⚠️ يرجى تحديد العناصر المراد حفظها على Drive', 3000);
      return false;
    }
    targetEnvs = D.environments.filter(e => envIds.has(e.id));
    targetGroups = D.groups.filter(g => groupIds.has(g.id));
    targetPages = D.pages.filter(p => pageIds.has(p.id));
  } else {
    // Current environment fallback (when triggered directly via shortcut Ctrl+S)
    const curEnv = D.environments.find(e => e.id === D.curEnv) || D.environments[0];
    if (curEnv) {
      targetEnvs = [curEnv];
      targetGroups = D.groups.filter(g => g.envId === curEnv.id);
      targetPages = D.pages.filter(p => targetGroups.some(g => g.id === p.groupId));
    } else {
      targetEnvs = D.environments;
      targetGroups = D.groups;
      targetPages = D.pages;
    }
  }

  showToast('⏳ جاري تجهيز البيانات للحفظ على Google Drive (StartMe-Miro)…', 2500);
  const exportPages = [];

  for (const p of targetPages) {
    let widgets = p.widgets || [];
    let miroCards = p.miroCards || [];
    let vGuides = p.vGuides || [];
    let hGuides = p.hGuides || [];
    let _guidesMode = p._guidesMode || false;
    let lockedGuides = p.lockedGuides || [];
    let cellStates = p.cellStates || {};
    let mergedCells = p.mergedCells || [];
    let customCells = p.customCells || [];
    let cellGuides = p.cellGuides || {};
    let _layoutGuidesMode = p._layoutGuidesMode || false;
    let gridRows = p.gridRows || null;
    let gridCols = p.gridCols || null;
    let cellPages = p.cellPages || null;
    let slicerColSizes = p.slicerColSizes || null;
    let slicerRowSizes = p.slicerRowSizes || null;

    if (widgets.length === 0 && miroCards.length === 0 && (customCells || []).length === 0) {
      const cached = await getCachedPageDataAsync(p.id);
      if (cached) {
        widgets = cached.widgets || [];
        miroCards = cached.miroCards || [];
        vGuides = cached.vGuides || vGuides;
        hGuides = cached.hGuides || hGuides;
        _guidesMode = cached._guidesMode || _guidesMode;
        lockedGuides = cached.lockedGuides || lockedGuides;
        cellStates = cached.cellStates || cellStates;
        mergedCells = cached.mergedCells || mergedCells;
        customCells = cached.customCells || customCells;
        cellGuides = cached.cellGuides || cellGuides;
        _layoutGuidesMode = cached._layoutGuidesMode || _layoutGuidesMode;
        gridRows = cached.gridRows || gridRows;
        gridCols = cached.gridCols || gridCols;
        cellPages = cached.cellPages || cellPages;
        slicerColSizes = cached.slicerColSizes || slicerColSizes;
        slicerRowSizes = cached.slicerRowSizes || slicerRowSizes;
        p.widgets = widgets;
        p.miroCards = miroCards;
      }
    }
    exportPages.push({
      ...p,
      widgets, miroCards, vGuides, hGuides, _guidesMode, lockedGuides, cellStates, mergedCells, customCells,
      cellGuides, _layoutGuidesMode, gridRows, gridCols, cellPages, slicerColSizes, slicerRowSizes
    });
  }

  const exportData = {
    _selectiveExport: true,
    exportDate: new Date().toISOString(),
    settings: D.settings,
    environments: targetEnvs,
    groups: targetGroups,
    pages: exportPages
  };

  let totalItems = 0;
  exportPages.forEach(p => { totalItems += (p.widgets || []).length + (p.miroCards || []).length; });

  const envNames = exportData.environments.map(e => e.name).join('_') || 'current';
  const customFileName = `startmine_${envNames}_${new Date().toISOString().slice(0, 10)}_${totalItems}_items.json`;

  const res = await exportToGoogleDrive({
    toRoot: toRoot,
    data: exportData,
    customFileName: customFileName
  });

  if (res) {
    if (isModalOpen) closeSelIO();
    showToast(`☁️ تم الحفظ بنجاح على Google Drive (مجلد StartMe-Miro): ${customFileName}`, 5000);
  }
  return res;
}
window.doExportSelectedToDrive = doExportSelectedToDrive;

// Save current environment (or selection) to Google Drive in folder StartMe-Miro
async function saveCurrentEnvironmentToDrive() {
  return await doExportSelectedToDrive(false);
}
window.saveCurrentEnvironmentToDrive = saveCurrentEnvironmentToDrive;
window.openSelIO = openSelIO;
window.closeSelIO = closeSelIO;
window.selIOSelectAll = selIOSelectAll;
window.doSelectiveExport = doSelectiveExport;
window.handleSelIOImport = handleSelIOImport;
window.doImportFromDrive = doImportFromDrive;
if (window.SM && window.SM.ui) {
  window.SM.ui.openSelIO = openSelIO;
  window.SM.ui.closeSelIO = closeSelIO;
  window.SM.ui.selIOSelectAll = selIOSelectAll;
  window.SM.ui.doSelectiveExport = doSelectiveExport;
  window.SM.ui.handleSelIOImport = handleSelIOImport;
  window.SM.ui.doImportFromDrive = doImportFromDrive;
}

function handleSelIOImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => {
    try {
      const raw = JSON.parse(ev.target.result);
      const parsed = _parseImport(raw);
      if (!parsed) { showToast('❌ Could not read file', 3000); return; }
      openSelIO('import', parsed);
    } catch (err) {
      showToast('❌ Parse error: ' + err.message, 4000);
    }
  };
  r.readAsText(file);
  e.target.value = '';
}

async function doImportFromDrive() {
  try {
    showToast('☁️ Loading backups from Google Drive…');
    let token = await ensureGoogleToken();
    if (!token) { showToast('❌ No Google token', 3000); return; }
    const folderId = await getOrCreateDriveFolder(token);
    let listResp = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent("'" + folderId + "' in parents and trashed=false")}&orderBy=createdTime desc&fields=files(id,name,createdTime,size)&pageSize=20`,
      { headers: { 'Authorization': 'Bearer ' + token } }
    );
    if (listResp.status === 401) {
      token = await ensureGoogleTokenFresh();
      if (!token) return;
      listResp = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent("'" + folderId + "' in parents and trashed=false")}&orderBy=createdTime desc&fields=files(id,name,createdTime,size)&pageSize=20`,
        { headers: { 'Authorization': 'Bearer ' + token } }
      );
    }
    const listData = await listResp.json();
    const files = (listData.files || []).filter(f => f.name.endsWith('.json'));
    if (files.length === 0) { showToast('No backups found on Google Drive', 3000); return; }
    
    // Show file picker
    const pick = prompt('Available backups:\n' + files.map((f, i) => `${i+1}. ${f.name}`).join('\n') + '\n\nEnter number:');
    const idx = parseInt(pick) - 1;
    if (isNaN(idx) || idx < 0 || idx >= files.length) return;
    
    showToast('⬇️ Downloading ' + files[idx].name + '…');
    const dlResp = await fetch(`https://www.googleapis.com/drive/v3/files/${files[idx].id}?alt=media`, {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const raw = await dlResp.json();
    const parsed = _parseImport(raw);
    if (!parsed) { showToast('❌ Could not parse backup', 3000); return; }
    openSelIO('import', parsed);
  } catch(err) {
    showToast('❌ ' + err.message, 4000);
  }
}

function doMergeImport() {
  if (!_selIOData) return;
  const mode = document.querySelector('input[name="sel-io-mode"]:checked')?.value || 'merge';
  const { envIds, groupIds, pageIds } = getSelIOChecked();
  
  if (mode === 'replace') {
    if (!confirm('⚠️ استبدال الكل (Replace ALL) سيحذف البيانات الحالية ويستبدلها بالملف المستورد. هل أنت متأكد تماماً؟')) return;
    try { idbSet('emergency_pre_replace_backup', JSON.parse(JSON.stringify(D))); } catch (e) {}
    D = JSON.parse(JSON.stringify(_selIOData));
    sanitizeData(D);
    if (Array.isArray(D.pages)) {
      D.pages.forEach(p => { if (p && p.id) cachePageDataSafe(p.id, p); });
    }
    sv(true, true);
    switchActivePage(D.cur);
    closeSelIO();
    showToast('✅ تم استبدال البيانات بنجاح (مع حفظ نسخة طوارئ محلية)', 3500);
    return;
  }
  
  // MERGE mode — add without deleting
  const importEnvs = (_selIOData.environments || []).filter(e => envIds.has(e.id));
  const importGrps = (_selIOData.groups || []).filter(g => groupIds.has(g.id));
  const importPages = (_selIOData.pages || []).filter(p => pageIds.has(p.id));
  
  if (importPages.length === 0) { showToast('⚠️ Nothing selected', 3000); return; }
  
  // Map old IDs → new IDs to avoid conflicts
  const envIdMap = {}, grpIdMap = {}, pageIdMap = {};
  
  importEnvs.forEach(e => {
    const newId = uid();
    envIdMap[e.id] = newId;
    D.environments.push({ ...e, id: newId });
  });
  
  importGrps.forEach(g => {
    const newId = uid();
    grpIdMap[g.id] = newId;
    const newEnvId = envIdMap[g.envId] || g.envId;
    // If env doesn't exist, create one
    if (!D.environments.find(e => e.id === newEnvId)) {
      const orig = (_selIOData.environments || []).find(e => e.id === g.envId);
      const fallbackId = uid();
      envIdMap[g.envId] = fallbackId;
      D.environments.push({ id: fallbackId, name: (orig ? orig.name : 'Imported') });
    }
    D.groups.push({ ...g, id: newId, envId: envIdMap[g.envId] || newEnvId });
  });
  
  let importedCount = 0;
  importPages.forEach(p => {
    const newId = uid();
    pageIdMap[p.id] = newId;
    let newGroupId = grpIdMap[p.groupId] || p.groupId;
    // If group doesn't exist, create one
    if (!D.groups.find(g => g.id === newGroupId)) {
      const origGrp = (_selIOData.groups || []).find(g => g.id === p.groupId);
      const fallbackGid = uid();
      grpIdMap[p.groupId] = fallbackGid;
      // Find parent env
      const origEnvId = origGrp ? origGrp.envId : 'e0';
      let newEnvId = envIdMap[origEnvId] || origEnvId;
      if (!D.environments.find(e => e.id === newEnvId)) {
        newEnvId = D.environments[0]?.id || 'e0';
      }
      D.groups.push({ id: fallbackGid, name: origGrp ? origGrp.name : 'Imported', envId: newEnvId });
      newGroupId = fallbackGid;
    }
    
    let widgets = p.widgets || [];
    let miroCards = p.miroCards || [];
    if (widgets.length === 0 && miroCards.length === 0 && _selIOData.pages) {
      const orig = _selIOData.pages.find(op => op.id === p.id);
      if (orig) { widgets = orig.widgets || []; miroCards = orig.miroCards || []; }
    }
    
    D.pages.push({
      ...p,
      id: newId,
      groupId: newGroupId,
      widgets: JSON.parse(JSON.stringify(widgets)),
      miroCards: JSON.parse(JSON.stringify(miroCards))
    });
    importedCount++;
  });
  
  sanitizeData(D);
  sv(true, true);
  renderMeta();
  buildCols();
  closeSelIO();
  showToast(`✅ Merged ${importedCount} pages, ${importEnvs.length} envs`, 3000);
}

// Export to Google Drive (with Data Integrity Guard & Async Full Page Resolution)
// Export to Google Drive (with Data Integrity Guard, Root folder option, & Async Full Page Resolution)
async function exportToGoogleDrive(opts = {}) {
  const toRoot = opts.toRoot === true;
  const customData = opts.data || null;
  const customFileName = opts.customFileName || null;

  async function _doUpload(token) {
    let parents = [];
    if (toRoot) {
      parents = ['root'];
    } else {
      const folderId = await getOrCreateDriveFolder(token);
      parents = [folderId];
    }

    const exportData = customData || (await buildFullExportDataAsync());
    
    if (!customData && !checkDataIntegrity(exportData, 'Google Drive')) {
      throw new Error('Export aborted by Data Integrity Guard');
    }

    let totalItems = 0;
    (exportData.pages || []).forEach(p => {
      totalItems += (p.widgets || []).length + (p.miroCards || []).length;
    });

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 19).replace(/[T:]/g, '-');
    const fileName = customFileName || (GDRIVE_BACKUP_PREFIX + dateStr + '_' + totalItems + '_items.json');
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const metadata = { name: fileName, parents: parents, mimeType: 'application/json' };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', blob);
    const uploadResp = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
      method: 'POST', headers: { 'Authorization': 'Bearer ' + token }, body: form
    });
    return { uploadResp, fileName, totalItems, pagesCount: (exportData.pages || []).length };
  }
  try {
    showToast(toRoot ? '☁️ جاري الحفظ في الرووت على Google Drive…' : '☁️ جاري الحفظ في مجلد StartMe-Miro على Google Drive…');
    let token;
    try {
      token = await ensureGoogleToken();
    } catch (e) {
      if (e.needsAuth) {
        showToast('🔄 Google Drive authorization needed. Opening popup…');
        token = await manualGoogleReAuth();
      } else {
        throw e;
      }
    }
    if (!token) throw new Error('No Google token');

    let uploadResult;
    try {
      uploadResult = await _doUpload(token);
    } catch (uploadErr) {
      // Catch 401 anywhere in _doUpload (search folder, create folder, or upload)
      if (uploadErr.status === 401 || uploadErr.isAuthError || (uploadErr.message && (uploadErr.message.includes('401') || uploadErr.message.includes('UNAUTHENTICATED')))) {
        showToast('🔄 انتهت صلاحية الدخول — جاري تجديد تصريح Google Drive…');
        token = await manualGoogleReAuth();
        if (!token) throw new Error('Re-authentication failed');
        uploadResult = await _doUpload(token);
      } else {
        throw uploadErr;
      }
    }

    // Auto-retry on 401 in uploadResp
    if (uploadResult && uploadResult.uploadResp && uploadResult.uploadResp.status === 401) {
      showToast('🔄 Token expired — re-authenticating with Google…');
      token = await manualGoogleReAuth();
      if (!token) throw new Error('Re-authentication failed');
      uploadResult = await _doUpload(token);
    }

    if (!uploadResult.uploadResp.ok) {
      const errText = await uploadResult.uploadResp.text();
      throw new Error('Upload failed: ' + errText);
    }
    const uploadJson = await uploadResult.uploadResp.json();
    showToast(toRoot ? `✅ Saved to Google Drive (Root): ${uploadResult.totalItems} items (${uploadResult.pagesCount} pages)` : `✅ تم الحفظ في مجلد StartMe-Miro على Google Drive: ${uploadResult.totalItems} عنصر (${uploadResult.pagesCount} صفحة)`, 4000);
    console.log('[GDRIVE] Backup uploaded:', uploadJson);
    return uploadJson;
  } catch (err) {
    console.error('[GDRIVE EXPORT ERROR]', err);
    let msg = err.message || String(err);
    if (err.code === 'auth/popup-blocked') {
      msg = 'Browser popup blocked! Please allow popups for this site in your browser bar.';
    }
    showToast('❌ Drive export failed: ' + msg, 6000);
    return null;
  }
}

// Restore from Google Drive — shows list of available backups
async function restoreFromGoogleDrive() {
  try {
    showToast('☁️ Loading backups from Google Drive…');
    let token;
    try {
      token = await ensureGoogleToken();
    } catch (e) {
      if (e.needsAuth) {
        showToast('🔄 Google Drive authorization needed. Opening popup…');
        token = await manualGoogleReAuth();
      } else {
        throw e;
      }
    }
    if (!token) throw new Error('No Google token');
    const folderId = await getOrCreateDriveFolder(token);

    // List backup files in folder
    const listResp = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent("'" + folderId + "' in parents and trashed=false")}&orderBy=createdTime desc&fields=files(id,name,createdTime,size)&pageSize=50`,
      { headers: { 'Authorization': 'Bearer ' + token } }
    );
    const listData = await listResp.json();
    const files = (listData.files || []).filter(f => f.name.endsWith('.json'));

    // Build modal UI
    let modal = document.getElementById('gdrive-restore-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'gdrive-restore-modal';
      document.body.appendChild(modal);
    }

    if (files.length === 0) {
      modal.innerHTML = `
        <div class="snap-overlay" onclick="document.getElementById('gdrive-restore-modal').style.display='none'"></div>
        <div class="snap-dialog">
          <div class="snap-header"><span>☁️ Google Drive Backups</span><button class="snap-close" onclick="document.getElementById('gdrive-restore-modal').style.display='none'">✕</button></div>
          <div class="snap-body"><div style="text-align:center;padding:30px;color:rgba(255,255,255,.5)">No backups found on Google Drive.<br>Press <b>Ctrl+Shift+S</b> to create one.</div></div>
        </div>`;
      modal.style.display = 'flex';
      return;
    }

    let rowsHtml = '';
    files.forEach(f => {
      const date = new Date(f.createdTime);
      const timeStr = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' +
        date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const sizeKB = f.size ? (parseInt(f.size) / 1024).toFixed(1) + ' KB' : '';
      rowsHtml += `
        <div class="snap-row" data-fid="${f.id}">
          <div class="snap-info">
            <div class="snap-time">${timeStr}</div>
            <div class="snap-pages">${f.name} ${sizeKB ? '(' + sizeKB + ')' : ''}</div>
          </div>
          <button class="snap-restore-btn gdrive-restore-btn" data-fid="${f.id}" title="Restore this backup">Restore</button>
        </div>`;
    });

    modal.innerHTML = `
      <div class="snap-overlay" onclick="document.getElementById('gdrive-restore-modal').style.display='none'"></div>
      <div class="snap-dialog">
        <div class="snap-header"><span>☁️ Google Drive Backups</span><button class="snap-close" onclick="document.getElementById('gdrive-restore-modal').style.display='none'">✕</button></div>
        <div class="snap-body">${rowsHtml}</div>
      </div>`;
    modal.style.display = 'flex';

    // Attach click handlers
    modal.querySelectorAll('.gdrive-restore-btn').forEach(btn => {
      btn.onclick = async () => {
        const fileId = btn.dataset.fid;
        if (!confirm('Restore this backup from Google Drive?\nCurrent state will be saved as a snapshot first.')) return;
        try {
          console.log('[RESTORE] Starting Google Drive restore...');

          // Download the backup file
          showToast('☁️ Downloading backup…');
          const dlResp = await fetch(
            `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
            { headers: { 'Authorization': 'Bearer ' + token } }
          );
          const raw = await dlResp.json();

          // Parse and apply
          const imported = _parseImport(raw);
          if (!imported) {
            showToast('❌ Could not parse backup file', 3000);
            return;
          }

          // Integrity check before overwrite
          let importedCount = 0;
          (imported.pages || []).forEach(p => { importedCount += (p.widgets || []).length + (p.miroCards || []).length; });
          let currentCount = 0;
          (D.pages || []).forEach(p => { currentCount += (p.widgets || []).length + (p.miroCards || []).length; });

          if (currentCount > 50 && importedCount < Math.floor(currentCount * 0.85)) {
            const drop = currentCount - importedCount;
            const confirmMsg = `⚠️ تنبيه استعادة نسخة احتياطية (RESTORE INTEGRITY GUARD):\n\n` +
              `النسخة المحملة من Google Drive تحتوي على (${importedCount}) عنصر فقط،\n` +
              `بينما بياناتك الحالية تحتوي على (${currentCount}) عنصر!\n` +
              `هذا الإجراء سيؤدي إلى فقدان (${drop}) عنصر.\n\n` +
              `هل أنت متأكد تماماً من رغبتك في الاستعادة؟`;
            if (!confirm(confirmMsg)) {
              showToast('🛡️ تم إلغاء الاستعادة لحماية بياناتك', 4000);
              return;
            }
          }

          // Save current state first
          showToast('💾 Saving current state…');
          await saveSnapshot(true);

          D = imported;
          sanitizeData(D);
          if (D.pages) {
            D.pages.forEach(p => { cachePageDataSafe(p.id, p); });
          }
          sv(true, true);
          switchActivePage(D.cur);
          modal.style.display = 'none';
          showToast(`✅ Restored from Google Drive! (${importedCount} items)`, 3500);
        } catch (err) {
          console.error('[RESTORE FAILED]', err);
          if (typeof showToast === 'function') showToast('❌ Restore failed: ' + err.message, 8000);
          return;
        }
      };
    });

  } catch (err) {
    console.error('[GDRIVE RESTORE ERROR]', err);
    let msg = err.message || String(err);
    if (err.code === 'auth/popup-blocked') {
      msg = 'Browser popup blocked! Please check your browser address bar and allow popups for this site.';
    }
    showToast('❌ Failed to load backups: ' + msg, 6000);
  }
}

// ─── GitHub Backup System (Version Control) ───
// Token stored in localStorage to avoid GitHub Secret Scanning auto-revoking it
function getGitHubPAT(forcePrompt = false) {
  let pat = localStorage.getItem('gh_pat');
  if (!pat || forcePrompt) {
    pat = prompt('يرجى إدخال GitHub Personal Access Token (PAT):\nيتم حفظه محلياً في المتصفح للحفظ التلقائي.\n(احصل عليه من: github.com/settings/tokens)');
    if (pat && pat.trim()) {
      localStorage.setItem('gh_pat', pat.trim());
      return pat.trim();
    } else {
      return null;
    }
  }
  return pat;
}
const GITHUB_OWNER = 'osgfxman';
const GITHUB_REPO = 'startmine-backup';
const GITHUB_FILE = 'startmine_data.json';
const GITHUB_API = 'https://api.github.com';

function ghHeaders() {
  const pat = getGitHubPAT();
  if (!pat) return null;
  return {
    'Authorization': 'Bearer ' + pat,
    'Accept': 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

// Ensure repo exists, create if not
async function ensureGitHubRepo() {
  try {
    const resp = await fetch(`${GITHUB_API}/repos/${GITHUB_OWNER}/${GITHUB_REPO}`, { headers: ghHeaders() });
    if (resp.ok) return true;
  } catch (e) { /* repo doesn't exist */ }

  // Try to create repo
  try {
    const createResp = await fetch(`${GITHUB_API}/user/repos`, {
      method: 'POST',
      headers: ghHeaders(),
      body: JSON.stringify({ name: GITHUB_REPO, private: true, description: 'Startmine automatic backups', auto_init: true })
    });
    if (createResp.ok) {
      showToast('📦 Created GitHub repo: ' + GITHUB_REPO, 3000);
      return true;
    }
    const err = await createResp.json();
    throw new Error(err.message || 'Could not create repo');
  } catch (e) {
    showToast('❌ GitHub repo not found. Please create "' + GITHUB_REPO + '" manually on GitHub.', 5000);
    throw e;
  }
}

// Export to GitHub (commit with version control and data integrity check)
async function exportToGitHub(forcePrompt = false) {
  try {
    const pat = getGitHubPAT(forcePrompt);
    if (!pat) { showToast('⚠️ تم إلغاء الحفظ على GitHub (لا يوجد Token)', 3000); return null; }
    showToast('🐙 Saving to GitHub…');
    await ensureGitHubRepo();

    const exportData = await buildFullExportDataAsync();
    
    if (!checkDataIntegrity(exportData, 'GitHub Backup')) {
      return null;
    }

    let totalItems = 0;
    exportData.pages.forEach(p => {
      totalItems += (p.widgets || []).length + (p.miroCards || []).length;
    });

    const content = btoa(unescape(encodeURIComponent(JSON.stringify(exportData, null, 2))));
    const now = new Date();
    const commitMsg = `Backup ${now.toISOString().slice(0, 19).replace('T', ' ')} [${totalItems} items, ${exportData.pages.length} pages]`;

    // Get current file SHA (needed for updates)
    let sha = null;
    try {
      const getResp = await fetch(`${GITHUB_API}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE}`, { headers: ghHeaders() });
      if (getResp.status === 401) {
        localStorage.removeItem('gh_pat');
        const retry = confirm('⚠️ انتهت صلاحية GitHub Token أو أنه غير صحيح (401 Unauthorized).\nهل تريد إدخال Token جديد والمحاولة مرة أخرى؟');
        if (retry) return exportToGitHub(true);
        throw new Error('401 Unauthorized (Bad credentials)');
      }
      if (getResp.ok) {
        const fileData = await getResp.json();
        sha = fileData.sha;
      }
    } catch (e) {
      if (e.message && e.message.includes('401')) throw e;
    }

    // Create or update file
    const body = { message: commitMsg, content };
    if (sha) body.sha = sha;

    const putResp = await fetch(`${GITHUB_API}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE}`, {
      method: 'PUT',
      headers: ghHeaders(),
      body: JSON.stringify(body)
    });

    if (putResp.status === 401) {
      localStorage.removeItem('gh_pat');
      const retry = confirm('⚠️ انتهت صلاحية GitHub Token أو أنه غير صحيح (401 Unauthorized).\nهل تريد إدخال Token جديد والمحاولة مرة أخرى؟');
      if (retry) return exportToGitHub(true);
      throw new Error('401 Unauthorized (Bad credentials)');
    }

    if (!putResp.ok) {
      const errData = await putResp.json();
      throw new Error(errData.message || 'Upload failed');
    }

    const result = await putResp.json();
    showToast(`✅ Saved to GitHub: ${totalItems} items (${exportData.pages.length} pages)`, 4000);
    console.log('[GITHUB] Backup committed:', result.commit?.sha?.slice(0, 7), commitMsg);
    return result;
  } catch (err) {
    console.error('[GITHUB EXPORT ERROR]', err);
    showToast('❌ GitHub export failed: ' + err.message, 4500);
    return null;
  }
}

// Restore from GitHub — shows commit history
async function restoreFromGitHub() {
  try {
    if (!getGitHubPAT()) { showToast('❌ GitHub token required', 3000); return; }
    showToast('🐙 Loading GitHub history…');
    await ensureGitHubRepo();

    // Get commit history for the backup file
    const commitsResp = await fetch(
      `${GITHUB_API}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits?path=${GITHUB_FILE}&per_page=30`,
      { headers: ghHeaders() }
    );
    if (!commitsResp.ok) throw new Error('Could not load commit history');
    const commits = await commitsResp.json();

    // Build modal UI
    let modal = document.getElementById('github-restore-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'github-restore-modal';
      document.body.appendChild(modal);
    }

    if (commits.length === 0) {
      modal.innerHTML = `
        <div class="snap-overlay" onclick="document.getElementById('github-restore-modal').style.display='none'"></div>
        <div class="snap-dialog">
          <div class="snap-header"><span>🐙 GitHub Backups</span><button class="snap-close" onclick="document.getElementById('github-restore-modal').style.display='none'">✕</button></div>
          <div class="snap-body"><div style="text-align:center;padding:30px;color:rgba(255,255,255,.5)">No backups found on GitHub.<br>Press <b>Ctrl+Alt+G</b> to create one.</div></div>
        </div>`;
      modal.style.display = 'flex';
      return;
    }

    let rowsHtml = '';
    commits.forEach(c => {
      const date = new Date(c.commit.author.date);
      const timeStr = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' +
        date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const shortSha = c.sha.slice(0, 7);
      const itemMatch = c.commit.message.match(/\[(\d+)\s+items/);
      const badgeHtml = itemMatch ? `<span style="margin-left:6px;background:rgba(52,211,153,0.2);color:#34d399;padding:1px 6px;border-radius:8px;font-size:0.7rem;font-weight:bold;">📦 ${itemMatch[1]} items</span>` : '';
      rowsHtml += `
        <div class="snap-row" data-sha="${c.sha}">
          <div class="snap-info">
            <div class="snap-time">${timeStr} ${badgeHtml}</div>
            <div class="snap-pages">${c.commit.message} <span style="opacity:.5;font-size:.7rem">${shortSha}</span></div>
          </div>
          <button class="snap-restore-btn github-restore-btn" data-sha="${c.sha}" title="Restore this version">Restore</button>
        </div>`;
    });

    modal.innerHTML = `
      <div class="snap-overlay" onclick="document.getElementById('github-restore-modal').style.display='none'"></div>
      <div class="snap-dialog">
        <div class="snap-header"><span>🐙 GitHub Version History</span><button class="snap-close" onclick="document.getElementById('github-restore-modal').style.display='none'">✕</button></div>
        <div class="snap-body">${rowsHtml}</div>
      </div>`;
    modal.style.display = 'flex';

    // Attach click handlers
    modal.querySelectorAll('.github-restore-btn').forEach(btn => {
      btn.onclick = async () => {
        const sha = btn.dataset.sha;
        if (!confirm('Restore this version from GitHub?\nCurrent state will be saved as a snapshot first.')) return;
        try {
          showToast('🐙 Downloading version…');
          // Get file at specific commit
          const fileResp = await fetch(
            `${GITHUB_API}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE}?ref=${sha}`,
            { headers: ghHeaders() }
          );
          if (!fileResp.ok) throw new Error('Could not download version');
          const fileData = await fileResp.json();
          const raw = JSON.parse(decodeURIComponent(escape(atob(fileData.content.replace(/\n/g, '')))));

          const imported = _parseImport(raw);
          if (!imported) {
            showToast('❌ Could not parse backup file', 3000);
            return;
          }

          // Integrity check before overwrite
          let importedCount = 0;
          (imported.pages || []).forEach(p => { importedCount += (p.widgets || []).length + (p.miroCards || []).length; });
          let currentCount = 0;
          (D.pages || []).forEach(p => { currentCount += (p.widgets || []).length + (p.miroCards || []).length; });

          if (currentCount > 50 && importedCount < Math.floor(currentCount * 0.85)) {
            const drop = currentCount - importedCount;
            const confirmMsg = `⚠️ تنبيه استعادة نسخة احتياطية (RESTORE INTEGRITY GUARD):\n\n` +
              `النسخة المحملة من GitHub تحتوي على (${importedCount}) عنصر فقط،\n` +
              `بينما بياناتك الحالية تحتوي على (${currentCount}) عنصر!\n` +
              `هذا الإجراء سيؤدي إلى فقدان (${drop}) عنصر.\n\n` +
              `هل أنت متأكد تماماً من رغبتك في الاستعادة؟`;
            if (!confirm(confirmMsg)) {
              showToast('🛡️ تم إلغاء الاستعادة لحماية بياناتك', 4000);
              return;
            }
          }

          // Save current state first
          showToast('💾 Saving current state…');
          await saveSnapshot(true);

          D = imported;
          sanitizeData(D);
          if (D.pages) {
            D.pages.forEach(p => { cachePageDataSafe(p.id, p); });
          }
          sv(true, true);
          switchActivePage(D.cur);
          modal.style.display = 'none';
          showToast(`✅ Restored from GitHub! (${importedCount} items)`, 3500);
        } catch (err) {
          console.error('[GITHUB RESTORE ERROR]', err);
          showToast('❌ Restore failed: ' + err.message, 4000);
        }
      };
    });
  } catch (err) {
    console.error('[GITHUB RESTORE ERROR]', err);
    showToast('❌ Failed to load GitHub history: ' + err.message, 4000);
  }
}

// ─── Save All: Firebase Snapshot + Google Drive + GitHub ───
async function saveAllBackups() {
  showToast('🔄 جاري حفظ النسخ الاحتياطية في جميع الأماكن (Firebase + Drive + GitHub)…', 4000);
  const results = { firebase: false, drive: false, github: false };

  // 1. Firebase Snapshot
  try {
    await saveSnapshot(false);
    results.firebase = true;
  } catch (e) { console.error('[SAVE ALL] Firebase failed:', e); }

  // 2. Google Drive
  try {
    const drv = await exportToGoogleDrive();
    if (drv) results.drive = true;
  } catch (e) { console.error('[SAVE ALL] Drive failed:', e); }

  // 3. GitHub
  try {
    const gh = await exportToGitHub();
    if (gh) results.github = true;
  } catch (e) { console.error('[SAVE ALL] GitHub failed:', e); }

  const icons = [
    results.firebase ? '✅' : '❌',
    results.drive ? '✅' : '❌',
    results.github ? '✅' : '❌'
  ];
  const allOk = results.firebase && results.drive && results.github;
  showToast(
    (allOk ? '✅ تم حفظ جميع النسخ بنجاح!\n' : '⚠️ تقرير الحفظ الشامل:\n') +
    `Firebase: ${icons[0]} | Google Drive: ${icons[1]} | GitHub: ${icons[2]}`,
    allOk ? 4000 : 7000
  );
  return results;
}


document.getElementById('bg-btn').onclick = () => {
  const pg = cp();
  if (pg.bgType === 'solid' && pg.bg) {
    document.getElementById('bg-solid-hex').value = pg.bg;
    document.getElementById('bg-solid-picker').value = pg.bg;
    switchBgTab('solid');
  } else if (pg.bgType === 'gradient' && pg.bg) {
    document.getElementById('bg-grad-custom').value = pg.bg;
    switchBgTab('gradient');
  } else if (pg.bgType === 'image' && pg.bg) {
    switchBgTab('image');
  } else {
    switchBgTab('solid');
  }

  // Populate Ribbon Color settings
  const useRibbon = !!(D.settings && D.settings.useRibbonBg);
  const ribbonColor = (D.settings && D.settings.ribbonBg) || '#121420';
  const cb = document.getElementById('bg-ribbon-use');
  const picker = document.getElementById('bg-ribbon-picker');
  const hexInput = document.getElementById('bg-ribbon-hex');
  if (cb && picker && hexInput) {
    cb.checked = useRibbon;
    picker.value = ribbonColor.startsWith('#') && ribbonColor.length >= 7 ? ribbonColor : '#121420';
    hexInput.value = ribbonColor;
    const row = document.getElementById('bg-ribbon-color-row');
    if (row) {
      row.style.opacity = useRibbon ? '1' : '0.5';
      row.style.pointerEvents = useRibbon ? 'auto' : 'none';
    }
  }

  openM('m-bg');
};

// ─── Dual-View Engine: Miro Canvas ⟷ Start.me Multi-Column Dashboard ───
function convertMiroCardsToWidgets(miroCards, numCols) {
  numCols = Math.max(1, numCols || 3);
  // Sort cards spatially: top to bottom, then left to right
  const sorted = [...(miroCards || [])].sort((a, b) => {
    const yDiff = (a.y || 0) - (b.y || 0);
    if (Math.abs(yDiff) > 80) return yDiff;
    return (a.x || 0) - (b.x || 0);
  });

  const widgets = [];
  let colIdx = 0;
  sorted.forEach(c => {
    if (!c) return;
    if (c.type === 'bwidget') {
      widgets.push({
        id: c.id || uid(),
        type: 'bookmarks',
        title: c.title || 'Bookmarks',
        emoji: c.emoji || '📌',
        color: c.color ? { ...c.color } : { ...DEF_COLOR },
        col: colIdx % numCols,
        display: c.display || 'spark',
        size: c.size || 'md',
        items: Array.isArray(c.items) ? JSON.parse(JSON.stringify(c.items)) : []
      });
      colIdx++;
    } else if (c.type === 'sticky') {
      widgets.push({
        id: c.id || uid(),
        type: 'note',
        title: c.title || 'Note',
        emoji: '📝',
        color: c.color ? { ...c.color } : { ...DEF_COLOR },
        col: colIdx % numCols,
        content: c.content || c.text || ''
      });
      colIdx++;
    } else if (c.type === 'text') {
      widgets.push({
        id: c.id || uid(),
        type: 'note',
        title: c.title || 'Text Note',
        emoji: '📄',
        color: c.color ? { ...c.color } : { ...DEF_COLOR },
        col: colIdx % numCols,
        content: c.content || ''
      });
      colIdx++;
    } else if (c.type === 'todo') {
      widgets.push({
        id: c.id || uid(),
        type: 'todo',
        title: c.title || 'To-Do',
        emoji: '✅',
        color: c.color ? { ...c.color } : { ...DEF_COLOR },
        col: colIdx % numCols,
        items: Array.isArray(c.items) ? JSON.parse(JSON.stringify(c.items)) : []
      });
      colIdx++;
    }
  });
  return widgets;
}

function convertWidgetsToMiroCards(widgets) {
  const miroCards = [];
  const startX = 100;
  const startY = 100;
  const gap = 40;
  let cursX = startX;
  let cursY = startY;
  let rowMaxH = 0;
  const colsPerRow = 4;
  let added = 0;

  // Sort widgets by column, then natural order
  const sorted = [...(widgets || [])].sort((a, b) => (a.col || 0) - (b.col || 0));

  sorted.forEach(w => {
    if (!w) return;
    if (w.type === 'bookmarks' || w.type === 'list' || (!w.type && w.items)) {
      const items = Array.isArray(w.items) ? JSON.parse(JSON.stringify(w.items)) : [];
      const wCols = 6;
      const itemPx = 94;
      const reqRows = Math.ceil(items.length / wCols);
      const cardW = 540;
      const cardH = Math.max(200, 70 + (reqRows * itemPx));

      miroCards.push({
        id: w.id || uid(),
        type: 'bwidget',
        wType: 'bookmarks',
        title: w.title || 'Bookmarks',
        emoji: w.emoji || '📌',
        content: '',
        items: items,
        color: w.color ? { ...w.color } : { ...DEF_COLOR },
        x: cursX,
        y: cursY,
        w: cardW,
        h: cardH,
        display: w.display || 'spark',
        size: w.size || 'md'
      });
      cursX += cardW + gap;
      rowMaxH = Math.max(rowMaxH, cardH);
      added++;
      if (added % colsPerRow === 0) {
        cursX = startX;
        cursY += rowMaxH + gap;
        rowMaxH = 0;
      }
    } else if (w.type === 'note') {
      const cardW = 320;
      const cardH = 260;
      miroCards.push({
        id: w.id || uid(),
        type: 'sticky',
        title: w.title || 'Note',
        emoji: '📝',
        content: w.content || '',
        text: w.content || '',
        color: w.color ? { ...w.color } : { ...DEF_COLOR },
        x: cursX,
        y: cursY,
        w: cardW,
        h: cardH
      });
      cursX += cardW + gap;
      rowMaxH = Math.max(rowMaxH, cardH);
      added++;
      if (added % colsPerRow === 0) {
        cursX = startX;
        cursY += rowMaxH + gap;
        rowMaxH = 0;
      }
    } else if (w.type === 'todo') {
      const items = Array.isArray(w.items) ? JSON.parse(JSON.stringify(w.items)) : [];
      const cardW = 340;
      const cardH = Math.max(240, 60 + items.length * 36);
      miroCards.push({
        id: w.id || uid(),
        type: 'todo',
        title: w.title || 'To-Do',
        emoji: '✅',
        items: items,
        color: w.color ? { ...w.color } : { ...DEF_COLOR },
        x: cursX,
        y: cursY,
        w: cardW,
        h: cardH
      });
      cursX += cardW + gap;
      rowMaxH = Math.max(rowMaxH, cardH);
      added++;
      if (added % colsPerRow === 0) {
        cursX = startX;
        cursY += rowMaxH + gap;
        rowMaxH = 0;
      }
    }
  });

  return miroCards;
}

function syncMiroBookmarksToWidgets(miroCards, widgets, numCols) {
  numCols = Math.max(1, numCols || 3);
  (miroCards || []).forEach(c => {
    if (!c || c.type !== 'bwidget') return;
    let matchW = widgets.find(w => w.id === c.id || (w.title && c.title && w.title.trim().toLowerCase() === c.title.trim().toLowerCase()));
    if (matchW) {
      if (c.color) matchW.color = { ...c.color };
      if (c.display) matchW.display = c.display;
      if (c.size) matchW.size = c.size;
      if (!Array.isArray(matchW.items)) matchW.items = [];
      const existingUrls = new Set(matchW.items.map(it => (it.url || '').trim().toLowerCase()));
      (c.items || []).forEach(it => {
        const u = (it.url || '').trim().toLowerCase();
        if (u && !existingUrls.has(u)) {
          matchW.items.push({ ...it });
          existingUrls.add(u);
        }
      });
    } else {
      // Entirely new bwidget created on Miro canvas -> add as widget to StartMe!
      widgets.push({
        id: c.id || uid(),
        type: 'bookmarks',
        title: c.title || 'Bookmarks',
        emoji: c.emoji || '📌',
        color: c.color ? { ...c.color } : { ...DEF_COLOR },
        col: widgets.length % numCols,
        display: c.display || 'spark',
        size: c.size || 'md',
        items: Array.isArray(c.items) ? JSON.parse(JSON.stringify(c.items)) : []
      });
    }
  });
}

function syncWidgetsBookmarksToMiro(widgets, miroCards) {
  (widgets || []).forEach(w => {
    if (!w || w.type !== 'bookmarks') return;
    let matchC = miroCards.find(c => c.id === w.id || (c.title && w.title && c.title.trim().toLowerCase() === w.title.trim().toLowerCase()));
    if (matchC) {
      if (w.color) matchC.color = { ...w.color };
      if (w.display) matchC.display = w.display;
      if (w.size) matchC.size = w.size;
      if (!Array.isArray(matchC.items)) matchC.items = [];
      const existingUrls = new Set(matchC.items.map(it => (it.url || '').trim().toLowerCase()));
      let addedToCard = false;
      (w.items || []).forEach(it => {
        const u = (it.url || '').trim().toLowerCase();
        if (u && !existingUrls.has(u)) {
          matchC.items.push({ ...it });
          existingUrls.add(u);
          addedToCard = true;
        }
      });
      if (addedToCard) {
        const wCols = 6;
        const itemPx = 94;
        const reqRows = Math.ceil(matchC.items.length / wCols);
        matchC.h = Math.max(matchC.h || 200, 70 + (reqRows * itemPx));
      }
    } else {
      // New widget created in StartMe -> place neatly on Miro canvas!
      let maxX = 100;
      miroCards.forEach(c => {
        const r = (c.x || 0) + (c.w || 300);
        if (r > maxX) maxX = r;
      });
      const items = Array.isArray(w.items) ? JSON.parse(JSON.stringify(w.items)) : [];
      const wCols = 6;
      const itemPx = 94;
      const reqRows = Math.ceil(items.length / wCols);
      const cardW = 540;
      const cardH = Math.max(200, 70 + (reqRows * itemPx));
      miroCards.push({
        id: w.id || uid(),
        type: 'bwidget',
        wType: 'bookmarks',
        title: w.title || 'Bookmarks',
        emoji: w.emoji || '📌',
        content: '',
        items: items,
        color: w.color ? { ...w.color } : { ...DEF_COLOR },
        x: maxX + 40,
        y: 100,
        w: cardW,
        h: cardH,
        display: w.display || 'spark',
        size: w.size || 'md'
      });
    }
  });
}

function getEnvPageType(envId) {
  if (!envId) envId = D.curEnv;
  const env = (D.environments || []).find(e => e && e.id === envId);
  if (env && env.pageType) return env.pageType;
  if (D.settings && D.settings.envPageTypes && D.settings.envPageTypes[envId]) {
    return D.settings.envPageTypes[envId];
  }
  // Check pages belonging to this environment
  const envGroups = (D.groups || []).filter(g => g && g.envId === envId);
  const envGroupIds = new Set(envGroups.map(g => g.id));
  const firstPg = (D.pages || []).find(p => p && envGroupIds.has(p.groupId) && p.pageType !== 'slicer' && !p.id.startsWith('time_'));
  if (firstPg && firstPg.pageType) {
    return firstPg.pageType;
  }
  return D.settings?.defaultPageType || 'miro';
}

function setEnvPageType(envId, pageType) {
  if (!envId) envId = D.curEnv;
  const env = (D.environments || []).find(e => e && e.id === envId);
  if (env) env.pageType = pageType;
  if (!D.settings) D.settings = {};
  if (!D.settings.envPageTypes) D.settings.envPageTypes = {};
  D.settings.envPageTypes[envId] = pageType;
  D.settings.defaultPageType = pageType;
}

function updatePageTypeToggleUI(envId) {
  if (!envId) envId = D.curEnv;
  const curType = getEnvPageType(envId);
  const isStartMe = (curType === 'web' || curType === 'startme');
  const cb = document.getElementById('page-type-toggle-cb');
  const lbl = document.getElementById('page-type-label');
  if (cb) cb.checked = isStartMe;
  if (lbl) lbl.textContent = isStartMe ? 'StartMe' : 'Miro';
}

async function setEnvironmentPageView(targetMode, targetEnvId) {
  if (!targetEnvId) targetEnvId = D.curEnv;
  const isStartMe = (targetMode === 'web' || targetMode === 'startme');
  const newType = isStartMe ? 'web' : 'miro';

  setEnvPageType(targetEnvId, newType);
  updatePageTypeToggleUI(targetEnvId);

  const curEnvObj = (D.environments || []).find(e => e && e.id === targetEnvId);
  const envName = curEnvObj ? curEnvObj.name : 'البيئة الحالية';

  // Find all pages belonging to this environment
  const envGroups = (D.groups || []).filter(g => g && g.envId === targetEnvId);
  const envGroupIds = new Set(envGroups.map(g => g.id));
  const targetPages = (D.pages || []).filter(p => p && envGroupIds.has(p.groupId) && p.pageType !== 'slicer');

  let convertedCount = 0;
  for (const p of targetPages) {
    if (!p || (p.id && p.id.startsWith('time_'))) continue;

    // Ensure page data is retrieved from memory/IndexedDB
    if ((!p.widgets || p.widgets.length === 0) && (!p.miroCards || p.miroCards.length === 0)) {
      if (typeof getCachedPageDataAsync === 'function') {
        try {
          const cached = await getCachedPageDataAsync(p.id);
          if (cached) {
            if (cached.widgets && cached.widgets.length > 0) p.widgets = cached.widgets;
            if (cached.miroCards && cached.miroCards.length > 0) p.miroCards = cached.miroCards;
            if (cached.cols !== undefined) p.cols = cached.cols;
          }
        } catch (e) {}
      }
    }

    if (!p.widgets) p.widgets = [];
    if (!p.miroCards) p.miroCards = [];

    if (isStartMe) {
      // ─── Switching to StartMe View ───
      p.pageType = 'web';

      if (p.widgets.length === 0 && p.miroCards.length > 0) {
        p.widgets = convertMiroCardsToWidgets(p.miroCards, p.cols || 3);
      } else if (p.widgets.length > 0 && p.miroCards.length > 0) {
        syncMiroBookmarksToWidgets(p.miroCards, p.widgets, p.cols || 3);
      }
    } else {
      // ─── Switching to Miro View ───
      p.pageType = 'miro';

      if (p.miroCards.length === 0 && p.widgets.length > 0) {
        p.miroCards = convertWidgetsToMiroCards(p.widgets);
      } else if (p.miroCards.length > 0 && p.widgets.length > 0) {
        syncWidgetsBookmarksToMiro(p.widgets, p.miroCards);
      }
    }

    p.ts = Date.now();
    if (typeof cachePageDataSafe === 'function') {
      cachePageDataSafe(p.id, p);
    }
    convertedCount++;
  }

  sanitizeData(D);
  sv(true, true);
  renderMeta();
  switchActivePage(D.cur);

  if (typeof showToast === 'function') {
    if (isStartMe) {
      showToast(`📑 بيئة "${envName}": تم ضبط العرض على وضع Start.me (${convertedCount} صفحة، محفوظ للبيئة)!`, 4000);
    } else {
      showToast(`🎨 بيئة "${envName}": تم ضبط العرض على كنفاس Miro (${convertedCount} صفحة، واسترجاع مواقع الكروت بدقة)!`, 4000);
    }
  }
}

function setGlobalPageView(targetMode, targetEnvId) {
  return setEnvironmentPageView(targetMode, targetEnvId);
}

window.getEnvPageType = getEnvPageType;
window.setEnvPageType = setEnvPageType;
window.updatePageTypeToggleUI = updatePageTypeToggleUI;
window.setEnvironmentPageView = setEnvironmentPageView;
window.setGlobalPageView = setGlobalPageView;
window.convertMiroCardsToWidgets = convertMiroCardsToWidgets;
window.convertWidgetsToMiroCards = convertWidgetsToMiroCards;

const pageTypeToggleCb = document.getElementById('page-type-toggle-cb');
if (pageTypeToggleCb) {
  pageTypeToggleCb.onchange = () => {
    const isStartMe = pageTypeToggleCb.checked;
    setEnvironmentPageView(isStartMe ? 'web' : 'miro', D.curEnv);
  };
}

function switchBgTab(t) {
  document
    .querySelectorAll('.bg-tab')
    .forEach((el) => el.classList.toggle('sel', el.dataset.bt === t));
  document
    .querySelectorAll('.bg-panel')
    .forEach((el) => el.classList.toggle('show', el.id === 'bg-p-' + t));
  _bgTempType = t;
}
document
  .querySelectorAll('.bg-tab')
  .forEach((el) => (el.onclick = () => switchBgTab(el.dataset.bt)));

function buildBgSwatches() {
  const c = document.getElementById('bg-solid-swatches');
  c.innerHTML = '';
  BG_SOLID_SWATCHES.forEach((hex) => {
    const s = document.createElement('div');
    s.className = 'bg-sw';
    s.style.background = hex;
    s.title = hex;
    s.onclick = () => {
      document.querySelectorAll('.bg-sw').forEach((x) => x.classList.remove('sel'));
      s.classList.add('sel');
      document.getElementById('bg-solid-hex').value = hex;
      document.getElementById('bg-solid-picker').value = hex;
    };
    c.appendChild(s);
  });
  const gc = document.getElementById('bg-grad-swatches');
  gc.innerHTML = '';
  BG_GRADIENTS.forEach((g) => {
    const s = document.createElement('div');
    s.className = 'bg-gr-sw';
    s.style.background = g;
    s.onclick = () => {
      document.querySelectorAll('.bg-gr-sw').forEach((x) => x.classList.remove('sel'));
      s.classList.add('sel');
      document.getElementById('bg-grad-custom').value = g;
    };
    gc.appendChild(s);
  });
}

const ribbonUse = document.getElementById('bg-ribbon-use');
if (ribbonUse) {
  ribbonUse.onchange = function () {
    const row = document.getElementById('bg-ribbon-color-row');
    if (row) {
      row.style.opacity = this.checked ? '1' : '0.5';
      row.style.pointerEvents = this.checked ? 'auto' : 'none';
    }
  };
}
const ribbonPicker = document.getElementById('bg-ribbon-picker');
if (ribbonPicker) {
  ribbonPicker.oninput = function () {
    const hexInput = document.getElementById('bg-ribbon-hex');
    if (hexInput) hexInput.value = this.value;
  };
}
const ribbonHex = document.getElementById('bg-ribbon-hex');
if (ribbonHex) {
  ribbonHex.oninput = function () {
    const picker = document.getElementById('bg-ribbon-picker');
    const val = this.value.trim();
    if (picker && /^#[0-9a-fA-F]{6}$/.test(val)) {
      picker.value = val;
    }
  };
}
const ribbonClr = document.getElementById('bg-ribbon-clr');
if (ribbonClr) {
  ribbonClr.onclick = function () {
    const picker = document.getElementById('bg-ribbon-picker');
    const hexInput = document.getElementById('bg-ribbon-hex');
    if (picker) picker.value = '#121420';
    if (hexInput) hexInput.value = '#121420';
  };
}

document.getElementById('bg-solid-picker').oninput = function () {
  document.getElementById('bg-solid-hex').value = this.value;
};
document.getElementById('bg-solid-hex').oninput = function () {
  if (/^#[0-9a-fA-F]{6}$/.test(this.value))
    document.getElementById('bg-solid-picker').value = this.value;
};
document.getElementById('bg-solid-op').oninput = function () {
  document.getElementById('bg-solid-op-v').textContent = this.value;
};

document.getElementById('bg-up').onchange = function (e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => {
    const base64 = ev.target.result;
    document.getElementById('bg-img-preview').style.display = 'block';
    document.getElementById('bg-img-prev-el').src = base64;
    // Upload to imgbb for persistent URL (compressed)
    const btn = document.getElementById('ok-bg');
    btn.textContent = 'Uploading…';
    btn.disabled = true;
    // Use uploadToImgBB if available (has compression), else direct
    const doUpload = typeof uploadToImgBB === 'function'
      ? uploadToImgBB(base64)
      : fetch('https://api.imgbb.com/1/upload?key=129f1b49da234235959ee4405ac9ebb1', {
          method: 'POST', body: (() => { const fd = new FormData(); fd.append('image', base64.split(',')[1]); return fd; })()
        }).then(r => r.json()).then(d => d.success ? d.data.url : null).catch(() => null);
    doUpload.then(url => {
      if (url) {
        _bgTempValue = url;
        btn.textContent = 'Apply';
        btn.disabled = false;
      } else {
        _bgTempValue = null;
        btn.textContent = '⚠️ Upload Failed';
        btn.disabled = false;
        if (typeof showToast === 'function') showToast('⚠️ Background upload failed.', 3000);
      }
    });
  };
  r.readAsDataURL(f);
  this.value = '';
};

document.getElementById('ok-bg').onclick = () => {
  const pg = cp();
  const t = _bgTempType;
  if (t === 'solid') {
    const hex = document.getElementById('bg-solid-hex').value.trim() || '#0d0f18';
    const op = +document.getElementById('bg-solid-op').value / 100;
    const r = parseInt(hex.slice(1, 3), 16),
      g = parseInt(hex.slice(3, 5), 16),
      b = parseInt(hex.slice(5, 7), 16);
    pg.bg = `rgba(${r},${g},${b},${op})`;
    pg.bgType = 'solid';
  } else if (t === 'gradient') {
    const g = document.getElementById('bg-grad-custom').value.trim();
    if (g) {
      pg.bg = g;
      pg.bgType = 'gradient';
    }
  } else if (t === 'image' && _bgTempValue) {
    pg.bg = _bgTempValue;
    pg.bgType = 'image';
  }

  // Save Ribbon Color settings
  if (!D.settings) D.settings = {};
  const useRibbonEl = document.getElementById('bg-ribbon-use');
  const ribbonHexEl = document.getElementById('bg-ribbon-hex');
  if (useRibbonEl && ribbonHexEl) {
    D.settings.useRibbonBg = useRibbonEl.checked;
    D.settings.ribbonBg = ribbonHexEl.value.trim() || '#121420';
  }

  sv();
  applyBG();
  applyContrast();
  closeM('m-bg');
  _bgTempValue = '';
};

document.getElementById('bg-clr-btn').onclick = () => {
  cp().bg = '';
  cp().bgType = 'none';
  sv();
  applyBG();
  closeM('m-bg');
};

function applyBG() {
  const b = document.getElementById('bgl'),
    pg = cp();
  if (!pg.bg) {
    b.style.cssText =
      'background:radial-gradient(ellipse 70% 50% at 50% -5%,rgba(108,143,255,.1) 0%,transparent 65%),' +
      getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    b.style.backgroundSize = '';
    b.style.backgroundPosition = '';
    return;
  }
  if (pg.bgType === 'image') {
    b.style.background = `url('${pg.bg}') center/cover no-repeat`;
  } else {
    b.style.background = pg.bg;
    b.style.backgroundSize = 'cover';
    b.style.backgroundPosition = 'center';
  }
}

const $si = () => document.getElementById('si');
const $sr = () => document.getElementById('sr');
let srIdx = -1,
  srTimer = null;
function allBm() {
  const r = [];
  for (const pg of D.pages)
    for (const w of pg.widgets || []) {
      if (!w.items) continue;
      for (const bm of w.type === 'todo' ? [] : w.items)
        r.push({ ...bm, _pg: pg.name, _pid: pg.id });
    }
  return r;
}

$si().addEventListener('input', (e) => {
  clearTimeout(srTimer);
  srTimer = setTimeout(() => renderSR(e.target.value.trim()), 80);
});
$si().addEventListener('keydown', (e) => {
  const c = $sr();
  const items = c.querySelectorAll('.sr-it');
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    srIdx = Math.min(srIdx + 1, items.length - 1);
    items.forEach((el, i) => el.classList.toggle('foc', i === srIdx));
    return;
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    srIdx = Math.max(srIdx - 1, -1);
    items.forEach((el, i) => el.classList.toggle('foc', i === srIdx));
    return;
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    const q = $si().value.trim();
    if (!q) return;
    if (srIdx >= 0 && items[srIdx]) {
      items[srIdx].click();
      $si().value = '';
      c.classList.remove('show');
      return;
    }
    const eng = ENGINES.find((e2) => e2.k === D.settings.engine) || ENGINES[1];
    const url = eng.url
      ? eng.url + encodeURIComponent(q)
      : 'https://www.google.com/search?q=' + encodeURIComponent(q);
    window.open(url, '_blank');
    $si().value = '';
    c.classList.remove('show');
  }
  if (e.key === 'Escape') {
    c.classList.remove('show');
    $si().blur();
  }
});


// Moved to toolbar.js;

// Moved to toolbar.js;

document.getElementById('imp-json').onchange = function (e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = async (ev) => {
    try {
      const raw = JSON.parse(ev.target.result);
      const imported = _parseImport(raw);
      if (!imported) {
        alert('Could not read file.');
        return;
      }
      if (!confirm('⚠️ هل تريد استبدال البيانات الحالية بهذا الملف؟\n(سيتم حفظ نسخة احتياطية طارئة من بياناتك الحالية قبل الاستيراد)')) {
        return;
      }
      try {
        if (typeof saveSnapshot === 'function') await saveSnapshot(true);
        if (typeof idbSet === 'function') await idbSet('emergency_pre_import_backup', { ts: Date.now(), data: JSON.parse(JSON.stringify(D)) });
      } catch (bakErr) {}
      D = imported;
      sanitizeData(D); // Force sanitize on imported JSON before saving
      if (Array.isArray(D.pages)) {
        D.pages.forEach(p => { if (p && typeof cachePageDataSafe === 'function') cachePageDataSafe(p.id, p); });
      }
      sv(true, true); // Immediate Save All
      switchActivePage(D.cur);
      alert('Imported successfully!');
    } catch (err) {
      alert('Parse error: ' + err.message);
    }
  };
  r.readAsText(file);
  this.value = '';
  document.getElementById('io-pop').classList.remove('open');
};

document.getElementById('imp-csv').onchange = function (e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => {
    _importCSV(ev.target.result);
  };
  r.readAsText(file);
  this.value = '';
  document.getElementById('io-pop').classList.remove('open');
};

function _parseImport(raw) {
  if (raw.settings && raw.pages && Array.isArray(raw.pages) && raw.pages[0]?.widgets) {
    if (!raw.groups) {
      raw.groups = [{ id: 'g0', name: 'Imported Group' }];
      raw.curGroup = 'g0';
      raw.pages.forEach((p) => (p.groupId = 'g0'));
    }
    return raw;
  }
  if (raw.pages && Array.isArray(raw.pages)) {
    const result = JSON.parse(JSON.stringify(DEF));
    result.pages = [];
    result.groups = [{ id: 'g0', name: 'Imported Group' }];
    result.curGroup = 'g0';
    raw.pages.forEach((pg, pi) => {
      const newPg = {
        id: uid(),
        groupId: 'g0',
        name: pg.title || pg.name || 'Page ' + (pi + 1),
        cols: 3,
        bg: '',
        bgType: 'none',
        widgets: [],
      };
      const sections = pg.sections || pg.tabs || pg.widgets || [];
      sections.forEach((sec, si) => {
        const bms = sec.bookmark_collection?.bookmarks || sec.items || sec.bookmarks || [];
        if (bms.length) {
          const w = {
            id: uid(),
            col: si % 3,
            title: sec.title || sec.settings?.title || 'Imported',
            emoji: '📌',
            type: 'bookmarks',
            display: 'auto',
            size: 'md',
            vis: 'all',
            color: { ...DEF_COLOR },
            items: [],
          };
          bms.forEach((bm) =>
            w.items.push({
              id: uid(),
              label: bm.title || bm.name || bm.label || '',
              url: bm.url || '',
              emoji: '',
            }),
          );
          newPg.widgets.push(w);
        }
      });
      result.pages.push(newPg);
    });
    if (result.pages.length) return result;
  }
  if (Array.isArray(raw)) {
    const result = JSON.parse(JSON.stringify(DEF));
    result.groups = [{ id: 'g0', name: 'Imported Group', envId: result.environments[0].id }];
    result.curGroup = 'g0';
    result.pages[0].groupId = 'g0';
    const w = {
      id: uid(),
      col: 0,
      title: 'Imported',
      emoji: '📥',
      type: 'bookmarks',
      display: 'auto',
      size: 'md',
      vis: 'all',
      color: { ...DEF_COLOR },
      items: [],
    };
    raw.forEach((bm) => {
      if (bm.url)
        w.items.push({
          id: uid(),
          label: bm.title || bm.label || bm.name || bm.url,
          url: bm.url,
          emoji: '',
        });
    });
    if (w.items.length) {
      result.pages[0].widgets.push(w);
      return result;
    }
  }
  return null;
}

function _importCSV(text) {
  function parseCSVLine(line) {
    const cols = [];
    let cur = '',
      inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        cols.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    cols.push(cur.trim());
    return cols.map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"'));
  }
  const lines = text.trim().split(/\r?\n/);
  const result = JSON.parse(JSON.stringify(DEF));
  result.pages = [];
  result.groups = [{ id: 'g0', name: 'Imported CSV', envId: result.environments[0].id }];
  result.curGroup = 'g0';
  const pagesMap = {},
    widgetsMap = {};
  let count = 0;
  lines.forEach((line, i) => {
    if (i === 0) {
      const h = line.toLowerCase();
      if (h.includes('title') || h.includes('url')) return;
    }
    const cols = parseCSVLine(line);
    const label = (cols[0] || '').trim(),
      url = (cols[1] || '').trim();
    const wName = (cols[2] || 'Imported').trim(),
      pName = (cols[3] || 'Imported').trim();
    if (!url || !url.startsWith('http')) return;
    if (!pagesMap[pName]) {
      pagesMap[pName] = {
        id: uid(),
        groupId: 'g0',
        name: pName,
        cols: 3,
        bg: '',
        bgType: 'none',
        widgets: [],
      };
      result.pages.push(pagesMap[pName]);
    }
    const wKey = pagesMap[pName].id + '_' + wName;
    if (!widgetsMap[wKey]) {
      const colIdx =
        Object.keys(widgetsMap).filter((k) => k.startsWith(pagesMap[pName].id + '_')).length % 3;
      widgetsMap[wKey] = {
        id: uid(),
        col: colIdx,
        title: wName,
        emoji: '📌',
        type: 'bookmarks',
        display: 'auto',
        size: 'md',
        vis: 'all',
        color: { ...DEF_COLOR },
        items: [],
      };
      pagesMap[pName].widgets.push(widgetsMap[wKey]);
    }
    widgetsMap[wKey].items.push({ id: uid(), label, url, emoji: '' });
    count++;
  });
  if (count > 0) {
    if (result.pages.length === 0) result.pages = JSON.parse(JSON.stringify(DEF)).pages;
    if (!confirm(`⚠️ سيتم استيراد (${count}) رابط من ملف CSV.\nاضغط OK لدمجها كصفحات جديدة مع بياناتك الحالية، أو Cancel للإلغاء.`)) return;
    try {
      if (typeof idbSet === 'function') idbSet('emergency_pre_csv_backup', { ts: Date.now(), data: JSON.parse(JSON.stringify(D)) });
    } catch (e) {}
    const csvGroupId = uid();
    const curEnvId = D.curEnv || (D.environments && D.environments[0] ? D.environments[0].id : 'e0');
    D.groups.push({ id: csvGroupId, name: 'Imported CSV', envId: curEnvId });
    result.pages.forEach(p => {
      p.groupId = csvGroupId;
      D.pages.push(p);
      if (typeof cachePageDataSafe === 'function') cachePageDataSafe(p.id, p);
    });
    D.curGroup = csvGroupId;
    if (result.pages[0]) D.cur = result.pages[0].id;
    sv(true, true);
    renderAll();
    alert('CSV imported! ' + count + ' bookmarks loaded.');
  } else alert('No valid bookmarks found.');
}

// ─── Start.me HTML Parser Engine ───
function parseStartMeHTML(htmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');
  const topDL = doc.querySelector('body > DL') || doc.querySelector('DL');
  if (!topDL) {
    throw new Error('الملف غير صالح أو لا يحتوي على بنية بوكمارك Start.me (<DL>).');
  }

  const pages = [];
  const topItems = topDL.children;
  for (let i = 0; i < topItems.length; i++) {
    const dt = topItems[i];
    if (dt.tagName !== 'DT') continue;
    const h3 = dt.querySelector(':scope > H3');
    if (!h3) continue;
    const isPage = h3.getAttribute('PAGE') === 'true' || h3.getAttribute('page') === 'true' || h3.hasAttribute('PAGE') || dt.querySelector(':scope > DL');
    if (!isPage) continue;

    const pageName = h3.textContent.trim() || 'Imported Board';
    const page = {
      id: uid(),
      groupId: 'g0',
      name: pageName,
      pageType: 'miro',
      miroCards: [],
      zoom: 100,
      panX: 0,
      panY: 0,
      bg: '',
      bgType: 'none',
      tabColor: '',
      widgets: []
    };

    const pageDL = dt.querySelector(':scope > DL');
    if (pageDL) {
      const startX = 100;
      const startY = 100;
      const gap = 40;
      let cursX = startX;
      let cursY = startY;
      let rowMaxH = 0;
      const colsPerRow = 4;
      let addedCount = 0;

      const pageDTs = pageDL.children;
      const looseItems = [];
      for (let j = 0; j < pageDTs.length; j++) {
        const wdt = pageDTs[j];
        if (wdt.tagName !== 'DT') continue;
        const wh3 = wdt.querySelector(':scope > H3');
        if (!wh3) {
          const directA = wdt.querySelector(':scope > A');
          if (directA) {
            const href = directA.getAttribute('HREF') || '';
            if (href && href.startsWith('http')) {
              looseItems.push({
                id: uid(),
                label: directA.textContent.trim().slice(0, 80),
                url: href,
                emoji: ''
              });
            }
          }
          continue;
        }

        const widgetName = wh3.textContent.trim();
        const widgetItems = [];

        const wDL = wdt.querySelector(':scope > DL');
        if (wDL) {
          const itemsList = wDL.children;
          for (let k = 0; k < itemsList.length; k++) {
            const bdt = itemsList[k];
            if (bdt.tagName !== 'DT') continue;
            const a = bdt.querySelector(':scope > A');
            if (a) {
              const href = a.getAttribute('HREF') || '';
              if (href && href.startsWith('http')) {
                widgetItems.push({
                  id: uid(),
                  label: a.textContent.trim().slice(0, 80),
                  url: href,
                  emoji: ''
                });
              }
            }
            const subH3 = bdt.querySelector(':scope > H3');
            if (subH3) {
              const subDL = bdt.querySelector(':scope > DL');
              if (subDL) {
                const tempWidget = { items: widgetItems };
                parseBookmarks(subDL, tempWidget);
              }
            }
          }
        }

        if (widgetItems.length > 0) {
          const wCols = 6;
          const itemPx = 94;
          const reqRows = Math.ceil(widgetItems.length / wCols);
          const cardW = 540;
          const cardH = Math.max(200, 70 + (reqRows * itemPx));

          page.miroCards.push({
            id: uid(),
            type: 'bwidget',
            wType: 'bookmarks',
            title: widgetName,
            emoji: '📌',
            content: '',
            items: widgetItems,
            color: { ...DEF_COLOR },
            x: cursX,
            y: cursY,
            w: cardW,
            h: cardH,
            display: 'spark',
            size: 'md'
          });

          cursX += cardW + gap;
          rowMaxH = Math.max(rowMaxH, cardH);
          addedCount++;
          if (addedCount % colsPerRow === 0) {
            cursX = startX;
            cursY += rowMaxH + gap;
            rowMaxH = 0;
          }
        }
      }

      if (looseItems.length > 0) {
        const wCols = 6;
        const itemPx = 94;
        const reqRows = Math.ceil(looseItems.length / wCols);
        const cardW = 540;
        const cardH = Math.max(200, 70 + (reqRows * itemPx));

        page.miroCards.push({
          id: uid(),
          type: 'bwidget',
          wType: 'bookmarks',
          title: 'Bookmarks',
          emoji: '📌',
          content: '',
          items: looseItems,
          color: { ...DEF_COLOR },
          x: cursX,
          y: cursY,
          w: cardW,
          h: cardH,
          display: 'spark',
          size: 'md'
        });
      }
    }
    pages.push(page);
  }
  return pages;
}

// ─── Universal Pages Extractor from JSON (Startmine, Start.me, and Bookmarks JSON) ───
function extractPagesFromJSON(raw) {
  let pages = [];

  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch (e) { throw new Error('الملف ليس بصيغة JSON صحيحة: ' + e.message); }
  }

  if (raw && !raw.pages && raw.data && raw.data.pages) {
    raw = raw.data;
  }

  // 1. If it's a full Startmine export or contains raw.pages
  if (raw && raw.pages && Array.isArray(raw.pages)) {
    raw.pages.forEach((pg, pi) => {
      const pageName = pg.name || pg.title || ('Page ' + (pi + 1));
      let miroCards = Array.isArray(pg.miroCards) ? JSON.parse(JSON.stringify(pg.miroCards)) : [];
      let widgets = Array.isArray(pg.widgets) ? JSON.parse(JSON.stringify(pg.widgets)) : [];

      const sections = pg.sections || pg.tabs || [];
      if (sections.length > 0 && miroCards.length === 0 && widgets.length === 0) {
        // Convert Start.me JSON sections into miroCards
        const startX = 100; const startY = 100; const gap = 40;
        let cursX = startX; let cursY = startY; let rowMaxH = 0;
        const colsPerRow = 4; let addedCount = 0;

        sections.forEach((sec) => {
          const bms = sec.bookmark_collection?.bookmarks || sec.items || sec.bookmarks || [];
          if (bms.length > 0) {
            const items = bms.map(bm => ({
              id: uid(),
              label: (bm.title || bm.name || bm.label || bm.url || '').slice(0, 80),
              url: bm.url || '',
              emoji: ''
            })).filter(it => it.url && it.url.startsWith('http'));

            if (items.length > 0) {
              const wCols = 6; const itemPx = 94;
              const reqRows = Math.ceil(items.length / wCols);
              const cardW = 540; const cardH = Math.max(200, 70 + (reqRows * itemPx));

              miroCards.push({
                id: uid(),
                type: 'bwidget',
                wType: 'bookmarks',
                title: sec.title || sec.name || sec.settings?.title || 'Bookmarks',
                emoji: '📌',
                content: '',
                items: items,
                color: { ...DEF_COLOR },
                x: cursX,
                y: cursY,
                w: cardW,
                h: cardH,
                display: 'spark',
                size: 'md'
              });

              cursX += cardW + gap;
              rowMaxH = Math.max(rowMaxH, cardH);
              addedCount++;
              if (addedCount % colsPerRow === 0) {
                cursX = startX;
                cursY += rowMaxH + gap;
                rowMaxH = 0;
              }
            }
          }
        });
      }

      pages.push({
        ...pg,
        id: uid(),
        name: pageName,
        pageType: pg.pageType || (miroCards.length > 0 ? 'miro' : 'bookmarks'),
        miroCards: miroCards,
        widgets: widgets,
        zoom: pg.zoom || 100,
        panX: pg.panX || 0,
        panY: pg.panY || 0,
        bg: pg.bg || '',
        bgType: pg.bgType || 'none',
        tabColor: pg.tabColor || ''
      });
    });
  } else if (Array.isArray(raw)) {
    // 2. If it's an array of pages or array of bookmarks
    if (raw.length > 0 && (raw[0].widgets || raw[0].miroCards || raw[0].sections || raw[0].name || raw[0].title)) {
      return extractPagesFromJSON({ pages: raw });
    } else {
      const items = raw.filter(b => b && b.url).map(b => ({
        id: uid(),
        label: (b.title || b.label || b.name || b.url).slice(0, 80),
        url: b.url,
        emoji: ''
      }));
      if (items.length > 0) {
        pages.push({
          id: uid(),
          name: 'Imported Bookmarks',
          pageType: 'miro',
          miroCards: [{
            id: uid(),
            type: 'bwidget',
            wType: 'bookmarks',
            title: 'Bookmarks',
            emoji: '📌',
            content: '',
            items: items,
            color: { ...DEF_COLOR },
            x: 100,
            y: 100,
            w: 540,
            h: 350,
            display: 'spark',
            size: 'md'
          }],
          widgets: []
        });
      }
    }
  }

  return pages;
}

// ─── Universal Pages Merge Engine (Adds pages without overwriting existing data) ───
async function executePagesMerge(importedPages, sourceLabel) {
  if (!importedPages || importedPages.length === 0) {
    alert('لم يتم العثور على أي صفحات صالحة للدمج في هذا الملف.');
    return;
  }

  let totalBm = 0;
  importedPages.forEach(p => {
    (p.miroCards || []).forEach(c => { totalBm += (c.items || []).length; });
    (p.widgets || []).forEach(w => { totalBm += (w.items || []).length; });
  });

  const confirmMsg =
    `➕ دمج صفحات ${sourceLabel} (Merge / Amend):\n\n` +
    `تم استخراج ${importedPages.length} صفحة/لوحة بإجمالي ${totalBm} بوكمارك.\n\n` +
    `• سيتم إضافة هذه اللوحات كصفحات جديدة بالكامل.\n` +
    `• لن يتم حذف أي صفحة أو بوكمارك من بياناتك الحالية نهائياً.\n` +
    `• ستتمكن من مراجعة كل صفحة وتقرير ما تريد إبقاءه أو حذفه بحرية.\n\n` +
    `هل تريد المتابعة وإضافة الصفحات الآن؟`;

  if (!confirm(confirmMsg)) return;

  // 1. Safety snapshot of current state
  if (typeof saveSnapshot === 'function') {
    try { await saveSnapshot(true); } catch (e) { console.warn('[SNAPSHOT] Auto-save skipped:', e); }
  }

  // 2. Identify or create group for imported boards
  let targetEnv = D.curEnv || (D.environments && D.environments[0] ? D.environments[0].id : 'e0');
  const isStartMe = (sourceLabel || '').toLowerCase().includes('start.me');
  const groupName = isStartMe ? 'Start.me (Imported)' : 'JSON (Imported)';
  let targetGroup = D.groups.find(g => g.name === groupName && g.envId === targetEnv);
  if (!targetGroup) {
    targetGroup = { id: uid(), name: groupName, envId: targetEnv };
    D.groups.push(targetGroup);
  }

  const existingNames = new Set((D.pages || []).map(p => (p.name || '').trim().toLowerCase()));

  let addedCount = 0;
  const nowTs = Date.now();
  importedPages.forEach(page => {
    page.name = (page.name || 'Imported Board').trim();
    page.groupId = targetGroup.id;
    page.id = uid();
    page.ts = nowTs;

    // Enforce full persistence in RAM memory, IndexedDB, and localStorage
    D.pages.push(page);
    cachePageDataSafe(page.id, page);
    existingNames.add(page.name.trim().toLowerCase());
    addedCount++;
  });

  // 3. Switch to target group & first imported page so the user sees the imported content
  D.curGroup = targetGroup.id;
  if (importedPages.length > 0) {
    D.cur = importedPages[0].id;
  }

  sanitizeData(D);
  sv(true, true);
  renderMeta();
  switchActivePage(D.cur);

  const ioPop = document.getElementById('io-pop');
  if (ioPop) ioPop.classList.remove('open');

  if (typeof showToast === 'function') {
    showToast(`✅ تم دمج ${addedCount} صفحة (${totalBm} بوكمارك) في مجموعة "${groupName}"!`, 5000);
  } else {
    alert(`✅ تم دمج ${addedCount} صفحة (${totalBm} بوكمارك) بنجاح!`);
  }
}

// ─── Import Start.me (Replace All) ───
const impStartmeEl = document.getElementById('imp-startme');
if (impStartmeEl) {
  impStartmeEl.onchange = function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = (ev) => {
      try {
        const text = ev.target.result;
        let pages = [];
        const isJson = file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[');
        if (isJson) {
          pages = extractPagesFromJSON(text);
        } else {
          pages = parseStartMeHTML(text);
        }
        if (!pages || pages.length === 0) {
          alert('No pages found in file.');
          return;
        }

        const result = {
          settings: { ...D.settings },
          cur: pages[0].id,
          curEnv: 'e0',
          curGroup: 'g0',
          environments: [{ id: 'e0', name: 'Main Env' }],
          groups: [{ id: 'g0', name: 'Start.me Import', envId: 'e0' }],
          inbox: [],
          pages: pages
        };

        const totalBm = pages.reduce(
          (s, p) => s + (p.miroCards || []).reduce((ss, w) => ss + (w.items || []).length, 0),
          0
        );

        if (
          !confirm(
            'Import ' +
            pages.length +
            ' folders containing ' +
            pages.reduce((s, p) => s + (p.miroCards || []).length, 0) +
            ' clusters (' + totalBm + ' bookmarks)?\n⚠️ WARNING: This will REPLACE all current data.'
          )
        ) {
          return;
        }

        // Cache all imported pages
        const nowTs = Date.now();
        pages.forEach(p => {
          p.ts = nowTs;
          cachePageDataSafe(p.id, p);
        });

        D = result;
        sv(true, true);
        switchActivePage(D.cur);
        const ioPop = document.getElementById('io-pop');
        if (ioPop) ioPop.classList.remove('open');
        alert('✅ Imported successfully! ' + pages.length + ' boards created with ' + totalBm + ' bookmarks.');
      } catch (err) {
        alert('Import error: ' + err.message);
      }
    };
    r.readAsText(file);
    this.value = '';
  };
}

// ─── Merge / Amend Start.me (HTML or JSON) ───
const mergeStartmeEl = document.getElementById('merge-startme');
if (mergeStartmeEl) {
  mergeStartmeEl.onchange = function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = async (ev) => {
      try {
        const text = ev.target.result;
        let pages = [];
        const isJson = file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[');
        if (isJson) {
          pages = extractPagesFromJSON(text);
          await executePagesMerge(pages, 'Start.me (JSON)');
        } else {
          pages = parseStartMeHTML(text);
          await executePagesMerge(pages, 'Start.me (HTML)');
        }
      } catch (err) {
        console.error('[MERGE START.ME ERROR]', err);
        alert('خطأ أثناء الدمج: ' + err.message);
      }
    };
    r.readAsText(file);
    this.value = '';
  };
}

// ─── Merge JSON (Add Pages without deleting existing data) ───
const mergeJsonEl = document.getElementById('merge-json');
if (mergeJsonEl) {
  mergeJsonEl.onchange = function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = async (ev) => {
      try {
        const raw = JSON.parse(ev.target.result);
        const pages = extractPagesFromJSON(raw);
        await executePagesMerge(pages, 'JSON');
      } catch (err) {
        console.error('[MERGE JSON ERROR]', err);
        alert('خطأ أثناء قراءة ملف JSON: ' + err.message);
      }
    };
    r.readAsText(file);
    this.value = '';
  };
}

// ─── Smart Compare & Sync Start.me (HTML) ───
function normalizeCompareUrl(u) {
  if (!u || typeof u !== 'string') return '';
  try {
    let s = u.trim();
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    const parsed = new URL(s);
    let pathname = parsed.pathname.replace(/\/+$/, '');
    let host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let search = parsed.search || '';
    return (host + pathname + search).toLowerCase();
  } catch (e) {
    return u.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
  }
}

function openSmartCompareModal() {
  const ioPop = document.getElementById('io-pop');
  if (ioPop) ioPop.classList.remove('open');

  const modal = document.getElementById('m-smart-compare');
  if (!modal) return;

  const cfgView = document.getElementById('sc-config-view');
  const repView = document.getElementById('sc-report-view');
  const progWrap = document.getElementById('sc-progress-wrap');
  const progBar = document.getElementById('sc-progress-bar');
  const progPct = document.getElementById('sc-progress-pct');
  const progLbl = document.getElementById('sc-progress-label');
  const fileInp = document.getElementById('sc-file-input');
  const envSel = document.getElementById('sc-env-sel');
  const grpSel = document.getElementById('sc-group-sel');
  const actBtn = document.getElementById('sc-action-btn');
  const closeBtn = document.getElementById('sc-close-btn');

  if (cfgView) cfgView.style.display = 'flex';
  if (repView) repView.style.display = 'none';
  if (progWrap) progWrap.style.display = 'none';
  if (progBar) progBar.style.width = '0%';
  if (progPct) progPct.textContent = '0%';
  if (progLbl) progLbl.textContent = 'جاري المعالجة...';

  if (fileInp) {
    fileInp.value = '';
    fileInp.disabled = false;
  }
  if (envSel) envSel.disabled = false;
  if (grpSel) grpSel.disabled = false;

  if (actBtn) {
    actBtn.style.display = '';
    actBtn.disabled = false;
    actBtn.textContent = '⚡ بدء المقارنة والاستيراد';
    actBtn.style.background = '#f59e0b';
    actBtn.style.color = '#000';
    actBtn.onclick = runSmartCompare;
  }
  if (closeBtn) {
    closeBtn.textContent = 'إلغاء';
    closeBtn.onclick = () => closeM('m-smart-compare');
  }

  // Populate Environment & Group dropdowns
  if (envSel && grpSel) {
    envSel.innerHTML = '';
    const envs = (D.environments && D.environments.length > 0) ? D.environments : [{ id: 'e0', name: 'Main Environment' }];
    envs.forEach(env => {
      const opt = document.createElement('option');
      opt.value = env.id;
      opt.textContent = env.name || env.id;
      if (env.id === D.curEnv) opt.selected = true;
      envSel.appendChild(opt);
    });

    function populateCompareGroups(envId, preferredGroupId) {
      grpSel.innerHTML = '';
      const matching = (D.groups || []).filter(g => g.envId === envId);
      if (matching.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '(لا توجد مجموعات في هذه البيئة)';
        grpSel.appendChild(opt);
        return;
      }
      matching.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g.id;
        opt.textContent = g.name || ('Group ' + g.id);
        if (g.id === preferredGroupId) opt.selected = true;
        grpSel.appendChild(opt);
      });
    }

    populateCompareGroups(envSel.value || D.curEnv, D.curGroup);
    envSel.onchange = () => {
      populateCompareGroups(envSel.value, null);
    };
  }

  openM('m-smart-compare');
}

async function runSmartCompare() {
  const fileInp = document.getElementById('sc-file-input');
  const envSel = document.getElementById('sc-env-sel');
  const grpSel = document.getElementById('sc-group-sel');
  const actBtn = document.getElementById('sc-action-btn');
  const progWrap = document.getElementById('sc-progress-wrap');
  const progBar = document.getElementById('sc-progress-bar');
  const progPct = document.getElementById('sc-progress-pct');
  const progLbl = document.getElementById('sc-progress-label');

  const file = fileInp && fileInp.files ? fileInp.files[0] : null;
  if (!file) {
    alert('يرجى اختيار ملف Start.me HTML أولاً.');
    return;
  }

  const targetEnvId = envSel ? envSel.value : (D.curEnv || 'e0');
  const targetGroupId = grpSel ? grpSel.value : D.curGroup;
  if (!targetGroupId) {
    alert('يرجى اختيار مجموعة التبويبات (Tab Group) المستهدفة أولاً.');
    return;
  }

  const targetGroup = (D.groups || []).find(g => g.id === targetGroupId);
  const targetGroupName = targetGroup ? targetGroup.name : 'Unknown Group';
  const targetEnv = (D.environments || []).find(e => e.id === targetEnvId);
  const targetEnvName = targetEnv ? targetEnv.name : 'Unknown Env';

  if (actBtn) actBtn.disabled = true;
  if (fileInp) fileInp.disabled = true;
  if (envSel) envSel.disabled = true;
  if (grpSel) grpSel.disabled = true;
  if (progWrap) progWrap.style.display = 'block';

  const reader = new FileReader();
  reader.onload = async (ev) => {
    try {
      const text = ev.target.result;
      if (progBar) progBar.style.width = '10%';
      if (progPct) progPct.textContent = '10%';
      if (progLbl) progLbl.textContent = 'جاري تحليل بنية ملف Start.me HTML...';
      await new Promise(r => setTimeout(r, 20));

      const importedPages = parseStartMeHTML(text);
      if (!importedPages || importedPages.length === 0) {
        throw new Error('لم يتم العثور على أي لوحات/صفحات صالحة في ملف Start.me HTML.');
      }

      // Existing pages in the selected group only
      const groupPages = (D.pages || []).filter(p => p.groupId === targetGroupId);
      const existingPageMap = new Map();
      groupPages.forEach(p => {
        const norm = (p.name || '').trim().toLowerCase();
        if (!existingPageMap.has(norm)) {
          existingPageMap.set(norm, p);
        }
      });

      const report = {
        envId: targetEnvId,
        envName: targetEnvName,
        groupId: targetGroupId,
        groupName: targetGroupName,
        totalHtmlPages: importedPages.length,
        pagesCreated: [],
        pagesUpdated: [],
        pagesUnchanged: [],
        totalMissedAdded: 0,
        totalSkipped: 0,
        totalBookmarksImported: 0
      };

      for (let i = 0; i < importedPages.length; i++) {
        const imp = importedPages[i];
        const pageIdx = i + 1;
        const pct = Math.round(10 + ((pageIdx / importedPages.length) * 80));
        if (progBar) progBar.style.width = pct + '%';
        if (progPct) progPct.textContent = pct + '%';
        if (progLbl) progLbl.textContent = `فحص صفحة (${pageIdx}/${importedPages.length}): "${imp.name}"...`;
        await new Promise(r => setTimeout(r, 10));

        const normName = (imp.name || '').trim().toLowerCase();
        const existingPage = existingPageMap.get(normName);

        if (!existingPage) {
          // Page DOES NOT EXIST in this group -> Create it as a new page!
          imp.id = uid();
          imp.groupId = targetGroupId;
          imp.ts = Date.now();
          let bmCount = 0;
          (imp.miroCards || []).forEach(c => { bmCount += (c.items || []).length; });

          D.pages.push(imp);
          cachePageDataSafe(imp.id, imp);
          existingPageMap.set(normName, imp);

          report.pagesCreated.push({ id: imp.id, name: imp.name, bookmarkCount: bmCount });
          report.totalBookmarksImported += bmCount;
        } else {
          // Page ALREADY EXISTS in this group -> Compare URLs & add missed only!
          const fullData = await getCachedPageDataAsync(existingPage.id);
          if (fullData) {
            if (!existingPage.miroCards || existingPage.miroCards.length === 0) existingPage.miroCards = fullData.miroCards || [];
            if (!existingPage.widgets || existingPage.widgets.length === 0) existingPage.widgets = fullData.widgets || [];
          }
          if (!existingPage.miroCards) existingPage.miroCards = [];
          if (!existingPage.widgets) existingPage.widgets = [];

          // Collect all existing URLs in this page
          const existingUrls = new Set();
          function registerUrl(rawUrl) {
            const n = normalizeCompareUrl(rawUrl);
            if (n) existingUrls.add(n);
          }

          existingPage.miroCards.forEach(c => {
            if (c.url) registerUrl(c.url);
            if (Array.isArray(c.items)) {
              c.items.forEach(it => { if (it && it.url) registerUrl(it.url); });
            }
          });
          existingPage.widgets.forEach(w => {
            if (w.url) registerUrl(w.url);
            if (Array.isArray(w.items)) {
              w.items.forEach(it => { if (it && it.url) registerUrl(it.url); });
            }
          });

          let pageMissed = 0;
          let pageSkipped = 0;
          let pageCardsAdded = 0;

          // Find board bounds for placing any new cards neatly
          let maxX = 100;
          let maxY = 100;
          existingPage.miroCards.forEach(c => {
            const r = (c.x || 0) + (c.w || 300);
            const b = (c.y || 0) + (c.h || 200);
            if (r > maxX) maxX = r;
            if (b > maxY) maxY = b;
          });

          (imp.miroCards || []).forEach(impCard => {
            const impItems = impCard.items || [];
            const missedList = [];

            impItems.forEach(it => {
              const uNorm = normalizeCompareUrl(it.url);
              if (!uNorm) return;
              if (existingUrls.has(uNorm)) {
                pageSkipped++;
              } else {
                missedList.push({
                  id: uid(),
                  label: (it.label || it.url).slice(0, 80),
                  url: it.url,
                  emoji: it.emoji || ''
                });
                existingUrls.add(uNorm); // Prevent duplicate insertion if listed repeatedly in HTML
              }
            });

            if (missedList.length > 0) {
              pageMissed += missedList.length;

              // Check if matching bookmark widget exists by title
              const cardTitle = (impCard.title || '').trim().toLowerCase();
              const matchCard = existingPage.miroCards.find(c =>
                c.type === 'bwidget' && (c.title || '').trim().toLowerCase() === cardTitle
              );

              if (matchCard) {
                if (!Array.isArray(matchCard.items)) matchCard.items = [];
                matchCard.items.push(...missedList);
                const wCols = 6;
                const itemPx = 94;
                const reqRows = Math.ceil(matchCard.items.length / wCols);
                matchCard.h = Math.max(matchCard.h || 200, 70 + (reqRows * itemPx));
              } else {
                // Also check classic widgets if non-miro
                if (existingPage.pageType !== 'miro' && Array.isArray(existingPage.widgets) && existingPage.widgets.length > 0) {
                  const matchWidget = existingPage.widgets.find(w => (w.title || '').trim().toLowerCase() === cardTitle);
                  if (matchWidget) {
                    if (!Array.isArray(matchWidget.items)) matchWidget.items = [];
                    matchWidget.items.push(...missedList);
                  } else {
                    existingPage.widgets.push({
                      id: uid(),
                      type: 'bookmarks',
                      title: impCard.title || 'Missed Bookmarks',
                      emoji: '📌',
                      items: missedList
                    });
                  }
                } else {
                  // Create a clean new card on the canvas
                  const wCols = 6;
                  const itemPx = 94;
                  const reqRows = Math.ceil(missedList.length / wCols);
                  const cardW = 540;
                  const cardH = Math.max(200, 70 + (reqRows * itemPx));
                  const newCard = {
                    id: uid(),
                    type: 'bwidget',
                    wType: 'bookmarks',
                    title: impCard.title ? (impCard.title + ' (Missed)') : 'Missed Bookmarks',
                    emoji: '📌',
                    content: '',
                    items: missedList,
                    color: { ...DEF_COLOR },
                    x: maxX + 40,
                    y: 100,
                    w: cardW,
                    h: cardH,
                    display: 'spark',
                    size: 'md'
                  };
                  existingPage.miroCards.push(newCard);
                  maxX += cardW + 40;
                  pageCardsAdded++;
                }
              }
            }
          });

          if (pageMissed > 0) {
            existingPage.ts = Date.now();
            cachePageDataSafe(existingPage.id, existingPage);
            report.pagesUpdated.push({
              id: existingPage.id,
              name: existingPage.name,
              missedCount: pageMissed,
              skippedCount: pageSkipped,
              cardsAdded: pageCardsAdded
            });
            report.totalMissedAdded += pageMissed;
          } else {
            report.pagesUnchanged.push({
              id: existingPage.id,
              name: existingPage.name,
              skippedCount: pageSkipped
            });
          }
          report.totalSkipped += pageSkipped;
        }
      }

      if (progBar) progBar.style.width = '100%';
      if (progPct) progPct.textContent = '100%';
      if (progLbl) progLbl.textContent = 'اكتملت المقارنة! جاري حفظ البيانات...';
      await new Promise(r => setTimeout(r, 50));

      sanitizeData(D);
      sv(true, true);
      renderMeta();

      // If user is currently looking at this group, re-render
      if (D.curGroup === targetGroupId) {
        switchActivePage(D.cur);
      }

      displaySmartCompareReport(report);

    } catch (err) {
      console.error('[SMART COMPARE ERROR]', err);
      alert('خطأ أثناء المقارنة والاستيراد: ' + err.message);
      if (progWrap) progWrap.style.display = 'none';
      if (actBtn) actBtn.disabled = false;
      if (fileInp) fileInp.disabled = false;
      if (envSel) envSel.disabled = false;
      if (grpSel) grpSel.disabled = false;
    }
  };
  reader.readAsText(file);
}

function displaySmartCompareReport(report) {
  const cfgView = document.getElementById('sc-config-view');
  const repView = document.getElementById('sc-report-view');
  const statsGrid = document.getElementById('sc-stats-grid');
  const repList = document.getElementById('sc-report-list');
  const actBtn = document.getElementById('sc-action-btn');
  const closeBtn = document.getElementById('sc-close-btn');

  if (cfgView) cfgView.style.display = 'none';
  if (repView) repView.style.display = 'flex';

  if (statsGrid) {
    statsGrid.innerHTML = `
      <div style="background:rgba(52,211,153,0.08);border:1px solid rgba(52,211,153,0.25);border-radius:8px;padding:10px;text-align:center">
        <div style="font-size:1.5rem;font-weight:800;color:#34d399">${report.pagesCreated.length}</div>
        <div style="font-size:0.75rem;color:var(--mu);margin-top:2px">صفحات جديدة أنشئت</div>
        <div style="font-size:0.7rem;color:#34d399;margin-top:2px">(${report.totalBookmarksImported} بوكمارك)</div>
      </div>
      <div style="background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);border-radius:8px;padding:10px;text-align:center">
        <div style="font-size:1.5rem;font-weight:800;color:#f59e0b">${report.totalMissedAdded}</div>
        <div style="font-size:0.75rem;color:var(--mu);margin-top:2px">روابط مفقودة أضيفت</div>
        <div style="font-size:0.7rem;color:#f59e0b;margin-top:2px">(في ${report.pagesUpdated.length} صفحة)</div>
      </div>
      <div style="background:rgba(96,165,250,0.08);border:1px solid rgba(96,165,250,0.25);border-radius:8px;padding:10px;text-align:center">
        <div style="font-size:1.5rem;font-weight:800;color:#60a5fa">${report.totalSkipped}</div>
        <div style="font-size:0.75rem;color:var(--mu);margin-top:2px">روابط كانت موجودة</div>
        <div style="font-size:0.7rem;color:#60a5fa;margin-top:2px">(تم الحفاظ عليها)</div>
      </div>
    `;
  }

  if (repList) {
    repList.innerHTML = '';

    function makePageRow(badgeText, badgeBg, badgeCol, borderColor, pageObj, metaText, metaCol) {
      const item = document.createElement('div');
      item.style.cssText = `display:flex;align-items:center;justify-content:space-between;padding:7px 10px;border-radius:6px;background:rgba(255,255,255,0.03);border-right:3px solid ${borderColor};font-size:0.82rem;cursor:pointer;transition:background 0.15s;`;
      item.title = 'اضغط للانتقال إلى هذه الصفحة';
      item.onmouseover = () => { item.style.background = 'rgba(255,255,255,0.08)'; };
      item.onmouseout = () => { item.style.background = 'rgba(255,255,255,0.03)'; };
      item.onclick = () => {
        D.curEnv = report.envId || D.curEnv;
        D.curGroup = report.groupId;
        D.cur = pageObj.id;
        renderMeta();
        switchActivePage(D.cur);
        closeM('m-smart-compare');
      };

      const left = document.createElement('div');
      left.style.cssText = 'display:flex;align-items:center;gap:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';

      const badge = document.createElement('span');
      badge.style.cssText = `background:${badgeBg};color:${badgeCol};font-size:0.68rem;padding:2px 6px;border-radius:4px;font-weight:bold;flex-shrink:0;`;
      badge.textContent = badgeText;

      const title = document.createElement('span');
      title.style.fontWeight = '600';
      title.textContent = pageObj.name;

      left.appendChild(badge);
      left.appendChild(title);

      const meta = document.createElement('span');
      meta.style.cssText = `color:${metaCol};font-size:0.75rem;flex-shrink:0;margin-left:8px;`;
      meta.textContent = metaText;

      item.appendChild(left);
      item.appendChild(meta);
      return item;
    }

    // 1. Created pages
    report.pagesCreated.forEach(p => {
      repList.appendChild(makePageRow('صفحة جديدة', 'rgba(52,211,153,0.2)', '#34d399', '#34d399', p, `${p.bookmarkCount} بوكمارك`, '#34d399'));
    });

    // 2. Updated pages
    report.pagesUpdated.forEach(p => {
      repList.appendChild(makePageRow('مفقود أضيف', 'rgba(245,158,11,0.2)', '#f59e0b', '#f59e0b', p, `+${p.missedCount} مفقود (${p.skippedCount} موجود)`, '#f59e0b'));
    });

    // 3. Unchanged pages
    report.pagesUnchanged.forEach(p => {
      repList.appendChild(makePageRow('متطابقة 100%', 'rgba(96,165,250,0.18)', '#60a5fa', '#60a5fa', p, `كل الروابط (${p.skippedCount}) موجودة`, '#60a5fa'));
    });

    if (report.pagesCreated.length === 0 && report.pagesUpdated.length === 0 && report.pagesUnchanged.length === 0) {
      repList.innerHTML = '<div style="text-align:center;padding:12px;color:var(--mu);font-size:0.8rem">لم يتم العثور على صفحات في الملف.</div>';
    }
  }

  if (closeBtn) {
    closeBtn.textContent = 'إغلاق';
    closeBtn.onclick = () => closeM('m-smart-compare');
  }

  if (actBtn) {
    actBtn.style.display = '';
    actBtn.disabled = false;
    actBtn.textContent = `🎯 الذهاب لمجموعة "${report.groupName}"`;
    actBtn.style.background = '#34d399';
    actBtn.style.color = '#000';
    actBtn.onclick = () => {
      D.curEnv = report.envId || D.curEnv;
      D.curGroup = report.groupId;
      const firstPg = (D.pages || []).find(p => p.groupId === report.groupId);
      if (firstPg) D.cur = firstPg.id;
      renderMeta();
      switchActivePage(D.cur);
      closeM('m-smart-compare');
    };
  }
}

window.openSmartCompareModal = openSmartCompareModal;
window.runSmartCompare = runSmartCompare;
window.displaySmartCompareReport = displaySmartCompareReport;
window.normalizeCompareUrl = normalizeCompareUrl;

if (window.SM && window.SM.ui) {
  window.SM.ui.openSmartCompareModal = openSmartCompareModal;
}

function parseBookmarks(dl, widget) {
  const items = dl.children;
  for (let k = 0; k < items.length; k++) {
    const bdt = items[k];
    if (bdt.tagName !== 'DT') continue;
    const a = bdt.querySelector(':scope > A');
    if (a) {
      const href = a.getAttribute('HREF') || '';
      if (href && href.startsWith('http')) {
        widget.items.push({
          id: uid(),
          label: a.textContent.trim().slice(0, 80),
          url: href,
          emoji: '',
        });
      }
    }
    // Recurse into sub-folders
    const subH3 = bdt.querySelector(':scope > H3');
    if (subH3) {
      const subDL = bdt.querySelector(':scope > DL');
      if (subDL) parseBookmarks(subDL, widget);
    }
  }
}

// Google Drive buttons
// Moved to toolbar.js;
// Moved to toolbar.js;

// GitHub buttons
// Moved to toolbar.js;
// Moved to toolbar.js;

// Moved to toolbar.js;


let _dragEnvId = null;
function buildEnvs() {
  const bar = document.getElementById('etabs');
  if (!bar) return;
  bar.querySelectorAll('.gtab').forEach((t) => t.remove());
  const addBtn = document.getElementById('add-env');

  D.environments.forEach((env) => {
    const tab = document.createElement('div');
    tab.className = 'gtab' + (env.id === D.curEnv ? ' active' : '');
    if (env.tabColor) {
      tab.style.borderBottomColor = env.id === D.curEnv ? env.tabColor : 'transparent';
    }
    tab.draggable = window.innerWidth > 768 && env.id !== 'env_time';
    tab.addEventListener('dragstart', (e) => {
      if (env.id === 'env_time') {
        e.preventDefault();
        return;
      }
      _dragEnvId = env.id;
      tab.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    tab.addEventListener('dragend', () => {
      _dragEnvId = null;
      tab.classList.remove('dragging');
    });
    tab.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (env.id === 'env_time') return;
      if ((_dragEnvId && _dragEnvId !== env.id) || (_dragGrpId)) tab.classList.add('tab-dragover');
    });
    tab.addEventListener('dragleave', () => tab.classList.remove('tab-dragover'));
    tab.addEventListener('drop', (e) => {
      e.preventDefault();
      tab.classList.remove('tab-dragover');
      if (env.id === 'env_time') return;
      if (_dragGrpId) {
        const grp = D.groups.find((g) => g.id === _dragGrpId);
        if (grp && grp.envId !== env.id) {
          grp.envId = env.id;
          D.curEnv = env.id;
          D.curGroup = grp.id;
          const firstPage = D.pages.find(p => p.groupId === grp.id);
          _dragGrpId = null;
          if (firstPage) {
            switchActivePage(firstPage.id);
          } else {
            sv();
            renderAll();
          }
        }
        return;
      }
      if (!_dragEnvId || _dragEnvId === env.id) return;
      const fromIdx = D.environments.findIndex((e) => e.id === _dragEnvId);
      const toIdx = D.environments.findIndex((e) => e.id === env.id);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = D.environments.splice(fromIdx, 1);
      D.environments.splice(toIdx, 0, moved);
      _dragEnvId = null;
      sv();
      buildEnvs();
    });

    const cd = document.createElement('div');
    cd.className = 'etab-cd';
    cd.style.background = env.tabColor || 'rgba(255,255,255,.15)';
    cd.title = 'Environment color';
    cd.onclick = (ev) => {
      if (env.id === 'env_time') return;
      ev.stopPropagation();
      openEnvColorPop(ev, env.id);
    };

    const nm = document.createElement('span');
    nm.className = 'ptnm';
    nm.textContent = env.name;
    nm.contentEditable = 'false';
    nm.onblur = () => {
      nm.contentEditable = 'false';
      if (env.id === 'env_time') {
        nm.textContent = 'Time';
        return;
      }
      env.name = nm.textContent.trim() || 'Env';
      sv();
    };
    nm.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        nm.blur();
      }
      e.stopPropagation();
    };
    nm.onclick = (e) => {
      if (nm.contentEditable === 'true') e.stopPropagation();
    };
    tab.addEventListener('dblclick', (e) => {
      if (env.id === 'env_time') return;
      e.stopPropagation();
      nm.contentEditable = 'true';
      nm.focus();
      const range = document.createRange();
      range.selectNodeContents(nm);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    });
    tab.onclick = () => {
      if (nm.contentEditable === 'true') return;
      D.curEnv = env.id;
      if (typeof updatePageTypeToggleUI === 'function') {
        updatePageTypeToggleUI(env.id);
      }
      let selectedGroup = D.groups.find((g) => g.envId === env.id && D.pages.some((p) => p.groupId === g.id));
      if (!selectedGroup) {
        selectedGroup = D.groups.find((g) => g.envId === env.id);
      }
      if (selectedGroup) {
        D.curGroup = selectedGroup.id;
        const firstPage = D.pages.find((p) => p.groupId === selectedGroup.id);
        if (firstPage) {
          switchActivePage(firstPage.id);
          return;
        }
      }
      D.cur = '';
      sv();
      renderAll();
    };
    const x = document.createElement('button');
    x.className = 'ptx';
    x.textContent = '✕';
    x.title = 'Delete environment';
    x.onclick = (e) => {
      e.stopPropagation();
      delEnv(env.id);
    };
    tab.appendChild(cd);
    tab.appendChild(nm);
    if (D.environments.length > 1 && env.id !== 'env_time') tab.appendChild(x);
    // Right-click: export/import this environment
    tab.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      // Build subset data for this env
      const envGroups = D.groups.filter(g => g.envId === env.id);
      const envPages = D.pages.filter(p => envGroups.some(g => g.id === p.groupId));
      openSelIO('export', {
        settings: D.settings,
        environments: [env],
        groups: envGroups,
        pages: envPages
      });
    });
    bar.insertBefore(tab, addBtn);
  });
}

let _dragGrpId = null;
function buildGroups() {
  const bar = document.getElementById('gtabs');
  bar.querySelectorAll('.gtab').forEach((t) => t.remove());
  if (D.curEnv === 'env_time') {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  const addBtn = document.getElementById('add-grp');

  if (D.curEnv === '__all__') return; // Hide groups in "All" view if implemented

  const envGroups = D.groups.filter(g => g.envId === D.curEnv);

  envGroups.forEach((g) => {
    const tab = document.createElement('div');
    tab.className = 'gtab' + (g.id === D.curGroup ? ' active' : '');
    if (g.tabColor) {
      tab.style.borderBottomColor = g.id === D.curGroup ? g.tabColor : 'transparent';
    }
    tab.draggable = window.innerWidth > 768;
    tab.addEventListener('dragstart', (e) => {
      _dragGrpId = g.id;
      tab.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    tab.addEventListener('dragend', () => {
      _dragGrpId = null;
      tab.classList.remove('dragging');
    });
    tab.addEventListener('dragover', (e) => {
      e.preventDefault();
      if ((_dragGrpId && _dragGrpId !== g.id) || _dragTabId) tab.classList.add('tab-dragover');
    });
    tab.addEventListener('dragleave', () => tab.classList.remove('tab-dragover'));
    tab.addEventListener('drop', (e) => {
      e.preventDefault();
      tab.classList.remove('tab-dragover');
      if (_dragTabId) {
        const pg = D.pages.find((p) => p.id === _dragTabId);
        if (pg && pg.groupId !== g.id) {
          pg.groupId = g.id;
          D.curGroup = g.id;
          _dragTabId = null;
          switchActivePage(pg.id);
        }
        return;
      }
      if (!_dragGrpId || _dragGrpId === g.id) return;
      const fromIdx = D.groups.findIndex((p) => p.id === _dragGrpId);
      const toIdx = D.groups.findIndex((p) => p.id === g.id);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = D.groups.splice(fromIdx, 1);
      D.groups.splice(toIdx, 0, moved);
      _dragGrpId = null;
      sv();
      buildGroups();
    });
    // Color dot
    const cd = document.createElement('div');
    cd.className = 'gtab-cd';
    cd.style.background = g.tabColor || 'rgba(255,255,255,.15)';
    cd.title = 'Group color';
    cd.onclick = (ev) => {
      ev.stopPropagation();
      openGrpColorPop(ev, g.id);
    };
    // Name
    const nm = document.createElement('span');
    nm.className = 'ptnm';
    nm.textContent = g.name;
    nm.contentEditable = 'false';
    nm.onblur = () => {
      nm.contentEditable = 'false';
      if (g.id === 'group_time') {
        nm.textContent = 'Current';
        return;
      }
      g.name = nm.textContent.trim() || 'Group';
      sv();
    };
    nm.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        nm.blur();
      }
      e.stopPropagation();
    };
    nm.onclick = (e) => {
      if (nm.contentEditable === 'true') e.stopPropagation();
    };
    tab.addEventListener('dblclick', (e) => {
      if (g.id === 'group_time') return;
      e.stopPropagation();
      nm.contentEditable = 'true';
      nm.focus();
      const range = document.createRange();
      range.selectNodeContents(nm);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    });
    tab.onclick = () => {
      if (nm.contentEditable === 'true') return;
      D.curGroup = g.id;
      const firstPageInGroup = D.pages.find((p) => p.groupId === g.id);
      if (firstPageInGroup) {
        switchActivePage(firstPageInGroup.id);
      } else {
        D.cur = '';
        sv();
        renderAll();
      }
    };
    const x = document.createElement('button');
    x.className = 'ptx';
    x.textContent = '✕';
    x.title = 'Delete group';
    x.onclick = (e) => {
      e.stopPropagation();
      delGroup(g.id);
    };
    tab.appendChild(cd);
    tab.appendChild(nm);
    if (envGroups.length > 1) tab.appendChild(x);
    // Right-click: show context menu for group tab
    tab.addEventListener('contextmenu', (e) => {
      if (typeof showGroupTabContextMenu === 'function') {
        showGroupTabContextMenu(e, g, nm);
      }
    });
    bar.insertBefore(tab, addBtn);
  });
  // Update ALL button style
  document.getElementById('all-btn').classList.toggle('active-toggle', D.curGroup === '__all__');
}

function openEnvColorPop(ev, eid) {
  tcPid = null;
  const pop = document.getElementById('tc-pop');
  pop.querySelectorAll('.tc-sw').forEach((s) => s.remove());
  TAB_COLORS.forEach((hex) => {
    const s = document.createElement('div');
    s.className = 'tc-sw';
    s.style.background = hex;
    const env = D.environments.find((e) => e.id === eid);
    s.style.borderColor = env && env.tabColor === hex ? '#fff' : 'transparent';
    s.onclick = () => {
      if (env) {
        env.tabColor = hex;
        sv();
        buildEnvs();
      }
      pop.classList.remove('open');
    };
    pop.insertBefore(s, document.getElementById('tc-none'));
  });
  document.getElementById('tc-none').onclick = () => {
    const env = D.environments.find((e) => e.id === eid);
    if (env) {
      env.tabColor = '';
      sv();
      buildEnvs();
    }
    pop.classList.remove('open');
  };
  pop.classList.add('open');
  pop.style.left = Math.min(ev.clientX, window.innerWidth - 150) + 'px';
  pop.style.top = ev.clientY + 12 + 'px';
}

function openGrpColorPop(ev, gid) {
  tcPid = null;
  const pop = document.getElementById('tc-pop');
  pop.querySelectorAll('.tc-sw').forEach((s) => s.remove());
  TAB_COLORS.forEach((hex) => {
    const s = document.createElement('div');
    s.className = 'tc-sw';
    s.style.background = hex;
    const grp = D.groups.find((g) => g.id === gid);
    s.style.borderColor = grp && grp.tabColor === hex ? '#fff' : 'transparent';
    s.onclick = () => {
      if (grp) {
        grp.tabColor = hex;
        sv();
        buildGroups();
      }
      pop.classList.remove('open');
    };
    pop.insertBefore(s, document.getElementById('tc-none'));
  });
  document.getElementById('tc-none').onclick = () => {
    const grp = D.groups.find((g) => g.id === gid);
    if (grp) {
      grp.tabColor = '';
      sv();
      buildGroups();
    }
    pop.classList.remove('open');
  };
  pop.classList.add('open');
  pop.style.left = Math.min(ev.clientX, window.innerWidth - 150) + 'px';
  pop.style.top = ev.clientY + 12 + 'px';
}

// ALL button
document.getElementById('all-btn').onclick = () => {
  if (D.curGroup === '__all__') {
    const activePg = D.pages.find(p => p.id === D.cur);
    if (activePg) {
      D.curGroup = activePg.groupId;
      const activeGrp = D.groups.find(g => g.id === activePg.groupId);
      if (activeGrp) D.curEnv = activeGrp.envId;
      switchActivePage(activePg.id);
    } else {
      const fallbackGroup = D.groups.find(g => g.envId === D.curEnv) || D.groups[0];
      if (fallbackGroup) {
        D.curGroup = fallbackGroup.id;
        const fp = D.pages.find(p => p.groupId === fallbackGroup.id);
        if (fp) {
          switchActivePage(fp.id);
        } else {
          D.cur = '';
          sv();
          renderAll();
        }
      }
    }
  } else {
    D.curGroup = '__all__';
    sv();
    renderAll();
  }
};

// Preview mode
let _pvMode = false;
let _livePvTimer = null;
document.getElementById('pv-mode-btn').onclick = () => {
  _pvMode = !_pvMode;
  document.getElementById('pv-mode-btn').classList.toggle('active-toggle', _pvMode);
  if (!_pvMode) {
    document.getElementById('live-pv').style.display = 'none';
  }
};
function posLivePv(ev) {
  const pv = document.getElementById('live-pv');
  const W = window.innerWidth,
    H = window.innerHeight;
  let x = ev.clientX + 16,
    y = ev.clientY + 14;
  if (x + 430 > W) x = ev.clientX - 436;
  if (y + 310 > H) y = ev.clientY - 316;
  pv.style.left = Math.max(4, x) + 'px';
  pv.style.top = Math.max(4, y) + 'px';
}

// Settings
document.getElementById('settings-btn').onclick = () => {
  const envSel = document.getElementById('set-def-env');
  const grpSel = document.getElementById('set-def-grp');
  const pgSel = document.getElementById('set-def-pg');
  envSel.innerHTML = '<option value="__last__">🕐 Remember last</option>';
  (D.environments || []).forEach((e) => {
    const o = document.createElement('option');
    o.value = e.id;
    o.textContent = e.name;
    envSel.appendChild(o);
  });
  grpSel.innerHTML = '<option value="__last__">🕐 Remember last</option>';
  D.groups.forEach((g) => {
    const o = document.createElement('option');
    o.value = g.id;
    o.textContent = g.name;
    grpSel.appendChild(o);
  });
  pgSel.innerHTML = '<option value="__last__">🕐 Remember last</option>';
  D.pages.forEach((p) => {
    const o = document.createElement('option');
    o.value = p.id;
    o.textContent = p.name;
    pgSel.appendChild(o);
  });
  envSel.value = D.settings.defaultEnv || '__last__';
  grpSel.value = D.settings.defaultGroup || '__last__';
  pgSel.value = D.settings.defaultPage || '__last__';
  document.getElementById('set-slicer-headers-autohide').checked = !!D.settings.slicerHeadersAutoHide;
  document.getElementById('set-imgbb-key').value = D.settings.imgbbKey || '';
  openM('m-settings');
};
document.getElementById('ok-settings').onclick = () => {
  D.settings.defaultEnv = document.getElementById('set-def-env').value;
  D.settings.defaultGroup = document.getElementById('set-def-grp').value;
  D.settings.defaultPage = document.getElementById('set-def-pg').value;
  D.settings.slicerHeadersAutoHide = document.getElementById('set-slicer-headers-autohide').checked;
  D.settings.imgbbKey = document.getElementById('set-imgbb-key').value.trim();
  sv();
  closeM('m-settings');
  buildCols();
};

window.triggerImageMigration = async function () {
  if (window._imageMigrationRunning) {
    window._cancelImageMigration = true;
    if (typeof showToast === 'function') showToast('⏹️ جاري إيقاف النقل وحفظ ما تم تأمينه حتى الآن...', 3500);
    return;
  }

  if (!USER_ID) {
    if (typeof showToast === 'function') showToast('⚠️ يرجى تسجيل الدخول أولاً');
    return;
  }

  // Trigger Google Drive token refresh synchronously on direct button click (before any confirm/await) so browsers never block the popup
  let activeDriveToken = null;
  if (typeof window.restoreGoogleToken === 'function' && !window._googleAccessToken) {
    window.restoreGoogleToken();
  }
  if (window._googleAccessToken && typeof window.isGoogleTokenExpired === 'function' && !window.isGoogleTokenExpired()) {
    activeDriveToken = window._googleAccessToken;
  } else if (typeof window.manualGoogleReAuth === 'function') {
    try {
      activeDriveToken = await window.manualGoogleReAuth({ silentOnBlock: true });
    } catch (e) { /* will try cloud token next */ }
  }

  if (!activeDriveToken && typeof window.getGoogleDriveActiveToken === 'function') {
    activeDriveToken = await window.getGoogleDriveActiveToken(false);
  }

  window._imageMigrationRunning = true;
  window._cancelImageMigration = false;

  const btn = document.getElementById('migrate-images-btn');
  if (btn) {
    btn.disabled = false;
    btn.textContent = '⏳ جاري الاتصال بـ Google Drive وفحص الصور...';
  }

  let pendingUpdates = {};
  const flushPendingUpdates = async () => {
    const keys = Object.keys(pendingUpdates);
    if (keys.length === 0) return;
    const toFlush = pendingUpdates;
    pendingUpdates = {};
    const BATCH_SIZE = 50;
    for (let b = 0; b < keys.length; b += BATCH_SIZE) {
      const batch = {};
      keys.slice(b, b + BATCH_SIZE).forEach(k => { batch[k] = toFlush[k]; });
      await Promise.race([
        firebase.database().ref().update(batch),
        new Promise((r) => setTimeout(r, 10000))
      ]);
    }
  };

  try {
    if (!activeDriveToken) {
      if (typeof showToast === 'function') showToast('⚠️ تنبيه: لم يتم تفعيل توكن Google Drive — سيتم التأمين في الخزنة المحلية والسحابة الاحتياطية', 4500);
    }

    if (typeof showToast === 'function') showToast('⏳ جاري فحص قاعدة البيانات لحصر الصور غير المؤمنة...', 3500);

    const snap = await firebase.database().ref(`users/${USER_ID}/startmine_pages`).once('value');
    const allPages = snap.val();

    if (!allPages) {
      if (typeof showToast === 'function') showToast('✅ لا توجد صفحات للفحص');
      return;
    }

    // Pre-collect all candidate cards so we know the exact total count
    const queue = [];
    let totalAlreadyDrive = 0;
    let totalSkippedBlob = 0;

    for (const [pageId, pageData] of Object.entries(allPages)) {
      if (!pageData || !pageData.miroCards) continue;
      const cardsRaw = pageData.miroCards;
      const cardEntries = Array.isArray(cardsRaw)
        ? cardsRaw.map((c, i) => [String(i), c])
        : Object.entries(cardsRaw);

      for (const [cardKey, card] of cardEntries) {
        if (!card || card.type !== 'image') continue;
        const rawSource = card.src || card.url || card.imageUrl || card.img || card.thumb || card.imgbbUrl || '';

        const extractId = (u) => {
          if (!u || typeof u !== 'string') return null;
          return (u.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/)
            || (u.includes('drive.google.com') && u.match(/[?&]id=([a-zA-Z0-9_-]{15,})/))
            || u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/))?.[1] || null;
        };
        const detectedDriveId = card.driveFileId
          || card.fileId
          || card.driveId
          || extractId(card.driveUrl)
          || extractId(card.src)
          || extractId(card.imageUrl)
          || extractId(card.url)
          || null;
        const hasDriveBackup = Boolean(detectedDriveId);
        if (hasDriveBackup) {
          const canonicalViewUrl = `https://drive.google.com/file/d/${detectedDriveId}/view`;
          const basePath = `users/${USER_ID}/startmine_pages/${pageId}/miroCards/${cardKey}`;
          if (!card.driveFileId) {
            card.driveFileId = detectedDriveId;
            pendingUpdates[`${basePath}/driveFileId`] = detectedDriveId;
          }
          if (!card.driveUrl || !/drive\.google\.com\/file\/d\//.test(card.driveUrl)) {
            card.driveUrl = canonicalViewUrl;
            pendingUpdates[`${basePath}/driveUrl`] = canonicalViewUrl;
          }
          if (!card.driveFolder) {
            card.driveFolder = 'Qurangfx-Backyard';
            pendingUpdates[`${basePath}/driveFolder`] = 'Qurangfx-Backyard';
          }
          totalAlreadyDrive++;
          continue;
        }

        if (!rawSource) continue;
        const isBase64 = rawSource.startsWith('data:image');
        const isBlob = rawSource.startsWith('blob:');
        const isExternalUrl = rawSource.startsWith('http://') || rawSource.startsWith('https://');
        const isLocalPath = !isBase64 && !isBlob && !isExternalUrl;

        if (isBlob) {
          totalSkippedBlob++;
          continue;
        }

        if (isBase64 || isLocalPath || isExternalUrl) {
          queue.push({ pageId, cardKey, card, rawSource, isBase64, isExternalUrl, isLocalPath });
        }
      }
    }

    if (Object.keys(pendingUpdates).length > 0) {
      await flushPendingUpdates();
    }

    const totalFound = queue.length;
    if (totalFound === 0) {
      if (typeof showToast === 'function') {
        showToast(`✅ جميع الصور (${totalAlreadyDrive} صورة) مؤمنة ومحفوظة بالفعل على Google Drive كأساس!`, 5000);
      }
      return;
    }

    let totalUploaded = 0;
    let totalFailed = 0;

    for (let idx = 0; idx < queue.length; idx++) {
      if (window._cancelImageMigration) {
        console.log('[Migration] Cancelled by user at index', idx);
        break;
      }

      const { pageId, cardKey, card, rawSource, isBase64, isExternalUrl, isLocalPath } = queue[idx];
      const currentNum = idx + 1;
      const statusText = `⏳ تأمين ${currentNum} / ${totalFound} (حُفظ ${totalUploaded}) — اضغط للإيقاف`;
      if (btn) btn.textContent = statusText;
      if (idx === 0 || currentNum % 5 === 0 || currentNum === totalFound) {
        if (typeof showToast === 'function') {
          showToast(`⏳ جاري تأمين الصورة ${currentNum} من ${totalFound} (تم حفظ ${totalUploaded})...`, 2500);
        }
      }

      try {
        // Strict 22-second per-image timeout so no single image can hang the loop
        const uploadRes = await Promise.race([
          (async () => {
            let res = null;
            const existingImgbb = /ibb\.co|imgbb\.com/i.test(rawSource) ? rawSource : (card.imgbbUrl || null);

            // 1. Check Local IndexedDB Vault first
            if (typeof window.getImageVaultBlob === 'function' && typeof window.blobToDataUrl === 'function') {
              const vaultBlob = await window.getImageVaultBlob([
                card.id ? `img_cid_${card.id}` : null,
                (card.src && /^https?:/.test(card.src)) ? card.src : null,
                card.url,
                card.imageUrl,
                card.img,
                card.thumb,
                card.imgbbUrl
              ].filter(Boolean));
              if (vaultBlob) {
                const b64 = await window.blobToDataUrl(vaultBlob);
                if (b64 && typeof window.uploadImageSmart === 'function') {
                  res = await window.uploadImageSmart(b64, {
                    cardId: card.id,
                    pageId,
                    label: card.label || card.id,
                    naturalWidth: card.naturalWidth,
                    naturalHeight: card.naturalHeight,
                    existingImgbbUrl: existingImgbb
                  });
                }
              }
            }

            // 2. Otherwise upload from Base64 or fetch from external URL (ImgBB, etc.) into Qurangfx-Backyard/miro/<pageId>/
            if (!res) {
              if (isBase64 && typeof window.uploadImageSmart === 'function') {
                res = await window.uploadImageSmart(rawSource, {
                  cardId: card.id,
                  pageId,
                  label: card.label || card.id,
                  naturalWidth: card.naturalWidth,
                  naturalHeight: card.naturalHeight,
                  existingImgbbUrl: existingImgbb
                });
              } else if ((isExternalUrl || isLocalPath) && typeof window.fetchAndUploadToImgBB === 'function') {
                res = await window.fetchAndUploadToImgBB(rawSource, {
                  cardId: card.id,
                  pageId,
                  label: card.label || card.id,
                  naturalWidth: card.naturalWidth,
                  naturalHeight: card.naturalHeight,
                  existingImgbbUrl: existingImgbb,
                  returnDetails: true
                });
              }
            }
            return res;
          })(),
          new Promise((resolve) => setTimeout(() => {
            console.warn(`[Migration] ⏱️ Timeout (22s) on image ${currentNum}/${totalFound} (card ${card.id}) — skipping cleanly`);
            resolve(null);
          }, 22000))
        ]);

        if (uploadRes && typeof uploadRes === 'object' && uploadRes.driveFileId) {
          const basePath = `users/${USER_ID}/startmine_pages/${pageId}/miroCards/${cardKey}`;
          const nowTs = uploadRes.updatedAt || Date.now();
          card.driveFileId = uploadRes.driveFileId;
          card.driveFolder = uploadRes.driveFolder || 'Qurangfx-Backyard';
          card.drivePath = uploadRes.drivePath;
          card.driveUrl = uploadRes.driveUrl;
          card.fileName = uploadRes.fileName;
          card.file = uploadRes.file || uploadRes.fileName;
          card.updatedAt = nowTs;

          pendingUpdates[`${basePath}/driveFileId`] = card.driveFileId;
          pendingUpdates[`${basePath}/driveFolder`] = card.driveFolder;
          pendingUpdates[`${basePath}/drivePath`] = card.drivePath;
          pendingUpdates[`${basePath}/driveUrl`] = card.driveUrl;
          pendingUpdates[`${basePath}/fileName`] = card.fileName;
          pendingUpdates[`${basePath}/file`] = card.file;
          pendingUpdates[`${basePath}/updatedAt`] = nowTs;

          if (uploadRes.naturalWidth && !card.naturalWidth) {
            card.naturalWidth = uploadRes.naturalWidth;
            pendingUpdates[`${basePath}/naturalWidth`] = uploadRes.naturalWidth;
          }
          if (uploadRes.naturalHeight && !card.naturalHeight) {
            card.naturalHeight = uploadRes.naturalHeight;
            pendingUpdates[`${basePath}/naturalHeight`] = uploadRes.naturalHeight;
          }
          if (card.imageUrl && card.imageUrl.startsWith('data:image')) {
            card.imageUrl = uploadRes.url || '';
            pendingUpdates[`${basePath}/imageUrl`] = card.imageUrl;
          }
          if (card.src && card.src.startsWith('data:image') && card.src.length > 80000 && uploadRes.lightPreview) {
            card.src = uploadRes.lightPreview;
            pendingUpdates[`${basePath}/src`] = uploadRes.lightPreview;
          }
          const imgbbKeep = uploadRes.imgbbUrl || (/ibb\.co|imgbb\.com/i.test(rawSource) ? rawSource : null);
          if (imgbbKeep) {
            card.imgbbUrl = imgbbKeep;
            pendingUpdates[`${basePath}/imgbbUrl`] = imgbbKeep;
          }
          if (uploadRes.thumbPreview && !card.thumbPreview) {
            card.thumbPreview = uploadRes.thumbPreview;
            pendingUpdates[`${basePath}/thumbPreview`] = uploadRes.thumbPreview;
          }
          totalUploaded++;
          console.log(`[Migration] ✅ (${currentNum}/${totalFound}) Secured card ${card.id} on page ${pageId} -> ${card.drivePath}`);

          // Flush incrementally every 10 secured images so progress is never lost
          if (totalUploaded % 10 === 0) {
            await flushPendingUpdates();
          }
        } else {
          totalFailed++;
          console.warn(`[Migration] ❌ (${currentNum}/${totalFound}) Upload failed/timed out for card ${card.id} on page ${pageId}`);
        }
      } catch (uploadErr) {
        totalFailed++;
        console.error(`[Migration] ❌ Upload error for card ${card.id}:`, uploadErr);
      }

      // Brief pause between images
      await new Promise(r => setTimeout(r, 180));
    }

    // Flush any remaining updates
    await flushPendingUpdates();

    console.log(`[Migration] Summary: Found=${totalFound}, Uploaded=${totalUploaded}, Failed=${totalFailed}, AlreadyDrive=${totalAlreadyDrive}, BlobSkipped=${totalSkippedBlob}`);

    if (totalUploaded > 0) {
      let msg = window._cancelImageMigration
        ? `⏹️ تم إيقاف النقل مؤقتاً وحفظ ${totalUploaded} صورة بنجاح على Google Drive!`
        : `✅ اكتمل التأمين! تم حفظ ${totalUploaded} صورة على Google Drive والخزنة المحلية!`;
      if (totalFailed > 0) msg += ` (${totalFailed} تعذر سحبها من المصدر)`;
      if (typeof showToast === 'function') showToast(msg, 6500);

      for (const [pageId, pageData] of Object.entries(allPages)) {
        const inMemoryPage = D.pages.find(p => p && p.id === pageId);
        if (inMemoryPage && pageData.miroCards) {
          if (!Array.isArray(pageData.miroCards)) {
            const maxIdx = Math.max(...Object.keys(pageData.miroCards).map(Number).filter(n => !isNaN(n)));
            const arr = new Array(maxIdx + 1);
            for (const [k, v] of Object.entries(pageData.miroCards)) {
              arr[parseInt(k)] = v;
            }
            inMemoryPage.miroCards = arr.filter(Boolean);
          } else {
            inMemoryPage.miroCards = pageData.miroCards;
          }
        }
        if (typeof cachePageData === 'function' && pageData) {
          cachePageData(pageId, pageData);
        }
      }

      const activePg = cp();
      if (activePg) {
        if (activePg.pageType === 'slicer') buildCols();
        else buildMiroCanvas();
      }
    } else {
      let msg = `⚠️ تعذر سحب ${totalFailed} صورة من خادم المصدر حالياً — جرب تنشيطها أولاً`;
      if (typeof showToast === 'function') showToast(msg, 5000);
    }
  } catch (err) {
    console.error('[Migration] Error during image migration:', err);
    await flushPendingUpdates().catch(() => {});
    if (typeof showToast === 'function') showToast('⚠️ حدث خطأ أثناء نقل الصور: ' + err.message, 5000);
  } finally {
    window._imageMigrationRunning = false;
    window._cancelImageMigration = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = '☁️ تأمين ونقل جميع الصور إلى Google Drive';
    }
  }
};

// ─── Move/Copy Widget (Atomic & Safe with Persistence Guarantee) ───
let _mvWid = null;
const STORAGE_LAST_MV_GRP = 'sm_last_mv_grp';
const STORAGE_LAST_MV_PG = 'sm_last_mv_pg';

function _findWidgetAndPage(wid) {
  if (!wid) return null;
  // 1. Check ACTIVE PAGE (cp()) FIRST - crucial so we prioritize the page the user is currently viewing!
  const curP = typeof cp === 'function' ? cp() : null;
  if (curP && curP.widgets) {
    const idx = curP.widgets.findIndex((x) => x && x.id === wid);
    if (idx !== -1) {
      return { page: curP, widget: curP.widgets[idx], index: idx };
    }
  }
  // 2. Search other in-memory D.pages
  for (const p of D.pages) {
    if (p && p !== curP && p.widgets) {
      const idx = p.widgets.findIndex((x) => x && x.id === wid);
      if (idx !== -1) {
        return { page: p, widget: p.widgets[idx], index: idx };
      }
    }
  }
  // 3. Search local cache if page was evicted or unloaded
  for (const p of D.pages) {
    if (!p || p === curP) continue;
    const cached = typeof getCachedPageData === 'function' ? getCachedPageData(p.id) : null;
    if (cached && cached.widgets) {
      const idx = cached.widgets.findIndex((x) => x && x.id === wid);
      if (idx !== -1) {
        p.widgets = cached.widgets;
        if (cached.miroCards) p.miroCards = cached.miroCards;
        return { page: p, widget: cached.widgets[idx], index: idx };
      }
    }
  }
  return null;
}

async function _ensurePageWidgetsLoaded(page) {
  if (!page) return;
  if (!page.widgets || page.widgets.length === 0) {
    if (typeof getCachedPageDataAsync === 'function') {
      try {
        const cached = await getCachedPageDataAsync(page.id);
        if (cached) {
          if (cached.widgets && cached.widgets.length > 0) page.widgets = cached.widgets;
          if (cached.miroCards && cached.miroCards.length > 0) page.miroCards = cached.miroCards;
        }
      } catch (e) {}
    } else if (typeof getCachedPageData === 'function') {
      const cached = getCachedPageData(page.id);
      if (cached) {
        if (cached.widgets && cached.widgets.length > 0) page.widgets = cached.widgets;
        if (cached.miroCards && cached.miroCards.length > 0) page.miroCards = cached.miroCards;
      }
    }
  }
  if (!page.widgets) page.widgets = [];
  if (!page.miroCards) page.miroCards = [];
}

function _safePersistPagePayload(page) {
  if (!page) return;
  page.ts = Date.now();
  const payload = {
    widgets: page.widgets || [],
    miroCards: page.miroCards || [],
    vGuides: page.vGuides || [],
    hGuides: page.hGuides || [],
    _guidesMode: page._guidesMode || false,
    lockedGuides: page.lockedGuides || [],
    cellStates: page.cellStates || {},
    mergedCells: page.mergedCells || [],
    customCells: page.customCells || [],
    gridRows: page.gridRows || null,
    gridCols: page.gridCols || null,
    cellPages: page.cellPages || null,
    slicerColSizes: page.slicerColSizes || null,
    slicerRowSizes: page.slicerRowSizes || null,
    cellGuides: page.cellGuides || {},
    _layoutGuidesMode: page._layoutGuidesMode || false,
    cols: page.cols !== undefined ? page.cols : 3,
    ts: page.ts,
    _bypassVersionGuard: page._bypassVersionGuard || false
  };

  // 1. Save to local cache (localStorage + IndexedDB)
  if (typeof cachePageDataSafe === 'function') {
    cachePageDataSafe(page.id, payload);
  } else if (typeof cachePageData === 'function') {
    cachePageData(page.id, payload);
  }

  // 2. Direct write to Firebase Realtime Database shard
  if (typeof USER_ID !== 'undefined' && USER_ID && typeof db !== 'undefined') {
    if (typeof setOwnWrite === 'function') setOwnWrite(true);
    const updates = {};
    updates[`users/${USER_ID}/startmine_pages/${page.id}`] = payload;
    db.ref().update(updates)
      .then(() => {
        if (typeof setOwnWrite === 'function') setOwnWrite(false);
      })
      .catch((e) => {
        if (typeof setOwnWrite === 'function') setOwnWrite(false);
        console.warn('[PAGE SYNC DB]', page.id, e);
      });
  }
}

function openMvModal(wid) {
  _mvWid = wid;
  const found = _findWidgetAndPage(wid);
  const wNameEl = document.getElementById('mv-widget-name');
  if (wNameEl) {
    wNameEl.textContent = (found && found.widget && (found.widget.title || found.widget.name)) || 'ويدجيت';
  }

  const gs = document.getElementById('mv-grp');
  gs.innerHTML = '';
  D.groups.forEach((g) => {
    const o = document.createElement('option');
    o.value = g.id;
    const env = D.environments ? D.environments.find((e) => e.id === g.envId) : null;
    const envLabel = env && D.environments.length > 1 ? ` (${env.name})` : '';
    o.textContent = `📁 ${g.name}${envLabel}`;
    gs.appendChild(o);
  });

  // Restore last selected group or default to current group
  let lastGid = localStorage.getItem(STORAGE_LAST_MV_GRP);
  if (!lastGid || !D.groups.some((g) => g && g.id === lastGid)) {
    lastGid = D.curGroup === '__all__' ? (D.groups[0] ? D.groups[0].id : '') : D.curGroup;
  }
  gs.value = lastGid;

  updateMvPages();

  gs.onchange = () => {
    localStorage.setItem(STORAGE_LAST_MV_GRP, gs.value);
    updateMvPages();
    const ps = document.getElementById('mv-pg');
    if (ps && ps.value) {
      localStorage.setItem(STORAGE_LAST_MV_PG, ps.value);
    }
  };

  const ps = document.getElementById('mv-pg');
  if (ps) {
    ps.onchange = () => {
      localStorage.setItem(STORAGE_LAST_MV_PG, ps.value);
    };
  }

  openM('m-mv');
}

function updateMvPages() {
  const gid = document.getElementById('mv-grp').value;
  const ps = document.getElementById('mv-pg');
  ps.innerHTML = '';
  const pagesInGroup = D.pages.filter((p) => p && p.groupId === gid);

  if (pagesInGroup.length === 0) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = '(لا توجد صفحات في هذه المجموعة)';
    ps.appendChild(o);
    return;
  }

  pagesInGroup.forEach((p) => {
    const o = document.createElement('option');
    o.value = p.id;
    const icon = p.pageType === 'miro' ? '🎨' : '📄';
    o.textContent = `${icon} ${p.name || 'Untitled Page'}`;
    ps.appendChild(o);
  });

  // Restore last selected page if it belongs to this group
  const lastPid = localStorage.getItem(STORAGE_LAST_MV_PG);
  if (lastPid && pagesInGroup.some((p) => p.id === lastPid)) {
    ps.value = lastPid;
  } else {
    // Default to current page if in group, or first page
    if (D.cur && pagesInGroup.some((p) => p.id === D.cur)) {
      ps.value = D.cur;
    } else {
      ps.value = pagesInGroup[0].id;
    }
  }
}

function _areWidgetBookmarksIdentical(w1, w2) {
  if (!w1 || !w2) return false;
  const items1 = Array.isArray(w1.items) ? w1.items : [];
  const items2 = Array.isArray(w2.items) ? w2.items : [];
  if (items1.length !== items2.length) return false;
  const urls1 = items1.map((i) => (i.url || '').trim().toLowerCase()).sort();
  const urls2 = items2.map((i) => (i.url || '').trim().toLowerCase()).sort();
  return urls1.every((u, idx) => u === urls2[idx]);
}

function _getNextAvailableWidgetTitle(page, baseTitle) {
  const cleanTitle = (baseTitle || 'ويدجيت').replace(/\s*\(\d+\)$/, '').trim();
  const existingTitles = new Set(
    (page.widgets || []).map((w) => (w && w.title ? w.title.trim().toLowerCase() : ''))
  );
  let counter = 1;
  while (existingTitles.has(`${cleanTitle.toLowerCase()} (${counter})`)) {
    counter++;
  }
  return `${cleanTitle} (${counter})`;
}

function _findMatchingWidgetInPage(tgtPage, widgetData, excludeWid = null) {
  if (!tgtPage || !tgtPage.widgets || !widgetData) return null;
  const srcTitle = (widgetData.title || '').trim().toLowerCase();

  // 1. Check for match with same title AND identical bookmarks
  const exactMatch = tgtPage.widgets.find((w) => {
    if (!w || (excludeWid && w.id === excludeWid)) return false;
    const tTitle = (w.title || '').trim().toLowerCase();
    return tTitle === srcTitle && _areWidgetBookmarksIdentical(w, widgetData);
  });
  if (exactMatch) return { widget: exactMatch, exactBookmarks: true };

  // 2. Check if title matches (same name)
  const titleMatch = tgtPage.widgets.find((w) => {
    if (!w || (excludeWid && w.id === excludeWid)) return false;
    return (w.title || '').trim().toLowerCase() === srcTitle;
  });
  if (titleMatch) return { widget: titleMatch, exactBookmarks: false };

  return null;
}

function promptWidgetConflict(existingWidget, widgetData, targetPage, actionType = 'move') {
  return new Promise((resolve) => {
    const modal = document.getElementById('m-mv-conflict');
    const newTitle = _getNextAvailableWidgetTitle(targetPage, widgetData.title);

    if (!modal) {
      const choice = confirm(
        `الويدجيت "${widgetData.title}" موجود بالفعل في صفحة "${targetPage.name}".\n\nاضغط OK للاستبدال (Replace)، أو Cancel للنسخ باسم جديد "${newTitle}".`
      );
      resolve({ action: choice ? 'replace' : 'rename', newTitle });
      return;
    }

    const descEl = document.getElementById('mv-conflict-desc');
    const nameEl = document.getElementById('mv-conflict-name');
    const newNameEl = document.getElementById('mv-conflict-newname');
    const replaceBtn = document.getElementById('mv-conflict-replace');
    const renameBtn = document.getElementById('mv-conflict-rename');
    const cancelBtn = document.getElementById('mv-conflict-cancel');

    if (nameEl) nameEl.textContent = widgetData.title || 'ويدجيت';
    if (newNameEl) newNameEl.textContent = newTitle;
    const counterNum = newTitle.match(/\((\d+)\)$/)?.[1] || '1';
    if (renameBtn) renameBtn.textContent = `📋 نسخ باسم جديد (${counterNum})`;

    const isIdentical = _areWidgetBookmarksIdentical(existingWidget, widgetData);
    if (descEl) {
      const actionName = actionType === 'move' ? 'نقله' : 'نسخه';
      descEl.textContent = isIdentical
        ? `الويدجيت المراد ${actionName} موجود بالفعل في صفحة "${targetPage.name}" بنفس الاسم وجميع الروابط.`
        : `يوجد ويدجيت آخر في صفحة "${targetPage.name}" يحمل نفس الاسم "${widgetData.title}".`;
    }

    const cleanup = () => {
      modal.classList.remove('open');
      replaceBtn.onclick = null;
      renameBtn.onclick = null;
      cancelBtn.onclick = null;
    };

    replaceBtn.onclick = () => { cleanup(); resolve({ action: 'replace', newTitle }); };
    renameBtn.onclick = () => { cleanup(); resolve({ action: 'rename', newTitle }); };
    cancelBtn.onclick = () => { cleanup(); resolve({ action: 'cancel', newTitle }); };

    modal.classList.add('open');
  });
}

document.getElementById('mv-move').onclick = async () => {
  const wid = _mvWid;
  if (!wid) {
    if (typeof showToast === 'function') showToast('⚠️ لا يوجد ويدجيت محدد');
    return;
  }

  // 1. Locate source page and widget safely
  const found = _findWidgetAndPage(wid);
  if (!found || !found.page || !found.widget) {
    if (typeof showToast === 'function') {
      showToast('⚠️ تعذر العثور على الويدجيت! تم إلغاء العملية بأمان بدون فقد بيانات.', 4000);
    }
    return;
  }

  const srcPage = found.page;
  const widgetData = found.widget;

  // 2. Locate target page
  const tgtPid = document.getElementById('mv-pg').value;
  if (!tgtPid) {
    if (typeof showToast === 'function') showToast('⚠️ يرجى اختيار الصفحة الهدف');
    return;
  }
  const tgtPage = D.pages.find((p) => p && p.id === tgtPid);
  if (!tgtPage) {
    if (typeof showToast === 'function') showToast('⚠️ الصفحة الهدف غير موجودة');
    return;
  }

  // Save user preference
  localStorage.setItem(STORAGE_LAST_MV_GRP, document.getElementById('mv-grp').value);
  localStorage.setItem(STORAGE_LAST_MV_PG, tgtPid);

  // 3. Ensure target and source pages' widgets & miroCards are fully loaded (including IDB)
  await _ensurePageWidgetsLoaded(tgtPage);
  await _ensurePageWidgetsLoaded(srcPage);

  // 4. Check for duplicate/conflict in target page!
  const matchConflict = _findMatchingWidgetInPage(tgtPage, widgetData, (srcPage.id === tgtPage.id ? wid : null));
  let finalDecision = null;
  if (matchConflict) {
    finalDecision = await promptWidgetConflict(matchConflict.widget, widgetData, tgtPage, 'move');
    if (!finalDecision || finalDecision.action === 'cancel') {
      if (typeof showToast === 'function') showToast('تم إلغاء عملية النقل', 2500);
      return;
    }
  }

  // 5. Prepare moved widget for target
  const movedWidget = JSON.parse(JSON.stringify(widgetData));
  movedWidget.col = 0;

  if (finalDecision && finalDecision.action === 'rename') {
    movedWidget.title = finalDecision.newTitle;
  }

  // Also check if corresponding card exists in srcPage.miroCards to move
  let movedCard = null;
  if (Array.isArray(srcPage.miroCards)) {
    const cardIdx = srcPage.miroCards.findIndex((c) => c && (c.id === wid || (c.type === 'bwidget' && widgetData.title && c.title === widgetData.title)));
    if (cardIdx !== -1) {
      movedCard = JSON.parse(JSON.stringify(srcPage.miroCards[cardIdx]));
      srcPage.miroCards.splice(cardIdx, 1);
      if (finalDecision && finalDecision.action === 'rename') {
        movedCard.title = finalDecision.newTitle;
      }
    }
  }

  if (srcPage.id === tgtPage.id) {
    // Same page move: relocate to top of col 0
    srcPage.widgets = (srcPage.widgets || []).filter((w) => w && w.id !== wid);
    srcPage.widgets.unshift(movedWidget);
    if (movedCard) {
      srcPage.miroCards = (srcPage.miroCards || []).filter((c) => c && c.id !== movedCard.id);
      srcPage.miroCards.unshift(movedCard);
    }
  } else {
    // Inter-page move:
    if (finalDecision && finalDecision.action === 'replace') {
      // Replace existing widget on target page
      const repIdx = tgtPage.widgets.findIndex((w) => w && w.id === matchConflict.widget.id);
      if (repIdx !== -1) {
        tgtPage.widgets[repIdx] = movedWidget;
      } else {
        tgtPage.widgets.unshift(movedWidget);
      }
      // Also replace in target miroCards if present
      if (tgtPage.miroCards) {
        const repCardIdx = tgtPage.miroCards.findIndex((c) => c && (c.id === matchConflict.widget.id || (c.type === 'bwidget' && c.title === widgetData.title)));
        if (repCardIdx !== -1) {
          if (movedCard) {
            movedCard.x = tgtPage.miroCards[repCardIdx].x;
            movedCard.y = tgtPage.miroCards[repCardIdx].y;
            tgtPage.miroCards[repCardIdx] = movedCard;
          }
        } else if (movedCard) {
          tgtPage.miroCards.push(movedCard);
        }
      }
    } else {
      // Normal or rename: add to target widgets
      tgtPage.widgets = (tgtPage.widgets || []).filter((w) => w && w.id !== movedWidget.id);
      tgtPage.widgets.unshift(movedWidget);

      // Keep target miroCards in sync
      if (movedCard) {
        tgtPage.miroCards = (tgtPage.miroCards || []).filter((c) => c && c.id !== movedCard.id);
        let maxX = 100;
        (tgtPage.miroCards || []).forEach((c) => {
          const r = (c.x || 0) + (c.w || 300);
          if (r > maxX) maxX = r;
        });
        movedCard.x = maxX + 40;
        movedCard.y = 100;
        tgtPage.miroCards.push(movedCard);
      } else if (tgtPage.pageType === 'miro' || (tgtPage.miroCards && tgtPage.miroCards.length > 0)) {
        if (typeof syncWidgetsBookmarksToMiro === 'function') {
          syncWidgetsBookmarksToMiro([movedWidget], tgtPage.miroCards);
        }
      }
    }

    const verified = tgtPage.widgets.some((w) => w && w.id === movedWidget.id);
    if (!verified) {
      if (typeof showToast === 'function') showToast('⚠️ فشل نقل الويدجيت للصفحة الهدف. تم إلغاء النقل بأمان!');
      return;
    }

    // Completely remove from source page widgets
    srcPage.widgets = (srcPage.widgets || []).filter((w) => w && w.id !== wid);

    // Completely remove from source page miroCards
    srcPage.miroCards = (srcPage.miroCards || []).filter((c) => c && c.id !== wid && (!widgetData.title || c.title !== widgetData.title || c.type !== 'bwidget'));

    // If source page is now completely empty, set bypass guard so empty state is saved
    if (srcPage.widgets.length === 0 && srcPage.miroCards.length === 0) {
      srcPage._bypassVersionGuard = true;
    }
  }

  // 6. Persist BOTH target and source pages to cache and database immediately!
  _safePersistPagePayload(tgtPage);
  if (srcPage.id !== tgtPage.id) {
    _safePersistPagePayload(srcPage);
  }

  // 7. Global sync to update pagesMeta, timestamps and metadata
  if (typeof sv === 'function') {
    sv(true, true);
  }

  // 8. Update UI
  if (typeof buildCols === 'function') {
    buildCols();
  }

  closeM('m-mv');
  const actionMsg = finalDecision?.action === 'replace'
    ? `⚡ تم استبدال "${movedWidget.title}" في "${tgtPage.name}" بنجاح!`
    : `📦 تم نقل "${movedWidget.title || 'الويدجيت'}" إلى "${tgtPage.name}" بنجاح!`;
  if (typeof showToast === 'function') {
    showToast(actionMsg, 3500);
  }
};

document.getElementById('mv-copy').onclick = async () => {
  const wid = _mvWid;
  if (!wid) {
    if (typeof showToast === 'function') showToast('⚠️ لا يوجد ويدجيت محدد');
    return;
  }

  const found = _findWidgetAndPage(wid);
  if (!found || !found.page || !found.widget) {
    if (typeof showToast === 'function') showToast('⚠️ تعذر العثور على الويدجيت لنسخه!', 4000);
    return;
  }

  const tgtPid = document.getElementById('mv-pg').value;
  if (!tgtPid) {
    if (typeof showToast === 'function') showToast('⚠️ يرجى اختيار الصفحة الهدف');
    return;
  }
  const tgtPage = D.pages.find((p) => p && p.id === tgtPid);
  if (!tgtPage) {
    if (typeof showToast === 'function') showToast('⚠️ الصفحة الهدف غير موجودة');
    return;
  }

  localStorage.setItem(STORAGE_LAST_MV_GRP, document.getElementById('mv-grp').value);
  localStorage.setItem(STORAGE_LAST_MV_PG, tgtPid);

  await _ensurePageWidgetsLoaded(tgtPage);

  // Check for duplicate/conflict in target page!
  const matchConflict = _findMatchingWidgetInPage(tgtPage, found.widget);
  let finalDecision = null;
  if (matchConflict) {
    finalDecision = await promptWidgetConflict(matchConflict.widget, found.widget, tgtPage, 'copy');
    if (!finalDecision || finalDecision.action === 'cancel') {
      if (typeof showToast === 'function') showToast('تم إلغاء عملية النسخ', 2500);
      return;
    }
  }

  const clone = JSON.parse(JSON.stringify(found.widget));
  clone.id = uid();
  clone.col = 0;
  if (clone.items) {
    clone.items.forEach((it) => (it.id = uid()));
  }

  if (finalDecision && finalDecision.action === 'rename') {
    clone.title = finalDecision.newTitle;
  }

  if (finalDecision && finalDecision.action === 'replace') {
    const repIdx = tgtPage.widgets.findIndex((w) => w && w.id === matchConflict.widget.id);
    if (repIdx !== -1) {
      tgtPage.widgets[repIdx] = clone;
    } else {
      tgtPage.widgets.unshift(clone);
    }
    if (tgtPage.miroCards) {
      const repCardIdx = tgtPage.miroCards.findIndex((c) => c && (c.id === matchConflict.widget.id || (c.type === 'bwidget' && c.title === found.widget.title)));
      if (repCardIdx !== -1) {
        tgtPage.miroCards.splice(repCardIdx, 1);
      }
    }
  } else {
    tgtPage.widgets.unshift(clone);
  }

  // If tgtPage has miroCards or is miro view, keep miroCards in sync
  if (tgtPage.pageType === 'miro' || (tgtPage.miroCards && tgtPage.miroCards.length > 0)) {
    if (typeof syncWidgetsBookmarksToMiro === 'function') {
      syncWidgetsBookmarksToMiro([clone], tgtPage.miroCards);
    }
  }

  _safePersistPagePayload(tgtPage);

  if (typeof sv === 'function') {
    sv(true, true);
  }
  if (typeof buildCols === 'function') {
    buildCols();
  }

  closeM('m-mv');
  const actionMsg = finalDecision?.action === 'replace'
    ? `⚡ تم استبدال "${clone.title}" في "${tgtPage.name}" بنجاح!`
    : `📋 تم نسخ "${clone.title || 'الويدجيت'}" إلى "${tgtPage.name}" بنجاح!`;
  if (typeof showToast === 'function') {
    showToast(actionMsg, 3500);
  }
};

// INBOX sidebar
document.getElementById('inbox-btn').onclick = () => {
  document.getElementById('inbox-side').classList.toggle('open');
  document.getElementById('inbox-btn').classList.toggle('active-toggle');
  buildInbox();
};
document.getElementById('inbox-close').onclick = () => {
  document.getElementById('inbox-side').classList.remove('open');
  document.getElementById('inbox-btn').classList.remove('active-toggle');
};
document.getElementById('inbox-add-btn').onclick = addToInbox;
document.getElementById('inbox-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addToInbox(); }
});
// Image input
document.getElementById('inbox-img-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (!D.inbox) D.inbox = [];
    D.inbox.push({ id: uid(), type: 'image', data: reader.result, label: file.name, ts: Date.now() });
    sv(); buildInbox();
  };
  reader.readAsDataURL(file);
  e.target.value = '';
});
// Image paste in inbox textarea
document.getElementById('inbox-input').addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      e.preventDefault();
      const file = item.getAsFile();
      const reader = new FileReader();
      reader.onload = () => {
        if (!D.inbox) D.inbox = [];
        D.inbox.push({ id: uid(), type: 'image', data: reader.result, label: 'Pasted image', ts: Date.now() });
        sv(); buildInbox();
      };
      reader.readAsDataURL(file);
      return;
    }
  }
});

let _dragInboxId = null;
let _dragBmId = null;
let _dragBmSrcWid = null;
window._dragInboxId = null;
window._dragBmId = null;
window._dragBmSrcWid = null;
window._dragBmItem = null;



// Quick inbox input in toolbar
document.getElementById('qi').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    let url = e.target.value.trim();
    if (!url) return;
    if (!url.startsWith('http')) url = 'https://' + url;
    let label = url;
    try {
      label = new URL(url).hostname
        .replace('www.', '')
        .split('.')[0]
        .replace(/^./, (c) => c.toUpperCase());
    } catch (ex) { }
    if (!D.inbox) D.inbox = [];
    D.inbox.push({ id: uid(), url, label, ts: Date.now() });
    e.target.value = '';
    sv();
    buildInbox();
    // Flash the inbox button
    const btn = document.getElementById('inbox-btn');
    btn.style.background = 'var(--ac)';
    setTimeout(() => {
      btn.style.background = '';
    }, 600);
  }
});

// Inbox resize
(function () {
  const side = document.getElementById('inbox-side');
  const handle = document.getElementById('inbox-resize');
  let resizing = false;
  handle.addEventListener('mousedown', (e) => {
    e.preventDefault();
    resizing = true;
    side.style.transition = 'none';
    document.addEventListener('mousemove', onMove);
    document.addEventListener(
      'mouseup',
      () => {
        resizing = false;
        side.style.transition = '';
        document.removeEventListener('mousemove', onMove);
      },
      { once: true },
    );
  });
  function onMove(e) {
    if (!resizing) return;
    const w = window.innerWidth - e.clientX;
    if (w >= 200 && w <= window.innerWidth * 0.5) {
      side.style.width = w + 'px';
    }
  }
})();

// ─── Inbox Save / Restore / Export / Import ───
const INBOX_BACKUP_KEY = 'startmine_inbox_backup';

// 💾 Save Inbox - saves to localStorage AND Firebase dedicated node
// Moved to inbox-ui.js;

// 🔄 Restore Inbox - from localStorage or Firebase
// Moved to inbox-ui.js;

// 📤 Export Inbox as JSON file
// Moved to inbox-ui.js;

// 📥 Import Inbox from JSON file
document.getElementById('inbox-import-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      let items = [];
      if (data.type === 'startmine_inbox' && Array.isArray(data.inbox)) {
        items = data.inbox;
      } else if (Array.isArray(data)) {
        items = data;
      } else {
        showToast('❌ Invalid inbox file format', 'err');
        return;
      }

      if (!D.inbox) D.inbox = [];
      const existingIds = new Set(D.inbox.map(x => x.id));
      let added = 0;
      items.forEach(item => {
        if (item.id && !existingIds.has(item.id)) {
          D.inbox.push(item);
          added++;
        }
      });

      sv();
      buildInbox();
      showToast(`📥 Imported ${added} new items (${items.length - added} duplicates skipped)`, 'ok');
    } catch(err) {
      showToast('❌ Error reading file: ' + err.message, 'err');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

// ─── Export Inbox to Page (inbox env → inbox gr → timestamped page) ───
// Moved to inbox-ui.js;

// Duplicate link detection
window._dupScope = 'page'; // 'page' or 'all'
// Moved to toolbar.js;
// Moved to toolbar.js
function findDups(scope) {
  const urlMap = {}; // url -> [{pageId, pageName, widgetId, widgetTitle, itemId}]
  const pages = scope === 'page' ? [cp()] : D.pages;
  pages.forEach((pg) => {
    (pg.widgets || []).forEach((w) => {
      if (w.type === 'note') return;
      (w.items || []).forEach((it) => {
        if (!it.url) return;
        const key = it.url.replace(/\/+$/, '').toLowerCase();
        if (!urlMap[key]) urlMap[key] = [];
        urlMap[key].push({
          pageId: pg.id,
          pageName: pg.name,
          widgetId: w.id,
          widgetTitle: w.title,
          itemId: it.id,
          label: it.label,
          url: it.url,
        });
      });
    });
  });
  const dups = {};
  for (const k in urlMap) {
    if (urlMap[k].length > 1) dups[k] = urlMap[k];
  }
  return dups;
}
function buildDupReport() {
  const list = document.getElementById('dup-list');
  const dups = findDups(_dupScope);
  const keys = Object.keys(dups);
  if (keys.length === 0) {
    list.innerHTML =
      '<div style="padding:1.5rem;text-align:center;color:var(--mu);font-size:.75rem">✅ No duplicates found!</div>';
    document.getElementById('dup-del-all').style.display = 'none';
    return;
  }
  document.getElementById('dup-del-all').style.display = '';
  list.innerHTML = '';
  keys.forEach((url) => {
    const items = dups[url];
    const row = document.createElement('div');
    row.className = 'dup-it';
    const img = document.createElement('img');
    img.src = getFav(items[0].url);
    img.onerror = () => {
      img.style.display = 'none';
    };
    const info = document.createElement('div');
    info.className = 'dup-info';
    const urlDiv = document.createElement('div');
    urlDiv.className = 'dup-url';
    urlDiv.textContent = items[0].label || items[0].url;
    const meta = document.createElement('div');
    meta.className = 'dup-meta';
    const locations = items.map((i) => i.pageName + ' / ' + i.widgetTitle);
    meta.textContent = items.length + '× — ' + [...new Set(locations)].join(', ');
    info.appendChild(urlDiv);
    info.appendChild(meta);
    const rm = document.createElement('button');
    rm.className = 'dup-rm';
    rm.textContent = 'Remove extras';
    rm.onclick = () => {
      if (!confirm(`⚠️ هل أنت متأكد من حذف النسخ المكررة (${items.length - 1} رابط) مع الإبقاء على النسخة الأولى؟`)) return;
      removeDups(url, items);
      buildDupReport();
    };
    row.appendChild(img);
    row.appendChild(info);
    row.appendChild(rm);
    list.appendChild(row);
  });
}
function removeDups(urlKey, items) {
  // Keep first, remove rest (and archive removed duplicates to Recycle Bin)
  for (let i = 1; i < items.length; i++) {
    const pg = D.pages.find((p) => p.id === items[i].pageId);
    if (!pg) continue;
    const w = (pg.widgets || []).find((x) => x.id === items[i].widgetId);
    if (!w || !w.items) continue;
    const removedIt = w.items.find((it) => it.id === items[i].itemId);
    if (removedIt && typeof window.addToRecycleBin === 'function') {
      window.addToRecycleBin({
        type: 'bookmark',
        title: removedIt.label || removedIt.url || 'رابط مكرر',
        url: removedIt.url || '',
        data: removedIt,
        sourceWid: w.id,
        sourceWidgetTitle: w.title || '',
        sourcePageId: pg.id,
        sourcePageName: pg.name || ''
      });
    }
    w.items = w.items.filter((it) => it.id !== items[i].itemId);
  }
  sv();
  buildCols();
}
document.getElementById('dup-del-all').onclick = () => {
  const dups = findDups(_dupScope);
  const dupCount = Object.values(dups).reduce((acc, arr) => acc + Math.max(0, arr.length - 1), 0);
  if (dupCount === 0) return;
  if (!confirm(`⚠️ هل أنت متأكد من حذف جميع الروابط المكررة (${dupCount} رابط) والاحتفاظ بنسخة واحدة من كل رابط؟`)) return;
  for (const url in dups) {
    removeDups(url, dups[url]);
  }
  buildDupReport();
};
function applyContrast() {
  const pg = cp();
  const ribbon = document.getElementById('ribbon');
  const envGroup = document.getElementById('env-group-container');
  const ptabs = document.getElementById('ptabs');
  if (!ribbon) return;

  const mtb = document.getElementById('miro-toolbar');
  const mtbr = document.getElementById('miro-toolbar-right');
  const mz = document.getElementById('miro-zoom');
  const ctxMenu = document.getElementById('miro-ctx-menu');

  const useRibbon = !!(D.settings && D.settings.useRibbonBg && D.settings.ribbonBg);
  if (useRibbon) {
    const bg = D.settings.ribbonBg;
    ribbon.style.background = bg;
    if (envGroup) envGroup.style.background = 'transparent';
    if (ptabs) ptabs.style.background = 'transparent';
    if (mtb) mtb.style.background = bg;
    if (mtbr) mtbr.style.background = bg;
    if (mz) mz.style.background = bg;

    const isLight = isCssColorLight(bg);
    ribbon.classList.toggle('contrast-light', isLight);
    if (mtb) mtb.classList.toggle('contrast-light', isLight);
    if (mtbr) mtbr.classList.toggle('contrast-light', isLight);
    if (mz) mz.classList.toggle('contrast-light', isLight);
    if (ctxMenu) ctxMenu.classList.toggle('contrast-light', isLight);
  } else {
    ribbon.style.background = '';
    if (envGroup) envGroup.style.background = '';
    if (ptabs) ptabs.style.background = '';
    if (mtb) mtb.style.background = '';
    if (mtbr) mtbr.style.background = '';
    if (mz) mz.style.background = '';

    let isLight = false;
    if (pg && pg.bgType === 'solid' && pg.bg) {
      isLight = isCssColorLight(pg.bg);
    } else if (pg && pg.bgType === 'image' && pg.bg) {
      isLight = false; // images are usually dark enough
    } else if (pg && pg.bgType === 'gradient' && pg.bg) {
      // Check first color in gradient
      const m = pg.bg.match(/#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}|rgba?\([^)]+\)/);
      if (m) isLight = isCssColorLight(m[0]);
    }
    ribbon.classList.toggle('contrast-light', isLight);
    if (mtb) mtb.classList.toggle('contrast-light', isLight);
    if (mtbr) mtbr.classList.toggle('contrast-light', isLight);
    if (mz) mz.classList.toggle('contrast-light', isLight);
    if (ctxMenu) ctxMenu.classList.toggle('contrast-light', isLight);
  }
}
function isCssColorLight(c) {
  if (!c) return false;
  let r = 0,
    g = 0,
    b = 0;
  if (c.startsWith('#')) {
    const hex = c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c;
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  } else if (c.startsWith('rgb')) {
    const m = c.match(/(\d+)/g);
    if (m) {
      r = +m[0];
      g = +m[1];
      b = +m[2];
    }
  }
  return (r * 299 + g * 587 + b * 114) / 1000 > 160;
}
let _dragTabId = null;
function buildTabs() {
  const bar = document.getElementById('ptabs');
  bar.querySelectorAll('.ptab').forEach((t) => t.remove());
  const addBtn = document.getElementById('add-pg');
  if (D.curEnv === 'env_time') {
    if (addBtn) addBtn.style.display = 'none';
  } else {
    if (addBtn) addBtn.style.display = '';
  }
  const groupPages =
    D.curGroup === '__all__' ? D.pages : D.pages.filter((p) => p.groupId === D.curGroup);
  groupPages.forEach((pg) => {
    const tab = document.createElement('div');
    tab.className = 'ptab' + (pg.id === D.cur ? ' active' : '');
    if (pg.tabColor) {
      tab.style.borderColor = pg.tabColor + '66';
    }
    tab.draggable = window.innerWidth > 768;
    tab.dataset.pid = pg.id;
    tab.addEventListener('dragstart', (e) => {

      _dragTabId = pg.id;
      tab.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    tab.addEventListener('dragend', () => {
      _dragTabId = null;
      tab.classList.remove('dragging');
    });
    tab.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (_dragTabId && _dragTabId !== pg.id) tab.classList.add('tab-dragover');
    });
    tab.addEventListener('dragleave', () => tab.classList.remove('tab-dragover'));
    tab.addEventListener('drop', (e) => {
      e.preventDefault();
      tab.classList.remove('tab-dragover');
      if (!_dragTabId || _dragTabId === pg.id) return;
      const fromIdx = D.pages.findIndex((p) => p.id === _dragTabId);
      const toIdx = D.pages.findIndex((p) => p.id === pg.id);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = D.pages.splice(fromIdx, 1);
      D.pages.splice(toIdx, 0, moved);
      _dragTabId = null;
      sv();
      buildTabs();
    });
    const cd = document.createElement('div');
    cd.className = 'ptab-cd';
    cd.style.background = pg.tabColor || 'rgba(255,255,255,.15)';
    cd.title = 'Tab color';
    cd.onclick = (ev) => {
      ev.stopPropagation();
      openTcPop(ev, pg.id);
    };
    const isDirty = window._dirtyPages && window._dirtyPages[pg.id];
    const nm = document.createElement('span');
    nm.className = 'ptnm';
    nm.textContent = pg.name + (isDirty ? ' *' : '');
    nm.contentEditable = 'false';
    nm.onblur = () => {
      nm.contentEditable = 'false';
      pg.name = nm.textContent.replace(/\s*\*$/, '').trim() || 'Page';
      sv();
      buildTabs();
    };
    nm.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        nm.blur();
      }
      e.stopPropagation();
    };
    nm.onclick = (e) => {
      if (nm.contentEditable === 'true') e.stopPropagation();
    };

    tab.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      nm.textContent = pg.name;
      nm.contentEditable = 'true';
      nm.focus();
      const range = document.createRange();
      range.selectNodeContents(nm);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    });
    tab.onclick = () => {
      if (nm.contentEditable === 'true') return;
      if (D.cur !== pg.id) switchActivePage(pg.id);
    };
    const x = document.createElement('button');
    x.className = 'ptx';
    x.textContent = '✕';
    x.title = 'Delete page';
    x.onclick = (e) => {
      e.stopPropagation();
      delPage(pg.id);
    };
    tab.appendChild(cd);
    tab.appendChild(nm);
    if (groupPages.length > 1 && !pg.id.startsWith('time_')) tab.appendChild(x);
    // Right-click: show custom page tab context menu
    tab.addEventListener('contextmenu', (e) => {
      if (typeof showPageTabContextMenu === 'function') {
        showPageTabContextMenu(e, pg, nm, cd);
      }
    });
    bar.insertBefore(tab, addBtn);
  });
}

// Moved to toolbar.js;

// Moved to toolbar.js;

// Moved to toolbar.js;

function delEnv(eid) {
  if (eid === 'env_time') {
    alert('Cannot delete the Time environment.');
    return;
  }
  if (D.environments.length <= 1) {
    alert('Cannot delete the only environment.');
    return;
  }
  const envObj = D.environments.find((e) => e.id === eid);
  const groupsToDel = D.groups.filter(g => g.envId === eid);
  const groupIds = groupsToDel.map(g => g.id);
  const pagesToDel = D.pages.filter((p) => groupIds.includes(p.groupId));
  if (!confirm(`⚠️ هل أنت متأكد من حذف البيئة "${envObj ? envObj.name : eid}" بالكامل مع (${groupsToDel.length}) مجموعة و(${pagesToDel.length}) صفحة؟\n(ستبقى جميع الصفحات محفوظة في سلة المحذوفات لمدة 30 يوم)`)) return;
  const envIdx = D.environments.findIndex((e) => e.id === eid);
  if (envIdx < 0) return;

  // Archive all deleted pages to Recycle Bin & queue for Firebase cleanup
  pagesToDel.forEach(p => {
    if ((!p.widgets || p.widgets.length === 0) && (!p.miroCards || p.miroCards.length === 0) && typeof getCachedPageDataSync === 'function') {
      const cached = getCachedPageDataSync(p.id);
      if (cached) {
        p.widgets = cached.widgets || [];
        p.miroCards = cached.miroCards || [];
      }
    }
    if (typeof window.addToRecycleBin === 'function') {
      window.addToRecycleBin({
        type: 'page',
        title: p.name || 'صفحة',
        data: p,
        sourcePageId: p.id,
        sourcePageName: p.name
      });
    }
    _pendingDeletePageIds.push(p.id);
  });

  D.pages = D.pages.filter((p) => !groupIds.includes(p.groupId));
  D.groups = D.groups.filter((g) => g.envId !== eid);
  D.environments.splice(envIdx, 1);

  if (D.curEnv === eid || !D.environments.some(e => e.id === D.curEnv)) {
    D.curEnv = D.environments[0].id;
    const firstGroupInEnv = D.groups.find(g => g.envId === D.curEnv);
    if (firstGroupInEnv) {
      D.curGroup = firstGroupInEnv.id;
      const firstPageInGroup = D.pages.find(p => p.groupId === firstGroupInEnv.id);
      if (firstPageInGroup) {
        switchActivePage(firstPageInGroup.id);
      } else {
        D.cur = '';
        sv();
        renderAll();
      }
    } else {
      D.cur = '';
      sv();
      renderAll();
    }
  }
  sv();
  renderAll();
}

function delGroup(gid) {
  if (gid === 'group_time') {
    alert('Cannot delete the Current group.');
    return;
  }
  const envGroups = D.groups.filter(g => g.envId === D.curEnv);
  if (envGroups.length <= 1) {
    alert('Cannot delete the only group in this environment.');
    return;
  }
  const grpObj = D.groups.find((g) => g.id === gid);
  const pagesToDel = D.pages.filter((p) => p.groupId === gid);
  if (!confirm(`⚠️ هل أنت متأكد من حذف المجموعة "${grpObj ? grpObj.name : gid}" وجميع صفحاتها (${pagesToDel.length} صفحة)؟\n(ستبقى جميع الصفحات محفوظة في سلة المحذوفات لمدة 30 يوم)`)) return;
  const gidx = D.groups.findIndex((g) => g.id === gid);
  if (gidx < 0) return;

  // Archive all deleted pages to Recycle Bin & queue for Firebase cleanup
  pagesToDel.forEach(p => {
    if ((!p.widgets || p.widgets.length === 0) && (!p.miroCards || p.miroCards.length === 0) && typeof getCachedPageDataSync === 'function') {
      const cached = getCachedPageDataSync(p.id);
      if (cached) {
        p.widgets = cached.widgets || [];
        p.miroCards = cached.miroCards || [];
      }
    }
    if (typeof window.addToRecycleBin === 'function') {
      window.addToRecycleBin({
        type: 'page',
        title: p.name || 'صفحة',
        data: p,
        sourcePageId: p.id,
        sourcePageName: p.name
      });
    }
    _pendingDeletePageIds.push(p.id);
  });

  D.pages = D.pages.filter((p) => p.groupId !== gid);
  D.groups.splice(gidx, 1);
  if (D.curGroup === gid || !D.groups.some(g => g.id === D.curGroup)) {
    const fallbackGroup = D.groups.find(g => g.envId === D.curEnv);
    if (fallbackGroup) {
      D.curGroup = fallbackGroup.id;
      const firstPageInGroup = D.pages.find((p) => p.groupId === fallbackGroup.id);
      if (firstPageInGroup) {
        switchActivePage(firstPageInGroup.id);
      } else {
        D.cur = '';
        sv();
        renderAll();
      }
    } else {
      D.cur = '';
      sv();
      renderAll();
    }
  }
  sv();
  renderAll();
}

function delPage(pid) {
  if (pid.startsWith('time_')) {
    alert('Cannot delete Time environment pages.');
    return;
  }
  const pg = D.pages.find((p) => p.id === pid);
  if (!pg) return;
  const siblingPages = D.pages.filter((p) => p.groupId === pg.groupId);
  if (siblingPages.length <= 1) {
    alert('Cannot delete the only page in this group.');
    return;
  }
  if (!confirm(`⚠️ هل أنت متأكد من حذف الصفحة "${pg.name || 'Untitled'}"؟\n(ستبقى الصفحة ومحتوياتها محفوظة في سلة المحذوفات لمدة 30 يوم)`)) return;
  if ((!pg.widgets || pg.widgets.length === 0) && (!pg.miroCards || pg.miroCards.length === 0) && typeof getCachedPageDataSync === 'function') {
    const cached = getCachedPageDataSync(pg.id);
    if (cached) {
      pg.widgets = cached.widgets || [];
      pg.miroCards = cached.miroCards || [];
    }
  }
  if (pg && typeof window.addToRecycleBin === 'function') {
    window.addToRecycleBin({
      type: 'page',
      title: pg.name || 'صفحة',
      data: pg,
      sourcePageId: pg.id,
      sourcePageName: pg.name
    });
  }

  // FIX: Queue deleted page ID for Firebase cleanup
  _pendingDeletePageIds.push(pid);

  D.pages = D.pages.filter((p) => p.id !== pid);
  if (D.cur === pid) {
    const remaining =
      D.curGroup === '__all__' ? D.pages : D.pages.filter((p) => p.groupId === pg.groupId);
    sv();
    switchActivePage(remaining[0]?.id || D.pages[0]?.id);
  } else {
    sv();
    renderMeta();
  }
}

function openTcPop(ev, pid) {
  tcPid = pid;
  const pop = document.getElementById('tc-pop');
  pop.querySelectorAll('.tc-sw').forEach((s) => s.remove());
  TAB_COLORS.forEach((hex) => {
    const s = document.createElement('div');
    s.className = 'tc-sw';
    s.style.background = hex;
    const pg = D.pages.find((p) => p.id === pid);
    s.style.borderColor = pg && pg.tabColor === hex ? '#fff' : 'transparent';
    s.onclick = () => {
      setTabColor(pid, hex);
      pop.classList.remove('open');
    };
    pop.insertBefore(s, document.getElementById('tc-none'));
  });
  pop.classList.add('open');
  pop.style.left = Math.min(ev.clientX, window.innerWidth - 150) + 'px';
  pop.style.top = ev.clientY + 12 + 'px';
}
document.getElementById('tc-none').onclick = () => {
  setTabColor(tcPid, '');
  document.getElementById('tc-pop').classList.remove('open');
};
function setTabColor(pid, color) {
  const pg = D.pages.find((p) => p.id === pid);
  if (!pg) return;
  pg.tabColor = color;
  sv();
  buildTabs();
}

// Slices Mode - Guides & Grid bindings
function updateGuidesButtonState() {
  const page = cp();
  const btn = document.getElementById('mz-guides-btn');
  if (btn) {
    const isActive = !!(page && page.pageType === 'miro' && page._guidesMode);
    btn.classList.toggle('active-toggle', isActive);
    if (isActive) {
      btn.style.background = 'rgba(108, 143, 255, 0.2)';
      btn.style.color = '#4a7aff';
    } else {
      btn.style.background = '';
      btn.style.color = '';
    }
  }
}

function updateLayoutGuidesButtonState() {
  const page = cp();
  const btn = document.getElementById('mz-layout-guides-btn');
  if (btn) {
    const isActive = !!(page && page.pageType === 'miro' && page._layoutGuidesMode);
    btn.classList.toggle('active-toggle', isActive);
    if (isActive) {
      btn.style.background = 'rgba(108, 143, 255, 0.2)';
      btn.style.color = '#4a7aff';
    } else {
      btn.style.background = '';
      btn.style.color = '';
    }
  }
}

if (document.getElementById('mz-guides-btn')) {
  document.getElementById('mz-guides-btn').onclick = () => {
    const page = cp();
    if (!page || page.pageType !== 'miro') return;
    
    page._guidesMode = !page._guidesMode;
    if (!page._guidesMode) {
      // Hide/Remove rulers, but DO NOT delete guides or merge cells!
      document.querySelectorAll('.miro-ruler').forEach(el => el.remove());
      if (typeof window._exitCustomCellDrawMode === 'function') {
        window._exitCustomCellDrawMode();
      }
    } else {
      // Show/Initialize rulers
      if (typeof window.initMiroSlices === 'function') {
        window.initMiroSlices();
      }
    }
    sv();
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
    updateGuidesButtonState();
  };
}

if (document.getElementById('mz-layout-guides-btn')) {
  document.getElementById('mz-layout-guides-btn').onclick = () => {
    const page = cp();
    if (!page || page.pageType !== 'miro') return;
    
    page._layoutGuidesMode = !page._layoutGuidesMode;
    if (!page._layoutGuidesMode) {
      // Clean up rulers and drawing states
      document.querySelectorAll('.miro-cell-ruler').forEach(el => el.remove());
    }
    sv();
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
    updateLayoutGuidesButtonState();
  };
}

if (document.getElementById('mz-grid-btn')) {
  document.getElementById('mz-grid-btn').onclick = () => {
    const page = cp();
    if (!page || page.pageType !== 'miro') return;
    
    const colsVal = prompt("Enter number of columns (1-20):", "3");
    if (colsVal === null) return;
    const cols = parseInt(colsVal);
    if (isNaN(cols) || cols < 1 || cols > 20) {
      alert("Please enter a valid number of columns between 1 and 20.");
      return;
    }
    
    const rowsVal = prompt("Enter number of rows (1-20):", "3");
    if (rowsVal === null) return;
    const rows = parseInt(rowsVal);
    if (isNaN(rows) || rows < 1 || rows > 20) {
      alert("Please enter a valid number of rows between 1 and 20.");
      return;
    }
    
    if (typeof window.createMiroGrid === 'function') {
      window.createMiroGrid(cols, rows);
      updateGuidesButtonState();
    }
  };
}

if (document.getElementById('mz-autofit-btn')) {
  document.getElementById('mz-autofit-btn').onclick = () => {
    const page = cp();
    if (!page || (page.pageType !== 'miro' && page.pageType !== 'slicer')) return;
    if (typeof window.zoomToFitSelection === 'function') {
      window.zoomToFitSelection();
    } else if (typeof window.autofitAllMiroSlices === 'function') {
      window.autofitAllMiroSlices();
    }
  };
}

function buildCols() {
  const page = cp();
  if (!page) return;
  const _ensureArr = (arr) => Array.isArray(arr) ? arr : (arr && typeof arr === 'object' ? Object.values(arr) : []);
  page.widgets = _ensureArr(page.widgets);
  page.miroCards = _ensureArr(page.miroCards);
  const isMiro = page.pageType === 'miro';

  // Dual-view self-healing: if active view is empty while counterpart view has items (and page was not intentionally cleared), hydrate automatically
  if (!page.id.startsWith('time_') && page.pageType !== 'slicer' && !page._bypassVersionGuard) {
    if (isMiro && page.miroCards.length === 0 && page.widgets.length > 0 && typeof convertWidgetsToMiroCards === 'function') {
      page.miroCards = convertWidgetsToMiroCards(page.widgets);
      if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
    } else if (!isMiro && page.widgets.length === 0 && page.miroCards.length > 0 && typeof convertMiroCardsToWidgets === 'function') {
      page.widgets = convertMiroCardsToWidgets(page.miroCards, page.cols || 3);
      if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
    }
  }
  
  // Diagnostic Log inside the main render function
  console.log('[RENDER] Rendering page:', page.name, 'pageType:', page.pageType, 'widgets:', page.widgets.length, 'miroCards:', page.miroCards.length);
  
  const wrap = document.getElementById('cw');
  wrap.classList.remove('cw-slicer');
  document.body.classList.remove('slicer-active');
  if (page.id.startsWith('time_')) {
    document.getElementById('miro-canvas').classList.add('hidden');
    document.body.classList.remove('miro-active');
    const mz = document.getElementById('miro-zoom');
    if (mz) mz.classList.add('show');
    const mzMiro = document.getElementById('mz-controls-miro');
    if (mzMiro) mzMiro.style.display = 'none';
    const maf = document.getElementById('miro-add-float');
    if (maf) maf.classList.remove('show');
    const mtb = document.getElementById('miro-toolbar');
    if (mtb) mtb.classList.remove('show');
    
    wrap.style.display = '';
    wrap.classList.add('embedded-overlay');
    wrap.style.gridTemplateColumns = '';
    // Only clear wrap if overlay isn't already embedded — prevents visual flash
    if (!wrap.querySelector('.gantt-overlay')) {
      wrap.innerHTML = '';
    }
    const idx = {
      'time_today': 0,
      'time_gantt': 1,
      'time_stats': 2,
      'time_fruit': 3,
      'time_zooper': 4,
      'time_life': 5
    }[page.id];
    if (typeof window._openGanttOverlay === 'function') {
      window._openGanttOverlay(idx, wrap);
    }
    return;
  }
  wrap.classList.remove('embedded-overlay');

  document.getElementById('cw').style.display = isMiro ? 'none' : '';
  document.getElementById('miro-canvas').classList.toggle('hidden', !isMiro);
  document.body.classList.toggle('miro-active', isMiro);
  document.body.classList.toggle('slicer-active', page.pageType === 'slicer');
  
  const mz = document.getElementById('miro-zoom');
  if (mz) mz.classList.add('show');
  
  const mzMiro = document.getElementById('mz-controls-miro');
  if (mzMiro) mzMiro.style.display = isMiro ? '' : 'none';
  const mzSlicer = document.getElementById('mz-controls-slicer');
  if (mzSlicer) mzSlicer.style.display = (page.pageType === 'slicer') ? 'flex' : 'none';
  const startMeWrap = document.getElementById('startme-cols-wrap');
  if (startMeWrap) {
    startMeWrap.style.display = (!isMiro && page.pageType !== 'slicer') ? 'block' : 'none';
  }
  renderStartMeColsToolbar(page);
  
  const maf = document.getElementById('miro-add-float');
  if (maf) maf.classList.toggle('show', isMiro);
  
  const mtb = document.getElementById('miro-toolbar');
  const toolbarShown = isMiro || page.pageType === 'slicer';
  if (mtb) mtb.classList.toggle('show', toolbarShown);
  document.body.classList.toggle('left-toolbar-active', toolbarShown);
  
  const colsWrap = document.getElementById('cols-wrap');
  if (colsWrap) colsWrap.style.display = isMiro ? 'none' : 'flex';
  
  if (isMiro) {
    // Rescue #miro-sel-frame and clear #cw so old StartMe/Slicer DOM never lingers behind #miro-canvas
    const _rfMiro = document.getElementById('miro-sel-frame');
    const _hbMiro = document.getElementById('miro-board');
    if (_rfMiro && _hbMiro && _rfMiro.parentNode !== _hbMiro) {
      _hbMiro.appendChild(_rfMiro);
    }
    wrap.innerHTML = '';
    page._guidesMode = false;
    page._layoutGuidesMode = false;
    if (typeof window.initMiroSlices === 'function') {
      window.initMiroSlices();
    }
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
    if (typeof buildOutline === 'function') buildOutline();
    if (typeof updateGuidesButtonState === 'function') updateGuidesButtonState();
    if (typeof updateLayoutGuidesButtonState === 'function') updateLayoutGuidesButtonState();
    return;
  }

  // Clear #miro-board and #miro-canvas when rendering non-Miro pages (Slicer or StartMe)
  const _bdNonMiro = document.getElementById('miro-board');
  if (_bdNonMiro) {
    _bdNonMiro.querySelectorAll('[data-cid], .miro-card, .miro-life, .miro-life-widget, .miro-dyntitle, .miro-sticky, .miro-image, .miro-img, .miro-text, .miro-shape, .miro-pen, .miro-grid, .miro-grid-card, .miro-mindmap, .miro-trello, .miro-widget, .miro-array, .miro-calendar, .miro-gantt, .miro-embed, .miro-overlay-widget').forEach(el => el.remove());
  }
  const _plNonMiro = document.getElementById('miro-pinned-layer');
  if (_plNonMiro) _plNonMiro.innerHTML = '';
  const _cvNonMiro = document.getElementById('miro-canvas');
  if (_cvNonMiro) {
    _cvNonMiro.classList.remove('miro-slices-mobile-scroll');
    _cvNonMiro.querySelectorAll('.miro-cell-viewport, .miro-guide-v, .miro-guide-h, .miro-ruler, .miro-sb').forEach(el => el.remove());
  }
  
  if (page.pageType === 'slicer') {
    // Rescue #miro-sel-frame before clearing DOM — it may have been moved into a slicer cell
    const _rescueFrame = document.getElementById('miro-sel-frame');
    const _homeBoard = document.getElementById('miro-board');
    if (_rescueFrame && _homeBoard && _rescueFrame.parentNode !== _homeBoard) {
      _homeBoard.appendChild(_rescueFrame);
    }
    if (_rescueFrame) _rescueFrame.style.display = 'none';
    _miroSelected.clear();
    
    wrap.innerHTML = '';
    wrap.style.gridTemplateColumns = '';
    wrap.classList.add('cw-slicer');
    buildSlicerPage(page, wrap);
    if (typeof buildOutline === 'function') buildOutline();
    return;
  }

  wrap.innerHTML = '';
  const numCols = Math.max(1, Math.min(7, page.cols || 3));
  wrap.style.gridTemplateColumns = `repeat(${numCols},minmax(0,1fr))`;
  for (let ci = 0; ci < numCols; ci++) {
    const col = document.createElement('div');
    col.className = 'col';
    col.dataset.ci = ci;

    // Double-click on empty area in column -> Create new widget at that position!
    col.addEventListener('dblclick', (e) => {
      if (e.target.closest('.widget') || e.target.closest('button, input, textarea, a, .wh, .wb, .wab, .rmb')) return;
      e.preventDefault();
      e.stopPropagation();
      const pos = getWidgetDropTargetInCol(col, e.clientY);
      insertNewWidgetAt(page, ci, pos.targetWid, pos.dropPosition);
    });

    // Drag-over column -> Highlight precise insertion line between widgets
    col.addEventListener('dragover', (e) => {
      if (!dragWid) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      col.classList.add('dragover');

      const target = getWidgetDropTargetInCol(col, e.clientY, dragWid);
      document.querySelectorAll('.widget.drag-over-top, .widget.drag-over-bottom').forEach(x => {
        if (!target.el || x !== target.el) {
          x.classList.remove('drag-over-top', 'drag-over-bottom');
        }
      });

      if (target.el) {
        if (target.dropPosition === 'before') {
          target.el.classList.add('drag-over-top');
          target.el.classList.remove('drag-over-bottom');
        } else {
          target.el.classList.add('drag-over-bottom');
          target.el.classList.remove('drag-over-top');
        }
      }
    });

    col.addEventListener('dragleave', (e) => {
      if (!col.contains(e.relatedTarget)) {
        col.classList.remove('dragover');
        col.querySelectorAll('.widget').forEach(x => x.classList.remove('drag-over-top', 'drag-over-bottom'));
      }
    });

    col.addEventListener('drop', (e) => {
      if (!dragWid) return;
      e.preventDefault();
      e.stopPropagation();
      col.classList.remove('dragover');
      document.querySelectorAll('.widget.drag-over-top, .widget.drag-over-bottom, .col.dragover').forEach(x => {
        x.classList.remove('drag-over-top', 'drag-over-bottom', 'dragover');
      });

      const target = getWidgetDropTargetInCol(col, e.clientY, dragWid);
      reorderStartMeWidget(page, dragWid, target.targetWid, target.dropPosition, ci);
      dragWid = null;
    });

    const _ensureArr = (arr) => Array.isArray(arr) ? arr : (arr && typeof arr === 'object' ? Object.values(arr) : []);
    const pWidgets = _ensureArr(page.widgets);
    page.widgets = pWidgets;
    const colWidgets = pWidgets.filter((w) => w && w.col === ci);
    if (ci === numCols - 1) {
      pWidgets.filter((w) => w && w.col >= numCols).forEach((w) => colWidgets.push(w));
    }
    colWidgets.forEach((w) => col.appendChild(buildWidget(w)));
    const ab = document.createElement('button');
    ab.className = 'add-w';
    ab.innerHTML = '＋ Add Widget';
    ab.onclick = () => {
      pColIdx = ci;
      openM('m-aw');
    };
    col.appendChild(ab);
    wrap.appendChild(col);
  }

  // Also support double-click on wrap (e.g. between columns or below all columns)
  wrap.addEventListener('dblclick', (e) => {
    if (e.target.closest('.widget') || e.target.closest('button, input, textarea, a, .wh, .wb, .wab, .rmb')) return;
    const colEl = e.target.closest('.col');
    if (!colEl) {
      const allCols = Array.from(wrap.querySelectorAll('.col'));
      if (allCols.length === 0) return;
      let targetColEl = allCols[0];
      for (const cEl of allCols) {
        const cRect = cEl.getBoundingClientRect();
        if (e.clientX >= cRect.left && e.clientX <= cRect.right) {
          targetColEl = cEl;
          break;
        }
      }
      const colIdx = parseInt(targetColEl.dataset.ci || '0', 10);
      const pos = getWidgetDropTargetInCol(targetColEl, e.clientY);
      insertNewWidgetAt(page, colIdx, pos.targetWid, pos.dropPosition);
    }
  });

  if (typeof buildOutline === 'function') buildOutline();
}

let _smSelectedScope = 'single'; // 'single' or 'group'
let _smSelectedCols = null; // number from 1 to 7

function renderStartMeColsToolbar(page) {
  if (!page) page = cp();
  if (!page) return;
  const currentCols = _smSelectedCols !== null ? _smSelectedCols : Math.max(1, Math.min(7, page.cols || 3));

  // Update mini badge on toolbar button
  const miniBadge = document.getElementById('startme-cols-mini-badge');
  if (miniBadge) miniBadge.textContent = Math.max(1, Math.min(7, page.cols || 3));

  // Update current badge inside popover
  const currentBadge = document.getElementById('startme-cols-current-badge');
  if (currentBadge) currentBadge.textContent = `${currentCols} أعمدة`;

  // Scope handling
  const curGid = page.groupId || (cp() ? cp().groupId : D.curGroup);
  const groupPages = (D.pages || []).filter(p => p && p.groupId === curGid && p.pageType !== 'slicer');

  const scopeSingleBtn = document.getElementById('startme-scope-single-btn');
  const scopeAllBtn = document.getElementById('startme-scope-all-btn');
  const pageSelect = document.getElementById('startme-scope-page-select');
  const applyBtnText = document.getElementById('startme-apply-btn-text');
  const applyBtn = document.getElementById('startme-apply-unified-btn');

  if (pageSelect) {
    const prevVal = pageSelect.value;
    pageSelect.innerHTML = '';
    groupPages.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name + (p.id === page.id ? ' (الحالية)' : '');
      if (p.id === (prevVal || page.id)) opt.selected = true;
      pageSelect.appendChild(opt);
    });
  }

  function updateScopeUI() {
    if (scopeSingleBtn) scopeSingleBtn.classList.toggle('active', _smSelectedScope === 'single');
    if (scopeAllBtn) scopeAllBtn.classList.toggle('active', _smSelectedScope === 'group');
    if (pageSelect) {
      pageSelect.style.display = _smSelectedScope === 'single' ? 'block' : 'none';
    }
    if (applyBtnText) {
      if (_smSelectedScope === 'group') {
        applyBtnText.textContent = `تطبيق الإعدادات (كل صفحات الـ Tab Group: ${groupPages.length} صفحة)`;
      } else {
        const selPid = pageSelect ? pageSelect.value : page.id;
        const selP = groupPages.find(p => p.id === selPid) || page;
        applyBtnText.textContent = `تطبيق الإعدادات (صفحة: "${selP.name}")`;
      }
    }
  }

  if (scopeSingleBtn && !scopeSingleBtn._bound) {
    scopeSingleBtn._bound = true;
    scopeSingleBtn.onclick = (ev) => {
      ev.stopPropagation();
      _smSelectedScope = 'single';
      updateScopeUI();
    };
  }
  if (scopeAllBtn && !scopeAllBtn._bound) {
    scopeAllBtn._bound = true;
    scopeAllBtn.onclick = (ev) => {
      ev.stopPropagation();
      _smSelectedScope = 'group';
      updateScopeUI();
    };
  }
  if (pageSelect && !pageSelect._bound) {
    pageSelect._bound = true;
    pageSelect.onchange = (ev) => {
      ev.stopPropagation();
      updateScopeUI();
    };
  }
  updateScopeUI();

  // Render 1 to 7 buttons
  const container = document.getElementById('startme-cols-btn-group');
  if (container) {
    container.innerHTML = '';
    for (let i = 1; i <= 7; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'startme-col-btn' + (currentCols === i ? ' active' : '');
      btn.textContent = i;
      btn.title = `${i} أعمدة`;
      btn.onclick = (ev) => {
        ev.stopPropagation();
        _smSelectedCols = i;
        document.querySelectorAll('.startme-col-btn').forEach((b, idx) => {
          b.classList.toggle('active', idx + 1 === i);
        });
        if (currentBadge) currentBadge.textContent = `${i} أعمدة`;
      };
      container.appendChild(btn);
    }
  }

  // Display mode buttons
  let curDisplayMode = 'spark';
  const firstBw = (page.widgets || []).find(w => w.type !== 'note' && w.type !== 'todo');
  if (firstBw && firstBw.display) {
    curDisplayMode = firstBw.display === 'stream' ? 'stream' : 'spark';
  }

  const dispBtns = document.querySelectorAll('.sm-display-btn');
  dispBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.smMode === curDisplayMode);
    btn.onclick = (ev) => {
      ev.stopPropagation();
      dispBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    };
  });

  // Main Unified Apply Button
  if (applyBtn && !applyBtn._bound) {
    applyBtn._bound = true;
    applyBtn.onclick = async (ev) => {
      ev.stopPropagation();
      applyBtn.disabled = true;
      applyBtn.style.opacity = '0.7';

      try {
        let targetPages = [];
        if (_smSelectedScope === 'group') {
          targetPages = (D.pages || []).filter(p => p && p.groupId === curGid && p.pageType !== 'slicer');
        } else {
          const selPid = pageSelect ? pageSelect.value : (cp() ? cp().id : null);
          const targetP = (D.pages || []).find(p => p && p.id === selPid) || cp();
          if (targetP) targetPages = [targetP];
        }

        const activeColBtn = document.querySelector('.startme-col-btn.active');
        const cols = activeColBtn ? parseInt(activeColBtn.textContent, 10) : (_smSelectedCols || page.cols || 3);
        const balance = document.getElementById('startme-balance-checkbox')?.checked || false;
        const activeDispBtn = document.querySelector('.sm-display-btn.active');
        const display = activeDispBtn ? activeDispBtn.dataset.smMode : 'spark';

        await applyStartMePageSettings(targetPages, { cols, balance, display });
      } finally {
        applyBtn.disabled = false;
        applyBtn.style.opacity = '1';
      }
    };
  }

  // Hook toggle button
  const colsBtn = document.getElementById('startme-cols-btn');
  const colsPop = document.getElementById('startme-cols-pop');
  if (colsBtn && colsPop && !colsBtn._boundClick) {
    colsBtn._boundClick = true;
    colsBtn.onclick = (ev) => {
      ev.stopPropagation();
      const ioPop = document.getElementById('io-pop');
      if (ioPop) ioPop.classList.remove('open');
      colsPop.classList.toggle('open');
      if (colsPop.classList.contains('open')) {
        renderStartMeColsToolbar(cp());
        if (window.innerWidth > 768) {
          const btnRect = colsBtn.getBoundingClientRect();
          const popH = colsPop.offsetHeight || 360;
          const idealTop = Math.max(12, Math.min(btnRect.top - 20, window.innerHeight - popH - 40));
          colsPop.style.setProperty('top', idealTop + 'px', 'important');
          colsPop.style.setProperty('right', '40px', 'important');
        }
      }
    };
    colsPop.onclick = (ev) => {
      ev.stopPropagation();
    };
  }
}

async function applyStartMePageSettings(targetPages, options) {
  if (!Array.isArray(targetPages) || targetPages.length === 0) return;
  const cols = Math.max(1, Math.min(7, parseInt(options.cols, 10) || 3));
  const doBalance = !!options.balance;
  const displayMode = options.display === 'stream' ? 'stream' : 'spark';

  let updatedCount = 0;

  for (const p of targetPages) {
    if (!p || (p.id && p.id.startsWith('time_'))) continue;

    // 1. Ensure page data is hydrated from memory / IndexedDB if not in RAM
    if ((!p.widgets || p.widgets.length === 0) && (!p.miroCards || p.miroCards.length === 0)) {
      if (typeof getCachedPageDataAsync === 'function') {
        try {
          const cached = await getCachedPageDataAsync(p.id);
          if (cached) {
            if (cached.widgets && cached.widgets.length > 0) p.widgets = cached.widgets;
            if (cached.miroCards && cached.miroCards.length > 0) p.miroCards = cached.miroCards;
            if (cached.cols !== undefined) p.cols = cached.cols;
          }
        } catch(e) {
          console.error('[applyStartMePageSettings] Hydration failed for page:', p.id, e);
        }
      }
    }

    if (!p.widgets) p.widgets = [];
    if (!p.miroCards) p.miroCards = [];

    // 2. If widgets is empty but miroCards exists, derive widgets (NEVER touch miroCards!)
    if (p.widgets.length === 0 && p.miroCards.length > 0) {
      if (typeof convertMiroCardsToWidgets === 'function') {
        p.widgets = convertMiroCardsToWidgets(p.miroCards, cols);
      }
    } else if (p.widgets.length > 0 && p.miroCards.length > 0) {
      if (typeof syncMiroBookmarksToWidgets === 'function') {
        syncMiroBookmarksToWidgets(p.miroCards, p.widgets, cols);
      }
    }

    // 3. Set columns count
    p.cols = cols;

    // 4. Apply balance or column clamping
    if (doBalance) {
      p.widgets.forEach((w, idx) => {
        w.col = idx % cols;
      });
    } else {
      p.widgets.forEach(w => {
        if (typeof w.col !== 'number' || isNaN(w.col) || w.col < 0) w.col = 0;
        if (w.col >= cols) w.col = cols - 1;
      });
    }

    // 5. Apply display mode to bookmark widgets
    p.widgets.forEach(w => {
      if (w.type !== 'note' && w.type !== 'todo') {
        w.display = displayMode;
      }
    });

    // 6. Update timestamp
    p.ts = Date.now();

    // 7. Persist to cache safely
    if (typeof cachePageDataSafe === 'function') {
      cachePageDataSafe(p.id, p);
    }

    updatedCount++;
  }

  // 8. Sanitize & Save pages to Firebase and local storage
  const isMultiPage = targetPages.length > 1;
  if (typeof sanitizeData === 'function') sanitizeData(D);
  if (typeof sv === 'function') sv(isMultiPage, true);

  // 9. Re-render UI if on current page
  const activePage = cp();
  if (activePage && activePage.pageType !== 'miro') {
    if (typeof buildCols === 'function') buildCols();
  }
  if (typeof renderStartMeColsToolbar === 'function') {
    renderStartMeColsToolbar(activePage);
  }

  // 10. User toast feedback
  const modeLabel = displayMode === 'stream' ? 'قائمة (List)' : 'شبكة أيقونات (Icons Grid)';
  const balLabel = doBalance ? ' + توزيع متوازن' : '';
  if (typeof showToast === 'function') {
    if (targetPages.length > 1) {
      showToast(`🌐 تم تطبيق (${cols} أعمدة${balLabel} + ${modeLabel}) على جميع صفحات الـ Tab Group (${updatedCount} صفحة) بنجاح وبدون المساس بـ Miro!`, 4000);
    } else {
      showToast(`🖥️ تم تطبيق (${cols} أعمدة${balLabel} + ${modeLabel}) على صفحة "${targetPages[0].name}" بنجاح وبدون المساس بـ Miro!`, 3000);
    }
  }
}

function setPageColumns(page, newCols) {
  if (!page) page = cp();
  if (!page) return;
  const num = Math.max(1, Math.min(7, parseInt(newCols, 10) || 3));
  page.cols = num;
  (page.widgets || []).forEach(w => {
    if (typeof w.col !== 'number' || isNaN(w.col) || w.col < 0) w.col = 0;
    if (w.col >= num) w.col = num - 1;
  });
  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  sv();
  buildCols();
  if (typeof renderStartMeColsToolbar === 'function') renderStartMeColsToolbar(page);
  if (typeof showToast === 'function') {
    showToast(`📊 تم ضبط عدد أعمدة الصفحة إلى ${num}`, 2000);
  }
}

function balancePageWidgetsAcrossCols(page) {
  if (!page) page = cp();
  if (!page || !page.widgets || page.widgets.length === 0) return;
  const cols = Math.max(1, Math.min(7, page.cols || 3));
  page.widgets.forEach((w, idx) => {
    w.col = idx % cols;
  });
  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  sv();
  buildCols();
  if (typeof renderStartMeColsToolbar === 'function') renderStartMeColsToolbar(page);
  if (typeof showToast === 'function') {
    showToast(`⚖️ تم توزيع الودجات بالتساوي على ${cols} أعمدة!`, 2500);
  }
}

window.applyStartMePageSettings = applyStartMePageSettings;
window.renderStartMeColsToolbar = renderStartMeColsToolbar;
window.setPageColumns = setPageColumns;
window.balancePageWidgetsAcrossCols = balancePageWidgetsAcrossCols;

// Calculate target widget and position ('before' or 'after') inside a column given cursor clientY
function getWidgetDropTargetInCol(col, clientY, excludeWid = null) {
  if (!col) return { targetWid: null, dropPosition: null, el: null };
  const widgetEls = Array.from(col.querySelectorAll('.widget')).filter(el => {
    return el.dataset.wid && (!excludeWid || el.dataset.wid !== excludeWid) && !el.classList.contains('dragging');
  });
  if (widgetEls.length === 0) {
    return { targetWid: null, dropPosition: null, el: null };
  }

  for (let i = 0; i < widgetEls.length; i++) {
    const el = widgetEls[i];
    const rect = el.getBoundingClientRect();
    const midY = rect.top + (rect.height / 2);
    if (clientY < midY) {
      return { targetWid: el.dataset.wid, dropPosition: 'before', el };
    }
  }

  const lastEl = widgetEls[widgetEls.length - 1];
  return { targetWid: lastEl.dataset.wid, dropPosition: 'after', el: lastEl };
}
window.getWidgetDropTargetInCol = getWidgetDropTargetInCol;

// Insert a new Bookmarks widget at specific location between widgets
function insertNewWidgetAt(page, colIdx, targetWid, dropPosition) {
  if (!page) page = cp();
  if (!page) return null;
  if (!page.widgets) page.widgets = [];

  const newW = {
    id: uid(),
    col: (typeof colIdx === 'number') ? colIdx : 0,
    title: 'Bookmarks',
    emoji: '📌',
    type: 'bookmarks',
    display: 'auto',
    size: 'md',
    vis: 'all',
    color: { ...DEF_COLOR },
    items: [],
    content: ''
  };

  if (targetWid) {
    const targetIdx = page.widgets.findIndex(w => w.id === targetWid);
    if (targetIdx !== -1) {
      newW.col = page.widgets[targetIdx].col;
      const insertIdx = (dropPosition === 'before') ? targetIdx : targetIdx + 1;
      page.widgets.splice(insertIdx, 0, newW);
    } else {
      newW.col = (typeof colIdx === 'number') ? colIdx : 0;
      page.widgets.push(newW);
    }
  } else {
    newW.col = (typeof colIdx === 'number') ? colIdx : 0;
    let lastInColIdx = -1;
    for (let i = page.widgets.length - 1; i >= 0; i--) {
      if (page.widgets[i].col === newW.col) {
        lastInColIdx = i;
        break;
      }
    }
    if (lastInColIdx !== -1) {
      page.widgets.splice(lastInColIdx + 1, 0, newW);
    } else {
      page.widgets.push(newW);
    }
  }

  // Dual-view sync: mirror newly created widget to Miro cards
  if (page.miroCards && typeof syncWidgetsBookmarksToMiro === 'function') {
    syncWidgetsBookmarksToMiro([newW], page.miroCards);
  }

  page.ts = Date.now();
  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  if (typeof sv === 'function') sv(false, true);
  buildCols();

  // Highlight and gently scroll to the new widget
  setTimeout(() => {
    const el = document.querySelector(`.widget[data-wid="${newW.id}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      el.style.boxShadow = '0 0 0 3px #10b981, 0 10px 30px rgba(16, 185, 129, 0.45)';
      el.style.transform = 'scale(1.02)';
      setTimeout(() => {
        el.style.boxShadow = '';
        el.style.transform = '';
      }, 1200);
    }
  }, 50);

  if (typeof showToast === 'function') {
    showToast('✨ تم إنشاء ويدجيت جديد في هذا المكان بنجاح!', 2500);
  }

  return newW;
}
window.insertNewWidgetAt = insertNewWidgetAt;

function reorderStartMeWidget(page, draggedWid, targetWid, dropPosition, targetCol) {
  if (!page) page = cp();
  if (!page || !page.widgets || !draggedWid) return;

  const draggedIdx = page.widgets.findIndex(w => w.id === draggedWid);
  if (draggedIdx === -1) return;
  const draggedW = page.widgets[draggedIdx];

  // Remove dragged widget from page.widgets
  page.widgets.splice(draggedIdx, 1);

  if (targetWid && targetWid !== draggedWid) {
    const targetIdx = page.widgets.findIndex(w => w.id === targetWid);
    if (targetIdx !== -1) {
      const targetW = page.widgets[targetIdx];
      draggedW.col = targetW.col;
      const insertIdx = (dropPosition === 'before') ? targetIdx : targetIdx + 1;
      page.widgets.splice(insertIdx, 0, draggedW);
    } else {
      draggedW.col = (typeof targetCol === 'number') ? targetCol : 0;
      page.widgets.push(draggedW);
    }
  } else {
    // Dropped into empty space or end of column targetCol
    const colIdx = (typeof targetCol === 'number') ? targetCol : 0;
    draggedW.col = colIdx;
    let lastInColIdx = -1;
    for (let i = page.widgets.length - 1; i >= 0; i--) {
      if (page.widgets[i].col === colIdx) {
        lastInColIdx = i;
        break;
      }
    }
    if (lastInColIdx !== -1) {
      page.widgets.splice(lastInColIdx + 1, 0, draggedW);
    } else {
      page.widgets.push(draggedW);
    }
  }

  // Dual-view sync: mirror reordered widgets to Miro cards
  if (page.miroCards && typeof syncWidgetsBookmarksToMiro === 'function') {
    syncWidgetsBookmarksToMiro(page.widgets, page.miroCards);
  }

  page.ts = Date.now();
  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  if (typeof sv === 'function') sv(false, true);
  buildCols();
}
window.reorderStartMeWidget = reorderStartMeWidget;
function luma(c) {
  const n = typeof normalizeColor === 'function' ? normalizeColor(c) : c;
  return ((n.r || 0) * 299 + (n.g || 0) * 587 + (n.b || 0) * 114) / 1000;
}

function getBmDragData(e) {
  let bmId = _dragBmId || window._dragBmId || null;
  let srcWid = _dragBmSrcWid || window._dragBmSrcWid || null;
  let bmItem = window._dragBmItem || null;

  if (e && e.dataTransfer) {
    if (!bmId) {
      try {
        const d = e.dataTransfer.getData('text/bm-id');
        if (d) bmId = d.trim();
      } catch (err) {}
    }
    if (!srcWid) {
      try {
        const d = e.dataTransfer.getData('text/bm-src-wid');
        if (d) srcWid = d.trim();
      } catch (err) {}
    }
    if (!bmId || !srcWid || !bmItem) {
      try {
        const jsonStr = e.dataTransfer.getData('application/json');
        if (jsonStr) {
          const parsed = JSON.parse(jsonStr);
          if (parsed && typeof parsed === 'object') {
            if (!bmId && parsed.id) bmId = String(parsed.id);
            if (!srcWid && parsed.srcWid) srcWid = String(parsed.srcWid);
            if (!bmItem) bmItem = parsed;
          }
        }
      } catch (err) {}
    }
  }
  return { bmId, srcWid, bmItem };
}
window.getBmDragData = getBmDragData;

function moveBookmarkItem(bmId, srcWid, targetWid, insertIdx = null, fallbackItem = null) {
  if (!bmId || !targetWid) return false;
  const page = typeof cp === 'function' ? cp() : null;
  if (!page) return false;

  // 1. Locate destination widget
  let destW = (page.widgets || []).find(w => String(w.id) === String(targetWid));
  if (!destW && page.miroCards) {
    destW = page.miroCards.find(w => String(w.id) === String(targetWid));
  }
  if (!destW) {
    console.warn('[DnD] Destination widget not found on page:', targetWid);
    return false;
  }
  if (!destW.items) destW.items = [];

  // Matching helper: match by ID or by URL
  const matchFn = (it) => {
    if (!it) return false;
    if (bmId && it.id && String(it.id) === String(bmId)) return true;
    if (fallbackItem && fallbackItem.id && it.id && String(it.id) === String(fallbackItem.id)) return true;
    if (fallbackItem && fallbackItem.url && it.url && it.url.trim().toLowerCase() === fallbackItem.url.trim().toLowerCase()) return true;
    return false;
  };

  // 2. Locate source widget
  let srcW = null;
  if (srcWid) {
    srcW = (page.widgets || []).find(w => String(w.id) === String(srcWid));
    if (!srcW && page.miroCards) {
      srcW = page.miroCards.find(w => String(w.id) === String(srcWid));
    }
  }
  // Robust fallback: search by matchFn across all widgets/cards on the current page
  if (!srcW) {
    srcW = (page.widgets || []).find(w => (w.items || []).some(matchFn));
    if (!srcW && page.miroCards) {
      srcW = page.miroCards.find(w => (w.items || []).some(matchFn));
    }
  }
  // Robust fallback 2: search all pages in D.pages (if dragged from another page)
  if (!srcW && typeof D !== 'undefined' && Array.isArray(D.pages)) {
    for (const p of D.pages) {
      const found = (p.widgets || []).find(w => (w.items || []).some(matchFn))
        || (p.miroCards || []).find(w => (w.items || []).some(matchFn));
      if (found) {
        srcW = found;
        break;
      }
    }
  }

  // 3. Extract the item
  let bmItem = null;
  let oldIdx = -1;
  if (srcW && Array.isArray(srcW.items)) {
    oldIdx = srcW.items.findIndex(matchFn);
    if (oldIdx >= 0) {
      bmItem = srcW.items.splice(oldIdx, 1)[0];
    }
  }
  if (!bmItem && fallbackItem) {
    bmItem = {
      id: fallbackItem.id || (typeof uid === 'function' ? uid() : String(Date.now())),
      label: fallbackItem.label || fallbackItem.url || 'Bookmark',
      url: fallbackItem.url || '',
      emoji: fallbackItem.emoji || ''
    };
  }

  if (!bmItem) {
    console.warn('[DnD] Bookmark item could not be extracted:', bmId);
    return false;
  }

  // 4. Check if same widget reordering vs cross-widget moving
  const isSameWidget = srcW && (String(srcW.id) === String(destW.id));
  if (isSameWidget && insertIdx === null) {
    // Dropped on empty space of same widget: put it back
    if (oldIdx >= 0) {
      destW.items.splice(oldIdx, 0, bmItem);
    } else {
      destW.items.push(bmItem);
    }
    return true;
  }

  if (isSameWidget) {
    let finalInsertIdx = insertIdx;
    if (oldIdx >= 0 && oldIdx < insertIdx) {
      finalInsertIdx--;
    }
    finalInsertIdx = Math.max(0, Math.min(finalInsertIdx, destW.items.length));
    destW.items.splice(finalInsertIdx, 0, bmItem);
  } else {
    // Cross-widget MOVE:
    // Insert into destination widget
    if (insertIdx === null || insertIdx === undefined) {
      destW.items.push(bmItem);
    } else {
      const safeInsertIdx = Math.max(0, Math.min(insertIdx, destW.items.length));
      destW.items.splice(safeInsertIdx, 0, bmItem);
    }

    // STRICT GUARANTEE: Remove the moved bookmark from ALL other widgets and cards on this page
    // (This guarantees it will strictly MOVE and never copy, even if dual-view sync is active)
    (page.widgets || []).forEach(w => {
      if (String(w.id) !== String(destW.id) && Array.isArray(w.items)) {
        w.items = w.items.filter(it => !matchFn(it));
      }
    });
    if (page.miroCards) {
      page.miroCards.forEach(c => {
        if (String(c.id) !== String(destW.id) && Array.isArray(c.items)) {
          c.items = c.items.filter(it => !matchFn(it));
        }
      });
    }

    // Dual-view sync for destination widget: if destination widget has counterpart in other view, add it there too
    const isWidget = (page.widgets || []).some(w => String(w.id) === String(destW.id));
    if (isWidget && page.miroCards) {
      const matchCard = page.miroCards.find(c => String(c.id) === String(destW.id) || (c.title && destW.title && c.title.trim().toLowerCase() === destW.title.trim().toLowerCase()));
      if (matchCard) {
        if (!Array.isArray(matchCard.items)) matchCard.items = [];
        if (!matchCard.items.some(matchFn)) {
          matchCard.items.push({ ...bmItem });
          const wCols = 6;
          const itemPx = 94;
          const reqRows = Math.ceil(matchCard.items.length / wCols);
          matchCard.h = Math.max(matchCard.h || 200, 70 + (reqRows * itemPx));
        }
      }
    } else if (!isWidget && page.widgets) {
      const matchWidget = page.widgets.find(w => String(w.id) === String(destW.id) || (w.title && destW.title && w.title.trim().toLowerCase() === destW.title.trim().toLowerCase()));
      if (matchWidget) {
        if (!Array.isArray(matchWidget.items)) matchWidget.items = [];
        if (!matchWidget.items.some(matchFn)) {
          matchWidget.items.push({ ...bmItem });
        }
      }
    }
  }

  // 5. Clean up drag globals
  _dragBmId = null;
  _dragBmSrcWid = null;
  window._dragBmId = null;
  window._dragBmSrcWid = null;
  window._dragBmItem = null;
  dragWid = null;

  // 6. Persist & Re-render
  page.ts = Date.now();
  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  if (typeof sv === 'function') sv(false, true);
  const isMiro = (page && page.pageType === 'miro');
  if (typeof buildCols === 'function' && !isMiro) buildCols();
  if (typeof buildMiroCanvas === 'function' && isMiro) buildMiroCanvas();

  console.log('[DnD] Successfully moved bookmark:', bmItem.label || bmItem.url, 'to widget:', destW.title || destW.id);
  return true;
}
window.moveBookmarkItem = moveBookmarkItem;

function moveInboxItem(inboxId, targetWid, insertIdx = null) {
  if (!inboxId || !targetWid) return false;
  const page = typeof cp === 'function' ? cp() : null;
  if (!page) return false;

  let destW = (page.widgets || []).find(w => String(w.id) === String(targetWid));
  if (!destW && page.miroCards) {
    destW = page.miroCards.find(w => String(w.id) === String(targetWid));
  }
  if (!destW) return false;
  if (!destW.items) destW.items = [];

  const inboxIdx = (D.inbox || []).findIndex(x => String(x.id) === String(inboxId));
  if (inboxIdx < 0) return false;

  const inboxItem = D.inbox.splice(inboxIdx, 1)[0];
  const newItem = {
    id: typeof uid === 'function' ? uid() : String(Date.now()),
    label: inboxItem.label || inboxItem.url,
    url: inboxItem.url,
    emoji: inboxItem.emoji || ''
  };

  if (insertIdx === null || insertIdx === undefined) {
    destW.items.push(newItem);
  } else {
    const safeIdx = Math.max(0, Math.min(insertIdx, destW.items.length));
    destW.items.splice(safeIdx, 0, newItem);
  }

  // Dual-view sync for destination widget
  const isWidget = (page.widgets || []).some(w => String(w.id) === String(destW.id));
  if (isWidget && page.miroCards) {
    const matchCard = page.miroCards.find(c => String(c.id) === String(destW.id) || (c.title && destW.title && c.title.trim().toLowerCase() === destW.title.trim().toLowerCase()));
    if (matchCard) {
      if (!Array.isArray(matchCard.items)) matchCard.items = [];
      matchCard.items.push({ ...newItem });
    }
  } else if (!isWidget && page.widgets) {
    const matchWidget = page.widgets.find(w => String(w.id) === String(destW.id) || (w.title && destW.title && w.title.trim().toLowerCase() === destW.title.trim().toLowerCase()));
    if (matchWidget) {
      if (!Array.isArray(matchWidget.items)) matchWidget.items = [];
      matchWidget.items.push({ ...newItem });
    }
  }

  _dragInboxId = null;
  window._dragInboxId = null;
  dragWid = null;

  page.ts = Date.now();
  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  if (typeof sv === 'function') sv(false, true);
  const isMiro = (page && page.pageType === 'miro');
  if (typeof buildCols === 'function' && !isMiro) buildCols();
  if (typeof buildMiroCanvas === 'function' && isMiro) buildMiroCanvas();
  if (typeof buildInbox === 'function') buildInbox();
  return true;
}
window.moveInboxItem = moveInboxItem;

function buildWidget(w) {
  const el = document.createElement('div');
  el.className = 'widget edit';
  el.dataset.wid = w.id;
  el.draggable = true;
  const c = typeof normalizeColor === 'function' ? normalizeColor(w.color || DEF_COLOR) : (w.color || DEF_COLOR);
  const light = luma(c) > 140;
  const txtCol = light ? '#0f172a' : '#f8fafc';
  const muCol = light ? '#64748b' : 'rgba(255,255,255,.65)';
  const bdCol = light ? 'rgba(0,0,0,.1)' : `rgba(255,255,255,${Math.min((c.a || 1) * 0.13, 0.12)})`;
  const hovBg = light ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.08)';
  const bdDashed = light ? 'rgba(0,0,0,.15)' : 'rgba(255,255,255,.15)';
  el.style.cssText = `background:${rgba(c)};border:1px solid ${bdCol};color:${txtCol};--w-tx:${txtCol};--w-mu:${muCol};--w-hov:${hovBg};--w-bd-dashed:${bdDashed};`;
  el.addEventListener('dragstart', (e) => {
    const curBm = _dragBmId || window._dragBmId;
    if (curBm || (e.target && e.target.closest && e.target.closest('.sp-it, .st-it, .cd-it, .cl-it, .rmb, .wab, input, textarea, button, a'))) {
      if (!curBm) {
        e.preventDefault();
      }
      return;
    }
    dragWid = w.id;
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', w.id);
      e.dataTransfer.effectAllowed = 'move';
    }
    setTimeout(() => el.classList.add('dragging'), 0);
  });
  el.addEventListener('dragend', () => {
    el.classList.remove('dragging');
    document.querySelectorAll('.widget.drag-over-top, .widget.drag-over-bottom, .col.dragover').forEach((x) => {
      x.classList.remove('drag-over-top', 'drag-over-bottom', 'dragover');
    });
    dragWid = null;
  });
  el.addEventListener('dragover', (e) => {
    if (dragWid) {
      if (dragWid === w.id) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) { e.dataTransfer.dropEffect = 'move'; }
      const rect = el.getBoundingClientRect();
      const isUpper = (e.clientY - rect.top) < (rect.height / 2);

      document.querySelectorAll('.widget.drag-over-top, .widget.drag-over-bottom').forEach((x) => {
        if (x !== el) x.classList.remove('drag-over-top', 'drag-over-bottom');
      });

      if (isUpper) {
        el.classList.add('drag-over-top');
        el.classList.remove('drag-over-bottom');
      } else {
        el.classList.add('drag-over-bottom');
        el.classList.remove('drag-over-top');
      }
      return;
    }
    const curBm = _dragBmId || window._dragBmId;
    const curInbox = _dragInboxId || window._dragInboxId;
    if (curInbox || (curBm && w.type !== 'note' && w.type !== 'todo')) {
      e.preventDefault();
      if (e.dataTransfer) { e.dataTransfer.dropEffect = 'move'; }
      el.style.outline = '2px solid var(--ac)';
    }
  });
  el.addEventListener('dragleave', (e) => {
    if (!el.contains(e.relatedTarget)) {
      el.classList.remove('drag-over-top', 'drag-over-bottom');
      if (_dragInboxId || window._dragInboxId || _dragBmId || window._dragBmId) {
        el.style.outline = '';
      }
    }
  });
  el.addEventListener('drop', (e) => {
    if (dragWid) {
      if (dragWid === w.id) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const isUpper = (e.clientY - rect.top) < (rect.height / 2);
      document.querySelectorAll('.widget.drag-over-top, .widget.drag-over-bottom, .col.dragover').forEach((x) => {
        x.classList.remove('drag-over-top', 'drag-over-bottom', 'dragover');
      });
      const page = cp();
      reorderStartMeWidget(page, dragWid, w.id, isUpper ? 'before' : 'after', w.col);
      dragWid = null;
      return;
    }
    const curInbox = _dragInboxId || window._dragInboxId;
    const { bmId, srcWid, bmItem } = getBmDragData(e);
    if (curInbox) {
      e.preventDefault();
      el.style.outline = '';
      if (w.type !== 'note') {
        moveInboxItem(curInbox, w.id, null);
      }
    } else if (bmId) {
      e.preventDefault();
      el.style.outline = '';
      if (w.type !== 'note' && w.type !== 'todo') {
        moveBookmarkItem(bmId, srcWid, w.id, null, bmItem);
      }
    }
  });
  const hdr = document.createElement('div');
  hdr.className = 'wh';
  hdr.style.borderBottomColor = bdCol;
  const exportBtn = (w.type === 'bookmarks' || w.type === 'list') ? `<button class="wab" data-ex2m="${w.id}" title="Export as New Miro Page">🚀 Export as Miro Page</button>` : '';
  const spanLabel = (w.colSpan && w.colSpan > 1) ? w.colSpan : '';
  const spanBtn = `<button class="wab" data-sp="${w.id}" title="Column Span: ${w.colSpan || 1}">↔ Span ${spanLabel}</button>`;
  const copyMiroBtn = (w.type === 'bookmarks') ? `<button class="wab" data-copymiro="${w.id}" title="Copy to Miro Clipboard">📋 Copy to Miro</button>` : '';

  hdr.innerHTML = `
    <div class="wt" style="color:${muCol}"><span>${w.emoji || '📌'}</span>${esc(w.title)}</div>
    <div class="wa">
      <div class="gear-dropdown">
        <button class="wab gear-btn" title="Options">⚙️</button>
        <div class="gear-menu">
          ${spanBtn}
          ${copyMiroBtn}
          ${exportBtn}
          <button class="wab" data-dp="${w.id}" title="Display Settings">🖥️ Display</button>
          <button class="wab" data-mv="${w.id}" title="Move or Copy">📋 Move/Copy</button>
          <button class="wab" data-cl="${w.id}" title="Change Color">🎨 Color</button>
          <button class="wab" data-rn="${w.id}" title="Rename">✏️ Rename</button>
          <button class="wab d" data-dl="${w.id}" title="Delete">🗑️ Delete</button>
        </div>
      </div>
    </div>
  `;

  hdr.querySelector('[data-sp]').onclick = (e) => {
    e.stopPropagation();
    const page = cp();
    const maxSpan = page.cols || 3;
    w.colSpan = ((w.colSpan || 1) % maxSpan) + 1;
    sv(); buildCols();
  };
  const ex2mBtn = hdr.querySelector('[data-ex2m]');
  if (ex2mBtn) {
    ex2mBtn.onclick = (e) => {
      e.stopPropagation();
      exportToMiro(w.id);
    };
  }
  const cmBtn = hdr.querySelector('[data-copymiro]');
  if (cmBtn) {
    cmBtn.onclick = (e) => {
      e.stopPropagation();
      exportToMiroClipboard(w.id);
    };
  }
  hdr.querySelector('[data-dp]').onclick = (e) => {
    e.stopPropagation();
    openDisp(w.id);
  };
  hdr.querySelector('[data-mv]').onclick = (e) => {
    e.stopPropagation();
    openMvModal(w.id);
  };
  hdr.querySelector('[data-cl]').onclick = (e) => {
    e.stopPropagation();
    openColModal(w.id);
  };
  hdr.querySelector('[data-rn]').onclick = (e) => {
    e.stopPropagation();
    openRen(w.id);
  };
  hdr.querySelector('[data-dl]').onclick = (e) => {
    e.stopPropagation();
    delWidget(w.id);
  };
  el.appendChild(hdr);
  const body = document.createElement('div');
  body.className = 'wb';
  if (w.type === 'note') {
    const ta = document.createElement('textarea');
    ta.className = 'note-ta';
    ta.placeholder = 'Write notes…';
    ta.value = w.content || '';
    ta.style.color = txtCol;
    ta.oninput = () => {
      w.content = ta.value;
      sv();
    };
    body.appendChild(ta);
  } else if (w.type === 'todo') {
    buildTodoBody(body, w);
  } else {
    buildBmBody(body, w);
  }
  el.appendChild(body);
  return el;
}
function buildTodoBody(body, w) {
  const list = document.createElement('div');
  list.className = 'todo-list';
  (w.items || []).forEach((item) => {
    list.appendChild(mkTodoItem(item, w));
  });
  const addRow = document.createElement('div');
  addRow.className = 'todo-add';
  const addIn = document.createElement('input');
  addIn.className = 'todo-add-in';
  addIn.type = 'text';
  addIn.placeholder = 'Add a task…';
  addIn.onkeydown = (e) => {
    if (e.key === 'Enter') {
      const txt = addIn.value.trim();
      if (!txt) return;
      if (!w.items) w.items = [];
      const item = { id: uid(), text: txt, done: false };
      w.items.push(item);
      sv();
      list.insertBefore(mkTodoItem(item, w), addRow);
      addIn.value = '';
    }
  };
  addRow.innerHTML = '<span style="font-size:.8rem;color:var(--mu)">＋</span>';
  addRow.appendChild(addIn);
  list.appendChild(addRow);
  body.appendChild(list);
}
function mkTodoItem(item, w) {
  const row = document.createElement('div');
  row.className = 'todo-it' + (item.done ? ' done' : '');
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.className = 'todo-cb';
  cb.checked = !!item.done;
  cb.onchange = () => {
    item.done = cb.checked;
    row.classList.toggle('done', item.done);
    sv();
  };
  const txt = document.createElement('input');
  txt.type = 'text';
  txt.className = 'todo-txt';
  txt.value = item.text || '';
  txt.readOnly = true;
  txt.ondblclick = () => {
    txt.readOnly = false;
    txt.focus();
  };
  txt.onblur = () => {
    txt.readOnly = true;
    item.text = txt.value;
    sv();
  };
  txt.onkeydown = (e) => {
    if (e.key === 'Enter') txt.blur();
  };
  const rm = document.createElement('button');
  rm.className = 'rmb mr';
  rm.textContent = '✕';
  rm.onclick = () => {
    if (!w.items) return;
    if (!confirm(`⚠️ هل أنت متأكد من حذف المهمة "${item.text || 'بدون عنوان'}"؟`)) return;
    if (typeof window.addToRecycleBin === 'function') {
      const curP = typeof cp === 'function' ? cp() : null;
      window.addToRecycleBin({
        type: 'todo_item',
        title: item.text || 'مهمة',
        data: item,
        sourceWid: w.id,
        sourceWidgetTitle: w.title || '',
        sourcePageId: curP ? curP.id : '',
        sourcePageName: curP ? curP.name : ''
      });
    }
    w.items = w.items.filter((x) => x.id !== item.id);
    sv();
    row.remove();
  };
  row.appendChild(cb);
  row.appendChild(txt);
  row.appendChild(rm);
  return row;
}
function buildBmBody(body, w) {
  const items = w.items || [];
  const visN = w.vis === 'all' ? items.length : parseInt(w.vis) || items.length;
  const shown = items.slice(0, visN);
  const sz = w.size || 'md';
  let mode = w.display || 'auto';
  if (mode === 'auto') mode = shown.length <= 8 ? 'spark' : 'stream';
  const wrap = document.createElement('div');
  wrap.className = sz;
  if (mode === 'spark') {
    wrap.classList.add('spark', sz);
    shown.forEach((bm) => wrap.appendChild(mkSparkItem(bm, w, sz)));
  } else if (mode === 'cloud') {
    wrap.classList.add('cloud');
    shown.forEach((bm) => {
      const a = document.createElement('a');
      a.className = 'cl-it';
      a.href = bm.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      if (bm.emoji) a.textContent = bm.emoji + ' ' + bm.label;
      else a.textContent = bm.label;
      const rm = mkRm(bm.id, w.id, 'cr');
      a.appendChild(rm);
      setupPv(a, bm);
      makeBmDraggable(a, bm, w);
      wrap.appendChild(a);
    });
  } else if (mode === 'card') {
    wrap.classList.add('cards');
    shown.forEach((bm) => wrap.appendChild(mkCardItem(bm, w, sz)));
  } else {
    wrap.classList.add('stream');
    shown.forEach((bm) => wrap.appendChild(mkStreamItem(bm, w, sz)));
  }
  wrap.appendChild(mkAddBtn(w.id));

  // Allow dropping directly into wrap container (empty space between or after bookmarks)
  wrap.addEventListener('dragover', (e) => {
    const curBm = _dragBmId || window._dragBmId;
    const curInbox = _dragInboxId || window._dragInboxId;
    if (curBm || curInbox) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    }
  });
  wrap.addEventListener('drop', (e) => {
    const curInbox = _dragInboxId || window._dragInboxId;
    const { bmId, srcWid, bmItem } = getBmDragData(e);
    if (curInbox) {
      e.preventDefault();
      e.stopPropagation();
      moveInboxItem(curInbox, w.id, null);
    } else if (bmId) {
      e.preventDefault();
      e.stopPropagation();
      moveBookmarkItem(bmId, srcWid, w.id, null, bmItem);
    }
  });

  // Also allow dropping directly on widget body (.wb) padding or empty area
  body.addEventListener('dragover', (e) => {
    const curBm = _dragBmId || window._dragBmId;
    const curInbox = _dragInboxId || window._dragInboxId;
    if (curBm || curInbox) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    }
  });
  body.addEventListener('drop', (e) => {
    const curInbox = _dragInboxId || window._dragInboxId;
    const { bmId, srcWid, bmItem } = getBmDragData(e);
    if (curInbox) {
      e.preventDefault();
      e.stopPropagation();
      moveInboxItem(curInbox, w.id, null);
    } else if (bmId) {
      e.preventDefault();
      e.stopPropagation();
      moveBookmarkItem(bmId, srcWid, w.id, null, bmItem);
    }
  });

  body.appendChild(wrap);
}
function makeBmDraggable(a, bm, w) {
  a.draggable = true;
  a.addEventListener('dragstart', (e) => {
    if (e.target && e.target.closest && e.target.closest('.rmb')) {
      e.preventDefault();
      return;
    }
    _dragBmId = bm.id;
    _dragBmSrcWid = w.id;
    window._dragBmId = bm.id;
    window._dragBmSrcWid = w.id;
    window._dragBmItem = bm;
    dragWid = null;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'copyMove';
      try {
        e.dataTransfer.setData('text/plain', bm.url || bm.label || String(bm.id));
        e.dataTransfer.setData('text/bm-id', String(bm.id));
        e.dataTransfer.setData('text/bm-src-wid', String(w.id));
        e.dataTransfer.setData('application/json', JSON.stringify({ id: bm.id, srcWid: w.id, url: bm.url, label: bm.label }));
      } catch (err) {}
    }
    setTimeout(() => a.classList.add('dragging'), 0);
  });
  a.addEventListener('dragend', (e) => {
    e.stopPropagation();
    a.classList.remove('dragging');
    setTimeout(() => {
      _dragBmId = null;
      _dragBmSrcWid = null;
      window._dragBmId = null;
      window._dragBmSrcWid = null;
      window._dragBmItem = null;
      dragWid = null;
    }, 400);
    document.querySelectorAll('.bm-drop-top, .bm-drop-bottom, .bm-drop-left, .bm-drop-right').forEach((x) => {
      x.classList.remove('bm-drop-top', 'bm-drop-bottom', 'bm-drop-left', 'bm-drop-right');
    });
    document.querySelectorAll('.widget').forEach((x) => {
      x.style.outline = '';
    });
    document.querySelectorAll('.miro-widget').forEach((x) => {
      x.style.outline = '';
    });
  });
  a.addEventListener('dragover', (e) => {
    const curBm = _dragBmId || window._dragBmId;
    const curInbox = _dragInboxId || window._dragInboxId;
    if ((curBm && String(curBm) !== String(bm.id)) || curInbox) {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
      }
      const rect = a.getBoundingClientRect();
      const isCard = a.classList.contains('cd-it') || w.display === 'card';
      const isStream = a.classList.contains('st-it') || w.display === 'stream';
      const isVertical = isCard || isStream || (w.display !== 'spark' && w.display !== 'cloud' && (w.items || []).length > 8);

      a.classList.remove('bm-drop-top', 'bm-drop-bottom', 'bm-drop-left', 'bm-drop-right');

      if (isVertical) {
        if (e.clientY < rect.top + rect.height / 2) a.classList.add('bm-drop-top');
        else a.classList.add('bm-drop-bottom');
      } else {
        if (e.clientX < rect.left + rect.width / 2) a.classList.add('bm-drop-left');
        else a.classList.add('bm-drop-right');
      }
    }
  });
  a.addEventListener('dragleave', (e) => {
    if (!a.contains(e.relatedTarget)) {
      a.classList.remove('bm-drop-top', 'bm-drop-bottom', 'bm-drop-left', 'bm-drop-right');
    }
  });
  a.addEventListener('drop', (e) => {
    const curInbox = _dragInboxId || window._dragInboxId;
    const { bmId, srcWid, bmItem } = getBmDragData(e);

    if ((bmId && String(bmId) !== String(bm.id)) || curInbox) {
      e.preventDefault();
      e.stopPropagation();

      const insertAfter = a.classList.contains('bm-drop-bottom') || a.classList.contains('bm-drop-right');
      a.classList.remove('bm-drop-top', 'bm-drop-bottom', 'bm-drop-left', 'bm-drop-right');

      if (!w.items) w.items = [];
      const targetIdx = w.items.findIndex(x => String(x.id) === String(bm.id));
      const insertIdx = insertAfter ? (targetIdx >= 0 ? targetIdx + 1 : w.items.length) : Math.max(0, targetIdx);

      if (curInbox) {
        moveInboxItem(curInbox, w.id, insertIdx);
      } else if (bmId) {
        moveBookmarkItem(bmId, srcWid, w.id, insertIdx, bmItem);
      }
    }
  });
}
function mkSparkItem(bm, w, sz) {
  const DIM = { sm: { w: 30, r: 8 }, md: { w: 38, r: 9 }, lg: { w: 82, r: 19 } };
  const d = DIM[sz] || DIM.md;
  const a = document.createElement('a');
  a.className = 'sp-it';
  a.href = bm.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const fav = mkFav(bm, d.w, d.w, d.r);
  const lbl = document.createElement('div');
  lbl.className = 'sp-lb';
  lbl.textContent = bm.label;
  const rm = mkRm(bm.id, w.id, 'tr');
  a.appendChild(fav);
  a.appendChild(lbl);
  a.appendChild(rm);
  setupPv(a, bm);
  makeBmDraggable(a, bm, w);
  return a;
}
function mkStreamItem(bm, w, sz) {
  const DIM = { sm: { w: 15, r: 5 }, md: { w: 19, r: 5 }, lg: { w: 24, r: 6 } };
  const d = DIM[sz] || DIM.md;
  const a = document.createElement('a');
  a.className = 'st-it';
  a.href = bm.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = bm.label;
  const fav = mkFav(bm, d.w, d.w, d.r);
  const lbl = document.createElement('span');
  lbl.className = 'st-lb';
  lbl.textContent = bm.label;
  const rm = mkRm(bm.id, w.id, 'mr');
  a.appendChild(fav);
  a.appendChild(lbl);
  a.appendChild(rm);
  setupPv(a, bm);
  makeBmDraggable(a, bm, w);
  return a;
}
function mkCardItem(bm, w, sz) {
  const DIM = { sm: { w: 24, r: 7 }, md: { w: 32, r: 8 }, lg: { w: 40, r: 9 } };
  const d = DIM[sz] || DIM.md;
  const a = document.createElement('a');
  a.className = 'cd-it';
  a.href = bm.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const fav = mkFav(bm, d.w, d.w, d.r);
  const info = document.createElement('div');
  info.className = 'cd-info';
  const nm = document.createElement('div');
  nm.className = 'cd-nm';
  nm.textContent = bm.label;
  const ur = document.createElement('div');
  ur.className = 'cd-url';
  ur.textContent = domainOf(bm.url);
  info.appendChild(nm);
  info.appendChild(ur);
  const rm = mkRm(bm.id, w.id, 'mr');
  a.appendChild(fav);
  a.appendChild(info);
  a.appendChild(rm);
  setupPv(a, bm);
  makeBmDraggable(a, bm, w);
  return a;
}
function mkRm(itemId, wid, pos) {
  const b = document.createElement('button');
  b.className = `rmb ${pos}`;
  b.textContent = '✕';
  b.onclick = (ev) => {
    ev.stopPropagation();
    ev.preventDefault();
    rmItem(wid, itemId);
  };
  return b;
}
function mkAddBtn(wid) {
  const d = document.createElement('div');
  d.className = 'add-i';
  d.innerHTML = '＋ Add';
  d.onclick = () => {
    pWidId = wid;
    ['bm-u', 'bm-l', 'bm-e'].forEach((id) => (document.getElementById(id).value = ''));
    openM('m-bm');
  };
  return d;
}
function setupPv(el, bm) {
  el.addEventListener('mouseenter', (ev) => {
    clearTimeout(pvTimer);
    pvTimer = setTimeout(
      () => {
        if (_pvMode && bm.url) {
          const pv = document.getElementById('live-pv');
          pv.innerHTML = '<div class="pv-loading">Loading preview…</div>';
          const img = document.createElement('img');
          img.src = 'https://image.thum.io/get/width/600/' + bm.url;
          img.onload = () => {
            pv.innerHTML = '';
            pv.appendChild(img);
          };
          img.onerror = () => {
            pv.innerHTML = '<div class="pv-loading">Preview unavailable</div>';
          };
          pv.style.display = 'block';
          posLivePv(ev);
        } else {
          showPv(bm, ev);
        }
      },
      _pvMode ? 150 : 700,
    );
  });
  el.addEventListener('mouseleave', () => {
    clearTimeout(pvTimer);
    hidePv();
    const pv = document.getElementById('live-pv');
    pv.style.display = 'none';
    pv.innerHTML = '';
  });
  el.addEventListener('mousemove', (ev) => {
    if (_pvMode && document.getElementById('live-pv').style.display === 'block') posLivePv(ev);
    else if (document.getElementById('pvt').style.display === 'block') posPv(ev);
  });
}
function showPv(bm, ev) {
  const pt = document.getElementById('pvt');
  const pvFav = document.getElementById('pv-fav');
  pvFav.innerHTML = '';
  const bg = letterColor(letterOf(bm.label, bm.url));
  pvFav.style.background = bg;
  if (bm.emoji) {
    pvFav.textContent = bm.emoji;
  } else {
    const img = document.createElement('img');
    img.src = getFav(bm.url);
    img.style.cssText = 'width:100%;height:100%;object-fit:contain;border-radius:10px';
    img.onerror = () => {
      img.remove();
      pvFav.textContent = letterOf(bm.label, bm.url);
      pvFav.style.color = '#fff';
      pvFav.style.fontSize = '1.5rem';
      pvFav.style.fontWeight = '700';
    };
    pvFav.appendChild(img);
  }
  document.getElementById('pv-title').textContent = bm.label;
  document.getElementById('pv-domain').textContent = domainOf(bm.url);
  document.getElementById('pv-bar').style.background = `linear-gradient(90deg,${bg},transparent)`;
  pt.style.display = 'block';
  posPv(ev);
}
function hidePv() {
  document.getElementById('pvt').style.display = 'none';
}
function posPv(ev) {
  const pt = document.getElementById('pvt');
  const W = window.innerWidth,
    H = window.innerHeight;
  const tw = pt.offsetWidth || 262,
    th = pt.offsetHeight || 100;
  let x = ev.clientX + 16,
    y = ev.clientY + 14;
  if (x + tw > W - 8) x = ev.clientX - tw - 8;
  if (y + th > H - 8) y = ev.clientY - th - 8;
  pt.style.left = x + 'px';
  pt.style.top = y + 'px';
}
function delWidget(wid) {
  let deletedWidget = null;
  let deletedFromPage = null;
  D.pages.forEach((p) => {
    if (p && p.widgets) {
      const found = p.widgets.find((w) => w && w.id === wid);
      if (found) { deletedWidget = found; deletedFromPage = p; }
    }
  });

  const wTitle = (deletedWidget && deletedWidget.title) || 'هذا الويدجت';
  const wTitleNorm = wTitle.trim().toLowerCase();

  // Check if this widget is the last element on any page (accounting for counterpart miroCard removal)
  let willBeEmpty = false;
  let affectedPage = null;
  D.pages.forEach((p) => {
    if (p && p.widgets && p.widgets.some((w) => w && w.id === wid)) {
      const remainingW = p.widgets.filter((w) => w && w.id !== wid).length;
      const remainingC = (p.miroCards || []).filter((c) => c && c.id !== wid && !(c.type === 'bwidget' && c.title && c.title.trim().toLowerCase() === wTitleNorm)).length;
      if (remainingW === 0 && remainingC === 0) {
        willBeEmpty = true;
        affectedPage = p;
      }
    }
  });

  const promptMsg = willBeEmpty 
    ? `⚠️ الويدجت "${wTitle}" هو العنصر الأخير في الصفحة. حذفه سيجعل الصفحة فارغة تماماً. هل أنت متأكد من الحذف؟`
    : `⚠️ هل أنت متأكد من حذف الويدجت "${wTitle}" وجميع محتوياته؟`;

  if (!confirm(promptMsg)) return;

  if (willBeEmpty && affectedPage) {
    affectedPage._bypassVersionGuard = true;
  }

  if (deletedWidget && typeof window.addToRecycleBin === 'function') {
    window.addToRecycleBin({
      type: 'widget',
      title: deletedWidget.title || 'ويدجت',
      data: deletedWidget,
      sourceWidgetId: wid,
      sourceWidgetTitle: deletedWidget.title || '',
      sourcePageId: deletedFromPage ? deletedFromPage.id : '',
      sourcePageName: deletedFromPage ? deletedFromPage.name : ''
    });
  }

  D.pages.forEach((p) => {
    if (!p) return;
    const hadMatch = (p.widgets || []).some(w => w && w.id === wid) || (p.miroCards || []).some(c => c && c.id === wid);
    p.widgets = (p.widgets || []).filter((w) => w && w.id !== wid);
    p.miroCards = (p.miroCards || []).filter((c) => c && c.id !== wid && !(hadMatch && c.type === 'bwidget' && c.title && c.title.trim().toLowerCase() === wTitleNorm));
    if (hadMatch) {
      p.ts = Date.now();
      if (typeof cachePageDataSafe === 'function') cachePageDataSafe(p.id, p);
    }
  });
  sv(false, true);
  buildCols();
}
function rmItem(wid, itemId) {
  const w = fw(wid);
  if (!w || !w.items) return;
  const deletedItem = w.items.find((i) => i && i.id === itemId);
  if (!deletedItem) return;
  const itemLabel = deletedItem.label || deletedItem.url || 'هذا الرابط';
  if (!confirm(`⚠️ هل أنت متأكد من حذف الرابط "${itemLabel}"؟`)) return;

  if (typeof window.addToRecycleBin === 'function') {
    const curP = typeof cp === 'function' ? cp() : null;
    window.addToRecycleBin({
      type: 'bookmark',
      title: deletedItem.label || deletedItem.url || 'رابط بوكمارك',
      url: deletedItem.url || '',
      data: deletedItem,
      sourceWid: wid,
      sourceWidgetTitle: w.title || '',
      sourcePageId: curP ? curP.id : '',
      sourcePageName: curP ? curP.name : ''
    });
  }
  const delUrlNorm = (deletedItem.url || '').trim().toLowerCase();
  const wTitleNorm = (w.title || '').trim().toLowerCase();
  w.items = w.items.filter((i) => i && i.id !== itemId);

  // Sync removal across dual-view if present in counterpart (by itemId or matching URL in counterpart widget)
  const page = cp();
  if (page) {
    if (page.widgets) {
      const matchW = page.widgets.find(x => x && (x.id === wid || (wTitleNorm && (x.title || '').trim().toLowerCase() === wTitleNorm) || (x.items && x.items.some(i => i && i.id === itemId))));
      if (matchW && matchW.items) {
        matchW.items = matchW.items.filter(i => i && i.id !== itemId && !(delUrlNorm && (i.url || '').trim().toLowerCase() === delUrlNorm));
      }
    }
    if (page.miroCards) {
      const matchC = page.miroCards.find(x => x && (x.id === wid || (wTitleNorm && (x.title || '').trim().toLowerCase() === wTitleNorm) || (x.items && x.items.some(i => i && i.id === itemId))));
      if (matchC && matchC.items) {
        matchC.items = matchC.items.filter(i => i && i.id !== itemId && !(delUrlNorm && (i.url || '').trim().toLowerCase() === delUrlNorm));
        const wCols = 6;
        const itemPx = 94;
        const reqRows = Math.ceil(matchC.items.length / wCols);
        matchC.h = Math.max(matchC.h || 200, 70 + (reqRows * itemPx));
      }
    }
    page.ts = Date.now();
    if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  }
  sv(false, true);
  if (cp().pageType === 'miro') {
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
  } else {
    buildCols();
  }
}
function openRen(wid) {
  const w = fw(wid);
  if (!w) return;
  renWid = wid;
  document.getElementById('rn-t').value = w.title;
  document.getElementById('rn-e').value = w.emoji || '';
  openM('m-ren');
}
document.getElementById('ok-ren').onclick = () => {
  const w = fw(renWid);
  if (!w) return;
  w.title = document.getElementById('rn-t').value.trim() || w.title;
  w.emoji = document.getElementById('rn-e').value.trim() || '📌';
  sv();
  buildCols();
  closeM('m-ren');
};
let selType = 'bookmarks';
document.querySelectorAll('.tc').forEach((c) => {
  c.onclick = () => {
    document.querySelectorAll('.tc').forEach((x) => x.classList.remove('sel'));
    c.classList.add('sel');
    selType = c.dataset.t;
  };
});
document.getElementById('ok-aw').onclick = () => {
  const t = document.getElementById('nw-t').value.trim() || 'New Widget';
  const e2 = document.getElementById('nw-e').value.trim() || '📌';
  const w = {
    id: uid(),
    col: pColIdx,
    title: t,
    emoji: e2,
    type: selType,
    display: 'auto',
    size: 'md',
    vis: 'all',
    color: { ...DEF_COLOR },
    items: [],
    content: '',
  };
  const targetPageId = window._widgetAddTargetPageId || D.cur;
  const page = D.pages.find(p => p.id === targetPageId) || cp();
  if (!page.widgets) page.widgets = [];
  page.widgets.push(w);

  // Dual-view sync: mirror newly created widget to Miro cards
  if (page.miroCards && typeof syncWidgetsBookmarksToMiro === 'function') {
    syncWidgetsBookmarksToMiro([w], page.miroCards);
  }

  page.ts = Date.now();
  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  const isDifferentPage = targetPageId && cp() && targetPageId !== cp().id;
  if (typeof sv === 'function') sv(isDifferentPage, true);
  buildCols();
  closeM('m-aw');
  window._widgetAddTargetPageId = null;
};
document.getElementById('bm-u').addEventListener('blur', () => {
  const u = document.getElementById('bm-u').value.trim();
  if (u && !document.getElementById('bm-l').value) {
    try {
      const h = new URL(u).hostname.replace('www.', '');
      document.getElementById('bm-l').value = h.split('.')[0].replace(/^./, (c) => c.toUpperCase());
    } catch (e3) { }
  }
});
document.getElementById('ok-bm').onclick = () => {
  let url = document.getElementById('bm-u').value.trim();
  if (!url) {
    alert('يا هندسة، لازم تكتب لينك الموقع الأول!');
    return;
  }
  if (!url.startsWith('http')) url = 'https://' + url;
  const label = document.getElementById('bm-l').value.trim() || url;
  const emoji = document.getElementById('bm-e').value.trim();
  const w = fw(pWidId);
  if (!w) return;
  if (!w.items) w.items = [];
  const newItem = { id: uid(), label, url, emoji };
  w.items.push(newItem);

  // Sync to counterpart card/widget in dual view
  const curPage = cp();
  if (curPage) {
    const isWidget = (curPage.widgets || []).some(x => x.id === w.id);
    if (isWidget && curPage.miroCards) {
      const matchCard = curPage.miroCards.find(c => c.id === w.id || (c.title && w.title && c.title.trim().toLowerCase() === w.title.trim().toLowerCase()));
      if (matchCard) {
        if (!Array.isArray(matchCard.items)) matchCard.items = [];
        matchCard.items.push({ ...newItem });
        const wCols = 6;
        const itemPx = 94;
        const reqRows = Math.ceil(matchCard.items.length / wCols);
        matchCard.h = Math.max(matchCard.h || 200, 70 + (reqRows * itemPx));
      }
    } else if (!isWidget && curPage.widgets) {
      const matchWidget = curPage.widgets.find(x => x.id === w.id || (x.title && w.title && x.title.trim().toLowerCase() === w.title.trim().toLowerCase()));
      if (matchWidget) {
        if (!Array.isArray(matchWidget.items)) matchWidget.items = [];
        matchWidget.items.push({ ...newItem });
      }
    }
  }

  if (curPage) {
    curPage.ts = Date.now();
    if (typeof cachePageDataSafe === 'function') cachePageDataSafe(curPage.id, curPage);
  }
  sv(false, true);
  if (cp().pageType === 'miro') {
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
  } else {
    buildCols();
  }
  closeM('m-bm');
};
function getActiveViewItem(id) {
  const page = cp();
  if (!page) return (typeof fw === 'function' ? fw(id) : null);
  const isMiro = (page.pageType === 'miro');
  if (isMiro) {
    const card = (page.miroCards || []).find((c) => c.id === id);
    if (card) return card;
    return (page.widgets || []).find((w) => w.id === id) || (typeof fw === 'function' ? fw(id) : null);
  } else {
    const widget = (page.widgets || []).find((w) => w.id === id);
    if (widget) return widget;
    return (page.miroCards || []).find((c) => c.id === id) || (typeof fw === 'function' ? fw(id) : null);
  }
}

function openDisp(wid) {
  const w = getActiveViewItem(wid);
  if (!w) return;
  dispWid = wid;
  document.querySelectorAll('#dm-g .dr').forEach((r) => {
    const v = r.querySelector('input').value,
      isSel = v === (w.display || 'auto');
    r.classList.toggle('sel', isSel);
    r.querySelector('input').checked = isSel;
  });
  document.getElementById('dm-sz').value = w.size || 'md';
  document.getElementById('dm-vi').value = w.vis || 'all';
  openM('m-dp');
}
document.querySelectorAll('#dm-g .dr').forEach((r) => {
  r.onclick = () => {
    document.querySelectorAll('#dm-g .dr').forEach((x) => x.classList.remove('sel'));
    r.classList.add('sel');
    r.querySelector('input').checked = true;
  };
});
document.getElementById('ok-dp').onclick = () => {
  const page = cp();
  const isMiro = page && page.pageType === 'miro';
  const item = getActiveViewItem(dispWid);
  if (!item) return;

  const mode = document.querySelector('#dm-g input:checked').value;
  item.display = mode;
  item.size = document.getElementById('dm-sz').value;
  item.vis = document.getElementById('dm-vi').value;

  if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
  sv();

  if (isMiro) {
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
  } else {
    buildCols();
    renderStartMeColsToolbar(page);
  }
  closeM('m-dp');
};

const dpPageBtn = document.getElementById('dp-page');
if (dpPageBtn) {
  dpPageBtn.onclick = () => {
    const page = cp();
    if (!page) return;
    const isMiro = page.pageType === 'miro';
    const mode = document.querySelector('#dm-g input:checked').value;
    const sz = document.getElementById('dm-sz').value;
    const vis = document.getElementById('dm-vi').value;

    if (isMiro) {
      (page.miroCards || []).forEach((c) => {
        if (c.type === 'bwidget') {
          c.display = mode;
          c.size = sz;
          c.vis = vis;
        }
      });
      if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
    } else {
      (page.widgets || []).forEach((w) => {
        if (w.type !== 'note' && w.type !== 'todo') {
          w.display = mode;
          w.size = sz;
          w.vis = vis;
        }
      });
      buildCols();
      renderStartMeColsToolbar(page);
    }

    page.ts = Date.now();
    if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
    sv();
    if (typeof showToast === 'function') {
      showToast(`🖥️ تم تطبيق العرض على صفحة "${page.name}"!`, 2500);
    }
    closeM('m-dp');
  };
}

document.getElementById('dp-all').onclick = () => {
  const page = cp();
  const isMiro = page && page.pageType === 'miro';
  const mode = document.querySelector('#dm-g input:checked').value;
  const sz = document.getElementById('dm-sz').value;
  const vis = document.getElementById('dm-vi').value;

  (D.pages || []).forEach((p) => {
    if (!p) return;
    if (isMiro) {
      (p.miroCards || []).forEach((c) => {
        if (c.type === 'bwidget') {
          c.display = mode;
          c.size = sz;
          c.vis = vis;
        }
      });
    } else {
      (p.widgets || []).forEach((w) => {
        if (w.type !== 'note' && w.type !== 'todo') {
          w.display = mode;
          w.size = sz;
          w.vis = vis;
        }
      });
    }
    p.ts = Date.now();
    if (typeof cachePageDataSafe === 'function') cachePageDataSafe(p.id, p);
  });

  if (typeof sanitizeData === 'function') sanitizeData(D);
  sv(true, true);
  if (isMiro) {
    if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
    if (typeof showToast === 'function') {
      showToast(`🎨 تم تطبيق العرض على جميع كروت Miro!`, 3000);
    }
  } else {
    buildCols();
    renderStartMeColsToolbar(page);
    if (typeof showToast === 'function') {
      showToast(`🌐 تم تطبيق العرض على جميع صفحات StartMe! (كنفاس Miro محفوظ كما هو)`, 3500);
    }
  }
  closeM('m-dp');
};
function openColModal(wid) {
  colWid = wid;
  const w = fw(wid);
  const c = typeof normalizeColor === 'function' ? normalizeColor(w && w.color ? w.color : DEF_COLOR) : (w && w.color ? w.color : DEF_COLOR);
  buildWidgetColSwatches();
  setSl(c.r, c.g, c.b, Math.round((c.a !== undefined ? c.a : 0.94) * 100));
  openM('m-col');
}
function setSl(r, g, b, a) {
  r = clamp(+r || 0, 0, 255);
  g = clamp(+g || 0, 0, 255);
  b = clamp(+b || 0, 0, 255);
  a = clamp(+a !== undefined && !isNaN(+a) ? +a : 94, 0, 100);
  const rs = document.getElementById('rs');
  if (rs) rs.value = r;
  const gs = document.getElementById('gs');
  if (gs) gs.value = g;
  const bs = document.getElementById('bs');
  if (bs) bs.value = b;
  const as = document.getElementById('as');
  if (as) as.value = a;
  syncCol(r, g, b, a);
}
function syncCol(r, g, b, a) {
  r = clamp(+r || 0, 0, 255);
  g = clamp(+g || 0, 0, 255);
  b = clamp(+b || 0, 0, 255);
  a = clamp(+a !== undefined && !isNaN(+a) ? +a : 94, 0, 100);

  const rv = document.getElementById('rv');
  if (rv) rv.textContent = r;
  const gv = document.getElementById('gv');
  if (gv) gv.textContent = g;
  const bv = document.getElementById('bv');
  if (bv) bv.textContent = b;
  const av = document.getElementById('av');
  if (av) av.textContent = a;

  const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
  const cps = document.getElementById('cps');
  if (cps) cps.style.background = `rgba(${r},${g},${b},${a / 100})`;

  const hexi = document.getElementById('hexi');
  if (hexi && document.activeElement !== hexi) hexi.value = hex;

  const nativePicker = document.getElementById('col-native-picker');
  if (nativePicker && document.activeElement !== nativePicker) nativePicker.value = hex;

  // Highlight active swatch if matches
  document.querySelectorAll('.col-sw').forEach((sw) => {
    sw.classList.toggle('sel', (sw.dataset.hex || '').toLowerCase() === hex.toLowerCase());
  });

  const { c, m, y, k } = rgb2cmyk(r, g, b);
  _skipColor = true;
  const cv = document.getElementById('cv');
  if (cv) cv.value = c;
  const mv = document.getElementById('mv');
  if (mv) mv.value = m;
  const yv = document.getElementById('yv');
  if (yv) yv.value = y;
  const kv = document.getElementById('kv');
  if (kv) kv.value = k;
  _skipColor = false;
}
['rs', 'gs', 'bs', 'as'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.oninput = () =>
      syncCol(
        +document.getElementById('rs').value,
        +document.getElementById('gs').value,
        +document.getElementById('bs').value,
        +document.getElementById('as').value,
      );
  }
});
const colNativePicker = document.getElementById('col-native-picker');
if (colNativePicker) {
  colNativePicker.oninput = function () {
    const h = this.value.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(h)) return;
    const r = parseInt(h.slice(1, 3), 16),
      g = parseInt(h.slice(3, 5), 16),
      b = parseInt(h.slice(5, 7), 16);
    _skipColor = true;
    document.getElementById('rs').value = r;
    document.getElementById('gs').value = g;
    document.getElementById('bs').value = b;
    _skipColor = false;
    syncCol(r, g, b, +document.getElementById('as').value);
  };
}
const hexiInput = document.getElementById('hexi');
if (hexiInput) {
  hexiInput.oninput = function () {
    const h = this.value.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(h)) return;
    const r = parseInt(h.slice(1, 3), 16),
      g = parseInt(h.slice(3, 5), 16),
      b = parseInt(h.slice(5, 7), 16);
    _skipColor = true;
    document.getElementById('rs').value = r;
    document.getElementById('gs').value = g;
    document.getElementById('bs').value = b;
    _skipColor = false;
    syncCol(r, g, b, +document.getElementById('as').value);
  };
}
['cv', 'mv', 'yv', 'kv'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.oninput = () => {
      if (_skipColor) return;
      const { r, g, b } = cmyk2rgb(
        clamp(+document.getElementById('cv').value, 0, 100),
        clamp(+document.getElementById('mv').value, 0, 100),
        clamp(+document.getElementById('yv').value, 0, 100),
        clamp(+document.getElementById('kv').value, 0, 100),
      );
      _skipColor = true;
      document.getElementById('rs').value = r;
      document.getElementById('gs').value = g;
      document.getElementById('bs').value = b;
      _skipColor = false;
      syncCol(r, g, b, +document.getElementById('as').value);
    };
  }
});
document.getElementById('ok-col').onclick = () => {
  const w = fw(colWid);
  if (!w) return;
  const newCol = {
    r: clamp(+document.getElementById('rs').value, 0, 255),
    g: clamp(+document.getElementById('gs').value, 0, 255),
    b: clamp(+document.getElementById('bs').value, 0, 255),
    a: clamp(+document.getElementById('as').value / 100, 0, 1),
  };
  w.color = newCol;

  // Dual-view sync: update matching item in widgets or miroCards
  const page = cp();
  if (page) {
    if (Array.isArray(page.widgets)) {
      const matchW = page.widgets.find((x) => x && (x.id === colWid || (x.title && w.title && x.title.trim().toLowerCase() === w.title.trim().toLowerCase())));
      if (matchW) matchW.color = { ...newCol };
    }
    if (Array.isArray(page.miroCards)) {
      const matchC = page.miroCards.find((c) => c && (c.id === colWid || (c.title && w.title && c.title.trim().toLowerCase() === w.title.trim().toLowerCase())));
      if (matchC) matchC.color = { ...newCol };
    }
    if (typeof cachePageDataSafe === 'function') {
      cachePageDataSafe(page);
    } else if (typeof cachePageData === 'function') {
      cachePageData(page.id, { widgets: page.widgets, miroCards: page.miroCards });
    }
  }

  sv(true, true);
  if (typeof buildCols === 'function') buildCols();
  if (typeof buildMiroCanvas === 'function') buildMiroCanvas();
  closeM('m-col');
};
function rgb2cmyk(r, g, b) {
  if (!r && !g && !b) return { c: 0, m: 0, y: 0, k: 100 };
  let c = 1 - r / 255,
    m = 1 - g / 255,
    y = 1 - b / 255;
  const k = Math.min(c, m, y);
  c = (c - k) / (1 - k) || 0;
  m = (m - k) / (1 - k) || 0;
  y = (y - k) / (1 - k) || 0;
  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100),
  };
}
function cmyk2rgb(c, m, y, k) {
  c /= 100;
  m /= 100;
  y /= 100;
  k /= 100;
  return {
    r: Math.round(255 * (1 - c) * (1 - k)),
    g: Math.round(255 * (1 - m) * (1 - k)),
    b: Math.round(255 * (1 - y) * (1 - k)),
  };
}
var openM = (typeof SM !== 'undefined' && SM.ui && SM.ui.openM) ? SM.ui.openM : function(id) {
  document.getElementById(id)?.classList.add('open');
};
var closeM = (typeof SM !== 'undefined' && SM.ui && SM.ui.closeM) ? SM.ui.closeM : function(id) {
  document.getElementById(id)?.classList.remove('open');
};
document.querySelectorAll('.mo').forEach((o) => {
  o.addEventListener('click', (e) => {
    if (e.target === o) o.classList.remove('open');
  });
});
document.addEventListener('click', (e) => {
  document.getElementById('ep').classList.remove('open');
  document.getElementById('io-pop').classList.remove('open');
  document.getElementById('tc-pop').classList.remove('open');
  const scp = document.getElementById('startme-cols-pop');
  if (scp && !e.target.closest('#startme-cols-wrap')) {
    scp.classList.remove('open');
  }
  $sr().classList.remove('show');
});
const stopIds = ['tb', 'ribbon', 'miro-toolbar', 'miro-toolbar-right', 'miro-zoom'];
stopIds.forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', (e) => {
    if (id === 'miro-toolbar-right' && !e.target.closest('#startme-cols-wrap')) {
      const scp = document.getElementById('startme-cols-pop');
      if (scp) scp.classList.remove('open');
    }
    e.stopPropagation();
  });
});
document.addEventListener('keydown', (e) => {
  // Shortcut ` or ذ to toggle between split/slicer page and parent/slicer pages
  if (e.code === 'Backquote' || e.key === '`' || e.key === 'ذ') {
    if (
      document.activeElement && (
        document.activeElement.tagName === 'INPUT' ||
        document.activeElement.tagName === 'TEXTAREA' ||
        document.activeElement.tagName === 'SELECT' ||
        document.activeElement.contentEditable === 'true' ||
        document.activeElement.isContentEditable
      )
    ) {
      return;
    }
    e.preventDefault();
    const activePg = cp();
    if (activePg) {
      if (activePg.pageType === 'slicer') {
        const cellKey = window._hoveredCellKey || window._activeCellKey;
        const targetPageId = cellKey && activePg.cellPages ? activePg.cellPages[cellKey] : null;
        if (targetPageId) {
          switchActivePage(targetPageId);
          setTimeout(() => {
            if (typeof zoomToFitSelection === 'function') zoomToFitSelection();
          }, 100);
        } else {
          if (typeof showToast === 'function') showToast('قف بالماوس فوق خلية تحتوي على صفحة');
        }
      } else {
        const parentSlicer = D.pages.find(p => p && p.pageType === 'slicer' && p.cellPages && Object.values(p.cellPages).includes(activePg.id));
        if (parentSlicer) {
          switchActivePage(parentSlicer.id);
          setTimeout(() => {
            const cellKey = Object.entries(parentSlicer.cellPages || {}).find(([key, val]) => val === activePg.id)?.[0];
            if (cellKey) {
              const cellEl = document.querySelector(`.slicer-cell[data-cell-key="${cellKey}"]`);
              const bodyEl = cellEl ? cellEl.querySelector('.slicer-cell-body') : null;
              const cellW = bodyEl ? bodyEl.clientWidth || 300 : 300;
              const cellH = bodyEl ? bodyEl.clientHeight || 200 : 200;
              if (typeof autofitSlicerCell === 'function') {
                autofitSlicerCell(parentSlicer, cellKey, activePg, cellW, cellH);
                sv();
                buildCols();
              }
            }
          }, 100);
        } else {
          if (typeof showToast === 'function') showToast('هذه الصفحة غير مدمجة في أي صفحة مقسمة');
        }
      }
    }
    return;
  }

  if (e.key === 'F2') {
    e.preventDefault();
    toggleOutline();
    return;
  }
  if (e.key === 'Escape') {
    if (typeof closeTasbeehPane === 'function') closeTasbeehPane();
    if (typeof closeMobileWidgetPane === 'function') closeMobileWidgetPane();
    document.querySelectorAll('.mo.open').forEach((m) => m.classList.remove('open'));
    ['ep', 'io-pop', 'tc-pop', 'startme-cols-pop'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.remove('open');
    });
    $sr().classList.remove('show');
  }
});
function renderAll() {
  console.log('[DATA CHECK] Total pages:', D.pages ? D.pages.length : 0);
  D.pages && D.pages.forEach((p, i) => {
    const wc = (p.widgets || []).length;
    const mc = (p.miroCards || []).length;
    const totalBookmarks = (p.widgets || []).reduce((sum, w) => sum + (w.items || []).length, 0);
    if (wc > 0 || mc > 0) console.log('[DATA CHECK] Page', i, p.name, '| widgets:', wc, '| miroCards:', mc, '| totalBookmarks:', totalBookmarks);
  });

  buildEnvs();
  buildGroups();
  buildTabs();
  buildCols();
  applyBG();
  applyContrast();
  buildEP();
  buildAcPop();
  buildBgSwatches();
  buildInbox();
  document.documentElement.style.setProperty('--ac', D.settings.accent || '#6c8fff');
  document.getElementById('ac-dot').style.background = D.settings.accent || '#6c8fff';
}

// ─── Export Bookmark Widget to Miro Clipboard (Copy Paste) ───
function exportToMiroClipboard(widgetId) {
  const w = fw(widgetId);
  if (!w || !w.items || !w.items.length) {
    alert('No bookmarks to export.');
    return;
  }

  const miroCard = {
    id: uid(),
    type: 'bwidget',
    title: w.title || 'Bookmarks',
    emoji: w.emoji || '🗂️',
    items: JSON.parse(JSON.stringify(w.items || [])),
    x: 100,
    y: 100,
    w: 320,
    h: 400,
    color: w.color || { r: 50, g: 50, b: 50, a: 0.8 },
    display: w.display || 'auto',
    size: w.size || 'md',
    vis: w.vis || 'all'
  };

  localStorage.setItem('miro_clipboard', JSON.stringify([miroCard]));
  alert('✅ Widget copied!\nOpen a Miro page and press Ctrl+V to paste the fully interactive widget.');
}

// ─── Export Bookmark Widget to Miro Page (Legacy Grid) ───
function exportToMiro(widgetId) {
  const w = fw(widgetId);
  if (!w || !w.items || !w.items.length) {
    alert('No bookmarks to export.');
    return;
  }
  if (!confirm(`Export "${w.title}" (${w.items.length} links) to a new Miro page?`)) return;

  const pageId = uid();
  const targetGroup = D.curGroup === '__all__' ? D.groups[0].id : D.curGroup;

  // Grid layout: arrange cards in columns
  const CARD_W = 280;
  const CARD_H = 240;
  const GAP = 20;
  const COLS = Math.min(Math.ceil(Math.sqrt(w.items.length)), 6);

  const miroCards = w.items.map((bm, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    return {
      id: uid(),
      type: 'card',
      url: bm.url,
      label: bm.label || '',
      x: col * (CARD_W + GAP),
      y: row * (CARD_H + GAP),
      w: CARD_W,
      h: CARD_H,
    };
  });

  D.pages.push({
    id: pageId,
    groupId: targetGroup,
    name: w.title || 'Exported',
    pageType: 'miro',
    miroCards,
    zoom: 100,
    panX: 40,
    panY: 40,
    bg: '',
    bgType: 'none',
    widgets: [],
  });

  switchActivePage(pageId);
}

// ─── Convert Dashboard Page to Miro Page ───
window.convertPageToMiro = function (pageId) {
  const pgIdx = D.pages.findIndex((p) => p.id === pageId);
  if (pgIdx === -1) return;
  const pg = D.pages[pgIdx];

  const newId = uid();
  const newPg = {
    id: newId,
    groupId: pg.groupId,
    name: pg.name, // keep same name
    pageType: 'miro',
    miroCards: [],
    zoom: 100,
    panX: 0,
    panY: 0,
    bg: pg.bg || '',
    bgType: pg.bgType || 'none',
    tabColor: pg.tabColor || '' // keep same color
  };

  const oldWidgets = pg.widgets || [];
  const startX = 100;
  const startY = 100;
  const gap = 40;

  let cursX = startX;
  let cursY = startY;
  let rowMaxH = 0;
  const colsPerRow = 4; // Miro widgets per row

  oldWidgets.forEach((w) => {
    let cardW = 320; let cardH = 400;
    if (w.items && w.items.length > 0) {
      const wCols = 6; const itemPx = 94;
      const reqRows = Math.ceil(w.items.length / wCols);
      cardW = 540; cardH = Math.max(200, 70 + (reqRows * itemPx));
    } else if (w.type === 'note') {
      cardW = 280; cardH = 280;
    } else if (w.type === 'todo') {
      const items = w.items || [];
      cardW = 300; cardH = Math.max(200, 70 + (items.length * 40));
    }
    newPg.miroCards.push({
      id: uid(),
      type: 'bwidget',
      wType: w.type,
      title: w.title || 'Widget',
      emoji: w.emoji || '',
      content: w.content || '',
      items: w.items ? JSON.parse(JSON.stringify(w.items)) : [],
      color: w.color || { r: 255, g: 255, b: 255, a: 1 },
      x: cursX,
      y: cursY,
      w: cardW,
      h: cardH,
      display: w.display || 'spark',
      size: w.size || 'md'
    });

    cursX += cardW + gap;
    rowMaxH = Math.max(rowMaxH, cardH);

    // wrap row
    if (newPg.miroCards.length % colsPerRow === 0) {
      cursX = startX;
      cursY += rowMaxH + gap;
      rowMaxH = 0;
    }
  });

  // Insert immediately after original page
  D.pages.splice(pgIdx + 1, 0, newPg);

  // Switch to new page
  switchActivePage(newId);

  if (typeof showToast === 'function') {
    showToast(`Page converted and exported to Miro.`);
  }
};


// FIX: Removed stale startmine_cache layer that could cause data loss.
// The proper sharded cache (sm_meta, sm_pages_meta, sm_page_{id}) is already used
// in setupShardedListeners() for instant loading.
// Clean up any leftover stale cache on first load:
try { localStorage.removeItem('startmine_cache'); localStorage.removeItem('startmine_cache_ts'); } catch(e) {}

/* ─── Slicer Grid (Page Aggregation) ─── */
window._widgetAddTargetPageId = null;
window._miroAddTargetPageId = null;
window._slicerMergeMode = false;
window._slicerSelectedCells = null;

function injectSlicerStyles() {
  if (document.getElementById('slicer-styles')) return;
  const style = document.createElement('style');
  style.id = 'slicer-styles';
  style.textContent = `
    #cw.cw-slicer {
      display: flex !important;
      flex-direction: column !important;
      flex: 1 !important;
      padding: 0 !important;
      gap: 0 !important;
      height: 0 !important;
      min-height: 0 !important;
      overflow: hidden !important;
      position: relative !important;
      background: transparent !important;
    }
    .slicer-grid-container {
      position: relative;
      width: 100%;
      height: 100%;
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .slicer-controls-toggle {
      position: absolute;
      top: 10px;
      right: 10px;
      z-index: 10001;
      background: rgba(28, 32, 45, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #aaa;
      border-radius: 50%;
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      backdrop-filter: blur(8px);
      transition: all 0.2s;
      user-select: none;
    }
    .slicer-controls-toggle:hover {
      color: #fff;
      background: rgba(108, 143, 255, 0.25);
      border-color: rgba(108, 143, 255, 0.4);
      box-shadow: 0 0 10px rgba(108, 143, 255, 0.3);
    }
    .slicer-controls {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 10000;
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 8px 16px;
      background: rgba(20, 24, 35, 0.95);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-radius: 12px;
      border: 1px solid rgba(108, 143, 255, 0.35);
      font-size: 0.85rem;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      opacity: 0;
      pointer-events: none;
    }
    .slicer-controls.show {
      opacity: 1;
      pointer-events: auto;
    }
    .slicer-controls input[type="number"] {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #fff;
      border-radius: 4px;
      padding: 4px 6px;
      width: 45px;
      text-align: center;
      outline: none;
    }
    .slicer-controls button {
      background: var(--ac, #6c8fff);
      border: none;
      color: #fff;
      padding: 6px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 500;
      font-size: 0.8rem;
      transition: all 0.2s;
    }
    .slicer-controls button:hover {
      filter: brightness(1.1);
    }
    .slicer-controls button.cancel-btn {
      background: rgba(255, 255, 255, 0.1);
    }
    .slicer-controls button.cancel-btn:hover {
      background: rgba(255, 255, 255, 0.15);
    }
    .slicer-controls button.merge-active {
      background: #ffaa00 !important;
      animation: pulse-merge 1.5s infinite;
    }
    .slicer-controls .merge-help {
      color: #ffaa00;
      font-weight: bold;
      margin-left: 8px;
    }
    .slicer-grid {
      display: grid;
      width: 100%;
      height: 100%;
      gap: 2px;
      background: transparent;
      padding: 0;
      margin: 0;
      box-sizing: border-box;
      flex: 1;
    }
    .slicer-cell {
      display: flex;
      flex-direction: column;
      background: transparent;
      overflow: hidden;
      position: relative;
      height: 100%;
      width: 100%;
    }
    .slicer-cell.selected-for-merge {
      box-shadow: inset 0 0 0 3px #ffaa00 !important;
      z-index: 100;
    }
    .slicer-cell-header {
      position: relative;
      top: 0;
      left: 0;
      right: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: transparent;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      padding: 2px 8px;
      height: 24px;
      box-sizing: border-box;
      color: #fff;
      font-family: var(--font, 'Inter', sans-serif);
      font-size: 0.68rem;
      z-index: 10000;
      user-select: none;
      opacity: 1;
      pointer-events: auto;
      transition: opacity 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
      overflow: visible !important;
    }
    .slicer-cell-header.has-change {
      background: rgba(255, 107, 53, 0.95) !important;
      color: #fff !important;
      box-shadow: 0 0 12px rgba(255, 107, 53, 0.8) !important;
      animation: dyntitle-glow 2s infinite alternate !important;
      opacity: 1 !important;
      pointer-events: auto !important;
    }
    .slicer-cell-header.has-change * {
      color: #fff !important;
    }
    @keyframes dyntitle-glow {
      0% { box-shadow: 0 0 8px rgba(255, 107, 53, 0.6); }
      100% { box-shadow: 0 0 18px rgba(255, 107, 53, 1); }
    }
    .slicer-cell-header-left {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
      overflow: visible;
      white-space: nowrap;
    }
    .slicer-cell-header-center {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 0.65rem;
      color: rgba(255, 255, 255, 0.7);
    }
    .slicer-cell-header-right {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .slicer-cell-header-right button {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #ccc;
      padding: 0 5px;
      min-width: 20px;
      height: 20px;
      border-radius: 4px;
      font-size: 0.75rem;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
    }
    .slicer-cell-header-right button:hover {
      background: rgba(108, 143, 255, 0.2);
      border-color: var(--ac, #6c8fff);
      color: #fff;
    }
    .slicer-cell-header.theme-light {
      color: #121420 !important;
      border-bottom: 1px solid rgba(0, 0, 0, 0.08) !important;
    }
    .slicer-cell-header.theme-light .slicer-cell-header-center {
      color: rgba(18, 20, 32, 0.7) !important;
    }
    .slicer-cell-header.theme-light .slicer-cell-header-right button {
      color: #121420 !important;
      background: rgba(0, 0, 0, 0.06) !important;
      border: 1px solid rgba(0, 0, 0, 0.12) !important;
    }
    .slicer-cell-header.theme-light .slicer-cell-header-right button:hover {
      background: rgba(0, 0, 0, 0.12) !important;
      border-color: var(--ac, #6c8fff) !important;
      color: var(--ac, #6c8fff) !important;
    }
    .slicer-cell-color-tag {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }
    .slicer-cell-dyn-row {
      font-size: 0.65rem;
      opacity: 0.9;
    }
    .slicer-cell-progress-text {
      font-weight: 500;
    }
    .slicer-cell-zoom-text {
      opacity: 0.65;
    }
    .slicer-cell-body {
      width: 100%;
      height: calc(100% - 24px);
      position: relative;
      overflow: hidden;
      background: transparent;
      flex: 1;
    }
    .slicer-splitter {
      position: absolute;
      z-index: 10005;
      background: rgba(108, 143, 255, 0.08);
      transition: background 0.15s, width 0.15s, height 0.15s;
    }
    .slicer-splitter:hover, .slicer-splitter.active-dragging {
      background: var(--ac, #6c8fff) !important;
      box-shadow: 0 0 10px var(--ac, #6c8fff);
    }
    .slicer-splitter-v {
      top: 0;
      bottom: 0;
      width: 6px;
      margin-left: -3px;
      cursor: col-resize;
    }
    .slicer-splitter-v:hover, .slicer-splitter-v.active-dragging {
      width: 8px;
      margin-left: -4px;
    }
    .slicer-splitter-h {
      left: 0;
      right: 0;
      height: 6px;
      margin-top: -3px;
      cursor: row-resize;
    }
    .slicer-splitter-h:hover, .slicer-splitter-h.active-dragging {
      height: 8px;
      margin-top: -4px;
    }
    .slicer-empty-cell {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 100%;
      color: rgba(255, 255, 255, 0.25);
      font-size: 0.85rem;
      gap: 16px;
      user-select: none;
      background: rgba(28, 32, 45, 0.4);
    }
    .slicer-empty-cell-title {
      font-size: 0.9rem;
      color: rgba(255, 255, 255, 0.45);
      font-weight: 500;
    }
    .slicer-empty-cell-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 200px;
      z-index: 2;
    }
    .slicer-empty-cell-actions select {
      width: 100%;
      background: #0a0c10;
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #fff;
      font-size: 0.8rem;
      padding: 6px 10px;
      border-radius: 6px;
      outline: none;
      cursor: pointer;
    }
    .slicer-empty-cell-actions select option {
      background: #0a0c10;
      color: #fff;
    }
    .slicer-empty-cell-buttons {
      display: flex;
      gap: 8px;
      width: 100%;
    }
    .slicer-empty-cell-buttons button {
      flex: 1;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #ccc;
      padding: 6px;
      border-radius: 6px;
      font-size: 0.75rem;
      cursor: pointer;
      transition: all 0.2s;
    }
    .slicer-empty-cell-buttons button:hover {
      background: rgba(108, 143, 255, 0.15);
      border-color: var(--ac, #6c8fff);
      color: #fff;
    }
    .slicer-miro-container {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: transparent;
      user-select: none;
    }
    .slicer-miro-board {
      position: absolute;
      top: 0;
      left: 0;
      transform-origin: 0 0;
      width: 50000px;
      height: 50000px;
      pointer-events: auto;
    }
    .slicer-widget-container {
      display: flex;
      gap: 2px;
      height: 100%;
      overflow-x: auto;
      overflow-y: hidden;
      padding: 2px;
      box-sizing: border-box;
      background: transparent;
    }
    .slicer-widget-col {
      flex: 1;
      min-width: 200px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      overflow-y: auto;
      background: rgba(255, 255, 255, 0.01);
      border-radius: 4px;
      padding: 4px;
      border: 1px dashed rgba(255, 255, 255, 0.04);
      box-sizing: border-box;
      height: 100%;
    }
    .slicer-widget-col.dragover {
      background: rgba(108, 143, 255, 0.1);
      border-color: var(--ac, #6c8fff);
    }
    .slicer-widget-col .add-w {
      margin-top: auto;
      width: 100%;
      background: rgba(255, 255, 255, 0.03);
      border: 1px dashed rgba(255, 255, 255, 0.08);
      color: #666;
      padding: 6px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.75rem;
      transition: all 0.2s;
    }
    .slicer-widget-col .add-w:hover {
      background: rgba(255, 255, 255, 0.06);
      color: #aaa;
    }
    @keyframes pulse-merge {
      0% { box-shadow: inset 0 0 0 3px rgba(255, 170, 0, 0.4); }
      70% { box-shadow: inset 0 0 0 8px rgba(255, 170, 0, 0.1); }
      100% { box-shadow: inset 0 0 0 3px rgba(255, 170, 0, 0.4); }
    }
    .slicer-headers-autohide .slicer-cell-header {
      position: absolute !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    .slicer-headers-autohide .slicer-cell:hover .slicer-cell-header {
      opacity: 1 !important;
      pointer-events: auto !important;
    }
    .slicer-headers-autohide .slicer-cell-body {
      height: 100% !important;
    }
  `;
  document.head.appendChild(style);
}

function getSlicerActiveCells(page) {
  const rows = page.gridRows || 2;
  const cols = page.gridCols || 2;
  const merged = page.mergedCells || [];
  const covered = Array.from({ length: rows }, () => Array(cols).fill(false));
  const cells = [];

  merged.forEach((m, idx) => {
    if (m.rStart >= 0 && m.rStart < rows && m.cStart >= 0 && m.cStart < cols &&
        m.rEnd >= 0 && m.rEnd < rows && m.cEnd >= 0 && m.cEnd < cols) {
      cells.push({
        id: `merged_${idx}`,
        rStart: m.rStart,
        cStart: m.cStart,
        rEnd: m.rEnd,
        cEnd: m.cEnd,
        isMerged: true,
        key: `${m.rStart}_${m.cStart}`
      });
      for (let r = m.rStart; r <= m.rEnd; r++) {
        for (let c = m.cStart; c <= m.cEnd; c++) {
          covered[r][c] = true;
        }
      }
    }
  });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!covered[r][c]) {
        cells.push({
          id: `cell_${r}_${c}`,
          rStart: r,
          cStart: c,
          rEnd: r,
          cEnd: c,
          isMerged: false,
          key: `${r}_${c}`
        });
      }
    }
  }
  return cells;
}

function autofitSlicerCell(page, cellKey, targetPage, cellW, cellH) {
  if (!page.cellStates) page.cellStates = {};
  const cards = targetPage.miroCards || [];
  if (cards.length === 0) {
    if (!page.cellStates[cellKey]) {
      page.cellStates[cellKey] = { zoom: 30, panX: 0, panY: 0 };
    } else {
      page.cellStates[cellKey].zoom = 30;
      page.cellStates[cellKey].panX = 0;
      page.cellStates[cellKey].panY = 0;
    }
    return;
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  cards.forEach(c => {
    const x = c.x || 0, y = c.y || 0;
    const w = c.w || 200, h = c.h || 200;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x + w > maxX) maxX = x + w;
    if (y + h > maxY) maxY = y + h;
  });
  const bw = maxX - minX;
  const bh = maxY - minY;
  if (bw <= 0 || bh <= 0) {
    if (!page.cellStates[cellKey]) {
      page.cellStates[cellKey] = { zoom: 30, panX: 0, panY: 0 };
    } else {
      page.cellStates[cellKey].zoom = 30;
      page.cellStates[cellKey].panX = 0;
      page.cellStates[cellKey].panY = 0;
    }
    return;
  }
  const padding = 20;
  const availW = cellW - padding * 2;
  const availH = cellH - padding * 2;
  const fitZoom = Math.min(availW / bw, availH / bh);
  const newZoomNum = Math.max(10, Math.min(400, Math.round(fitZoom * 100)));
  const newZoom = newZoomNum / 100;
  const panX = (cellW - (minX + maxX) * newZoom) / 2;
  const panY = (cellH - (minY + maxY) * newZoom) / 2;
  
  if (!page.cellStates[cellKey]) {
    page.cellStates[cellKey] = { zoom: newZoomNum, panX, panY };
  } else {
    page.cellStates[cellKey].zoom = newZoomNum;
    page.cellStates[cellKey].panX = panX;
    page.cellStates[cellKey].panY = panY;
  }
}

function applyCellBackground(container, targetPage, cellState) {
  let baseBg = 'transparent';
  if (targetPage && targetPage.bg) {
    if (targetPage.bgType === 'image') {
      baseBg = `url('${targetPage.bg}') center/cover no-repeat`;
    } else {
      baseBg = targetPage.bg;
    }
  }

  if (cellState && cellState.bgColor) {
    const bg = cellState.bgColor;
    const opacity = cellState.bgOpacity != null ? cellState.bgOpacity : 0.15;
    const r = parseInt(bg.slice(1, 3), 16);
    const g = parseInt(bg.slice(3, 5), 16);
    const b = parseInt(bg.slice(5, 7), 16);
    const tint = `rgba(${r}, ${g}, ${b}, ${opacity})`;
    if (baseBg && baseBg !== 'transparent') {
      container.style.background = `linear-gradient(${tint}, ${tint}), ${baseBg}`;
    } else {
      container.style.background = tint;
    }
  } else {
    container.style.background = baseBg;
  }
}

function getHeaderEffectiveBgColor(cellState, targetPage, parentPage) {
  const ho = cellState.headerOpacity != null ? cellState.headerOpacity : 0.0;
  if (cellState.headerColor && ho >= 0.4) {
    return cellState.headerColor;
  }
  const bo = cellState.bgOpacity != null ? cellState.bgOpacity : 0.0;
  if (cellState.bgColor && bo >= 0.4) {
    return cellState.bgColor;
  }
  if (targetPage && targetPage.bg) {
    if (targetPage.bgType !== 'image') {
      return targetPage.bg;
    }
  }
  if (parentPage && parentPage.bg) {
    if (parentPage.bgType !== 'image') {
      return parentPage.bg;
    }
  }
  const defaultBg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  return defaultBg || '#0d0f18';
}

function isColorLight(color) {
  if (!color) return false;
  color = color.trim();
  if (color.startsWith('#')) return isHexColorLight(color);
  if (color.startsWith('rgb')) return isRgbColorLight(color);
  const hexMatch = color.match(/#[0-9a-fA-F]{3,6}/);
  if (hexMatch) return isHexColorLight(hexMatch[0]);
  const rgbMatch = color.match(/rgb\([^)]+\)/);
  if (rgbMatch) return isRgbColorLight(rgbMatch[0]);
  return false;
}

function getGridColorForPage(targetPage) {
  let isLight = false;
  if (!targetPage.bg) {
    const defaultBg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (defaultBg.startsWith('#')) {
      isLight = isHexColorLight(defaultBg);
    } else {
      isLight = true;
    }
  } else if (targetPage.bgType !== 'image') {
    if (targetPage.bg.startsWith('#')) {
      isLight = isHexColorLight(targetPage.bg);
    } else if (targetPage.bg.startsWith('rgb')) {
      isLight = isRgbColorLight(targetPage.bg);
    }
  }
  return isLight ? 'rgba(0,0,0,' : 'rgba(255,255,255,';
}

function isHexColorLight(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const luma = (r * 299 + g * 587 + b * 114) / 1000;
  return luma > 140;
}

function isRgbColorLight(rgb) {
  const m = rgb.match(/\d+/g);
  if (m && m.length >= 3) {
    const r = parseInt(m[0]), g = parseInt(m[1]), b = parseInt(m[2]);
    const luma = (r * 299 + g * 587 + b * 114) / 1000;
    return luma > 140;
  }
  return true;
}

function updateSlicerCellGrid(container, state, targetPage) {
  if (!container || !state || !targetPage) return;
  const overlay = container.querySelector('.slicer-miro-grid-overlay');
  if (!overlay) return;

  const zoom = (state.zoom || 100) / 100;
  const panX = state.panX || 0;
  const panY = state.panY || 0;

  const BASE = 10;
  const FACTOR = 5;

  let fine = BASE;
  while (fine * zoom < 8) fine *= FACTOR;
  while (fine * zoom > 200) fine /= FACTOR;

  const medium = fine * FACTOR;
  const coarse = medium * FACTOR;

  const fineScreen = fine * zoom;
  const medScreen = medium * zoom;
  const coarseScreen = coarse * zoom;

  const fineAlpha = clamp((fineScreen - 6) / 25, 0, 1) * 0.05;
  const medAlpha = clamp((medScreen - 6) / 40, 0, 1) * 0.10;
  const coarseAlpha = clamp((coarseScreen - 6) / 60, 0, 1) * 0.16;

  const layers = [];
  const sizes = [];
  const positions = [];

  const colorPrefix = getGridColorForPage(targetPage);

  function addLevel(screenSize, alpha) {
    if (alpha < 0.002) return;
    const c = `${colorPrefix}${alpha.toFixed(4)})`;
    layers.push(
      `linear-gradient(${c} 1px, transparent 1px)`,
      `linear-gradient(90deg, ${c} 1px, transparent 1px)`,
    );
    const s = `${screenSize}px ${screenSize}px`;
    sizes.push(s, s);
    const ox = panX % screenSize;
    const oy = panY % screenSize;
    const p = `${ox}px ${oy}px`;
    positions.push(p, p);
  }

  addLevel(fineScreen, fineAlpha);
  addLevel(medScreen, medAlpha);
  addLevel(coarseScreen, coarseAlpha);

  if (layers.length) {
    overlay.style.backgroundImage = layers.join(',');
    overlay.style.backgroundSize = sizes.join(',');
    overlay.style.backgroundPosition = positions.join(',');
  } else {
    overlay.style.backgroundImage = 'none';
  }
}

function setupSlicerSubPageListeners(slicerPage) {
  if (!slicerPage.cellPages) return;

  if (_offlineMode) return; // Do not attach Firebase listeners in offline mode

  // Get unique subpage IDs to listen to, filtering out slicer pages to prevent circular listeners
  const subPageIds = [...new Set(Object.values(slicerPage.cellPages))].filter(subPid => {
    const pg = D.pages.find(p => p && p.id === subPid);
    return pg && pg.pageType !== 'slicer' && subPid && subPid !== slicerPage.id;
  });

  const allSubsLoaded = subPageIds.every(subPid => {
    const pg = D.pages.find(p => p && p.id === subPid);
    return pg && pg._hasBeenLoaded && (((pg.widgets || []).length > 0) || ((pg.miroCards || []).length > 0));
  });
  const targetPaths = subPageIds.map(subPid => `users/${USER_ID}/startmine_pages/${subPid}`).sort();
  const currentPaths = (window._activeSubPageListeners || []).map(item => item.path).sort();
  const pathsMatch = currentPaths.length === targetPaths.length && currentPaths.every((val, idx) => val === targetPaths[idx]);
  if (pathsMatch && allSubsLoaded) {
    return;
  }

  // Clear any existing subpage listeners first
  if (window._activeSubPageListeners) {
    window._activeSubPageListeners.forEach(item => {
      try {
        db.ref(item.path).off('value', item.callback);
      } catch(e) { console.warn('[SYNC SUB DETACH]', e); }
    });
  }
  window._activeSubPageListeners = [];
  
  subPageIds.forEach(subPid => {
    const path = `users/${USER_ID}/startmine_pages/${subPid}`;
    let initial = true;
    const callback = (snap) => {
      const pg = D.pages.find(p => p && p.id === subPid);
      if (!initial && pg && pg._hasBeenLoaded && isOwnWrite()) return;
      const pData = snap.val() || { widgets: [], miroCards: [] };
      
      if (pg) {
        if (pg._hasBeenLoaded && isPagePayloadEqual(pg, pData)) {
          pg.ts = pData.ts || 0;
          return;
        }
        const _ensureArr = (v) => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
        const incomingW = _ensureArr(pData.widgets).length;
        const incomingC = _ensureArr(pData.miroCards).length;
        const incomingG = (pData.vGuides || []).length + (pData.hGuides || []).length + (pData.customCells || []).length;
        const localW = _ensureArr(pg.widgets).length;
        const localC = _ensureArr(pg.miroCards).length;
        const localG = (pg.vGuides || []).length + (pg.hGuides || []).length + (pg.customCells || []).length;
        const incomingEmpty = (incomingW === 0 && incomingC === 0 && incomingG === 0);
        const localHasData = (localW > 0 || localC > 0 || localG > 0);

        // Timestamp Guard: only ignore incoming cloud data if subpage has local unsaved edits (_localDirtyTs) that are newer
        const incomingTs = pData.ts || 0;
        const localTs = pg.ts || 0;
        if (localHasData && pg._localDirtyTs && localTs > incomingTs) {
          console.warn(`[FIREBASE SUB GUARD ⛔] Local dirty data for subpage "${pg.name}" is newer (${localTs}) than incoming (${incomingTs}) — ignoring update.`);
          return;
        }

        // Overwrite empty guard (same as main page)
        if (incomingEmpty && localHasData) {
          console.error(`[FIREBASE SUB GUARD ⛔] Incoming data for subpage "${pg.name}" is EMPTY but local has data — IGNORING Firebase update!`);
          return;
        }

        pg.widgets = _ensureArr(pData.widgets);
        pg.miroCards = _ensureArr(pData.miroCards);
        pg.vGuides = pData.vGuides || [];
        pg.hGuides = pData.hGuides || [];
        pg._guidesMode = pData._guidesMode || false;
        pg.lockedGuides = pData.lockedGuides || [];
        pg.cellStates = pData.cellStates || {};
        pg.mergedCells = pData.mergedCells || [];
        pg.customCells = pData.customCells || [];
        pg.gridRows = pData.gridRows !== undefined ? pData.gridRows : null;
        pg.gridCols = pData.gridCols !== undefined ? pData.gridCols : null;
        pg.cellPages = pData.cellPages !== undefined ? pData.cellPages : null;
        pg.slicerColSizes = pData.slicerColSizes !== undefined ? pData.slicerColSizes : null;
        pg.slicerRowSizes = pData.slicerRowSizes !== undefined ? pData.slicerRowSizes : null;
        pg.cellGuides = pData.cellGuides !== undefined ? pData.cellGuides : {};
        pg._layoutGuidesMode = pData._layoutGuidesMode !== undefined ? pData._layoutGuidesMode : false;
        pg.ts = incomingTs;
        pg._hasBeenLoaded = true;

        // Cache locally
        cachePageData(subPid, {
          widgets: pg.widgets,
          miroCards: pg.miroCards,
          vGuides: pg.vGuides,
          hGuides: pg.hGuides,
          _guidesMode: pg._guidesMode,
          lockedGuides: pg.lockedGuides,
          cellStates: pg.cellStates,
          mergedCells: pg.mergedCells,
          customCells: pg.customCells,
          gridRows: pg.gridRows,
          gridCols: pg.gridCols,
          cellPages: pg.cellPages,
          slicerColSizes: pg.slicerColSizes,
          slicerRowSizes: pg.slicerRowSizes,
          cellGuides: pg.cellGuides,
          _layoutGuidesMode: pg._layoutGuidesMode,
          ts: pg.ts
        });

        // Trigger rebuild to update Slicer view whenever subpage data arrives
        if (cp() && cp().id === slicerPage.id) {
          clearTimeout(window._slicerSubRebuildTimer);
          window._slicerSubRebuildTimer = setTimeout(() => {
            if (cp() && cp().id === slicerPage.id) buildCols();
          }, 30);
        }
      }
    };

    db.ref(path).on('value', callback);
    initial = false;
    window._activeSubPageListeners.push({ path, callback });
  });
}

function createBlankPageForSlicerCell(slicerPage, cellKey, pageType) {
  const nowTs = Date.now();
  const newPid = uid();
  const targetGroup = D.curGroup === '__all__' ? D.groups[0].id : D.curGroup;
  const count = D.pages.filter(p => p.groupId === targetGroup).length;
  const pageName = (pageType === 'miro' ? 'Canvas ' : 'Dashboard ') + (count + 1);
  
  const newPage = {
    id: newPid,
    groupId: targetGroup,
    name: pageName,
    pageType: pageType,
    zoom: 100,
    panX: 0,
    panY: 0,
    bg: '',
    bgType: 'none',
    widgets: [],
    miroCards: [],
    ts: nowTs,
    _localDirtyTs: nowTs,
    _hasBeenLoaded: true,
    _bypassVersionGuard: true
  };
  
  D.pages.push(newPage);
  if (!slicerPage.cellPages) slicerPage.cellPages = {};
  slicerPage.cellPages[cellKey] = newPid;
  slicerPage._localDirtyTs = nowTs;
  slicerPage.ts = nowTs;
  
  sv(false, true);
  buildCols();
  if (typeof showToast === 'function') {
    showToast(`✅ Created blank ${pageType === 'miro' ? 'Canvas' : 'Dashboard'} "${pageName}"`);
  }
}

function buildSlicerPage(page, wrap) {
  injectSlicerStyles();
  setupSlicerSubPageListeners(page);
  
  // Initialize window._activeCellKey to first active cell if not set or invalid
  const cellsList = getSlicerActiveCells(page);
  if (cellsList && cellsList.length > 0) {
    if (!window._activeCellKey || !cellsList.some(c => c.key === window._activeCellKey)) {
      window._activeCellKey = cellsList[0].key;
    }
  }
  
  const containerEl = document.createElement('div');
  containerEl.className = 'slicer-grid-container';
  if (D.settings && D.settings.slicerHeadersAutoHide) {
    containerEl.classList.add('slicer-headers-autohide');
  }
  
  // Bind bottom Slicer toolbar controls
  const tbRowsInput = document.getElementById('slicer-tb-rows');
  const tbColsInput = document.getElementById('slicer-tb-cols');
  const tbApplyBtn = document.getElementById('slicer-tb-apply');
  const tbMergeBtn = document.getElementById('slicer-tb-merge');
  const tbResetBtn = document.getElementById('slicer-tb-reset');
  const tbRevertBtn = document.getElementById('slicer-tb-revert');
  const tbFitAllBtn = document.getElementById('slicer-tb-fit-all');
  
  if (tbFitAllBtn) {
    tbFitAllBtn.onclick = (e) => {
      e.stopPropagation();
      const cells = getSlicerActiveCells(page);
      cells.forEach(cell => {
        const targetPageId = page.cellPages ? page.cellPages[cell.key] : null;
        const targetPage = targetPageId ? D.pages.find(p => p.id === targetPageId) : null;
        
        // Find cell's body element to get dimensions
        const cellEl = document.querySelector(`.slicer-cell[data-cell-key="${cell.key}"]`);
        const bodyEl = cellEl ? cellEl.querySelector('.slicer-cell-body') : null;
        const cellW = bodyEl ? bodyEl.clientWidth || 300 : 300;
        const cellH = bodyEl ? bodyEl.clientHeight || 200 : 200;
        
        if (targetPage && targetPage.pageType === 'miro') {
          autofitSlicerCell(page, cell.key, targetPage, cellW, cellH);
        } else {
          if (!page.cellStates) page.cellStates = {};
          page.cellStates[cell.key] = { zoom: 30, panX: 0, panY: 0 };
        }
      });
      sv();
      buildCols();
      if (typeof showToast === 'function') {
        showToast('🔍 Zoom-fitted all cells! (Empty cells set to 30%)');
      }
    };
  }
  
  if (tbRowsInput) tbRowsInput.value = page.gridRows || 2;
  if (tbColsInput) tbColsInput.value = page.gridCols || 2;
  
  if (tbApplyBtn) {
    tbApplyBtn.onclick = (e) => {
      e.stopPropagation();
      const r = parseInt(tbRowsInput.value);
      const c = parseInt(tbColsInput.value);
      if (isNaN(r) || r < 1 || r > 10 || isNaN(c) || c < 1 || c > 10) {
        alert('Please enter valid dimensions between 1x1 and 10x10.');
        return;
      }
      page.gridRows = r;
      page.gridCols = c;
      page.mergedCells = (page.mergedCells || []).filter(m => 
        m.rStart < r && m.rEnd < r && m.cStart < c && m.cEnd < c
      );
      
      // Reset resizer splitters to equal sizes
      page.slicerColSizes = Array(c).fill(100 / c);
      page.slicerRowSizes = Array(r).fill(100 / r);
      
      const newCellPages = {};
      for (const key in (page.cellPages || {})) {
        const [row, col] = key.split('_').map(Number);
        if (row < r && col < c) {
          newCellPages[key] = page.cellPages[key];
        }
      }
      page.cellPages = newCellPages;
      sv();
      buildCols();
    };
  }
  
  if (tbMergeBtn) {
    tbMergeBtn.classList.toggle('merge-active', !!window._slicerMergeMode);
    tbMergeBtn.style.background = window._slicerMergeMode ? '#ffaa00' : '';
    tbMergeBtn.textContent = window._slicerMergeMode ? 'Confirm Merge' : 'Merge';
    
    tbMergeBtn.onclick = (e) => {
      e.stopPropagation();
      if (!window._slicerMergeMode) {
        window._slicerMergeMode = true;
        window._slicerSelectedCells = new Set();
        buildCols();
      } else {
        const selected = Array.from(window._slicerSelectedCells).map(k => {
          const [r, c] = k.split('_').map(Number);
          return { r, c };
        });
        if (selected.length < 2) {
          alert('Please select at least 2 cells to merge.');
          return;
        }
        let minR = Infinity, maxR = -Infinity;
        let minC = Infinity, maxC = -Infinity;
        selected.forEach(cell => {
          minR = Math.min(minR, cell.r);
          maxR = Math.max(maxR, cell.r);
          minC = Math.min(minC, cell.c);
          maxC = Math.max(maxC, cell.c);
        });
        const area = (maxR - minR + 1) * (maxC - minC + 1);
        if (selected.length !== area) {
          alert('Selected cells must form a contiguous rectangular block with no gaps.');
          return;
        }
        page.mergedCells = (page.mergedCells || []).filter(m => {
          const intersect = !(
            m.rEnd < minR || m.rStart > maxR ||
            m.cEnd < minC || m.cStart > maxC
          );
          return !intersect;
        });
        page.mergedCells.push({ rStart: minR, cStart: minC, rEnd: maxR, cEnd: maxC });
        
        const targetKey = `${minR}_${minC}`;
        let inheritedPageId = null;
        selected.forEach(cell => {
          const k = `${cell.r}_${cell.c}`;
          if (page.cellPages[k]) {
            if (!inheritedPageId) inheritedPageId = page.cellPages[k];
            delete page.cellPages[k];
          }
        });
        if (inheritedPageId) {
          page.cellPages[targetKey] = inheritedPageId;
        }
        window._slicerMergeMode = false;
        window._slicerSelectedCells = null;
        sv();
        buildCols();
      }
    };
  }
  
  if (tbResetBtn) {
    tbResetBtn.style.display = (page.mergedCells && page.mergedCells.length > 0) ? 'block' : 'none';
    tbResetBtn.onclick = (e) => {
      e.stopPropagation();
      if (confirm('Reset all cell merges?')) {
        page.mergedCells = [];
        page.cellStates = {};
        sv();
        buildCols();
      }
    };
  }
  
  const tbDistributeBtn = document.getElementById('slicer-tb-distribute');
  if (tbDistributeBtn) {
    tbDistributeBtn.onclick = (e) => {
      e.stopPropagation();
      const r = page.gridRows || 2;
      const c = page.gridCols || 2;
      page.slicerColSizes = Array(c).fill(100 / c);
      page.slicerRowSizes = Array(r).fill(100 / r);
      sv();
      buildCols();
      if (typeof showToast === 'function') {
        showToast('⚖️ Split-screen sizes distributed equally!');
      }
    };
  }

  if (tbRevertBtn) {
    tbRevertBtn.onclick = (e) => {
      e.stopPropagation();
      if (confirm('Revert this split-screen layout back to a standard page?')) {
        let firstPageId = null;
        if (page.cellPages) {
          const keys = Object.keys(page.cellPages);
          if (keys.length > 0) firstPageId = page.cellPages[keys[0]];
        }
        const targetPage = firstPageId ? D.pages.find(p => p.id === firstPageId) : null;
        page.pageType = targetPage ? targetPage.pageType : 'miro';
        sv();
        switchActivePage(page.id);
      }
    };
  }
  
  const colCount = page.gridCols || 2;
  if (!page.slicerColSizes || page.slicerColSizes.length !== colCount) {
    page.slicerColSizes = Array(colCount).fill(100 / colCount);
  }
  const rowCount = page.gridRows || 2;
  if (!page.slicerRowSizes || page.slicerRowSizes.length !== rowCount) {
    page.slicerRowSizes = Array(rowCount).fill(100 / rowCount);
  }
  
  // Render grid wrapper
  const gridEl = document.createElement('div');
  gridEl.className = 'slicer-grid';
  const isMobileSlicer = window.innerWidth <= 768;
  let mobileColPxList = [];
  let mobileRowPxList = [];
  if (isMobileSlicer) {
    const availW = Math.max(260, window.innerWidth - 56);
    const ribbonEl = document.getElementById('ribbon');
    const ribbonH = ribbonEl ? ribbonEl.offsetHeight : 100;
    const availH = Math.max(280, window.innerHeight - ribbonH - 42);
    const baseColW = colCount > 1 ? Math.max(280, Math.round(availW * 0.86)) : availW;
    const baseRowH = rowCount > 1 ? Math.max(250, Math.round(availH * 0.56)) : availH;
    const avgColPct = 100 / colCount;
    const avgRowPct = 100 / rowCount;
    mobileColPxList = page.slicerColSizes.map(s => Math.max(220, Math.round(baseColW * (s / avgColPct))));
    mobileRowPxList = page.slicerRowSizes.map(s => Math.max(200, Math.round(baseRowH * (s / avgRowPct))));
    gridEl.style.gridTemplateColumns = mobileColPxList.map(px => `${px}px`).join(' ');
    gridEl.style.gridTemplateRows = mobileRowPxList.map(px => `${px}px`).join(' ');
    const totalW = mobileColPxList.reduce((a, b) => a + b, 0) + Math.max(0, colCount - 1) * 6;
    const totalH = mobileRowPxList.reduce((a, b) => a + b, 0) + Math.max(0, rowCount - 1) * 6;
    gridEl.style.width = `${totalW}px`;
    gridEl.style.minWidth = `${totalW}px`;
    gridEl.style.height = `${totalH}px`;
    gridEl.style.minHeight = `${totalH}px`;
  } else {
    gridEl.style.gridTemplateRows = page.slicerRowSizes.map(s => `${s}fr`).join(' ');
    gridEl.style.gridTemplateColumns = page.slicerColSizes.map(s => `${s}fr`).join(' ');
  }
  
  const cells = getSlicerActiveCells(page);
  cells.forEach(cell => {
    const cellEl = document.createElement('div');
    cellEl.className = 'slicer-cell';
    cellEl.dataset.cellKey = cell.key;
    cellEl.style.gridRowStart = cell.rStart + 1;
    cellEl.style.gridRowEnd = cell.rEnd + 2;
    cellEl.style.gridColumnStart = cell.cStart + 1;
    cellEl.style.gridColumnEnd = cell.cEnd + 2;
    
    // Add hover listeners to cell to update tab title dynamically
    cellEl.addEventListener('mouseenter', () => {
      window._hoveredCellKey = cell.key;
      if (typeof window.updateTabTitleForHoveredCell === 'function') {
        window.updateTabTitleForHoveredCell();
      }
    });
    cellEl.addEventListener('mouseleave', () => {
      if (window._hoveredCellKey === cell.key) {
        window._hoveredCellKey = null;
        if (typeof window.updateTabTitleForHoveredCell === 'function') {
          window.updateTabTitleForHoveredCell();
        }
      }
    });
    cellEl.addEventListener('mousedown', () => {
      window._activeCellKey = cell.key;
      window._hoveredCellKey = cell.key;
    });
    
    if (window._slicerMergeMode) {
      cellEl.style.cursor = 'pointer';
      const slots = [];
      for (let r = cell.rStart; r <= cell.rEnd; r++) {
        for (let c = cell.cStart; c <= cell.cEnd; c++) {
          slots.push(`${r}_${c}`);
        }
      }
      const isSel = slots.some(s => window._slicerSelectedCells.has(s));
      if (isSel) cellEl.classList.add('selected-for-merge');
      
      cellEl.onclick = () => {
        const anySelected = slots.some(s => window._slicerSelectedCells.has(s));
        if (anySelected) {
          slots.forEach(s => window._slicerSelectedCells.delete(s));
          cellEl.classList.remove('selected-for-merge');
        } else {
          slots.forEach(s => window._slicerSelectedCells.add(s));
          cellEl.classList.add('selected-for-merge');
        }
        const count = window._slicerSelectedCells.size;
        if (tbMergeBtn) tbMergeBtn.textContent = count > 0 ? `Confirm Merge (${count} slots)` : 'Confirm Merge';
      };
      gridEl.appendChild(cellEl);
      return;
    }
    
    const bodyEl = document.createElement('div');
    bodyEl.className = 'slicer-cell-body';
    
    const cellState = (page.cellStates && page.cellStates[cell.key]) || {};
    const targetPageId = page.cellPages ? page.cellPages[cell.key] : null;
    const targetPage = targetPageId ? D.pages.find(p => p.id === targetPageId) : null;
    
    // Apply page background and cell custom background color to cellEl container
    applyCellBackground(cellEl, targetPage || page, cellState);

    if (targetPage) {
        if ((!targetPage.miroCards || targetPage.miroCards.length === 0) && (!targetPage.widgets || targetPage.widgets.length === 0) && !targetPage._bypassVersionGuard) {
          const cached = getCachedPageData(targetPageId);
          if (cached && ((cached.miroCards && cached.miroCards.length > 0) || (cached.widgets && cached.widgets.length > 0))) {
            targetPage.miroCards = cached.miroCards || [];
            targetPage.widgets = cached.widgets || [];
            targetPage.zoom = cached.zoom || 100;
            targetPage.panX = cached.panX || 0;
            targetPage.panY = cached.panY || 0;
          } else if (typeof getCachedPageDataAsync === 'function' && !targetPage._idbHydrating) {
            targetPage._idbHydrating = true;
            getCachedPageDataAsync(targetPageId).then(idbSub => {
              targetPage._idbHydrating = false;
              if (idbSub && ((!targetPage.miroCards || targetPage.miroCards.length === 0) && (!targetPage.widgets || targetPage.widgets.length === 0))) {
                const _arr = (v) => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
                const subCards = _arr(idbSub.miroCards);
                const subWidgets = _arr(idbSub.widgets);
                if (subCards.length > 0 || subWidgets.length > 0) {
                  targetPage.miroCards = subCards;
                  targetPage.widgets = subWidgets;
                  targetPage._hasBeenLoaded = true;
                  if (cp() && cp().id === page.id) {
                    clearTimeout(window._slicerSubRebuildTimer);
                    window._slicerSubRebuildTimer = setTimeout(() => {
                      if (cp() && cp().id === page.id) buildCols();
                    }, 30);
                  }
                }
              }
            }).catch(() => { targetPage._idbHydrating = false; });
          }
        }
        
        // Render Premium Cell Header Bar
        const headerEl = document.createElement('div');
        headerEl.className = 'slicer-cell-header';
        headerEl.dataset.cellKey = cell.key;
        
        // Left part: Icon & Title
        const leftEl = document.createElement('div');
        leftEl.className = 'slicer-cell-header-left';
        
        let displayIcon = cellState.icon || '';
        let iconSize = cellState.iconSize || 20;
        
        if (displayIcon) {
          const iconImg = document.createElement('img');
          iconImg.src = displayIcon;
          iconImg.style.cssText = `width:auto;max-width:${iconSize}px;max-height:${iconSize}px;object-fit:contain;flex-shrink:0;z-index:10001;position:relative;`;
          leftEl.appendChild(iconImg);
        } else {
          const typeIcon = document.createElement('span');
          typeIcon.textContent = targetPage.pageType === 'miro' ? '🖼️' : '🗂️';
          leftEl.appendChild(typeIcon);
        }
        
        if (cellState.colorTag) {
          const dot = document.createElement('span');
          dot.className = 'slicer-cell-color-tag';
          dot.style.background = cellState.colorTag;
          leftEl.appendChild(dot);
        }
        
        const titleSpan = document.createElement('span');
        titleSpan.className = 'slicer-cell-title-text';
        titleSpan.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:120px;';
        const dynamicVal = cellState.dynamicType ? window.getDynamicTitleValue(cellState.dynamicType) : '';
        titleSpan.textContent = cellState.title || dynamicVal || targetPage.name;
        leftEl.appendChild(titleSpan);
        
        if (cellState.title && dynamicVal) {
          const dynRow = document.createElement('span');
          dynRow.className = 'slicer-cell-dyn-row';
          dynRow.style.cssText = 'font-size: 0.65rem; opacity: 0.8; margin-left: 6px;';
          dynRow.textContent = `[${dynamicVal}]`;
          leftEl.appendChild(dynRow);
        }
        headerEl.appendChild(leftEl);
        
        // Center part: dynamic status progress & zoom
        const centerEl = document.createElement('div');
        centerEl.className = 'slicer-cell-header-center';
        
        if (cellState.dynamicType) {
          const progVal = window.getDynamicProgressValue ? window.getDynamicProgressValue(cellState.dynamicType) : '';
          if (progVal) {
            const progSpan = document.createElement('span');
            progSpan.className = 'slicer-cell-progress-text';
            progSpan.textContent = progVal;
            centerEl.appendChild(progSpan);
          }
        }
        
        const zoomSpan = document.createElement('span');
        zoomSpan.className = 'slicer-cell-zoom-text';
        zoomSpan.textContent = `${cellState.zoom || 100}%`;
        centerEl.appendChild(zoomSpan);
        headerEl.appendChild(centerEl);
        
        // Right part: actions (⚙️ settings, 🔍 fit, 🔗 max, ✕ close)
        const rightEl = document.createElement('div');
        rightEl.className = 'slicer-cell-header-right';
        
        // Helper to bind robust click/touchstart triggers
        const bindHeaderAction = (btn, actionFn) => {
          let triggered = false;
          const handler = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (triggered) return;
            triggered = true;
            setTimeout(() => { triggered = false; }, 500);
            actionFn(e);
          };
          btn.onclick = handler;
          btn.onmousedown = (e) => e.stopPropagation();
          btn.ontouchstart = handler;
        };

        const settingsBtn = document.createElement('button');
        settingsBtn.innerHTML = '⚙️';
        settingsBtn.title = 'Cell Settings';
        bindHeaderAction(settingsBtn, () => {
          if (typeof window.showCellSettingsModal === 'function') {
            window.showCellSettingsModal(cell.key);
          }
        });
        rightEl.appendChild(settingsBtn);
        
        if (targetPage.pageType === 'miro') {
          const fitBtn = document.createElement('button');
          fitBtn.innerHTML = '🔍 Fit';
          fitBtn.title = 'Autofit elements';
          bindHeaderAction(fitBtn, () => {
            const cellW = bodyEl.clientWidth || 300;
            const cellH = bodyEl.clientHeight || 200;
            autofitSlicerCell(page, cell.key, targetPage, cellW, cellH);
            sv();
            buildCols();
          });
          rightEl.appendChild(fitBtn);
        }
        
        const maxBtn = document.createElement('button');
        maxBtn.innerHTML = '🔗';
        maxBtn.title = 'Go to original page';
        bindHeaderAction(maxBtn, () => {
          switchActivePage(targetPage.id);
          setTimeout(() => {
            if (typeof zoomToFitSelection === 'function') zoomToFitSelection();
          }, 100);
        });
        rightEl.appendChild(maxBtn);
        
        const closeSplitBtn = document.createElement('button');
        closeSplitBtn.innerHTML = '✕';
        closeSplitBtn.title = 'Remove page from cell';
        closeSplitBtn.style.color = '#ff5e5e';
        bindHeaderAction(closeSplitBtn, () => {
          if (confirm('Remove this page split?')) {
            delete page.cellPages[cell.key];
            if (page.cellStates) delete page.cellStates[cell.key];
            sv();
            buildCols();
          }
        });
        rightEl.appendChild(closeSplitBtn);
        headerEl.appendChild(rightEl);
        
        if (cellState.hasUnacknowledgedChange) {
          headerEl.classList.add('has-change');
        }
        headerEl.onclick = (e) => {
          if (e.target.closest('button, select, input, option')) return;
          if (cellState.hasUnacknowledgedChange) {
            cellState.hasUnacknowledgedChange = false;
            headerEl.classList.remove('has-change');
            sv();
            buildCols();
          }
        };
        
        // Apply text/icon color contrast class dynamically
        const headerTextColorOverride = cellState.headerTextColor || 'auto';
        let isHeaderLight = false;
        if (headerTextColorOverride === 'light') {
          isHeaderLight = false;
        } else if (headerTextColorOverride === 'dark') {
          isHeaderLight = true;
        } else {
          const effectiveBg = getHeaderEffectiveBgColor(cellState, targetPage, page);
          isHeaderLight = isColorLight(effectiveBg);
        }
        
        if (isHeaderLight) {
          headerEl.classList.add('theme-light');
        } else {
          headerEl.classList.remove('theme-light');
        }
        
        cellEl.appendChild(headerEl);
        
        // Apply cell custom header background color & opacity & blur dynamically
        if (cellState.headerColor) {
          const opacity = cellState.headerOpacity != null ? cellState.headerOpacity : 0.0;
          const hex = cellState.headerColor;
          const r = parseInt(hex.slice(1, 3), 16);
          const g = parseInt(hex.slice(3, 5), 16);
          const b = parseInt(hex.slice(5, 7), 16);
          headerEl.style.background = `rgba(${r}, ${g}, ${b}, ${opacity})`;
          if (opacity > 0) {
            headerEl.style.backdropFilter = 'blur(8px)';
            headerEl.style.webkitBackdropFilter = 'blur(8px)';
          } else {
            headerEl.style.backdropFilter = 'none';
            headerEl.style.webkitBackdropFilter = 'none';
          }
        } else {
          headerEl.style.background = 'transparent';
          headerEl.style.backdropFilter = 'none';
          headerEl.style.webkitBackdropFilter = 'none';
        }
        
        if (targetPage.pageType === 'slicer') {
          console.warn('Nested slicer pages are not supported.');
          const errorEl = document.createElement('div');
          errorEl.className = 'slicer-empty-cell';
          errorEl.style.cssText = 'height:100%;display:flex;align-items:center;justify-content:center;background:#1a0c10;z-index:2;position:relative;';
          errorEl.innerHTML = `<div style="color:#ff5e5e;font-size:0.85rem;font-weight:500;text-align:center;padding:20px;">⚠️ Nested Slicer Page not supported</div>`;
          bodyEl.appendChild(errorEl);
        } else if (targetPage.pageType === 'miro') {
          let state = page.cellStates[cell.key];
          if (!state && !isMobileSlicer) {
            setTimeout(() => {
              const cellW = bodyEl.clientWidth || 300;
              const cellH = bodyEl.clientHeight || 200;
              autofitSlicerCell(page, cell.key, targetPage, cellW, cellH);
              sv();
              buildCols();
            }, 50);
            state = { zoom: 100, panX: 0, panY: 0 };
          } else if (!state) {
            state = { zoom: 100, panX: 0, panY: 0 };
          }

          let viewState = state;
          if (isMobileSlicer) {
            let cellPxW = 0;
            for (let cIdx = cell.cStart; cIdx <= cell.cEnd; cIdx++) {
              cellPxW += (mobileColPxList[cIdx] || 280);
            }
            cellPxW += Math.max(0, cell.cEnd - cell.cStart) * 6;
            let cellPxH = 0;
            for (let rIdx = cell.rStart; rIdx <= cell.rEnd; rIdx++) {
              cellPxH += (mobileRowPxList[rIdx] || 250);
            }
            cellPxH += Math.max(0, cell.rEnd - cell.rStart) * 6;
            const bodyPxH = Math.max(160, cellPxH - 26);

            const cards = (targetPage.miroCards || []).filter(c => c && !c.pinned && c.type !== 'dyntitle');
            if (cards.length > 0 && cellPxW > 0 && bodyPxH > 0) {
              let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
              cards.forEach(c => {
                const x = c.x || 0, y = c.y || 0;
                const w = c.w || 220, h = c.h || 180;
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x + w > maxX) maxX = x + w;
                if (y + h > maxY) maxY = y + h;
              });
              const bw = Math.max(100, maxX - minX);
              const bh = Math.max(100, maxY - minY);
              const pad = 20;
              const fitScale = Math.min((cellPxW - pad * 2) / bw, (bodyPxH - pad * 2) / bh, 1.2);
              const fz = Math.max(10, Math.round(fitScale * 100));
              const s = fz / 100;
              viewState = {
                zoom: fz,
                panX: Math.round((cellPxW - bw * s) / 2 - minX * s),
                panY: Math.round((bodyPxH - bh * s) / 2 - minY * s)
              };
              if (zoomSpan) zoomSpan.textContent = `${fz}%`;
            }
          }
          
          const miroContainer = document.createElement('div');
          miroContainer.className = 'slicer-miro-container';
          miroContainer.dataset.cellKey = cell.key;
          
          // Prevent click-outside handlers from closing editor if just created
          miroContainer.addEventListener('click', (e) => {
            if (window._justCreatedCard) {
              e.stopPropagation();
              window._justCreatedCard = false;
            }
          });
          
          const gridOverlay = document.createElement('div');
          gridOverlay.className = 'slicer-miro-grid-overlay';
          gridOverlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1;';
          miroContainer.appendChild(gridOverlay);
          
          const anyCreateMode = window._stickyCreateMode || window._textCreateMode || window._gridCreateMode || window._mindmapCreateMode || window._widgetCreateMode || window._trelloCreateMode || window._embedCreateMode || window._overlayPageCreateMode || window._dyntitleCreateMode || window._penMode || window._shapeMode;
          miroContainer.style.cursor = anyCreateMode ? 'crosshair' : 'default';
          
          const miroBoard = document.createElement('div');
          miroBoard.className = 'slicer-miro-board';
          const zoom = (viewState.zoom || 100) / 100;
          miroBoard.style.transform = `translate(${viewState.panX || 0}px, ${viewState.panY || 0}px) scale(${zoom})`;
          miroBoard.style.setProperty('--inv-zoom', 1 / zoom);
          
          const buildersMap = {
            sticky: 'buildMiroSticky',
            image: 'buildMiroImage',
            text: 'buildMiroText',
            shape: 'buildMiroShape',
            pen: 'buildMiroPen',
            grid: 'buildMiroGridCard',
            mindmap: 'buildMiroMindMap',
            trello: 'buildMiroTrello',
            bwidget: 'buildMiroBookmarkWidget',
            array: 'buildMiroArray',
            calendar: 'buildMiroGantt',
            gantt: 'buildMiroGantt',
            embed: 'buildMiroEmbed',
            'overlay-page': 'buildMiroOverlayWidget',
            life: 'buildMiroLifeWidget',
            dyntitle: 'buildMiroDynamicTitleCard',
          };
          
          (targetPage.miroCards || []).forEach(card => {
            const fnName = buildersMap[card.type];
            const fn = fnName ? window[fnName] : null;
            const fallback = window.buildMiroCard;
            let cardEl;
            if (typeof fn === 'function') cardEl = fn(card);
            else if (typeof fallback === 'function') cardEl = fallback(card);
            
            if (cardEl) {
              cardEl.dataset.pageId = targetPage.id;
              cardEl.querySelectorAll('*').forEach(child => {
                child.dataset.pageId = targetPage.id;
              });
              miroBoard.appendChild(cardEl);
            }
          });
          
          updateSlicerCellGrid(miroContainer, viewState, targetPage);

          function handleSlicerCellCreate(e, clientX, clientY) {
            const anyCreate = window._stickyCreateMode || window._textCreateMode || window._gridCreateMode || window._mindmapCreateMode || window._widgetCreateMode || window._trelloCreateMode || window._embedCreateMode || window._overlayPageCreateMode || window._dyntitleCreateMode;
            if (!anyCreate) return false;
            if (e.target && e.target.closest && e.target.closest('.slicer-cell-floating-toolbar, .slicer-cell-header, .sn-toolbar, .mt-toolbar, .mc-del')) return false;

            if (e.cancelable) e.preventDefault();
            e.stopPropagation();

            window._justCreatedCard = true;
            setTimeout(() => { window._justCreatedCard = false; }, 300);

            try {
              const currentZoom = (state.zoom || 100) / 100;
              const rect = miroContainer.getBoundingClientRect();
              const clickX = clientX - rect.left;
              const clickY = clientY - rect.top;
              const bx = (clickX - (state.panX || 0)) / currentZoom;
              const by = (clickY - (state.panY || 0)) / currentZoom;

              const tPage = D.pages.find(p => p.id === targetPageId);
              if (!tPage) return true;
              if (!tPage.miroCards) tPage.miroCards = [];

              const newId = uid();

              if (window._stickyCreateMode) {
                tPage.miroCards.push({ id: newId, type: 'sticky', text: '', color: 'yellow', shape: 'rect', x: bx - 140, y: by - 80, w: 280, h: 160 });
                if (typeof clearMiroSelection === 'function') clearMiroSelection();
                if (typeof addMiroSelect === 'function') addMiroSelect(newId);
                sv();
                buildCols();
                setTimeout(() => {
                  const stickyEl = document.querySelector(`.slicer-cell[data-cell-key="${cell.key}"] [data-cid="${newId}"]`);
                  if (stickyEl) {
                    stickyEl.classList.add('miro-selected');
                    const tb = stickyEl.querySelector('.sn-toolbar');
                    if (tb) tb.classList.add('show');
                    const el = stickyEl.querySelector('.ms-text');
                    if (el) {
                      el.contentEditable = true;
                      el.focus();
                    }
                  }
                }, 100);
              } else if (window._textCreateMode) {
                tPage.miroCards.push({ id: newId, type: 'text', text: '', x: bx - 60, y: by - 15, w: 200, h: 40, fontSize: 24, font: 'Inter', fontColor: '#333333', align: 'right' });
                if (typeof clearMiroSelection === 'function') clearMiroSelection();
                if (typeof addMiroSelect === 'function') addMiroSelect(newId);
                sv();
                buildCols();
                setTimeout(() => {
                  const textCardEl = document.querySelector(`.slicer-cell[data-cell-key="${cell.key}"] [data-cid="${newId}"]`);
                  if (textCardEl) {
                    textCardEl.classList.add('miro-selected');
                    const tb = textCardEl.querySelector('.mt-toolbar');
                    if (tb) tb.classList.add('show');
                    const el = textCardEl.querySelector('.mt-text');
                    if (el) {
                      el.contentEditable = true;
                      el.focus();
                    }
                  }
                }, 100);
              } else if (window._gridCreateMode) {
                const rows = window._gridPickerRows || 3, cols = window._gridPickerCols || 3;
                const rdInput = document.getElementById('mgp-rd');
                const cdInput = document.getElementById('mgp-cd');
                const rowH = rdInput ? parseInt(rdInput.value) || 40 : 40;
                const colW = cdInput ? parseInt(cdInput.value) || 120 : 120;
                const cellsData = [];
                for (let r = 0; r < rows; r++) { const row = []; for (let c = 0; c < cols; c++) row.push(''); cellsData.push(row); }
                const w = cols * colW, h = rows * rowH;
                const colWidths = Array(cols).fill(colW);
                const rowHeights = Array(rows).fill(rowH);
                tPage.miroCards.push({ id: uid(), type: 'grid', rows, cols, cells: cellsData, colWidths, rowHeights, x: bx - w / 2, y: by - h / 2, w, h, headerColor: 'none', borderColor: '#555' });
                sv();
                buildCols();
              } else if (window._mindmapCreateMode) {
                const rootId = uid(), child1 = uid(), child2 = uid(), child3 = uid();
                tPage.miroCards.push({
                  id: uid(), type: 'mindmap', x: bx - 300, y: by - 200, w: 600, h: 400,
                  root: {
                    id: rootId, text: 'Main Topic', color: '#6c8fff',
                    children: [
                      { id: child1, text: 'Branch 1', color: '#ff6b6b', children: [] },
                      { id: child2, text: 'Branch 2', color: '#51cf66', children: [] },
                      { id: child3, text: 'Branch 3', color: '#ffd43b', children: [] },
                    ],
                  },
                });
                sv();
                buildCols();
              } else if (window._widgetCreateMode) {
                tPage.miroCards.push({ id: uid(), type: 'bwidget', title: 'Bookmarks', emoji: '🗂️', items: [], x: bx - 160, y: by - 200, w: 320, h: 400, color: { r: 255, g: 255, b: 255, a: 1 } });
                sv();
                buildCols();
              } else if (window._trelloCreateMode) {
                const gap = 20;
                const lw = 260, lh = 380;
                const lists = [
                  { title: '2Do', color: '#6c8fff' },
                  { title: 'In Progress', color: '#ffd43b' },
                  { title: 'Done', color: '#51cf66' }
                ];
                const totalW = lists.length * lw + (lists.length - 1) * gap;
                const startX = bx - totalW / 2;
                lists.forEach((l, i) => {
                  tPage.miroCards.push({ id: uid(), type: 'trello', title: l.title, listColor: l.color, cards: [], x: startX + i * (lw + gap), y: by - lh / 2, w: lw, h: lh });
                });
                sv();
                buildCols();
              } else if (window._overlayPageCreateMode) {
                const opIdx = window._overlayPageCreateIdx;
                tPage.miroCards.push({ id: uid(), type: 'overlay-page', overlayPage: opIdx, x: bx - Math.floor(window.innerWidth*0.42), y: by - Math.floor(window.innerHeight*0.4), w: Math.floor(window.innerWidth*0.85), h: Math.floor(window.innerHeight*0.8), calOffset: 0, calTheme: 'light', ganttView: '2week', ganttRowHeight: 50 });
                sv();
                buildCols();
              } else if (window._embedCreateMode) {
                const url = prompt('🌐 Enter published URL (Google Sheets chart, web page, etc.):');
                if (url && url.trim()) {
                  tPage.miroCards.push({ id: uid(), type: 'embed', embedUrl: url.trim(), cropRect: null, refreshMin: 15, x: bx - 300, y: by - 200, w: 600, h: 400 });
                  sv();
                  buildCols();
                }
              } else if (window._dyntitleCreateMode) {
                tPage.miroCards.push({
                  id: uid(),
                  type: 'dyntitle',
                  title: '',
                  dynamicType: '',
                  pinned: true,
                  w: 120,
                  h: 40,
                  _pinCellW: 120,
                  _pinCellH: 40,
                  x: bx - 60,
                  y: by - 20,
                  _pinCellX: clickX - 60,
                  _pinCellY: clickY - 20,
                  _pinScreenX: clickX - 60,
                  _pinScreenY: clickY - 20,
                  _pinScreenW: 120,
                  _pinScreenH: 40
                });
                sv();
                buildCols();
              }

              if (typeof window.setActiveTool === 'function') {
                window.setActiveTool('select');
              }
            } catch (err) {
              console.error('[SLICER TOOL CREATE ERROR]', err);
            }
            return true;
          }

          // 2-finger pinch-to-zoom & pan inside individual Slicer cell on mobile, while 1-finger scrolls the 2D Slicer grid
          let _cellPinchDist = 0, _cellPinchZoom = 100, _cellPinchPanX = 0, _cellPinchPanY = 0, _cellPinchMidX = 0, _cellPinchMidY = 0;
          miroContainer.addEventListener('touchstart', (te) => {
            if (te.touches.length === 1) {
              if (handleSlicerCellCreate(te, te.touches[0].clientX, te.touches[0].clientY)) return;
            }
            if (te.touches.length === 2) {
              te.preventDefault();
              te.stopPropagation();
              const t0 = te.touches[0], t1 = te.touches[1];
              _cellPinchDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
              _cellPinchZoom = viewState.zoom || 100;
              _cellPinchPanX = viewState.panX || 0;
              _cellPinchPanY = viewState.panY || 0;
              const r = miroContainer.getBoundingClientRect();
              _cellPinchMidX = ((t0.clientX + t1.clientX) / 2) - r.left;
              _cellPinchMidY = ((t0.clientY + t1.clientY) / 2) - r.top;
            }
          }, { passive: false });
          miroContainer.addEventListener('touchmove', (te) => {
            if (te.touches.length === 2 && _cellPinchDist > 0) {
              te.preventDefault();
              te.stopPropagation();
              const t0 = te.touches[0], t1 = te.touches[1];
              const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
              const r = miroContainer.getBoundingClientRect();
              const midX = ((t0.clientX + t1.clientX) / 2) - r.left;
              const midY = ((t0.clientY + t1.clientY) / 2) - r.top;
              const scaleRatio = dist / _cellPinchDist;
              const newZ = Math.max(8, Math.min(400, Math.round(_cellPinchZoom * scaleRatio)));
              const oldS = _cellPinchZoom / 100;
              const newS = newZ / 100;
              const bx = (_cellPinchMidX - _cellPinchPanX) / oldS;
              const by = (_cellPinchMidY - _cellPinchPanY) / oldS;
              viewState.zoom = newZ;
              viewState.panX = Math.round(midX - bx * newS);
              viewState.panY = Math.round(midY - by * newS);
              miroBoard.style.transform = `translate(${viewState.panX}px, ${viewState.panY}px) scale(${newS})`;
              miroBoard.style.setProperty('--inv-zoom', 1 / newS);
              updateSlicerCellGrid(miroContainer, viewState, targetPage);
              if (zoomSpan) zoomSpan.textContent = `${newZ}%`;
            }
          }, { passive: false });
          
          let isPanning = false;
          let startX = 0, startY = 0;
          let startPanX = 0, startPanY = 0;
          
          let cellShapeDrawing = false;
          let cellPenDrawing = false;
          let cellPenPoints = [];
          let liveSvg = null;
          let previewEl = null;
          let shapeStartX = 0;
          let shapeStartY = 0;
          
          miroContainer.addEventListener('mousedown', (e) => {
            if (e.target.closest('.slicer-cell-floating-toolbar, .slicer-cell-header, .sn-toolbar, .mt-toolbar, .mc-del, .miro-sticky, .miro-text, .miro-shape, .miro-card, .ms-text, .mt-text')) return;
            if (e.button !== 0 && e.type !== 'touchstart') {
              if (e.button === 1 || e.button === 2) {
                isPanning = true;
                startX = e.clientX;
                startY = e.clientY;
                startPanX = state.panX || 0;
                startPanY = state.panY || 0;
                miroContainer.style.cursor = 'grabbing';
                e.preventDefault();
                e.stopPropagation();

                const onMidPanMove = (ev) => {
                  if (!isPanning) return;
                  const dx = ev.clientX - startX;
                  const dy = ev.clientY - startY;
                  state.panX = startPanX + dx;
                  state.panY = startPanY + dy;
                  miroBoard.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${(state.zoom || 100)/100})`;
                  updateSlicerCellGrid(miroContainer, state, targetPage);
                };

                const onMidPanUp = () => {
                  if (isPanning) {
                    isPanning = false;
                    const createMode = window._stickyCreateMode || window._textCreateMode || window._gridCreateMode || window._mindmapCreateMode || window._widgetCreateMode || window._trelloCreateMode || window._embedCreateMode || window._overlayPageCreateMode || window._dyntitleCreateMode || window._penMode || window._shapeMode;
                    miroContainer.style.cursor = createMode ? 'crosshair' : 'default';
                    sv();
                  }
                  window.removeEventListener('mousemove', onMidPanMove);
                  window.removeEventListener('mouseup', onMidPanUp);
                };

                window.addEventListener('mousemove', onMidPanMove);
                window.addEventListener('mouseup', onMidPanUp);
              }
              return;
            }
            
            const currentZoom = (state.zoom || 100) / 100;
            
            if (window._shapeMode) {
              e.preventDefault();
              e.stopPropagation();
              cellShapeDrawing = true;
              const rect = miroContainer.getBoundingClientRect();
              shapeStartX = (e.clientX - rect.left - (state.panX || 0)) / currentZoom;
              shapeStartY = (e.clientY - rect.top - (state.panY || 0)) / currentZoom;
              previewEl = document.createElement('div');
              previewEl.style.cssText = `position:absolute;border:2px dashed var(--ac);pointer-events:none;z-index:9999;left:${shapeStartX}px;top:${shapeStartY}px;width:0;height:0;`;
              miroBoard.appendChild(previewEl);
              
              const onMove = (ev) => {
                if (!cellShapeDrawing || !previewEl) return;
                const r = miroContainer.getBoundingClientRect();
                const mx = (ev.clientX - r.left - (state.panX || 0)) / currentZoom;
                const my = (ev.clientY - r.top - (state.panY || 0)) / currentZoom;
                const x = Math.min(shapeStartX, mx), y = Math.min(shapeStartY, my);
                const w = Math.abs(mx - shapeStartX), h = Math.abs(my - shapeStartY);
                previewEl.style.left = x + 'px';
                previewEl.style.top = y + 'px';
                previewEl.style.width = w + 'px';
                previewEl.style.height = h + 'px';
              };
              
              const onUp = (ev) => {
                cellShapeDrawing = false;
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
                if (previewEl) { previewEl.remove(); previewEl = null; }
                const r = miroContainer.getBoundingClientRect();
                const mx = (ev.clientX - r.left - (state.panX || 0)) / currentZoom;
                const my = (ev.clientY - r.top - (state.panY || 0)) / currentZoom;
                const w = Math.abs(mx - shapeStartX), h = Math.abs(my - shapeStartY);
                if (w < 10 && h < 10) return;
                const x = Math.min(shapeStartX, mx), y = Math.min(shapeStartY, my);
                
                const tPage = D.pages.find(p => p.id === targetPageId);
                if (tPage) {
                  if (!tPage.miroCards) tPage.miroCards = [];
                  tPage.miroCards.push({
                    id: uid(), type: 'shape', shape: window._activeShapeType || 'rect',
                    x, y, w: Math.max(w, 40), h: Math.max(h, 40),
                    fillColor: 'none', strokeColor: '#333333', strokeWidth: 2, opacity: 1
                  });
                  sv();
                  buildCols();
                }
              };
              document.addEventListener('mousemove', onMove);
              document.addEventListener('mouseup', onUp);
              return;
            }
            
            if (window._penMode) {
              e.preventDefault();
              e.stopPropagation();
              cellPenDrawing = true;
              const rect = miroContainer.getBoundingClientRect();
              const bx = (e.clientX - rect.left - (state.panX || 0)) / currentZoom;
              const by = (e.clientY - rect.top - (state.panY || 0)) / currentZoom;
              cellPenPoints = [{ x: bx, y: by }];
              
              liveSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
              liveSvg.setAttribute('width', '99999');
              liveSvg.setAttribute('height', '99999');
              liveSvg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:9999;overflow:visible;';
              const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
              pathEl.setAttribute('d', `M${bx},${by}`);
              pathEl.setAttribute('fill', 'none');
              pathEl.setAttribute('stroke', document.getElementById('pen-color').value || '#333');
              pathEl.setAttribute('stroke-width', document.getElementById('pen-width').value || '3');
              pathEl.setAttribute('stroke-linecap', 'round');
              pathEl.setAttribute('stroke-linejoin', 'round');
              liveSvg.appendChild(pathEl);
              miroBoard.appendChild(liveSvg);
              
              const onMove = (ev) => {
                if (!cellPenDrawing || !liveSvg) return;
                const r = miroContainer.getBoundingClientRect();
                const mx = (ev.clientX - r.left - (state.panX || 0)) / currentZoom;
                const my = (ev.clientY - r.top - (state.panY || 0)) / currentZoom;
                cellPenPoints.push({ x: mx, y: my });
                let d = `M${cellPenPoints[0].x},${cellPenPoints[0].y}`;
                for (let i = 1; i < cellPenPoints.length; i++) d += ` L${cellPenPoints[i].x},${cellPenPoints[i].y}`;
                liveSvg.querySelector('path').setAttribute('d', d);
              };
              
              const onUp = () => {
                cellPenDrawing = false;
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
                if (liveSvg) { liveSvg.remove(); liveSvg = null; }
                if (cellPenPoints.length < 2) return;
                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                cellPenPoints.forEach(p => { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); });
                const pad = 10;
                const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
                const normalized = cellPenPoints.map(p => ({ x: p.x - minX + pad, y: p.y - minY + pad }));
                
                const tPage = D.pages.find(p => p.id === targetPageId);
                if (tPage) {
                  if (!tPage.miroCards) tPage.miroCards = [];
                  tPage.miroCards.push({
                    id: uid(), type: 'pen', points: normalized,
                    x: minX - pad, y: minY - pad, w, h,
                    penColor: document.getElementById('pen-color').value || '#333',
                    penWidth: +(document.getElementById('pen-width').value) || 3
                  });
                  sv();
                  buildCols();
                }
              };
              document.addEventListener('mousemove', onMove);
              document.addEventListener('mouseup', onUp);
              return;
            }
            
            if (handleSlicerCellCreate(e, e.clientX, e.clientY)) return;

            e.preventDefault();
            e.stopPropagation();

            if (e.altKey) {
              // Alt+left-click → pan the cell view
              isPanning = true;
              startX = e.clientX;
              startY = e.clientY;
              startPanX = state.panX || 0;
              startPanY = state.panY || 0;
              miroContainer.style.cursor = 'grabbing';

              const onSlicerPanMove = (ev) => {
                if (!isPanning) return;
                const dx = ev.clientX - startX;
                const dy = ev.clientY - startY;
                state.panX = startPanX + dx;
                state.panY = startPanY + dy;
                miroBoard.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${(state.zoom || 100)/100})`;
                updateSlicerCellGrid(miroContainer, state, targetPage);
              };

              const onSlicerPanUp = () => {
                if (isPanning) {
                  isPanning = false;
                  const currentAnyCreate = window._stickyCreateMode || window._textCreateMode || window._gridCreateMode || window._mindmapCreateMode || window._widgetCreateMode || window._trelloCreateMode || window._embedCreateMode || window._overlayPageCreateMode || window._dyntitleCreateMode || window._penMode || window._shapeMode;
                  miroContainer.style.cursor = currentAnyCreate ? 'crosshair' : 'default';
                  sv();
                }
                window.removeEventListener('mousemove', onSlicerPanMove);
                window.removeEventListener('mouseup', onSlicerPanUp);
              };

              window.addEventListener('mousemove', onSlicerPanMove);
              window.addEventListener('mouseup', onSlicerPanUp);
            } else {
              // Normal left-click → clear selection + rubber-band select
              if (typeof clearMiroSelection === 'function') clearMiroSelection();

              const rbZoom = currentZoom;
              const rbRect = miroContainer.getBoundingClientRect();
              const rbSX = (e.clientX - rbRect.left - (state.panX || 0)) / rbZoom;
              const rbSY = (e.clientY - rbRect.top - (state.panY || 0)) / rbZoom;

              let rbBox = miroBoard.querySelector('.slicer-rb-box');
              if (!rbBox) {
                rbBox = document.createElement('div');
                rbBox.className = 'slicer-rb-box';
                rbBox.style.cssText = 'position:absolute;border:1px solid var(--ac, #6c8fff);background:rgba(108,143,255,.08);pointer-events:none;z-index:9999;display:none;';
                miroBoard.appendChild(rbBox);
              }
              rbBox.style.left = rbSX + 'px';
              rbBox.style.top = rbSY + 'px';
              rbBox.style.width = '0';
              rbBox.style.height = '0';
              rbBox.style.display = 'block';

              const onRBMove = (ev) => {
                const r = miroContainer.getBoundingClientRect();
                const mx = (ev.clientX - r.left - (state.panX || 0)) / rbZoom;
                const my = (ev.clientY - r.top - (state.panY || 0)) / rbZoom;
                const x = Math.min(rbSX, mx);
                const y = Math.min(rbSY, my);
                const w = Math.abs(mx - rbSX);
                const h = Math.abs(my - rbSY);
                rbBox.style.left = x + 'px';
                rbBox.style.top = y + 'px';
                rbBox.style.width = w + 'px';
                rbBox.style.height = h + 'px';
              };

              const onRBUp = (ev) => {
                document.removeEventListener('mousemove', onRBMove);
                document.removeEventListener('mouseup', onRBUp);

                const r = miroContainer.getBoundingClientRect();
                const mx = (ev.clientX - r.left - (state.panX || 0)) / rbZoom;
                const my = (ev.clientY - r.top - (state.panY || 0)) / rbZoom;
                const selX = Math.min(rbSX, mx);
                const selY = Math.min(rbSY, my);
                const selW = Math.abs(mx - rbSX);
                const selH = Math.abs(my - rbSY);

                rbBox.style.display = 'none';

                // Select all cards within the rubber-band rectangle
                if (selW > 5 || selH > 5) {
                  const tPage = D.pages.find(p => p.id === targetPageId);
                  if (tPage && tPage.miroCards) {
                    tPage.miroCards.forEach(c => {
                      if (c.pinned || c.type === 'dyntitle') return;
                      const cx = c.x || 0, cy = c.y || 0;
                      const cw = c.w || 200, ch = c.h || 200;
                      if (cx + cw > selX && cx < selX + selW && cy + ch > selY && cy < selY + selH) {
                        if (typeof addMiroSelect === 'function') addMiroSelect(c.id);
                      }
                    });
                    if (typeof updateMiroSelFrame === 'function') updateMiroSelFrame();
                  }
                }
              };

              document.addEventListener('mousemove', onRBMove);
              document.addEventListener('mouseup', onRBUp);
            }
          });
          
          miroContainer.addEventListener('wheel', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const rect = miroContainer.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            const curZoom = (state.zoom || 100) / 100;
            const boardX = (mouseX - state.panX) / curZoom;
            const boardY = (mouseY - state.panY) / curZoom;
            
            const zoomFactor = 1.1;
            let newZoom = e.deltaY < 0 ? curZoom * zoomFactor : curZoom / zoomFactor;
            newZoom = Math.max(0.1, Math.min(4.0, newZoom));
            const zPercent = Math.round(newZoom * 100);
            
            state.zoom = zPercent;
            state.panX = mouseX - boardX * newZoom;
            state.panY = mouseY - boardY * newZoom;
            
            miroBoard.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${newZoom})`;
            updateSlicerCellGrid(miroContainer, state, targetPage);
            
            // Update the zoom text directly in the DOM
            const headerZoomSpan = miroContainer.closest('.slicer-cell')?.querySelector('.slicer-cell-zoom-text');
            if (headerZoomSpan) {
              headerZoomSpan.textContent = `${zPercent}%`;
            }
            
            sv();
          }, { passive: false });
          
          miroContainer.appendChild(miroBoard);
          bodyEl.appendChild(miroContainer);
        } else {
          // Dashboard Widgets
          const columnsContainer = document.createElement('div');
          columnsContainer.className = 'slicer-widget-container';
          
          const colCount = targetPage.cols || 3;
          for (let ci = 0; ci < colCount; ci++) {
            const colEl = document.createElement('div');
            colEl.className = 'slicer-widget-col';
            colEl.dataset.ci = ci;
            
            colEl.addEventListener('dragover', (e) => {
              e.preventDefault();
              colEl.classList.add('dragover');
            });
            colEl.addEventListener('dragleave', () => colEl.classList.remove('dragover'));
            colEl.addEventListener('drop', (e) => {
              e.preventDefault();
              colEl.classList.remove('dragover');
              if (!dragWid) return;
              const w = (targetPage.widgets || []).find((x) => x.id === dragWid);
              if (w) {
                w.col = ci;
                sv();
                buildCols();
              }
              dragWid = null;
            });
            
            const colWidgets = (targetPage.widgets || []).filter((w) => w.col === ci);
            if (ci === colCount - 1) {
              (targetPage.widgets || []).filter((w) => w.col >= colCount).forEach((w) => colWidgets.push(w));
            }
            colWidgets.forEach(w => {
              colEl.appendChild(buildWidget(w));
            });
            
            const colAddW = document.createElement('button');
            colAddW.className = 'add-w';
            colAddW.textContent = '＋ Widget';
            colAddW.onclick = () => {
              window._widgetAddTargetPageId = targetPage.id;
              pColIdx = ci;
              openM('m-aw');
            };
            colEl.appendChild(colAddW);
            columnsContainer.appendChild(colEl);
          }
          bodyEl.appendChild(columnsContainer);
        }
    } else {
      // Empty Cell
      const emptyEl = document.createElement('div');
      emptyEl.className = 'slicer-empty-cell';
      
      const gridOverlay = document.createElement('div');
      gridOverlay.className = 'slicer-miro-grid-overlay';
      gridOverlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1;';
      emptyEl.appendChild(gridOverlay);

      updateSlicerCellGrid(emptyEl, { zoom: 100, panX: 0, panY: 0 }, page);

      const contentEl = document.createElement('div');
      contentEl.className = 'slicer-empty-cell-actions';
      contentEl.style.cssText = 'position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:12px;width:240px;';

      const titleEl = document.createElement('div');
      titleEl.className = 'slicer-empty-cell-title';
      titleEl.style.cssText = 'color:#e4e4e4;font-size:0.85rem;font-weight:500;margin-bottom:4px;display:flex;align-items:center;gap:6px;';
      titleEl.innerHTML = `<span>📐</span> Cell [${cell.cStart+1}, ${cell.rStart+1}]`;
      if (cell.isMerged) {
        titleEl.innerHTML = `<span>📐</span> Merged Cell`;
      }
      contentEl.appendChild(titleEl);

      const selectEl = document.createElement('select');
      selectEl.style.cssText = 'width:100%;background:#000;border:1px solid rgba(255,255,255,0.15);color:#fff;font-size:0.8rem;padding:8px 12px;border-radius:8px;outline:none;cursor:pointer;';
      
      const defOpt = document.createElement('option');
      defOpt.value = '';
      defOpt.textContent = 'Select existing page...';
      selectEl.appendChild(defOpt);

      const populateOptions = () => {
        if (selectEl.children.length > 1) return; // already populated
        const otherPages = (D.pages || [])
          .filter(p => p && p.id !== page.id && p.pageType !== 'slicer')
          .sort((a, b) => {
            const tsA = a.ts || 0;
            const tsB = b.ts || 0;
            return tsB - tsA; // newest first
          });
        otherPages.forEach(p => {
          const opt = document.createElement('option');
          opt.value = p.id;
          opt.style.background = '#000';
          opt.textContent = `${p.pageType === 'miro' ? '🖼️' : '🗂️'} ${p.name}`;
          selectEl.appendChild(opt);
        });
      };
      selectEl.addEventListener('focus', populateOptions);
      selectEl.addEventListener('mousedown', populateOptions);

      selectEl.onchange = () => {
        const nextPid = selectEl.value;
        if (!page.cellPages) page.cellPages = {};
        if (nextPid) {
          page.cellPages[cell.key] = nextPid;
          if (page.cellStates) delete page.cellStates[cell.key];
        } else {
          delete page.cellPages[cell.key];
        }
        sv();
        buildCols();
      };
      contentEl.appendChild(selectEl);

      const buttonsEl = document.createElement('div');
      buttonsEl.className = 'slicer-empty-cell-buttons';
      buttonsEl.style.cssText = 'display:flex;gap:8px;width:100%;';

      const createCanvasBtn = document.createElement('button');
      createCanvasBtn.innerHTML = '➕ Canvas';
      createCanvasBtn.title = 'Create a new blank Miro infinite canvas';
      createCanvasBtn.onclick = () => {
        createBlankPageForSlicerCell(page, cell.key, 'miro');
      };
      buttonsEl.appendChild(createCanvasBtn);

      const createDashBtn = document.createElement('button');
      createDashBtn.innerHTML = '➕ Dashboard';
      createDashBtn.title = 'Create a new blank Widget dashboard';
      createDashBtn.onclick = () => {
        createBlankPageForSlicerCell(page, cell.key, 'bookmarks');
      };
      buttonsEl.appendChild(createDashBtn);

      contentEl.appendChild(buttonsEl);

      if (cell.isMerged) {
        const splitBtn = document.createElement('button');
        splitBtn.style.cssText = 'width:100%;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);color:#ccc;padding:6px;border-radius:6px;font-size:0.75rem;cursor:pointer;margin-top:4px;';
        splitBtn.innerHTML = '🥞 Split Merged Cell';
        splitBtn.onclick = () => {
          page.mergedCells = (page.mergedCells || []).filter(m => 
            !(m.rStart === cell.rStart && m.cStart === cell.cStart && 
              m.rEnd === cell.rEnd && m.cEnd === cell.cEnd)
          );
          if (page.cellStates) delete page.cellStates[cell.key];
          sv();
          buildCols();
        };
        contentEl.appendChild(splitBtn);
      }

      const settingsBtn = document.createElement('button');
      settingsBtn.style.cssText = 'width:100%;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);color:#ccc;padding:6px;border-radius:6px;font-size:0.75rem;cursor:pointer;';
      settingsBtn.innerHTML = '⚙️ Cell Settings';
      settingsBtn.onclick = () => {
        if (typeof window.showCellSettingsModal === 'function') {
          window.showCellSettingsModal(cell.key);
        }
      };
      contentEl.appendChild(settingsBtn);

      emptyEl.appendChild(contentEl);
      bodyEl.appendChild(emptyEl);
    }
    
    cellEl.appendChild(bodyEl);
    gridEl.appendChild(cellEl);
  });

  // Render draggable resizable splitters
  gridEl.style.position = 'relative';

  // 1. Vertical Splitters (Columns)
  let cumulativeCol = 0;
  for (let c = 0; c < colCount - 1; c++) {
    cumulativeCol += page.slicerColSizes[c];
    const splitter = document.createElement('div');
    splitter.className = 'slicer-splitter slicer-splitter-v';
    splitter.style.left = `${cumulativeCol}%`;
    
    splitter.onmousedown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      splitter.classList.add('active-dragging');
      const startX = e.clientX;
      const rect = gridEl.getBoundingClientRect();
      const gridW = rect.width;
      const colSizeA = page.slicerColSizes[c];
      const colSizeB = page.slicerColSizes[c + 1];
      const sum = colSizeA + colSizeB;

      const onMouseMove = (ev) => {
        const dx = ev.clientX - startX;
        const dxPct = (dx / gridW) * 100;
        let newA = colSizeA + dxPct;
        let newB = colSizeB - dxPct;

        if (newA < 5) {
          newA = 5;
          newB = sum - 5;
        } else if (newB < 5) {
          newB = 5;
          newA = sum - 5;
        }

        page.slicerColSizes[c] = newA;
        page.slicerColSizes[c + 1] = newB;
        
        gridEl.style.gridTemplateColumns = page.slicerColSizes.map(s => `${s}fr`).join(' ');
        
        // Update all vertical splitters' positions in real-time
        let tempCum = 0;
        const allVSplitters = gridEl.querySelectorAll('.slicer-splitter-v');
        allVSplitters.forEach((splitEl, idx) => {
          tempCum += page.slicerColSizes[idx];
          splitEl.style.left = `${tempCum}%`;
        });
      };

      const onMouseUp = () => {
        splitter.classList.remove('active-dragging');
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        sv();
        buildCols();
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };
    gridEl.appendChild(splitter);
  }

  // 2. Horizontal Splitters (Rows)
  let cumulativeRow = 0;
  for (let r = 0; r < rowCount - 1; r++) {
    cumulativeRow += page.slicerRowSizes[r];
    const splitter = document.createElement('div');
    splitter.className = 'slicer-splitter slicer-splitter-h';
    splitter.style.top = `${cumulativeRow}%`;
    
    splitter.onmousedown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      splitter.classList.add('active-dragging');
      const startY = e.clientY;
      const rect = gridEl.getBoundingClientRect();
      const gridH = rect.height;
      const rowSizeA = page.slicerRowSizes[r];
      const rowSizeB = page.slicerRowSizes[r + 1];
      const sum = rowSizeA + rowSizeB;

      const onMouseMove = (ev) => {
        const dy = ev.clientY - startY;
        const dyPct = (dy / gridH) * 100;
        let newA = rowSizeA + dyPct;
        let newB = rowSizeB - dyPct;

        if (newA < 5) {
          newA = 5;
          newB = sum - 5;
        } else if (newB < 5) {
          newB = 5;
          newA = sum - 5;
        }

        page.slicerRowSizes[r] = newA;
        page.slicerRowSizes[r + 1] = newB;
        
        gridEl.style.gridTemplateRows = page.slicerRowSizes.map(s => `${s}fr`).join(' ');
        
        // Update all horizontal splitters' positions in real-time
        let tempCum = 0;
        const allHSplitters = gridEl.querySelectorAll('.slicer-splitter-h');
        allHSplitters.forEach((splitEl, idx) => {
          tempCum += page.slicerRowSizes[idx];
          splitEl.style.top = `${tempCum}%`;
        });
      };

      const onMouseUp = () => {
        splitter.classList.remove('active-dragging');
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        sv();
        buildCols();
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };
    gridEl.appendChild(splitter);
  }
  
  containerEl.appendChild(gridEl);
  wrap.appendChild(containerEl);
}

function showPageTabContextMenu(e, pg, nm, cd) {
  e.preventDefault();
  e.stopPropagation();

  // Inject styles if they don't exist
  if (!document.getElementById('custom-ctx-menu-styles')) {
    const style = document.createElement('style');
    style.id = 'custom-ctx-menu-styles';
    style.textContent = `
      .custom-ctx-menu {
        position: fixed;
        background: rgba(28, 32, 45, 0.98);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(108, 143, 255, 0.25);
        border-radius: 12px;
        padding: 6px 0;
        min-width: 180px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
        z-index: 999999;
        display: flex;
        flex-direction: column;
        font-family: 'DM Sans', sans-serif;
      }
      .custom-ctx-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 16px;
        color: #e4e4e4;
        font-size: 0.85rem;
        cursor: pointer;
        transition: all 0.2s ease;
        user-select: none;
        text-align: right;
        direction: rtl;
      }
      .custom-ctx-item:hover {
        background: rgba(108, 143, 255, 0.15);
        color: #fff;
      }
      .custom-ctx-item.danger:hover {
        background: rgba(255, 94, 94, 0.2);
        color: #ff5e5e;
      }
      .custom-ctx-sep {
        height: 1px;
        background: rgba(255, 255, 255, 0.08);
        margin: 4px 0;
      }
    `;
    document.head.appendChild(style);
  }

  // Close any existing menus first
  const existing = document.querySelector('.custom-ctx-menu');
  if (existing) existing.remove();

  const menu = document.createElement('div');
  menu.className = 'custom-ctx-menu';

  // Add Link back to parent slicer page(s) if this page is sharded inside them
  const parentSlicers = D.pages.filter(p => p && p.pageType === 'slicer' && p.cellPages && Object.values(p.cellPages).includes(pg.id));
  if (parentSlicers.length > 0) {
    parentSlicers.forEach(slicer => {
      const slicerItem = document.createElement('div');
      slicerItem.className = 'custom-ctx-item';
      slicerItem.style.color = '#38ef7d';
      slicerItem.innerHTML = `<span>📐</span> <span>العودة لـ "${slicer.name}"</span>`;
      slicerItem.onclick = () => {
        menu.remove();
        switchActivePage(slicer.id);
        setTimeout(() => {
          const cellKey = Object.entries(slicer.cellPages || {}).find(([key, val]) => val === pg.id)?.[0];
          if (cellKey) {
            const cellEl = document.querySelector(`.slicer-cell[data-cell-key="${cellKey}"]`);
            const bodyEl = cellEl ? cellEl.querySelector('.slicer-cell-body') : null;
            const cellW = bodyEl ? bodyEl.clientWidth || 300 : 300;
            const cellH = bodyEl ? bodyEl.clientHeight || 200 : 200;
            if (typeof autofitSlicerCell === 'function') {
              autofitSlicerCell(slicer, cellKey, pg, cellW, cellH);
              sv();
              buildCols();
            }
          }
        }, 100);
      };
      menu.appendChild(slicerItem);
    });
    const sep = document.createElement('div');
    sep.className = 'custom-ctx-sep';
    menu.appendChild(sep);
  }

  // 1. Rename Page
  const renameItem = document.createElement('div');
  renameItem.className = 'custom-ctx-item';
  renameItem.innerHTML = `<span>✏️</span> <span>إعادة تسمية الصفحة</span>`;
  renameItem.onclick = () => {
    menu.remove();
    nm.contentEditable = 'true';
    nm.focus();
    const range = document.createRange();
    range.selectNodeContents(nm);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  };
  menu.appendChild(renameItem);

  // 2. Change Color
  const colorItem = document.createElement('div');
  colorItem.className = 'custom-ctx-item';
  colorItem.innerHTML = `<span>🎨</span> <span>تغيير لون التبويب</span>`;
  colorItem.onclick = (ev) => {
    menu.remove();
    if (typeof openTcPop === 'function') {
      openTcPop(e, pg.id);
    }
  };
  menu.appendChild(colorItem);

  // Separator
  const sep1 = document.createElement('div');
  sep1.className = 'custom-ctx-sep';
  menu.appendChild(sep1);

  // 3. Change Page Type
  const types = [
    { type: 'miro', name: 'Miro Infinite Canvas', icon: '🖼️' },
    { type: 'bookmarks', name: 'Widgets Dashboard', icon: '🗂️' },
    { type: 'slicer', name: 'Slicer Grid', icon: '📐' }
  ];

  types.forEach(t => {
    const typeItem = document.createElement('div');
    typeItem.className = 'custom-ctx-item';
    if (pg.pageType === t.type) {
      typeItem.style.fontWeight = 'bold';
      typeItem.style.color = 'var(--ac, #6c8fff)';
    }
    typeItem.innerHTML = `<span>${t.icon}</span> <span>${t.name}</span>`;
    typeItem.onclick = () => {
      menu.remove();
      if (pg.pageType !== t.type) {
        pg.pageType = t.type;
        if (t.type === 'slicer') {
          if (!pg.gridRows) pg.gridRows = 2;
          if (!pg.gridCols) pg.gridCols = 2;
          if (!pg.cellPages) pg.cellPages = {};
          if (!pg.mergedCells) pg.mergedCells = [];
        }
        sv();
        switchActivePage(pg.id);
      }
    };
    menu.appendChild(typeItem);
  });

  // 3b. StartMe Column Settings (1-7)
  const colsItem = document.createElement('div');
  colsItem.className = 'custom-ctx-item';
  colsItem.style.flexDirection = 'column';
  colsItem.style.alignItems = 'stretch';
  colsItem.style.gap = '6px';
  colsItem.style.cursor = 'default';
  colsItem.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
      <span style="display: flex; align-items: center; gap: 8px;">
        <span>📊</span> <span>أعمدة الصفحة (StartMe):</span>
      </span>
      <span style="font-weight: 700; color: #34d399; font-size: 0.82rem;">${pg.cols || 3}</span>
    </div>
    <div style="display: flex; gap: 3px; width: 100%; justify-content: center; margin-top: 2px;">
      ${[1, 2, 3, 4, 5, 6, 7].map(n => `
        <button type="button" class="startme-col-btn ${ (pg.cols || 3) === n ? 'active' : '' }" data-ctx-col="${n}" style="flex: 1; height: 24px; font-size: 0.72rem;">${n}</button>
      `).join('')}
    </div>
  `;
  colsItem.querySelectorAll('[data-ctx-col]').forEach(btn => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      const n = parseInt(btn.getAttribute('data-ctx-col'), 10);
      menu.remove();
      setPageColumns(pg, n);
    };
  });
  menu.appendChild(colsItem);

  // Separator
  const sep2 = document.createElement('div');
  sep2.className = 'custom-ctx-sep';
  menu.appendChild(sep2);

  // 4. Export Page (Selective Export)
  const exportItem = document.createElement('div');
  exportItem.className = 'custom-ctx-item';
  exportItem.innerHTML = `<span>📦</span> <span>تصدير الصفحة</span>`;
  exportItem.onclick = () => {
    menu.remove();
    if (typeof openSelIO === 'function') {
      const grp = D.groups.find(g => g.id === pg.groupId);
      const env = grp ? D.environments.find(ev => ev.id === grp.envId) : null;
      openSelIO('export', {
        settings: D.settings,
        environments: env ? [env] : [],
        groups: grp ? [grp] : [],
        pages: [pg]
      });
    }
  };
  menu.appendChild(exportItem);

  // Separator
  const sep3 = document.createElement('div');
  sep3.className = 'custom-ctx-sep';
  menu.appendChild(sep3);

  // 5. Delete Page
  const deleteItem = document.createElement('div');
  deleteItem.className = 'custom-ctx-item danger';
  deleteItem.innerHTML = `<span>🗑️</span> <span>حذف الصفحة</span>`;
  deleteItem.onclick = () => {
    menu.remove();
    if (typeof delPage === 'function') {
      delPage(pg.id);
    }
  };
  menu.appendChild(deleteItem);

  // Positioning
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  let x = e.clientX;
  let y = e.clientY;
  
  if (x + rect.width > window.innerWidth) {
    x = window.innerWidth - rect.width - 10;
  }
  if (y + rect.height > window.innerHeight) {
    y = window.innerHeight - rect.height - 10;
  }
  
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;

  // Dismiss on clicking outside
  const dismiss = (ev) => {
    if (!menu.contains(ev.target)) {
      menu.remove();
      document.removeEventListener('mousedown', dismiss);
    }
  };
  setTimeout(() => {
    document.addEventListener('mousedown', dismiss);
  }, 10);
}

function showGroupTabContextMenu(e, g, nm) {
  e.preventDefault();
  e.stopPropagation();

  // Inject styles if they don't exist
  if (!document.getElementById('custom-ctx-menu-styles')) {
    const style = document.createElement('style');
    style.id = 'custom-ctx-menu-styles';
    style.textContent = `
      .custom-ctx-menu {
        position: fixed;
        background: rgba(28, 32, 45, 0.98);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(108, 143, 255, 0.25);
        border-radius: 12px;
        padding: 6px 0;
        min-width: 180px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
        z-index: 999999;
        display: flex;
        flex-direction: column;
        font-family: 'DM Sans', sans-serif;
      }
      .custom-ctx-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 16px;
        color: #e4e4e4;
        font-size: 0.85rem;
        cursor: pointer;
        transition: all 0.2s ease;
        user-select: none;
        text-align: right;
        direction: rtl;
      }
      .custom-ctx-item:hover {
        background: rgba(108, 143, 255, 0.15);
        color: #fff;
      }
      .custom-ctx-item.danger:hover {
        background: rgba(255, 94, 94, 0.2);
        color: #ff5e5e;
      }
      .custom-ctx-sep {
        height: 1px;
        background: rgba(255, 255, 255, 0.08);
        margin: 4px 0;
      }
    `;
    document.head.appendChild(style);
  }

  // Close any existing menus first
  const existing = document.querySelector('.custom-ctx-menu');
  if (existing) existing.remove();

  const menu = document.createElement('div');
  menu.className = 'custom-ctx-menu';

  // 1. Merge Pages (إدمج كل الصفحات)
  const mergeItem = document.createElement('div');
  mergeItem.className = 'custom-ctx-item';
  mergeItem.innerHTML = `<span>📐</span> <span>إدمج كل الصفحات</span>`;
  mergeItem.onclick = () => {
    menu.remove();
    // Filter pages in this group that are not slicer pages
    const grpPages = (D.pages || []).filter(p => p && p.groupId === g.id && p.pageType !== 'slicer');
    if (grpPages.length === 0) {
      if (typeof showToast === 'function') {
        showToast('❌ لا توجد صفحات لدمجها في هذه المجموعة!');
      }
      return;
    }

    // Calculate grid rows and cols based on pages count
    const count = grpPages.length;
    let rows = 2;
    let cols = 2;
    if (count <= 2) {
      rows = 1;
      cols = count;
    } else if (count <= 4) {
      rows = 2;
      cols = 2;
    } else if (count <= 6) {
      rows = 2;
      cols = 3;
    } else if (count <= 8) {
      rows = 2;
      cols = 4;
    } else if (count <= 9) {
      rows = 3;
      cols = 3;
    } else if (count <= 12) {
      rows = 3;
      cols = 4;
    } else {
      cols = Math.ceil(Math.sqrt(count));
      rows = Math.ceil(count / cols);
    }

    const newPageId = 'p_' + uid();
    const newPage = {
      id: newPageId,
      groupId: g.id,
      name: `${g.name} - Merge`,
      pageType: 'slicer',
      zoom: 100,
      panX: 0,
      panY: 0,
      bg: '',
      bgType: 'none',
      gridRows: rows,
      gridCols: cols,
      slicerColSizes: Array(cols).fill(100 / cols),
      slicerRowSizes: Array(rows).fill(100 / rows),
      cellPages: {},
      cellStates: {},
      mergedCells: [],
      widgets: [],
      miroCards: [],
      ts: Date.now()
    };

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (idx < grpPages.length) {
          const subPage = grpPages[idx];
          const cellKey = `${r}_${c}`;
          newPage.cellPages[cellKey] = subPage.id;
          newPage.cellStates[cellKey] = { zoom: 30, panX: 0, panY: 0 };
          idx++;
        }
      }
    }

    D.pages.push(newPage);
    D.cur = newPageId;
    D.curGroup = g.id;
    sv(true, true); // Save immediately
    switchActivePage(newPageId);
    if (typeof showToast === 'function') {
      showToast('✅ تم دمج كل الصفحات بنجاح!');
    }
  };
  menu.appendChild(mergeItem);

  // 2. Export Group (تصدير المجموعة)
  const exportItem = document.createElement('div');
  exportItem.className = 'custom-ctx-item';
  exportItem.innerHTML = `<span>📦</span> <span>تصدير المجموعة</span>`;
  exportItem.onclick = () => {
    menu.remove();
    if (typeof openSelIO === 'function') {
      const env = D.environments.find(ev => ev.id === g.envId);
      const grpPages = D.pages.filter(p => p.groupId === g.id);
      openSelIO('export', {
        settings: D.settings,
        environments: env ? [env] : [],
        groups: [g],
        pages: grpPages
      });
    }
  };
  menu.appendChild(exportItem);

  // Positioning
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  let x = e.clientX;
  let y = e.clientY;
  
  if (x + rect.width > window.innerWidth) {
    x = window.innerWidth - rect.width - 10;
  }
  if (y + rect.height > window.innerHeight) {
    y = window.innerHeight - rect.height - 10;
  }
  
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;

  // Dismiss on clicking outside
  const dismiss = (ev) => {
    if (!menu.contains(ev.target)) {
      menu.remove();
      document.removeEventListener('mousedown', dismiss);
    }
  };
  setTimeout(() => {
    document.addEventListener('mousedown', dismiss);
  }, 10);
}

window.showPageTabContextMenu = showPageTabContextMenu;
window.showGroupTabContextMenu = showGroupTabContextMenu;
window.buildSlicerPage = buildSlicerPage;
window.setupSlicerSubPageListeners = setupSlicerSubPageListeners;
window.autofitSlicerCell = autofitSlicerCell;
window.getSlicerActiveCells = getSlicerActiveCells;
window.applyCellBackground = applyCellBackground;
window.updateSlicerCellGrid = updateSlicerCellGrid;
window.getGridColorForPage = getGridColorForPage;
window.renderStartMeColsToolbar = renderStartMeColsToolbar;
window.setPageColumns = setPageColumns;
window.balancePageWidgetsAcrossCols = balancePageWidgetsAcrossCols;
window.reorderStartMeWidget = reorderStartMeWidget;
window.getActiveViewItem = getActiveViewItem;
window.saveCurrentEnvironmentToDrive = saveCurrentEnvironmentToDrive;
window.openSelIO = openSelIO;
window.closeSelIO = closeSelIO;
window.selIOSelectAll = selIOSelectAll;
window.doSelectiveExport = doSelectiveExport;
window.handleSelIOImport = handleSelIOImport;
window.doImportFromDrive = doImportFromDrive;
if (window.SM && window.SM.ui) {
  window.SM.ui.openSelIO = openSelIO;
  window.SM.ui.closeSelIO = closeSelIO;
  window.SM.ui.selIOSelectAll = selIOSelectAll;
  window.SM.ui.doSelectiveExport = doSelectiveExport;
  window.SM.ui.handleSelIOImport = handleSelIOImport;
  window.SM.ui.doImportFromDrive = doImportFromDrive;
}
window.getWidgetDropTargetInCol = getWidgetDropTargetInCol;
window.insertNewWidgetAt = insertNewWidgetAt;

// Window aliases for backward compatibility
SM.renderAll = typeof renderAll !== 'undefined' ? renderAll : window.renderAll;
SM.buildCols = typeof buildCols !== 'undefined' ? buildCols : window.buildCols;
SM.saveAllBackups = typeof saveAllBackups !== 'undefined' ? saveAllBackups : window.saveAllBackups;
SM.openSnapshotModal = typeof openSnapshotModal !== 'undefined' ? openSnapshotModal : window.openSnapshotModal;
SM.renderStartMeColsToolbar = renderStartMeColsToolbar;
SM.setPageColumns = setPageColumns;
SM.balancePageWidgetsAcrossCols = balancePageWidgetsAcrossCols;
SM.reorderStartMeWidget = reorderStartMeWidget;
SM.getWidgetDropTargetInCol = getWidgetDropTargetInCol;
SM.insertNewWidgetAt = insertNewWidgetAt;
SM.saveCurrentEnvironmentToDrive = saveCurrentEnvironmentToDrive;
SM.openShortcutsModal = typeof openShortcutsModal !== 'undefined' ? openShortcutsModal : window.openShortcutsModal;
SM.closeShortcutsModal = typeof closeShortcutsModal !== 'undefined' ? closeShortcutsModal : window.closeShortcutsModal;

window.renderAll = SM.renderAll;
window.buildCols = SM.buildCols;
window.saveAllBackups = SM.saveAllBackups;
window.openSnapshotModal = SM.openSnapshotModal;
window.openShortcutsModal = function() {
  const modal = document.getElementById('shortcuts-modal');
  if (modal) {
    const inp = document.getElementById('shortcuts-search-inp');
    if (inp) {
      inp.value = '';
      if (typeof filterShortcutsList === 'function') filterShortcutsList('');
    }
    modal.style.display = 'flex';
  }
};
window.closeShortcutsModal = function() {
  const modal = document.getElementById('shortcuts-modal');
  if (modal) modal.style.display = 'none';
};
SM.openShortcutsModal = window.openShortcutsModal;
SM.closeShortcutsModal = window.closeShortcutsModal;
