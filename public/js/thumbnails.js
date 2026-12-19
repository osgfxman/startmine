/**
 * @module Thumbnails
 * @description Handles fetching, caching, and generating thumbnail previews for URLs
 * @namespace SM.ui
 * @depends namespace.js, utils.js, offline.js
 * @provides window.buildMiroPlaceholder, window.loadThumbCached, window.queueCardFetch, window.updateCardThumb, window.getOrCreateQurangfxMiroPageFolder, window.uploadImageToGoogleDrive, window.fetchDriveImageBlob, window.loadMiroCardImage, window.queueSilentDriveBackup, window.createLightPreview, window.sanitizeDrivePageId
 * @safety Do not overload external thumbnail services (use caching headers)
 */
/* ─── Fast Thumbnail Cache Engine ─── */

// ─── Thumbnail IndexedDB Cache (separate DB to avoid version conflicts) ───
let _thumbIdb = null;
const THUMB_IDB_NAME = 'startmine_thumbs';
const THUMB_IDB_STORE = 'thumbs';

function openThumbIDB() {
  return new Promise((resolve, reject) => {
    if (_thumbIdb) return resolve(_thumbIdb);
    const req = indexedDB.open(THUMB_IDB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(THUMB_IDB_STORE); };
    req.onsuccess = () => { _thumbIdb = req.result; resolve(_thumbIdb); };
    req.onerror = () => reject(req.error);
  });
}

function thumbKey(url) {
  // Simple hash to create a short key from URL
  let h = 0;
  for (let i = 0; i < url.length; i++) {
    h = ((h << 5) - h + url.charCodeAt(i)) | 0;
  }
  return 'th_' + (h >>> 0).toString(36);
}

async function getCachedThumb(url) {
  try {
    const db = await openThumbIDB();
    return new Promise((resolve) => {
      const tx = db.transaction(THUMB_IDB_STORE, 'readonly');
      const req = tx.objectStore(THUMB_IDB_STORE).get(thumbKey(url));
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (e) { return null; }
}

async function cacheThumbBlob(url, blob) {
  try {
    const db = await openThumbIDB();
    return new Promise((resolve) => {
      const tx = db.transaction(THUMB_IDB_STORE, 'readwrite');
      tx.objectStore(THUMB_IDB_STORE).put({ blob, url, ts: Date.now() }, thumbKey(url));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (e) { return false; }
}

// Download an image URL as a blob and cache it
async function fetchAndCacheThumb(url) {
  try {
    const resp = await fetch(url, { cache: 'force-cache', referrerPolicy: 'no-referrer' });
    if (!resp.ok) return null;
    const ct = resp.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    const blob = await resp.blob();
    if (blob.size < 500) return null;
    if (!(await isValidImageBlob(blob, url))) return null;
    await cacheThumbBlob(url, blob);
    return URL.createObjectURL(blob);
  } catch (e) { return null; }
}

// Load a thumbnail: try IDB cache first, then network
async function loadThumbCached(url) {
  // 1. IDB cache
  const cached = await getCachedThumb(url);
  if (cached && cached.blob) {
    if (await isValidImageBlob(cached.blob, url)) {
      return URL.createObjectURL(cached.blob);
    } else {
      await deleteImageVaultKey(thumbKey(url));
    }
  }
  // 2. Network → cache
  return await fetchAndCacheThumb(url);
}

// ─── ImgBB Placeholder Detection & Local/Cloud Image Vault ───
function isImgBBErrorPlaceholder(wOrImg, h) {
  let width = wOrImg;
  let height = h;
  if (wOrImg && typeof wOrImg === 'object') {
    width = wOrImg.naturalWidth || wOrImg.width || 0;
    height = wOrImg.naturalHeight || wOrImg.height || 0;
  }
  // ImgBB "service unavailable" banner is 172x96 (or 180x100 maintenance banner)
  return (width === 172 && height === 96) || (width === 180 && height === 100);
}

async function isValidImageBlob(blob, sourceUrl = '') {
  if (!blob || !(blob instanceof Blob) || blob.size < 100) return false;
  // ImgBB's 172x96 error PNG is ~1.5KB - 2.8KB. Verify dimensions if suspiciously small:
  if (blob.size < 4500) {
    return new Promise((resolve) => {
      let settled = false;
      const objUrl = URL.createObjectURL(blob);
      const done = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { URL.revokeObjectURL(objUrl); } catch (e) {}
        resolve(val);
      };
      const timer = setTimeout(() => done(true), 4000);
      const testImg = new Image();
      testImg.onload = () => {
        if (isImgBBErrorPlaceholder(testImg.naturalWidth, testImg.naturalHeight)) {
          done(false);
        } else {
          done(testImg.naturalWidth > 0 && testImg.naturalHeight > 0);
        }
      };
      testImg.onerror = () => done(false);
      testImg.src = objUrl;
    });
  }
  return true;
}

function dataUrlToBlob(dataUrl) {
  try {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new Blob([u8arr], { type: mime });
  } catch (e) {
    return null;
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve) => {
    if (!blob) return resolve(null);
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result || null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

function createMicroPreview(base64OrUrl, maxDim = 80, quality = 0.45) {
  return new Promise((resolve) => {
    if (!base64OrUrl) return resolve(null);
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => done(null), 4000);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        if (isImgBBErrorPlaceholder(img)) return done(null);
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) return done(null);
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.max(1, Math.round(h * maxDim / w)); w = maxDim; }
          else { w = Math.max(1, Math.round(w * maxDim / h)); h = maxDim; }
        }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        done(c.toDataURL('image/jpeg', quality));
      } catch (e) { done(null); }
    };
    img.onerror = () => done(null);
    img.src = base64OrUrl;
  });
}

function createLightPreview(base64OrUrl, maxDim = 420, quality = 0.68) {
  return createMicroPreview(base64OrUrl, maxDim, quality);
}

async function deleteImageVaultKey(key) {
  if (!key) return false;
  try {
    const db = await openThumbIDB();
    return new Promise((resolve) => {
      const tx = db.transaction(THUMB_IDB_STORE, 'readwrite');
      tx.objectStore(THUMB_IDB_STORE).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (e) { return false; }
}

function _normalizeVaultKey(k) {
  if (!k || typeof k !== 'string') return null;
  if (k.startsWith('img_cid_') || k.startsWith('img_drv_') || k.startsWith('th_')) return k;
  if (k.startsWith('http://') || k.startsWith('https://')) return thumbKey(k);
  return k;
}

async function saveImageVaultBlob(keys, blobOrDataUrl) {
  try {
    const blob = typeof blobOrDataUrl === 'string' ? dataUrlToBlob(blobOrDataUrl) : blobOrDataUrl;
    if (!blob || !(await isValidImageBlob(blob))) return false;
    const keyList = (Array.isArray(keys) ? keys : [keys]).map(_normalizeVaultKey).filter(Boolean);
    if (!keyList.length) return false;
    const db = await openThumbIDB();
    return new Promise((resolve) => {
      const tx = db.transaction(THUMB_IDB_STORE, 'readwrite');
      const store = tx.objectStore(THUMB_IDB_STORE);
      const ts = Date.now();
      for (const k of keyList) {
        store.put({ blob, url: k, ts }, k);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (e) { return false; }
}

async function getImageVaultBlob(keys) {
  try {
    const keyList = (Array.isArray(keys) ? keys : [keys]).map(_normalizeVaultKey).filter(Boolean);
    if (!keyList.length) return null;
    const db = await openThumbIDB();
    for (const k of keyList) {
      const entry = await new Promise((resolve) => {
        const tx = db.transaction(THUMB_IDB_STORE, 'readonly');
        const req = tx.objectStore(THUMB_IDB_STORE).get(k);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (entry && entry.blob) {
        if (await isValidImageBlob(entry.blob, k)) {
          return entry.blob;
        } else {
          await deleteImageVaultKey(k);
        }
      }
    }
    return null;
  } catch (e) { return null; }
}

// ─── Google Drive Image Cloud Storage (Isolated Qurangfx-Backyard Sync) ───
// Strict isolation: NEVER touch StartMe-Miro (workspace JSON), osman_cal, WBS_Task_Images, or Visual Reminder.
const QGFX_DRIVE_ROOT_FOLDER = 'Qurangfx-Backyard';
const QGFX_DRIVE_MIRO_SUBFOLDER = 'miro';
const _qgfxFolderPromises = new Map();

function sanitizeDrivePageId(pageId) {
  const clean = String(pageId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return clean || 'p0';
}

function _sanitizeDriveCardId(cardId) {
  const clean = String(cardId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return clean || 'card';
}

function _clearQurangfxFolderCache(cleanPageId) {
  try {
    if (cleanPageId) localStorage.removeItem(`sm_qgfx_miro_page_${cleanPageId}`);
    localStorage.removeItem('sm_qgfx_miro_folder_id');
    localStorage.removeItem('sm_qgfx_backyard_folder_id');
  } catch (e) { /* ignore */ }
}

async function _findOrCreateQurangfxChildFolder(token, folderName, parentId, cacheKey) {
  if (!token || !folderName) return null;
  const cachedId = cacheKey ? localStorage.getItem(cacheKey) : null;
  if (cachedId) return cachedId;

  const inflightKey = `${parentId || 'root'}:${folderName}`;
  if (_qgfxFolderPromises.has(inflightKey)) {
    return _qgfxFolderPromises.get(inflightKey);
  }

  const work = (async () => {
    try {
      const safeName = folderName.replace(/'/g, "\\'");
      const parentExpr = parentId ? `'${parentId}' in parents` : `'root' in parents`;
      const q = encodeURIComponent(`name='${safeName}' and mimeType='application/vnd.google-apps.folder' and trashed=false and ${parentExpr}`);
      const res = await _fetchWithTimeout(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=10`, {
        headers: { 'Authorization': 'Bearer ' + token }
      }, 10000);
      if (res.ok) {
        const data = await res.json();
        if (data.files && data.files.length > 0) {
          const foundId = data.files[0].id;
          if (cacheKey) localStorage.setItem(cacheKey, foundId);
          return foundId;
        }
      }

      const meta = {
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: parentId ? [parentId] : ['root']
      };
      const createRes = await _fetchWithTimeout('https://www.googleapis.com/drive/v3/files?fields=id,name', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(meta)
      }, 10000);
      if (createRes.ok) {
        const created = await createRes.json();
        if (created && created.id) {
          if (cacheKey) localStorage.setItem(cacheKey, created.id);
          return created.id;
        }
      }
      return null;
    } catch (e) {
      console.warn(`[QGFX-Drive] Folder lookup/create failed for "${folderName}":`, e);
      return null;
    } finally {
      _qgfxFolderPromises.delete(inflightKey);
    }
  })();

  _qgfxFolderPromises.set(inflightKey, work);
  return work;
}

async function getOrCreateQurangfxMiroPageFolder(token, pageId) {
  if (!token) return null;
  const cleanPageId = sanitizeDrivePageId(pageId);
  const pageCacheKey = `sm_qgfx_miro_page_${cleanPageId}`;
  const cachedPageFolder = localStorage.getItem(pageCacheKey);
  if (cachedPageFolder) return cachedPageFolder;

  const rootFolderId = await _findOrCreateQurangfxChildFolder(
    token,
    QGFX_DRIVE_ROOT_FOLDER,
    null,
    'sm_qgfx_backyard_folder_id'
  );
  if (!rootFolderId) return null;

  const miroFolderId = await _findOrCreateQurangfxChildFolder(
    token,
    QGFX_DRIVE_MIRO_SUBFOLDER,
    rootFolderId,
    'sm_qgfx_miro_folder_id'
  );
  if (!miroFolderId) return null;

  const pageFolderId = await _findOrCreateQurangfxChildFolder(
    token,
    cleanPageId,
    miroFolderId,
    pageCacheKey
  );
  return pageFolderId;
}

async function getOrCreateDriveImagesFolder(token, pageId) {
  return getOrCreateQurangfxMiroPageFolder(token, pageId);
}

async function uploadImageToGoogleDrive(base64OrBlob, label = '', opts = {}) {
  try {
    let token = await getGoogleDriveActiveToken(Boolean(opts.interactive));
    if (!token) return null;

    const blob = typeof base64OrBlob === 'string' ? dataUrlToBlob(base64OrBlob) : base64OrBlob;
    if (!blob || !(await isValidImageBlob(blob))) return null;

    const activePageId = opts.pageId || (typeof D !== 'undefined' && D && D.cur) || 'p0';
    const cleanPageId = sanitizeDrivePageId(activePageId);
    const cleanCardId = _sanitizeDriveCardId(opts.cardId || label);

    let folderId = await getOrCreateQurangfxMiroPageFolder(token, cleanPageId);
    if (!folderId) return null;

    let ext = 'jpg';
    if (blob.type && blob.type.includes('png')) ext = 'png';
    else if (blob.type && blob.type.includes('webp')) ext = 'webp';

    const fileName = `miro_${cleanPageId}_${cleanCardId}_${Date.now()}.${ext}`;
    const driveFolder = QGFX_DRIVE_ROOT_FOLDER;
    const drivePath = `${QGFX_DRIVE_ROOT_FOLDER}/${QGFX_DRIVE_MIRO_SUBFOLDER}/${cleanPageId}`;

    const buildForm = (fId) => {
      const metadata = { name: fileName, mimeType: blob.type || 'image/jpeg', parents: [fId] };
      const f = new FormData();
      f.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      f.append('file', blob);
      return f;
    };

    let res = await _fetchWithTimeout('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,thumbnailLink,webContentLink', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: buildForm(folderId)
    }, 18000);

    // If token expired (401) and interactive is allowed, refresh token once
    if (res.status === 401 && opts.interactive && typeof window.ensureGoogleTokenFresh === 'function') {
      const freshToken = await window.ensureGoogleTokenFresh();
      if (freshToken) {
        token = freshToken;
        res = await _fetchWithTimeout('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,thumbnailLink,webContentLink', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + token },
          body: buildForm(folderId)
        }, 18000);
      }
    }

    // If cached folderId was deleted/moved on Drive, clear isolated cache and retry once
    if (res.status === 404 && folderId) {
      _clearQurangfxFolderCache(cleanPageId);
      folderId = await getOrCreateQurangfxMiroPageFolder(token, cleanPageId);
      if (!folderId) return null;
      res = await _fetchWithTimeout('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,thumbnailLink,webContentLink', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token },
        body: buildForm(folderId)
      }, 18000);
    }

    if (!res.ok) {
      console.warn('[QGFX-Drive] Upload HTTP error:', res.status);
      return null;
    }

    const fileData = await res.json();
    if (!fileData || !fileData.id) return null;

    const driveFileId = fileData.id;
    const driveUrl = `https://drive.google.com/file/d/${driveFileId}/view`;
    const cdnUrl = `https://lh3.googleusercontent.com/d/${driveFileId}`;
    const resolvedName = fileData.name || fileName;

    // Make readable by link as non-blocking enhancement for CDN fallback
    _fetchWithTimeout(`https://www.googleapis.com/drive/v3/files/${driveFileId}/permissions`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ role: 'reader', type: 'anyone' })
    }, 8000).catch(() => {});

    // Save full blob to local IndexedDB Vault under Drive ID, view URL, CDN URL & card ID
    const vaultKeys = [`img_drv_${driveFileId}`, driveUrl, cdnUrl];
    if (opts.cardId) vaultKeys.push(`img_cid_${opts.cardId}`);
    await saveImageVaultBlob(vaultKeys, blob);

    console.log(`[QGFX-Drive] ✅ Uploaded image to ${drivePath}/${resolvedName} (${driveFileId})`);
    return {
      driveFileId,
      driveFolder,
      drivePath,
      driveUrl,
      cdnUrl,
      fileName: resolvedName,
      file: resolvedName,
      thumbnailLink: fileData.thumbnailLink || `https://drive.google.com/thumbnail?id=${driveFileId}&sz=w2000`,
      webContentLink: fileData.webContentLink || ''
    };
  } catch (e) {
    console.warn('[QGFX-Drive] Upload error:', e);
    return null;
  }
}

async function fetchDriveImageBlob(driveFileId, interactive = false) {
  if (!driveFileId) return null;
  const viewUrl = `https://drive.google.com/file/d/${driveFileId}/view`;
  const cdnUrl = `https://lh3.googleusercontent.com/d/${driveFileId}`;
  // 1. Check local vault first
  const cached = await getImageVaultBlob([`img_drv_${driveFileId}`, viewUrl, cdnUrl]);
  if (cached) return cached;

  // 2. Try authenticated Google Drive v3 API media download
  try {
    let token = await getGoogleDriveActiveToken(interactive);
    if (token) {
      let resp = await _fetchWithTimeout(`https://www.googleapis.com/drive/v3/files/${driveFileId}?alt=media`, {
        headers: { 'Authorization': 'Bearer ' + token }
      }, 15000);
      if (resp.status === 401 && interactive && typeof window.ensureGoogleTokenFresh === 'function') {
        const freshToken = await window.ensureGoogleTokenFresh();
        if (freshToken) {
          token = freshToken;
          resp = await _fetchWithTimeout(`https://www.googleapis.com/drive/v3/files/${driveFileId}?alt=media`, {
            headers: { 'Authorization': 'Bearer ' + token }
          }, 15000);
        }
      }
      if (resp.ok) {
        const blob = await resp.blob();
        if (await isValidImageBlob(blob)) {
          await saveImageVaultBlob([`img_drv_${driveFileId}`, viewUrl, cdnUrl], blob);
          return blob;
        }
      }
    }
  } catch (e) {
    console.warn('[QGFX-Drive] API media fetch failed:', e);
  }
  return null;
}

// ─── One-Time Background Migration / Backup of ImgBB & Local Images to Qurangfx-Backyard ───
const _silentDriveBackupQueue = [];
let _silentDriveBackupRunning = false;
const _silentDriveBackedUpIds = new Set();

function _extractDriveFileIdFromCard(card) {
  if (!card) return null;
  return card.driveFileId
    || card.fileId
    || card.driveId
    || _extractDriveFileIdFromUrl(card.driveUrl)
    || _extractDriveFileIdFromUrl(card.src)
    || _extractDriveFileIdFromUrl(card.imageUrl)
    || _extractDriveFileIdFromUrl(card.url)
    || _extractDriveFileIdFromUrl(card.img)
    || _extractDriveFileIdFromUrl(card.thumb)
    || null;
}

function queueSilentDriveBackup(card, blobOrDataUrl, pageId) {
  if (!card || !card.id || _extractDriveFileIdFromCard(card) || _silentDriveBackedUpIds.has(card.id)) return;
  const hasToken = window._googleAccessToken || localStorage.getItem('sm_google_token') || localStorage.getItem('gdrive_access_token');
  if (!hasToken) return;
  _silentDriveBackedUpIds.add(card.id);
  _silentDriveBackupQueue.push({ card, blobOrDataUrl, pageId: pageId || null });
  if (!_silentDriveBackupRunning) {
    _processSilentDriveBackupQueue();
  }
}

async function _processSilentDriveBackupQueue() {
  if (_silentDriveBackupRunning) return;
  _silentDriveBackupRunning = true;
  while (_silentDriveBackupQueue.length > 0) {
    const item = _silentDriveBackupQueue.shift();
    if (!item || !item.card || _extractDriveFileIdFromCard(item.card)) continue;
    try {
      let pg = null;
      let idx = -1;
      if (typeof window.D !== 'undefined' && Array.isArray(D.pages)) {
        pg = (item.pageId && D.pages.find(p => p && p.id === item.pageId))
          || D.pages.find(p => p && Array.isArray(p.miroCards) && p.miroCards.some(c => c && c.id === item.card.id));
        if (pg && Array.isArray(pg.miroCards)) {
          idx = pg.miroCards.findIndex(c => c && c.id === item.card.id);
        }
      }
      const targetPageId = (pg && pg.id) || item.pageId || (typeof D !== 'undefined' && D && D.cur) || 'p0';
      const res = await uploadImageToGoogleDrive(
        item.blobOrDataUrl,
        item.card.label || item.card.id,
        { cardId: item.card.id, pageId: targetPageId, interactive: false }
      );
      if (res && res.driveFileId) {
        const nowTs = Date.now();
        item.card.driveFileId = res.driveFileId;
        item.card.driveFolder = res.driveFolder;
        item.card.drivePath = res.drivePath;
        item.card.driveUrl = res.driveUrl;
        item.card.fileName = res.fileName;
        item.card.file = res.file;
        item.card.updatedAt = nowTs;
        if (item.card.imageUrl && /ibb\.co|imgbb\.com/i.test(item.card.imageUrl) && !item.card.imgbbUrl) {
          item.card.imgbbUrl = item.card.imageUrl;
        }
        if (item.card.src && /ibb\.co|imgbb\.com/i.test(item.card.src) && !item.card.imgbbUrl) {
          item.card.imgbbUrl = item.card.src;
        }
        // Keep imageUrl pointing cleanly only if missing, or preserve Android schema cleanly
        if (!item.card.src) {
          const preview = await createLightPreview(item.blobOrDataUrl, 420, 0.68).catch(() => null);
          if (preview) item.card.src = preview;
        }

        // Persist ONLY Drive metadata fields to Firebase without stripping Android fields or changing id/x/y/w/h/z
        if (pg && idx !== -1 && typeof USER_ID !== 'undefined' && USER_ID && typeof firebase !== 'undefined') {
          const baseRef = `users/${USER_ID}/startmine_pages/${pg.id}/miroCards/${idx}`;
          const patch = {
            driveFileId: res.driveFileId,
            driveFolder: res.driveFolder,
            drivePath: res.drivePath,
            driveUrl: res.driveUrl,
            fileName: res.fileName,
            file: res.file,
            updatedAt: nowTs
          };
          if (item.card.imgbbUrl) patch.imgbbUrl = item.card.imgbbUrl;
          firebase.database().ref(baseRef).update(patch).catch(() => {});
        }
        if (pg && typeof window.cachePageData === 'function') {
          window.cachePageData(pg.id, pg);
        }
      }
    } catch (e) { /* ignore silent backup error */ }
    await new Promise(r => setTimeout(r, 800));
  }
  _silentDriveBackupRunning = false;
}

// ─── Staggered Image Loader Queue (Prevents ImgBB Burst Rate-Limiting) ───
const _imgbbLoadQueue = [];
let _imgbbActiveLoads = 0;
const IMGBB_MAX_CONCURRENT = 3;
const IMGBB_STAGGER_MS = 180;

function enqueueStaggeredImgLoad(taskFn) {
  return new Promise((resolve) => {
    _imgbbLoadQueue.push({ taskFn, resolve });
    _pumpStaggeredImgQueue();
  });
}

function _pumpStaggeredImgQueue() {
  while (_imgbbActiveLoads < IMGBB_MAX_CONCURRENT && _imgbbLoadQueue.length > 0) {
    const item = _imgbbLoadQueue.shift();
    _imgbbActiveLoads++;
    Promise.resolve()
      .then(() => item.taskFn())
      .then((res) => item.resolve(res))
      .catch(() => item.resolve(false))
      .finally(() => {
        setTimeout(() => {
          _imgbbActiveLoads = Math.max(0, _imgbbActiveLoads - 1);
          _pumpStaggeredImgQueue();
        }, IMGBB_STAGGER_MS);
      });
  }
}

function _extractDriveFileIdFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const m1 = url.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/);
  if (m1) return m1[1];
  const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (m2 && url.includes('drive.google.com')) return m2[1];
  const m3 = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/);
  if (m3) return m3[1];
  return null;
}

// ─── Synchronous In-Memory Image Resolution Cache (Zero Flash on Re-Render) ───
const _memImageSrcCache = new Map();

function _getMemCachedSrc(keys) {
  if (!Array.isArray(keys)) return null;
  for (const k of keys) {
    if (!k) continue;
    const nk = _normalizeVaultKey(k);
    if (nk && _memImageSrcCache.has(nk)) return _memImageSrcCache.get(nk);
    if (_memImageSrcCache.has(k)) return _memImageSrcCache.get(k);
  }
  return null;
}

function _setMemCachedSrc(keys, src) {
  if (!src || !Array.isArray(keys)) return;
  for (const k of keys) {
    if (!k) continue;
    const nk = _normalizeVaultKey(k);
    if (nk) _memImageSrcCache.set(nk, src);
    _memImageSrcCache.set(k, src);
  }
}

async function loadMiroCardImage(card, imgEl, containerEl) {
  if (!card || !imgEl) return;
  imgEl.referrerPolicy = 'no-referrer';

  // Per-element sequence token to prevent stale async callbacks from overwriting/hiding a newer render
  const seq = (imgEl._loadSeq = (imgEl._loadSeq || 0) + 1);
  const isStale = () => imgEl._loadSeq !== seq;

  const rawUrl = card.src || card.url || card.imageUrl || card.img || card.thumb || card.imgbbUrl || '';
  const detectedDriveId = _extractDriveFileIdFromCard(card);
  if (detectedDriveId) {
    card.driveFileId = detectedDriveId;
    if (!card.driveUrl || !/drive\.google\.com\/file\/d\//.test(card.driveUrl)) {
      card.driveUrl = `https://drive.google.com/file/d/${detectedDriveId}/view`;
    }
    if (card.imageUrl && /ibb\.co|imgbb\.com/i.test(card.imageUrl) && !card.imgbbUrl) {
      card.imgbbUrl = card.imageUrl;
    }
  }
  const cdnDriveUrl = card.driveFileId ? `https://lh3.googleusercontent.com/d/${card.driveFileId}` : '';

  const httpCandidates = [card.src, card.url, card.imageUrl, card.img, card.thumb, card.imgbbUrl]
    .filter(u => typeof u === 'string' && /^https?:\/\//i.test(u));

  const vaultKeys = [
    card.id ? `img_cid_${card.id}` : null,
    card.driveFileId ? `img_drv_${card.driveFileId}` : null,
    card.driveUrl || null,
    cdnDriveUrl || null,
    ...httpCandidates
  ].filter(Boolean);

  const previewDataUrl =
    (card.thumbPreview && card.thumbPreview.startsWith('data:image') && card.thumbPreview) ||
    (card.driveFileId && card.src && card.src.startsWith('data:image') && card.src) ||
    (card.driveFileId && card.imageUrl && card.imageUrl.startsWith('data:image') && card.imageUrl) ||
    '';

  const _removeLoadingUi = () => {
    if (!containerEl) return;
    const oldLoad = containerEl.querySelector('.mi-loading-state');
    if (oldLoad) oldLoad.remove();
    const oldBadge = containerEl.querySelector('.mi-loading-badge');
    if (oldBadge) oldBadge.remove();
  };

  // Helper to remove any existing error/loading overlay and mark image as cleanly loaded
  const markLoadedOk = (src) => {
    if (isStale()) return;
    _removeLoadingUi();
    if (containerEl) {
      const oldPh = containerEl.querySelector('.mi-placeholder');
      if (oldPh) oldPh.remove();
    }
    imgEl.style.display = '';
    imgEl.style.filter = '';
    imgEl.dataset.loadedOk = '1';
    if (src && imgEl.src !== src) {
      imgEl.src = src;
    }
  };

  const _showLoadingUi = () => {
    if (!containerEl || isStale()) return;
    _removeLoadingUi();
    if (previewDataUrl) {
      const badge = document.createElement('div');
      badge.className = 'mi-loading-badge';
      badge.style.cssText = 'position:absolute;bottom:6px;left:6px;z-index:3;background:rgba(15,18,30,0.8);color:#c7d2fe;font-size:10px;padding:2px 6px;border-radius:4px;pointer-events:none;direction:rtl;';
      badge.textContent = card.driveFileId ? '⏳ تحميل من Drive...' : '⏳ جاري التحميل...';
      containerEl.appendChild(badge);
    } else {
      const oldPh = containerEl.querySelector('.mi-placeholder');
      if (oldPh) oldPh.remove();
      const loadingBox = document.createElement('div');
      loadingBox.className = 'mi-loading-state';
      loadingBox.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:10px;text-align:center;direction:rtl;background:rgba(20,24,38,0.86);color:#c7d2fe;border:1px dashed rgba(108,143,255,0.35);border-radius:8px;z-index:2;pointer-events:none;';
      loadingBox.innerHTML = `<span style="font-size:1.25rem;">⏳</span><span style="font-size:0.72rem;font-weight:600;">${card.driveFileId ? 'جاري تحميل الصورة من Drive...' : 'جاري تحميل الصورة...'}</span>`;
      containerEl.appendChild(loadingBox);
    }
  };

  const _showFailureUi = (targetOpenUrl, retryFn, isDriveCard) => {
    if (isStale() || !containerEl) return;
    _removeLoadingUi();
    if (previewDataUrl) {
      imgEl.src = previewDataUrl;
      imgEl.style.display = '';
      imgEl.style.filter = '';
      return;
    }
    imgEl.style.display = 'none';
    const oldPh = containerEl.querySelector('.mi-placeholder');
    if (oldPh) oldPh.remove();

    const ph = document.createElement('div');
    ph.className = 'mi-placeholder';
    ph.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:10px;text-align:center;direction:rtl;background:rgba(20,24,38,0.92);color:#e4e4e4;width:100%;height:100%;box-sizing:border-box;border:1px dashed rgba(248,113,113,0.45);border-radius:8px;';

    if (targetOpenUrl && targetOpenUrl.includes('miro.com/api')) {
      ph.innerHTML = '<span style="font-size: 1.8rem;">⚠️</span><span style="font-size: 0.78rem; font-weight: 600;">صورة ميرو الأصلية (انسخ كصورة)</span>';
    } else {
      ph.innerHTML = `
        <span style="font-size:1.4rem;">☁️</span>
        <span style="font-size:0.72rem;font-weight:600;color:#fca5a5;line-height:1.3;">${isDriveCard ? 'تعذر تحميل الصورة من Google Drive' : 'تعذر تحميل الصورة مؤقتاً'}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:2px;">
          <button type="button" class="mi-wake-btn" style="background:#4f6ef7;color:#fff;border:none;border-radius:5px;padding:4px 8px;font-size:0.68rem;cursor:pointer;font-weight:600;">🔄 إعادة المحاولة</button>
          ${targetOpenUrl ? '<button type="button" class="mi-open-btn" style="background:rgba(255,255,255,0.12);color:#ddd;border:1px solid rgba(255,255,255,0.2);border-radius:5px;padding:4px 8px;font-size:0.68rem;cursor:pointer;">🌐 فتح الرابط</button>' : ''}
        </div>
      `;
      const wakeBtn = ph.querySelector('.mi-wake-btn');
      const openBtn = ph.querySelector('.mi-open-btn');
      if (wakeBtn && retryFn) {
        wakeBtn.onclick = async (ev) => {
          ev.stopPropagation();
          wakeBtn.textContent = '⏳ جاري التحميل...';
          wakeBtn.disabled = true;
          const ok = await retryFn();
          if (!ok && !isStale()) {
            wakeBtn.textContent = '🔄 إعادة المحاولة';
            wakeBtn.disabled = false;
          }
        };
      }
      if (openBtn && targetOpenUrl) {
        openBtn.onclick = (ev) => {
          ev.stopPropagation();
          window.open(targetOpenUrl, '_blank', 'noopener,noreferrer');
        };
      }
    }
    containerEl.insertBefore(ph, imgEl);
  };

  // 0. Synchronous 0ms In-Memory Cache (eliminates flash when switching tabs, panning, or rebuilding slices)
  const memSrc = _getMemCachedSrc(vaultKeys);
  if (memSrc) {
    markLoadedOk(memSrc);
    return;
  }

  // Show light JPEG preview synchronously (no blur for >=120px light preview) OR loading indicator so card never looks blank
  if (previewDataUrl && imgEl.dataset.loadedOk !== '1') {
    imgEl.src = previewDataUrl;
    imgEl.style.display = '';
    imgEl.style.filter = card.driveFileId && card.src && card.src.startsWith('data:image') ? '' : 'blur(2px)';
  }
  if (imgEl.dataset.loadedOk !== '1') {
    _showLoadingUi();
  }

  // 1. Instant Local IndexedDB Vault (works 100% offline!)
  const localBlob = await getImageVaultBlob(vaultKeys);
  if (isStale()) return;
  if (localBlob) {
    const objUrl = URL.createObjectURL(localBlob);
    _setMemCachedSrc(vaultKeys, objUrl);
    imgEl.onload = () => { imgEl.style.filter = ''; };
    markLoadedOk(objUrl);
    if (!card.driveFileId) queueSilentDriveBackup(card, localBlob);
    return;
  }

  // 2. If non-Drive base64 data URL directly on card, display & store in vault + queue Drive upload
  if (!card.driveFileId && rawUrl.startsWith('data:image')) {
    _setMemCachedSrc(vaultKeys, rawUrl);
    markLoadedOk(rawUrl);
    const b = dataUrlToBlob(rawUrl);
    if (b) {
      await saveImageVaultBlob(vaultKeys, b);
      queueSilentDriveBackup(card, b);
    }
    return;
  }

  // 3. Google Drive Primary Cloud (Authenticated Drive v3 API -> Direct CDN fallback)
  const loadFromDrive = async (interactiveAuth = false) => {
    if (!card.driveFileId || isStale()) return false;
    // 3A. Authenticated Drive v3 ?alt=media FIRST (cached in memory + IDB as ObjectURL)
    const driveBlob = await fetchDriveImageBlob(card.driveFileId, interactiveAuth);
    if (isStale()) return true;
    if (driveBlob) {
      await saveImageVaultBlob(vaultKeys, driveBlob);
      const objUrl = URL.createObjectURL(driveBlob);
      _setMemCachedSrc(vaultKeys, objUrl);
      imgEl.onload = () => { imgEl.style.filter = ''; };
      markLoadedOk(objUrl);
      return true;
    }

    // 3B. Fallback to direct Google Drive public CDN links without crossOrigin='anonymous'
    const driveUrls = [
      `https://lh3.googleusercontent.com/d/${card.driveFileId}`,
      `https://drive.google.com/thumbnail?id=${card.driveFileId}&sz=w2000`,
      `https://drive.google.com/uc?export=view&id=${card.driveFileId}`
    ];
    for (const dUrl of driveUrls) {
      if (isStale()) return true;
      const loaded = await new Promise((resolve) => {
        const probe = new Image();
        probe.referrerPolicy = 'no-referrer';
        const t = setTimeout(() => resolve(false), 9000);
        probe.onload = () => {
          clearTimeout(t);
          if (probe.naturalWidth > 0 && !isImgBBErrorPlaceholder(probe)) {
            resolve(true);
          } else {
            resolve(false);
          }
        };
        probe.onerror = () => { clearTimeout(t); resolve(false); };
        probe.src = dUrl;
      });
      if (isStale()) return true;
      if (loaded) {
        _setMemCachedSrc(vaultKeys, dUrl);
        markLoadedOk(dUrl);
        return true;
      }
    }
    return false;
  };

  if (card.driveFileId) {
    const driveOk = await loadFromDrive(false);
    if (isStale() || driveOk) return;
  }

  // 4. Legacy / Non-Drive External URL Loader (ImgBB one-time migration source or external https URL)
  const backupCandidate = httpCandidates.find(
    u => !/drive\.google\.com\/file\/d\//i.test(u) && !/googleusercontent\.com\/d\//i.test(u)
  ) || '';
  if (!backupCandidate) {
    _showFailureUi(
      card.driveUrl || (card.driveFileId ? `https://drive.google.com/file/d/${card.driveFileId}/view` : ''),
      card.driveFileId ? () => loadFromDrive(true) : null,
      Boolean(card.driveFileId)
    );
    return;
  }

  const targetUrl = backupCandidate;
  const isImgBB = /ibb\.co|imgbb\.com/i.test(targetUrl);

  const attemptNetworkLoad = async (maxAttempts = isImgBB ? 3 : 1) => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (isStale()) return true;
      const success = await enqueueStaggeredImgLoad(() => new Promise((resolve) => {
        if (isStale()) return resolve(true);
        const bustUrl = (attempt === 1 || !isImgBB)
          ? targetUrl
          : targetUrl + (targetUrl.includes('?') ? '&' : '?') + `_wake=${Date.now()}_${attempt}`;

        // Load WITHOUT crossOrigin first so display never fails due to missing CORS headers
        const probe = new Image();
        probe.referrerPolicy = 'no-referrer';
        const timer = setTimeout(() => resolve(false), 12000);

        probe.onload = async () => {
          clearTimeout(timer);
          if (isStale()) return resolve(true);
          // Check if ImgBB returned its 172x96 "service unavailable" banner!
          if (isImgBB && isImgBBErrorPlaceholder(probe.naturalWidth, probe.naturalHeight)) {
            console.warn(`[ImgVault] ⚠️ Detected ImgBB 172x96 'service unavailable' placeholder on attempt ${attempt} for:`, targetUrl);
            await deleteImageVaultKey(thumbKey(targetUrl));
            resolve(false);
            return;
          }

          _setMemCachedSrc(vaultKeys, probe.src);
          markLoadedOk(probe.src);

          // In background: attempt CORS fetch/canvas capture to save into Local Vault & Google Drive
          (async () => {
            try {
              const resp = await fetch(probe.src, { mode: 'cors', referrerPolicy: 'no-referrer' });
              if (resp.ok) {
                const blob = await resp.blob();
                if (blob && (await isValidImageBlob(blob, targetUrl))) {
                  await saveImageVaultBlob(vaultKeys, blob);
                  if (!card.driveFileId) {
                    queueSilentDriveBackup(card, blob);
                  }
                }
              }
            } catch (e) { /* ignore background CORS capture error */ }
          })();

          resolve(true);
        };

        probe.onerror = () => {
          clearTimeout(timer);
          resolve(false);
        };

        probe.src = bustUrl;
      }));

      if (success) return true;
      if (attempt < maxAttempts) {
        await new Promise(r => setTimeout(r, 900 * attempt));
      }
    }
    return false;
  };

  const loadedOk = await attemptNetworkLoad();
  if (isStale() || imgEl.dataset.loadedOk === '1') return;

  if (!loadedOk) {
    _showFailureUi(targetUrl, () => attemptNetworkLoad(3), Boolean(card.driveFileId));
  }
}

const THUMB_GRADIENTS = [
  'linear-gradient(135deg,#667eea,#764ba2)',
  'linear-gradient(135deg,#f093fb,#f5576c)',
  'linear-gradient(135deg,#4facfe,#00f2fe)',
  'linear-gradient(135deg,#43e97b,#38f9d7)',
  'linear-gradient(135deg,#fa709a,#fee140)',
  'linear-gradient(135deg,#a18cd1,#fbc2eb)',
  'linear-gradient(135deg,#fccb90,#d57eeb)',
  'linear-gradient(135deg,#e0c3fc,#8ec5fc)',
  'linear-gradient(135deg,#f6d365,#fda085)',
  'linear-gradient(135deg,#96fbc4,#f9f586)',
];

function buildMiroPlaceholder(card, showSpinner) {
  const ph = document.createElement('div');
  ph.className = 'mc-placeholder';
  const letter = (card.label || card.url || 'U')[0].toUpperCase();
  const hash = (card.url || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  ph.style.background = THUMB_GRADIENTS[hash % THUMB_GRADIENTS.length];
  ph.textContent = letter;
  if (showSpinner && !card.thumbUrl) {
    const sp = document.createElement('div');
    sp.className = 'mc-ph-spinner';
    ph.appendChild(sp);
  }
  return ph;
}

// Concurrent fetch queue
const _fetchQueue = [];
let _fetchActive = 0;
const MAX_CONCURRENT = 6;

function queueCardFetch(card) {
  _fetchQueue.push(card);
  processFetchQueue();
}

function processFetchQueue() {
  while (_fetchActive < MAX_CONCURRENT && _fetchQueue.length) {
    const card = _fetchQueue.shift();
    _fetchActive++;
    fetchCardMeta(card).finally(() => {
      _fetchActive--;
      processFetchQueue();
    });
  }
}

const _fetchedThisSession = new Set();

async function fetchCardMeta(card) {
  // Skip if already fetched this session
  if (_fetchedThisSession.has(card.id)) return;
  _fetchedThisSession.add(card.id);

  // ─── IDB Cache Check: if thumbUrl exists, try loading from local cache ───
  if (card.thumbUrl) {
    const cachedBlobUrl = await loadThumbCached(card.thumbUrl);
    if (cachedBlobUrl) {
      updateCardThumbDirect(card, cachedBlobUrl);
      return;
    }
    // Cache miss but thumbUrl exists — fetch from network and cache
    fetchAndCacheThumb(card.thumbUrl).then(blobUrl => {
      if (blobUrl) updateCardThumbDirect(card, blobUrl);
    });
    return;
  }

  // Step 1: Try jsonlink.io for OG metadata + image
  let ogImage = null;
  try {
    const ctrl = new AbortController();
    const tmr = setTimeout(() => ctrl.abort(), 5000);
    const resp = await fetch(
      `https://jsonlink.io/api/extract?url=${encodeURIComponent(card.url)}`,
      { signal: ctrl.signal },
    );
    clearTimeout(tmr);
    if (resp.ok) {
      const data = await resp.json();
      if (data.images && data.images.length) ogImage = data.images[0];
      if (data.title && (!card.label || card.label === domainOf(card.url))) {
        card.label = data.title;
      }
      if (data.description) card.desc = data.description;
    }
  } catch (e) {
    /* timeout or network error */
  }

  // Update label/desc immediately if we got them
  if (card.label || card.desc) {
    sv();
    buildOutline();
    updateCardMeta(card);
  }

  // Step 2: If we got an OG image, verify it actually loads
  if (ogImage) {
    const ok = await testImageLoad(ogImage, 6000);
    if (ok) {
      card.thumbUrl = ogImage;
      sv();
      // Cache to IDB then display
      fetchAndCacheThumb(ogImage).then(blobUrl => {
        if (blobUrl) updateCardThumbDirect(card, blobUrl);
        else updateCardThumb(card);
      });
      return;
    }
  }

  // Step 3: WordPress mshots — pre-warm then poll with forced cache bypass
  const wpBase = `https://s0.wp.com/mshots/v1/${encodeURIComponent(card.url)}?w=600`;
  // Pre-warm: triggers screenshot generation on their server
  try {
    await fetch(wpBase, { mode: 'no-cors' });
  } catch (e) { }
  await delay(5000);
  // Poll: try 4 times with 3-second intervals, bypass browser cache via fetch+blob
  for (let attempt = 0; attempt < 4; attempt++) {
    const blobUrl = await fetchImageNoCache(wpBase);
    if (blobUrl) {
      card.thumbUrl = wpBase;
      sv();
      // Also cache the blob to IDB for future loads
      fetch(wpBase, { cache: 'force-cache' }).then(r => r.blob()).then(b => cacheThumbBlob(wpBase, b)).catch(() => {});
      updateCardThumbDirect(card, blobUrl);
      return;
    }
    if (attempt < 3) await delay(3000);
  }

  // Step 4: image.thum.io — same approach
  const thumBase = 'https://image.thum.io/get/width/600/' + card.url;
  try {
    await fetch(thumBase, { mode: 'no-cors' });
  } catch (e) { }
  await delay(5000);
  for (let attempt = 0; attempt < 3; attempt++) {
    const blobUrl = await fetchImageNoCache(thumBase);
    if (blobUrl) {
      card.thumbUrl = thumBase;
      sv();
      // Also cache the blob to IDB
      fetch(thumBase, { cache: 'force-cache' }).then(r => r.blob()).then(b => cacheThumbBlob(thumBase, b)).catch(() => {});
      updateCardThumbDirect(card, blobUrl);
      return;
    }
    if (attempt < 2) await delay(3000);
  }

  // All failed — remove spinner
  const spinner = document.querySelector(`.miro-card[data-cid="${card.id}"] .mc-ph-spinner`);
  if (spinner) spinner.remove();
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Fetch image bypassing browser cache, return blob URL or null
async function fetchImageNoCache(url) {
  try {
    const resp = await fetch(url, { cache: 'reload' });
    if (!resp.ok) return null;
    const ct = resp.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    const blob = await resp.blob();
    if (blob.size < 1000) return null; // too small, likely placeholder
    // Create a temporary image to check dimensions
    const blobUrl = URL.createObjectURL(blob);
    const ok = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        // Reject WordPress placeholder (typically 400x300 or very small)
        if (img.naturalWidth === 400 && img.naturalHeight === 300) resolve(false);
        else if (img.naturalWidth <= 10) resolve(false);
        else resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = blobUrl;
    });
    if (ok) return blobUrl;
    URL.revokeObjectURL(blobUrl);
    return null;
  } catch (e) {
    return null;
  }
}

// Show a blob URL directly in the card thumbnail
function updateCardThumbDirect(card, blobUrl) {
  const el = document.querySelector(`.miro-card[data-cid="${card.id}"]`);
  if (!el) {
    URL.revokeObjectURL(blobUrl);
    return;
  }
  const thumb = el.querySelector('.mc-thumb');
  if (!thumb) {
    URL.revokeObjectURL(blobUrl);
    return;
  }
  const img = document.createElement('img');
  img.src = blobUrl;
  img.alt = card.label || '';
  img.onload = () => {
    thumb.innerHTML = '';
    thumb.appendChild(img);
  };
  img.onerror = () => URL.revokeObjectURL(blobUrl);
  updateCardMeta(card);
}

// Same as testRealScreenshot but accepts any valid image (for OG images)
function testImageLoad(url, timeout) {
  return new Promise((resolve) => {
    const img = new Image();
    const tmr = setTimeout(() => {
      img.src = '';
      resolve(false);
    }, timeout);
    img.onload = () => {
      clearTimeout(tmr);
      resolve(img.naturalWidth > 2);
    };
    img.onerror = () => {
      clearTimeout(tmr);
      resolve(false);
    };
    img.src = url;
  });
}

function updateCardMeta(card) {
  const el = document.querySelector(`.miro-card[data-cid="${card.id}"]`);
  if (!el) return;
  const titleEl = el.querySelector('.mc-title');
  if (titleEl && card.label) titleEl.textContent = card.label;
}

function updateCardThumb(card) {
  const el = document.querySelector(`.miro-card[data-cid="${card.id}"]`);
  if (!el) return;
  const thumb = el.querySelector('.mc-thumb');
  if (!thumb || !card.thumbUrl) return;

  const img = document.createElement('img');
  img.src = card.thumbUrl;
  img.alt = card.label || '';
  img.loading = 'lazy';
  img.onload = () => {
    if (img.naturalWidth <= 2) return; // WordPress mshots placeholder
    thumb.innerHTML = '';
    thumb.appendChild(img);
  };
  img.onerror = () => {
    // Remove spinner, keep placeholder
    const sp = thumb.querySelector('.mc-ph-spinner');
    if (sp) sp.remove();
  };

  // Update title in metadata
  const titleEl = el.querySelector('.mc-title');
  if (titleEl && card.label) titleEl.textContent = card.label;
}

// Register on SM.ui and window
SM.ui = SM.ui || {};
SM.ui.buildMiroPlaceholder = typeof buildMiroPlaceholder !== 'undefined' ? buildMiroPlaceholder : window.buildMiroPlaceholder;
SM.ui.loadThumbCached = typeof loadThumbCached !== 'undefined' ? loadThumbCached : window.loadThumbCached;
SM.ui.queueCardFetch = typeof queueCardFetch !== 'undefined' ? queueCardFetch : window.queueCardFetch;
SM.ui.fetchCardMeta = typeof fetchCardMeta !== 'undefined' ? fetchCardMeta : window.fetchCardMeta;
SM.ui.updateCardThumb = typeof updateCardThumb !== 'undefined' ? updateCardThumb : window.updateCardThumb;
SM.ui.updateCardThumbDirect = typeof updateCardThumbDirect !== 'undefined' ? updateCardThumbDirect : window.updateCardThumbDirect;
SM.ui.getCachedThumb = typeof getCachedThumb !== 'undefined' ? getCachedThumb : window.getCachedThumb;
SM.ui.cacheThumbBlob = typeof cacheThumbBlob !== 'undefined' ? cacheThumbBlob : window.cacheThumbBlob;
SM.ui.fetchAndCacheThumb = typeof fetchAndCacheThumb !== 'undefined' ? fetchAndCacheThumb : window.fetchAndCacheThumb;
SM.ui.openThumbIDB = typeof openThumbIDB !== 'undefined' ? openThumbIDB : window.openThumbIDB;

SM.ui.updateImageDimensions = typeof updateImageDimensions !== 'undefined' ? updateImageDimensions : window.updateImageDimensions;
SM.ui.refreshThumbnails = typeof refreshThumbnails !== 'undefined' ? refreshThumbnails : window.refreshThumbnails;
SM.ui.generateThumbnailsForSelection = typeof generateThumbnailsForSelection !== 'undefined' ? generateThumbnailsForSelection : window.generateThumbnailsForSelection;
SM.ui.isImgBBErrorPlaceholder = isImgBBErrorPlaceholder;
SM.ui.isValidImageBlob = isValidImageBlob;
SM.ui.dataUrlToBlob = dataUrlToBlob;
SM.ui.blobToDataUrl = blobToDataUrl;
SM.ui.createMicroPreview = createMicroPreview;
SM.ui.createLightPreview = createLightPreview;
SM.ui.sanitizeDrivePageId = sanitizeDrivePageId;
SM.ui.saveImageVaultBlob = saveImageVaultBlob;
SM.ui.getImageVaultBlob = getImageVaultBlob;
SM.ui.deleteImageVaultKey = deleteImageVaultKey;
SM.ui.getOrCreateQurangfxMiroPageFolder = getOrCreateQurangfxMiroPageFolder;
SM.ui.getOrCreateDriveImagesFolder = getOrCreateDriveImagesFolder;
SM.ui.uploadImageToGoogleDrive = uploadImageToGoogleDrive;
SM.ui.fetchDriveImageBlob = fetchDriveImageBlob;
SM.ui.loadMiroCardImage = loadMiroCardImage;
SM.ui.queueSilentDriveBackup = queueSilentDriveBackup;

window.buildMiroPlaceholder = SM.ui.buildMiroPlaceholder;
window.loadThumbCached = SM.ui.loadThumbCached;
window.queueCardFetch = SM.ui.queueCardFetch;
window.fetchCardMeta = SM.ui.fetchCardMeta;
window.updateCardThumb = SM.ui.updateCardThumb;
window.updateCardThumbDirect = SM.ui.updateCardThumbDirect;
window.getCachedThumb = SM.ui.getCachedThumb;
window.cacheThumbBlob = SM.ui.cacheThumbBlob;
window.fetchAndCacheThumb = SM.ui.fetchAndCacheThumb;
window.openThumbIDB = SM.ui.openThumbIDB;

window.updateImageDimensions = SM.ui.updateImageDimensions;
window.refreshThumbnails = SM.ui.refreshThumbnails;
window.generateThumbnailsForSelection = SM.ui.generateThumbnailsForSelection;
window.isImgBBErrorPlaceholder = isImgBBErrorPlaceholder;
window.isValidImageBlob = isValidImageBlob;
window.dataUrlToBlob = dataUrlToBlob;
window.blobToDataUrl = blobToDataUrl;
window.createMicroPreview = createMicroPreview;
window.createLightPreview = createLightPreview;
window.sanitizeDrivePageId = sanitizeDrivePageId;
window.saveImageVaultBlob = saveImageVaultBlob;
window.getImageVaultBlob = getImageVaultBlob;
window.deleteImageVaultKey = deleteImageVaultKey;
window.getOrCreateQurangfxMiroPageFolder = getOrCreateQurangfxMiroPageFolder;
window.getOrCreateDriveImagesFolder = getOrCreateDriveImagesFolder;
window.uploadImageToGoogleDrive = uploadImageToGoogleDrive;
window.fetchDriveImageBlob = fetchDriveImageBlob;
window.loadMiroCardImage = loadMiroCardImage;
window.queueSilentDriveBackup = queueSilentDriveBackup;
