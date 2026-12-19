/**
 * @module Builders
 * @description DOM builders and rendering loops for Miro canvas cards
 * @namespace SM.miro.render
 * @depends namespace.js, miro-state.js, utils.js, cards.js
 * @provides window.buildMiroCanvas, window.buildMiroSticky, window.buildMiroImage, window.buildMiroText, etc.
 * @safety Must use buildersMap with fallbacks. Recursion guard (_buildingCanvas) must wrap execution.
 */
// js/miro/render/builders.js
(function() {
  let _buildingCanvas = false;

  const CARD_SELECTORS = '[data-cid], .miro-card, .miro-life, .miro-life-widget, .miro-dyntitle, .miro-sticky, .miro-image, .miro-img, .miro-text, .miro-shape, .miro-pen, .miro-grid, .miro-grid-card, .miro-mindmap, .miro-trello, .miro-widget, .miro-array, .miro-calendar, .miro-gantt, .miro-embed, .miro-overlay-widget';

  function getCardSig(card) {
    if (!card || typeof card !== 'object') return '';
    try {
      const sigObj = {};
      const keys = Object.keys(card).sort();
      const includeSize = (card.type === 'shape' || card.type === 'pen' || card.type === 'grid');
      const resolvedDriveId = card.driveFileId || card.fileId || card.driveId || '';
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === 'x' || k === 'y' || k === 'z' || k === 'zIndex') continue;
        if (
          k === 'driveFileId' || k === 'fileId' || k === 'driveId' ||
          k === 'driveUrl' || k === 'driveFolder' || k === 'drivePath' ||
          k === 'fileName' || k === 'file' ||
          k === 'imgbbUrl' || k === 'thumbPreview' ||
          k === 'naturalWidth' || k === 'naturalHeight' || k === 'updatedAt'
        ) continue;
        if (!includeSize && (k === 'w' || k === 'h')) continue;
        if (card.type === 'image' && (k === 'imageUrl' || k === 'src' || k === 'url' || k === 'img' || k === 'thumb')) {
          continue;
        }
        sigObj[k] = card[k];
      }
      if (card.type === 'image') {
        const candidate = card.src || card.url || card.imageUrl || card.img || card.thumb || card.imgbbUrl || '';
        sigObj.__imgSource = resolvedDriveId ? ('drive:' + resolvedDriveId) : (candidate ? 'src:' + String(candidate).slice(0, 64) : '');
      }
      return JSON.stringify(sigObj);
    } catch (e) {
      return (card.type || '') + '||' + (card.id || '') + '||' + (card.text || card.content || card.title || card.label || '');
    }
  }

  window.buildMiroCanvas = function buildMiroCanvas(forceFullRebuild) {
  if (_buildingCanvas) { console.warn('[RECURSION BLOCKED]'); return; }
  const page = cp();
  if (!page) return;

  const pageChanged = window._lastBuildPageId !== page.id;
  window._lastBuildPageId = page.id;

  if (page && page.pageType === 'slicer') {
    if (typeof window.buildSlicerPage === 'function') {
      const wrap = document.getElementById('cw');
      if (wrap) {
        // Rescue #miro-sel-frame before clearing DOM
        const _rf = document.getElementById('miro-sel-frame');
        const _hb = document.getElementById('miro-board');
        if (_rf && _hb && _rf.parentNode !== _hb) _hb.appendChild(_rf);
        if (_rf) _rf.style.display = 'none';
        if (pageChanged) {
          _miroSelected.clear();
        }
        wrap.innerHTML = '';
        wrap.style.gridTemplateColumns = '';
        window.buildSlicerPage(page, wrap);
      }
    }
    return;
  }
  _buildingCanvas = true;
  try {
    if (!page.miroCards) page.miroCards = [];
    const board = document.getElementById('miro-board');
    if (board) {
      board.style.width = '';
      board.style.height = '';
    }
    const _pl = document.getElementById('miro-pinned-layer');

    // Remove cell viewports and guides from canvas, and preserve selection overlays
    const canvas = document.getElementById('miro-canvas');
    if (canvas) {
      canvas.querySelectorAll('.miro-cell-viewport, .miro-guide-v, .miro-guide-h').forEach((el) => el.remove());
    }

    // Slices Mode rendering delegation
    const hasGuides = page && (page._guidesMode || (page.vGuides && page.vGuides.length > 0) || (page.hGuides && page.hGuides.length > 0) || (page.customCells && page.customCells.length > 0));
    if (hasGuides && typeof window.renderMiroSlices === 'function') {
      if (board) board.querySelectorAll(CARD_SELECTORS).forEach((el) => el.remove());
      if (_pl) _pl.innerHTML = '';
      window.renderMiroSlices(page);
      if (typeof window.updateMiroScrollbars === 'function') window.updateMiroScrollbars();
      if (window.SM && window.SM.events) {
        window.SM.events.emit('canvas:rendered', { pageId: page.id, mode: 'slices' });
      }
      return;
    }
    if (canvas) {
      canvas.classList.remove('miro-slices-mobile-scroll');
    }
    // Clean up grid toolbars that live in document.body
    document.querySelectorAll('.mg-toolbar[data-grid-id]').forEach(t => t.remove());

    // Clear selection state only if page changed
    if (pageChanged) {
      _miroSelected.clear();
      const _selFrame = document.getElementById('miro-sel-frame');
      if (_selFrame) _selFrame.style.display = 'none';
      const _selBox = document.getElementById('miro-sel-box');
      if (_selBox) _selBox.style.display = 'none';
    }
    if (window.innerWidth <= 768 && !page._mobileFittedOnce && page.miroCards && page.miroCards.length > 0 && typeof window.calculatePageFit === 'function') {
      const cw = (canvas && canvas.clientWidth) ? canvas.clientWidth : Math.max(240, window.innerWidth - 56);
      const ch = (canvas && canvas.clientHeight) ? canvas.clientHeight : Math.max(240, window.innerHeight - 130);
      if (cw > 80 && ch > 80) {
        const fit = window.calculatePageFit(page.miroCards, cw, ch);
        if (fit && fit.zoom) {
          page.zoom = fit.zoom;
          page.panX = fit.panX;
          page.panY = fit.panY;
          page._mobileFittedOnce = true;
        }
      }
    }
    const zoom = (page.zoom || 100) / 100;
    const px = page.panX || 0,
      py = page.panY || 0;
    board.style.transform = `translate(${px}px,${py}px) scale(${zoom})`;
    // Set inverse zoom so floating UI (toolbars, delete buttons) stays constant screen size
    board.style.setProperty('--inv-zoom', Math.min(3, Math.max(0.25, 1 / zoom)));
    document.getElementById('mz-slider').value = page.zoom || 100;
    document.getElementById('mz-pct').textContent = (page.zoom || 100) + '%';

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

    function instantiateCard(card) {
      const fnName = buildersMap[card.type];
      const fn = fnName ? window[fnName] : null;
      const fallback = window.buildMiroCard;
      let el = null;
      if (typeof fn === 'function') el = fn(card);
      else if (typeof fallback === 'function') el = fallback(card);
      return el;
    }

    try {
      const isReconciling = !pageChanged && !forceFullRebuild;

      if (!isReconciling) {
        // Full initial render (page changed or forced rebuild)
        if (_pl) _pl.innerHTML = '';
        board.querySelectorAll(CARD_SELECTORS).forEach((el) => el.remove());

        const frag = document.createDocumentFragment();
        page.miroCards.forEach((card) => {
          try {
            const el = instantiateCard(card);
            if (el) {
              el.dataset.cardSig = getCardSig(card);
              frag.appendChild(el);
            }
          } catch (err) {
            console.error('[RENDER ERROR]', card && card.type, card && card.id, err);
          }
        });
        board.appendChild(frag);
      } else {
        // DOM Reconciliation: update existing, remove stale, insert new (No flicker / No state loss)
        const existingCardEls = board.querySelectorAll(CARD_SELECTORS);
        const existingMap = new Map();
        existingCardEls.forEach(el => {
          if (el.dataset.cid) existingMap.set(el.dataset.cid, el);
        });

        const activeCids = new Set(page.miroCards.map(c => c.id));

        // 1. Remove deleted cards
        existingMap.forEach((el, cid) => {
          if (!activeCids.has(cid)) {
            el.remove();
            existingMap.delete(cid);
          }
        });

        // 2. Reconcile remaining or append new
        page.miroCards.forEach(card => {
          const existingEl = existingMap.get(card.id);
          const sig = getCardSig(card);

          if (existingEl) {
            const isEditing = existingEl.contains(document.activeElement);
            if (existingEl.dataset.cardSig !== sig && !isEditing) {
              try {
                const newEl = instantiateCard(card);
                if (newEl) {
                  newEl.dataset.cardSig = sig;
                  if (existingEl.classList.contains('miro-selected')) {
                    newEl.classList.add('miro-selected');
                  }
                  board.replaceChild(newEl, existingEl);
                  existingMap.set(card.id, newEl);
                }
              } catch (err) {
                console.error('[RECONCILE ERROR]', card && card.type, card && card.id, err);
              }
            } else {
              if (isEditing) existingEl.dataset.cardSig = sig;
              // Internal content unchanged: update geometric styles smoothly
              if (card.x !== undefined && existingEl.style.left !== (card.x + 'px')) existingEl.style.left = card.x + 'px';
              if (card.y !== undefined && existingEl.style.top !== (card.y + 'px')) existingEl.style.top = card.y + 'px';
              if (card.w !== undefined && existingEl.style.width !== (card.w + 'px')) existingEl.style.width = card.w + 'px';
              if (card.h !== undefined && existingEl.style.height !== (card.h + 'px')) existingEl.style.height = card.h + 'px';
              if (card.z !== undefined && existingEl.style.zIndex !== String(card.z)) existingEl.style.zIndex = card.z;
            }
          } else {
            // New card added
            try {
              const newEl = instantiateCard(card);
              if (newEl) {
                newEl.dataset.cardSig = sig;
                board.appendChild(newEl);
                existingMap.set(card.id, newEl);
              }
            } catch (err) {
              console.error('[RENDER NEW ERROR]', card && card.type, card && card.id, err);
            }
          }
        });
      }

      if (typeof window.updateMiroGrid === 'function') window.updateMiroGrid();
      if (typeof window.updateMiroScrollbars === 'function') window.updateMiroScrollbars();

      // Re-apply selection styling to DOM elements if same page
      if (!pageChanged && _miroSelected.size > 0) {
        _miroSelected.forEach(cid => {
          const el = document.querySelector(`[data-cid="${cid}"]`);
          if (el && !el.classList.contains('miro-selected')) el.classList.add('miro-selected');
        });
        if (typeof updateMiroSelFrame === 'function') {
          updateMiroSelFrame();
        }
      }

      // Notify central event bus
      if (window.SM && window.SM.events) {
        window.SM.events.emit('canvas:rendered', {
          pageId: page.id,
          cardCount: page.miroCards.length,
          reconciled: isReconciling
        });
      }
    } catch (fatal) {
      console.error('[BUILD MIRO CANVAS FATAL]', fatal);
      if (typeof showToast === 'function') showToast('❌ Canvas render crashed: ' + fatal.message, 8000);
    }
    // Auto-fix any unhosted/base64 or legacy ImgBB images on this page (only if lacking Drive ID)
    if (typeof _fixBase64ImagesOnPage === 'function' && Array.isArray(page.miroCards)) {
      const needsFix = page.miroCards.some(c => {
        if (!c || (c.type !== 'image' && c.type !== 'grid')) return false;
        if (c.type === 'grid') {
          return Array.isArray(c.cells) && c.cells.some(cell => cell && cell.imgSrc && cell.imgSrc.startsWith('data:image'));
        }
        const drvId = c.driveFileId || c.fileId || c.driveId;
        if (drvId) return false;
        const primaryUrl = c.src || c.url || c.imageUrl || c.img || c.thumb || c.imgbbUrl || '';
        return Boolean(primaryUrl && !/googleusercontent\.com|drive\.google\.com/i.test(primaryUrl));
      });
      if (needsFix) {
        clearTimeout(window._fixBase64Timer);
        window._fixBase64Timer = setTimeout(_fixBase64ImagesOnPage, 1200);
      }
    }
  } finally {
    _buildingCanvas = false;
  }
};
  window.buildMiroCard = function buildMiroCard(card) {
  const el = document.createElement('div');
  el.className = 'miro-card';
  el.dataset.cid = card.id;
  el.style.left = (card.x || 0) + 'px';
  el.style.top = (card.y || 0) + 'px';
  el.style.width = (card.w || 280) + 'px';
  el.style.height = (card.h || 240) + 'px';

  // Delete button (overlaid)
  const del = document.createElement('button');
  del.className = 'mc-del';
  del.textContent = '✕';
  del.onclick = (e) => {
    e.stopPropagation();
    deleteMiroCard(card.id);
  };

  // Open link button
  const openBtn = document.createElement('a');
  openBtn.className = 'mc-open';
  openBtn.href = card.url;
  openBtn.target = '_blank';
  openBtn.rel = 'noopener noreferrer';
  openBtn.textContent = '↗';
  openBtn.onclick = (e) => e.stopPropagation();

  // Thumbnail
  const thumb = document.createElement('div');
  thumb.className = 'mc-thumb';

  // Helper: replace thumb content without destroying overlays on el
  function setThumbImage(src) {
    // Remove any existing img or placeholder inside thumb
    const oldImg = thumb.querySelector('img');
    if (oldImg) oldImg.remove();
    const oldPh = thumb.querySelector('.mc-placeholder');
    if (oldPh) oldPh.remove();
    // Remove any iframe too (from video stop)
    const oldIframe = thumb.querySelector('iframe');
    if (oldIframe) oldIframe.remove();

    const img = document.createElement('img');
    img.src = src;
    img.alt = card.label || '';
    img.loading = 'lazy';
    img.onerror = () => {
      img.remove();
      if (!thumb.querySelector('.mc-placeholder')) {
        thumb.appendChild(buildMiroPlaceholder(card, true));
      }
    };
    thumb.insertBefore(img, thumb.firstChild);
  }

  function setThumbPlaceholder(showSpinner) {
    const oldImg = thumb.querySelector('img');
    if (oldImg) oldImg.remove();
    const oldPh = thumb.querySelector('.mc-placeholder');
    if (oldPh) oldPh.remove();
    thumb.insertBefore(buildMiroPlaceholder(card, showSpinner), thumb.firstChild);
  }

  if (card.thumbUrl) {
    // Show placeholder first, then load from IDB cache
    setThumbPlaceholder(false);
    if (typeof loadThumbCached === 'function') {
      loadThumbCached(card.thumbUrl).then(blobUrl => {
        if (blobUrl) {
          setThumbImage(blobUrl);
        } else {
          setThumbImage(card.thumbUrl);
        }
      });
    } else {
      setThumbImage(card.thumbUrl);
    }
  } else {
    setThumbPlaceholder(true);
    queueCardFetch(card);
  }

  // ─── Click-to-open / Click-to-play detection ───
  // Track mousedown position to distinguish click from drag
  let _mdX = 0, _mdY = 0, _mdTime = 0;
  thumb.addEventListener('mousedown', (e) => {
    _mdX = e.clientX; _mdY = e.clientY; _mdTime = Date.now();
  });
  thumb.addEventListener('click', (e) => {
    // Ignore clicks on buttons/links/controls
    if (e.target.closest('.mc-del, .mc-open, .mc-play-btn, .mc-video-close, .mc-lock')) return;
    // Check if this was a click (not a drag): short time + small distance
    const dt = Date.now() - _mdTime;
    const dist = Math.hypot(e.clientX - _mdX, e.clientY - _mdY);
    if (dt > 350 || dist > 8) return; // It was a drag, ignore

    e.stopPropagation();
    const videoInfo = detectVideoUrl(card.url);
    if (videoInfo) {
      _playVideoInCard(el, thumb, card, videoInfo);
    } else {
      window.open(card.url, '_blank', 'noopener');
    }
  });

  // Drag logic
  if (typeof miroSetupCardDrag === 'function') {
    miroSetupCardDrag(thumb, card, ['.mc-del', '.mc-open', '.mc-resize', '.mc-lock', '.mc-play-btn', '.mc-video-close']);
  }

  // Metadata footer
  const meta = document.createElement('div');
  meta.className = 'mc-meta';
  const favicon = document.createElement('img');
  favicon.src = getFav(card.url);
  favicon.onerror = () => {
    favicon.style.display = 'none';
  };
  const info = document.createElement('div');
  info.className = 'mc-meta-info';
  const title = document.createElement('div');
  title.className = 'mc-title';
  title.textContent = card.label || domainOf(card.url);
  const domain = document.createElement('div');
  domain.className = 'mc-domain';
  domain.textContent = domainOf(card.url);
  info.appendChild(title);
  info.appendChild(domain);
  meta.appendChild(favicon);
  meta.appendChild(info);

  // 4-corner resize handles
  attach8WayResize(el, card, 160, 100);

  // Lock UI
  if (typeof attachLockUI === 'function') {
    attachLockUI(el, card);
  }

  el.appendChild(del);
  el.appendChild(openBtn);
  el.appendChild(thumb);
  el.appendChild(meta);

  // ─── Video badge + play button (on card el, NOT inside thumb) ───
  const videoInfo = detectVideoUrl(card.url);
  if (videoInfo) {
    const badge = document.createElement('div');
    badge.className = 'mc-video-badge';
    badge.textContent = videoInfo.platform === 'YouTube' ? '▶ YouTube' : videoInfo.platform === 'TikTok' ? '♪ TikTok' : '▶ Facebook';
    el.appendChild(badge);

    const playBtn = document.createElement('div');
    playBtn.className = 'mc-play-btn';
    playBtn.title = 'Play video';
    playBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      _playVideoInCard(el, thumb, card, videoInfo);
    };
    el.appendChild(playBtn);
  }

  return el;
};
  window.buildMiroOverlayWidget = function buildMiroOverlayWidget(card) {
  var pIdx = card.overlayPage || 0;
  // Default to near-fullscreen size if not set
  if (!card.w || card.w < 100) card.w = Math.max(900, window.innerWidth * 0.85);
  if (!card.h || card.h < 100) card.h = Math.max(500, window.innerHeight * 0.8);

  var el = document.createElement('div');
  el.className = 'miro-overlay-widget';
  el.dataset.cid = card.id;
  el.style.left = (card.x||0)+'px';
  el.style.top = (card.y||0)+'px';
  el.style.width = card.w+'px';
  el.style.height = card.h+'px';

  // â”€â”€ Header (identical to overlay) â”€â”€
  var hdr = document.createElement('div');
  hdr.className = 'ow-hdr';

  // Page switch buttons
  var pageEmojis = ['\u2600\uFE0F','\uD83D\uDCCA','\uD83D\uDCC8','\uD83C\uDF4E','\uD83C\uDFC3','\uD83E\uDDEC'];
  var pageNames = ['Today','Gantt','Stats','Fruit','Sprint','Life'];
  var pageBtns = [];
  pageEmojis.forEach(function(emoji, i) {
    var pb = document.createElement('button');
    pb.textContent = emoji;
    pb.title = pageNames[i];
    pb.className = 'ow-page-btn' + (i === pIdx ? ' active' : '');
    pb.onclick = function(e) {
      e.stopPropagation();
      card.overlayPage = i; pIdx = i; card.calOffset = 0;
      pageBtns.forEach(function(b,j){ b.className = 'ow-page-btn' + (j===i?' active':''); });
      sv(); _rw();
    };
    pageBtns.push(pb);
    hdr.appendChild(pb);
  });

  // Separator
  var sep = document.createElement('div');
  sep.style.cssText = 'width:1px;height:16px;background:rgba(128,128,128,.3);margin:0 4px;';
  hdr.appendChild(sep);

  // Nav buttons
  var _cb = function(txt,tip,fn){
    var b = document.createElement('button'); b.textContent = txt; b.title = tip;
    b.onclick = function(e){ e.stopPropagation(); fn(); }; return b;
  };
  var _days = function(){ return card.ganttView==='month'?30:card.ganttView==='2week'?14:7; };
  hdr.appendChild(_cb('\u25C0','Prev',function(){card.calOffset=(card.calOffset||0)-_days();sv();_rw();}));
  hdr.appendChild(_cb('\u2039','Prev day',function(){card.calOffset=(card.calOffset||0)-1;sv();_rw();}));
  hdr.appendChild(_cb('Today','Reset',function(){card.calOffset=0;sv();_rw();}));
  hdr.appendChild(_cb('\u203A','Next day',function(){card.calOffset=(card.calOffset||0)+1;sv();_rw();}));
  hdr.appendChild(_cb('\u25B6','Next',function(){card.calOffset=(card.calOffset||0)+_days();sv();_rw();}));

  // View toggle
  var vl = {week:'Wk','2week':'2W',month:'Mo'}, vc = ['week','2week','month'];
  var vb = _cb(vl[card.ganttView||'2week'],'View',function(){
    var i = vc.indexOf(card.ganttView||'2week');
    card.ganttView = vc[(i+1)%vc.length]; card.calOffset=0;
    vb.textContent = vl[card.ganttView]; sv(); _rw();
  });
  hdr.appendChild(vb);

  // Theme toggle
  var ths = ['light','dark','transparent'];
  var thI = {light:'\u2600\uFE0F',dark:'\uD83C\uDF19',transparent:'\uD83D\uDC41'};
  var thB = _cb(thI[card.calTheme||'light'],'Theme',function(){
    var i = ths.indexOf(card.calTheme||'light');
    card.calTheme = ths[(i+1)%ths.length]; thB.textContent = thI[card.calTheme];
    _applyTheme(); sv(); _rw();
  });
  hdr.appendChild(thB);
  hdr.appendChild(_cb('\uD83D\uDD04','Refresh',function(){ if (typeof window._clearCalendarCache === 'function') window._clearCalendarCache(); _rw(); }));
  hdr.appendChild(_cb('\uD83D\uDD11','Re-authenticate Google',function(){ if(typeof manualGoogleReAuth==='function'){manualGoogleReAuth().then(function(){_rw();}).catch(function(){});} }));

  // Spacer + delete
  var spacer = document.createElement('div');
  spacer.style.flex = '1';
  hdr.appendChild(spacer);

  var lockBtn = document.createElement('button');
  lockBtn.textContent = card.locked ? '\uD83D\uDD12' : '\uD83D\uDD13';
  lockBtn.title = 'Lock/Unlock';
  lockBtn.className = 'ow-lock-btn';
  lockBtn.onclick = function(e) {
    e.stopPropagation();
    card.locked = !card.locked;
    lockBtn.textContent = card.locked ? '\uD83D\uDD12' : '\uD83D\uDD13';
    el.classList.toggle('is-locked', card.locked);
    sv();
  };
  hdr.appendChild(lockBtn);

  var del = _cb('\u2715','Delete',function(){ deleteMiroCard(card.id); });
  hdr.appendChild(del);

  // â”€â”€ Body â”€â”€
  var body = document.createElement('div');
  body.className = 'ow-body';
  el.appendChild(hdr);
  el.appendChild(body);

  // â”€â”€ Theme â”€â”€
  function _applyTheme() {
    var t = card.calTheme || 'light';
    el.classList.remove('ow-light','ow-dark','ow-transparent');
    el.classList.add('ow-' + t);
  }
  _applyTheme();

  // â”€â”€ Render (uses overlay API for identical content) â”€â”€
  var _rendering = false;
  async function _rw() {
    if (_rendering) return;
    _rendering = true;
    try {
      // Try to use overlay's exact render functions
      if (window._overlayAPI && typeof window._overlayAPI.renderInto === 'function') {
        window._overlayAPI.renderInto(body, pIdx, card.calOffset||0, card.calTheme||'light', card.ganttView||'2week');
      } else {
        // Bootstrap: silently open overlay to initialize API, then retry
        if (typeof window._openGanttOverlay === 'function') {
          window._openGanttOverlay(0);
          await new Promise(function(r){ setTimeout(r, 300); });
          if (typeof window._closeGanttOverlay === 'function') window._closeGanttOverlay();
          // Now try again
          if (window._overlayAPI && typeof window._overlayAPI.renderInto === 'function') {
            window._overlayAPI.renderInto(body, pIdx, card.calOffset||0, card.calTheme||'light', card.ganttView||'2week');
          } else {
            body.innerHTML = '<div style="text-align:center;padding:40px;color:#888;">Initializing...</div>';
            setTimeout(function(){ _rendering = false; _rw(); }, 1500);
            return;
          }
        }
      }
    } catch(err) {
      body.innerHTML = '<div style="text-align:center;padding:40px;color:#e55;">' + err.message + '</div>';
    }
    _rendering = false;
  }

  // â”€â”€ Drag (from header) â”€â”€
  miroSetupCardDrag(el, card, ['.ow-body','button','.mc-resize-br','.mc-resize-bl','.mc-resize-tr','.mc-resize-tl','.mc-resize-t','.mc-resize-b','.mc-resize-l','.mc-resize-r']);

  // â”€â”€ 8-way Resize â”€â”€
  attach8WayResize(el, card, 400, 300);

  // â”€â”€ Auto-fit on resize â”€â”€
  var _rt = null, _lw = 0, _lh = 0;
  var ro = new ResizeObserver(function() {
    clearTimeout(_rt);
    _rt = setTimeout(function() {
      var w = el.offsetWidth, h = el.offsetHeight;
      if (w < 50 || h < 50) return;
      if (Math.abs(w-_lw) < 5 && Math.abs(h-_lh) < 5) return;
      _lw = w; _lh = h;
      card.w = w; card.h = h;
      _rw();
    }, 600);
  });
  ro.observe(el);

  // Initial render
  requestAnimationFrame(function() { _rw(); });
  return el;
};
  window._playVideoInCard = async function _playVideoInCard(el, thumb, card, videoInfo) {
  let embedUrl = videoInfo.embedUrl;

  // Handle TikTok short URLs
  if (videoInfo.shortUrl && !embedUrl) {
    if (typeof showToast === 'function') showToast('Resolving TikTok link…', 2000);
    const resolved = await resolveTikTokShortUrl(videoInfo.shortUrl);
    if (resolved) {
      embedUrl = resolved.embedUrl;
    } else {
      window.open(card.url, '_blank');
      return;
    }
  }

  if (!embedUrl) {
    window.open(card.url, '_blank');
    return;
  }

  el.classList.add('mc-video-active');

  // Hide badge + play btn
  const badge = el.querySelector('.mc-video-badge');
  const playBtn = el.querySelector('.mc-play-btn');
  if (badge) badge.style.display = 'none';
  if (playBtn) playBtn.style.display = 'none';

  // Clear thumb content and insert iframe
  thumb.innerHTML = '';
  const iframe = document.createElement('iframe');
  iframe.src = embedUrl;
  iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.style.cssText = 'width:100%;height:100%;border:none;';
  thumb.appendChild(iframe);

  // Add close/stop button
  let closeBtn = el.querySelector('.mc-video-close');
  if (!closeBtn) {
    closeBtn = document.createElement('button');
    closeBtn.className = 'mc-video-close';
    closeBtn.textContent = '■';
    closeBtn.title = 'Stop video';
    closeBtn.onclick = (ev) => {
      ev.stopPropagation();
      el.classList.remove('mc-video-active');

      // Remove iframe
      thumb.innerHTML = '';

      // Restore thumbnail
      if (card.thumbUrl) {
        const img = document.createElement('img');
        img.src = card.thumbUrl;
        img.alt = card.label || '';
        img.loading = 'lazy';
        img.onerror = () => { img.remove(); thumb.appendChild(buildMiroPlaceholder(card, false)); };
        thumb.appendChild(img);
        if (typeof loadThumbCached === 'function') {
          loadThumbCached(card.thumbUrl).then(blobUrl => {
            if (blobUrl) img.src = blobUrl;
          });
        }
      } else {
        thumb.appendChild(buildMiroPlaceholder(card, false));
      }

      // Restore badge + play btn
      if (badge) badge.style.display = '';
      if (playBtn) playBtn.style.display = '';
      closeBtn.remove();
    };
    el.appendChild(closeBtn);
  }
};
  window.detectVideoUrl = function detectVideoUrl(url) {
  if (!url) return null;
  // YouTube (watch, shorts, youtu.be, embed)
  let m = url.match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return { platform: 'YouTube', videoId: m[1], embedUrl: `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0` };
  // TikTok (video IDs are numeric)
  m = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  if (m) return { platform: 'TikTok', videoId: m[1], embedUrl: `https://www.tiktok.com/embed/v2/${m[1]}` };
  // TikTok short URLs (vm.tiktok.com)
  if (/vm\.tiktok\.com|vt\.tiktok\.com/.test(url)) return { platform: 'TikTok', videoId: '', embedUrl: '' , shortUrl: url };
  // Facebook video
  m = url.match(/facebook\.com.*\/(?:videos?|watch|reel)[\/?]/);
  if (m) return { platform: 'Facebook', videoId: '', embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=true&width=560` };
  // Facebook reel
  if (/facebook\.com\/reel\//.test(url)) return { platform: 'Facebook', videoId: '', embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=true&width=560` };
  return null;
};
  window.resolveTikTokShortUrl = async function resolveTikTokShortUrl(shortUrl) {
  try {
    // Use a HEAD request to follow redirects
    const resp = await fetch(`https://jsonlink.io/api/extract?url=${encodeURIComponent(shortUrl)}`, { signal: AbortSignal.timeout(5000) });
    if (resp.ok) {
      const data = await resp.json();
      if (data.url) {
        const m = data.url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
        if (m) return { platform: 'TikTok', videoId: m[1], embedUrl: `https://www.tiktok.com/embed/v2/${m[1]}` };
      }
    }
  } catch (e) { /* timeout */ }
  return null;
};
  window.deleteMiroCard = function deleteMiroCard(cid, pageId, skipConfirm) {
    const page = pageId ? (D.pages.find(p => p.id === pageId) || cp()) : (D.pages.find(p => p.miroCards && p.miroCards.some(c => c.id === cid)) || cp());
    if (!page || !page.miroCards) return;
    const deletedCard = page.miroCards.find((c) => c && c.id === cid);
    if (!deletedCard) return;

    const cardLabel = (deletedCard.title || deletedCard.label || deletedCard.text || deletedCard.content || deletedCard.url || deletedCard.type || 'هذا العنصر').toString().replace(/<[^>]*>/g, '').trim().slice(0, 60) || 'هذا العنصر';
    const isLastCard = page.miroCards.length === 1;

    if (!skipConfirm) {
      const confirmMsg = isLastCard
        ? `⚠️ العنصر "${cardLabel}" هو العنصر الأخير في اللوحة. حذفه سيجعل الصفحة فارغة تماماً. هل أنت متأكد من الحذف؟`
        : `⚠️ هل أنت متأكد من حذف العنصر "${cardLabel}"؟`;
      if (!confirm(confirmMsg)) return;
    }

    if (typeof pushUndo === 'function') {
      try { pushUndo(); } catch (e) {}
    }

    if (typeof window.addToRecycleBin === 'function') {
      window.addToRecycleBin({
        type: 'card',
        title: cardLabel,
        url: deletedCard.url || deletedCard.linkUrl || deletedCard.imageUrl || '',
        data: deletedCard,
        sourcePageId: page.id,
        sourcePageName: page.name
      });
    }

    page.miroCards = page.miroCards.filter((c) => c && c.id !== cid);

    // Dual-view sync: also remove matching counterpart widget from page.widgets so it doesn't resurrect
    if (Array.isArray(page.widgets) && page.widgets.length > 0) {
      const cTitleNorm = (deletedCard.title || '').trim().toLowerCase();
      page.widgets = page.widgets.filter((w) => {
        if (!w) return false;
        if (w.id === cid) return false;
        if (deletedCard.type === 'bwidget' && cTitleNorm && (w.title || '').trim().toLowerCase() === cTitleNorm) return false;
        return true;
      });
    }

    if (page.miroCards.length === 0 && (!page.widgets || page.widgets.length === 0)) {
      page._bypassVersionGuard = true;
    }
    page.ts = Date.now();
    if (typeof cachePageDataSafe === 'function') cachePageDataSafe(page.id, page);
    sv(false, true);
    const curPg = cp();
    if (curPg && curPg.pageType === 'slicer') {
      buildCols();
    } else {
      buildMiroCanvas();
    }
    if (typeof buildOutline === 'function') buildOutline();
    if (window.SM && window.SM.events) {
      window.SM.events.emit('card:deleted', { cid, pageId: page.id });
    }
  };

  if (window.SM && window.SM.events) {
    window.SM.events.on('card:deleted', function(data) {
      if (data && data.cid && typeof _miroSelected !== 'undefined') {
        _miroSelected.delete(data.cid);
        if (typeof updateMiroSelFrame === 'function') updateMiroSelFrame();
      }
    });
  }

SM.miro.render = SM.miro.render || {};
SM.miro.render.buildMiroCanvas = typeof buildMiroCanvas !== 'undefined' ? buildMiroCanvas : window.buildMiroCanvas;
SM.miro.render.buildMiroSticky = typeof buildMiroSticky !== 'undefined' ? buildMiroSticky : window.buildMiroSticky;
SM.miro.render.buildMiroImage = typeof buildMiroImage !== 'undefined' ? buildMiroImage : window.buildMiroImage;
SM.miro.render.buildMiroText = typeof buildMiroText !== 'undefined' ? buildMiroText : window.buildMiroText;
SM.miro.render.buildMiroShape = typeof buildMiroShape !== 'undefined' ? buildMiroShape : window.buildMiroShape;
SM.miro.render.buildMiroPen = typeof buildMiroPen !== 'undefined' ? buildMiroPen : window.buildMiroPen;
SM.miro.render.deleteMiroCard = deleteMiroCard;
SM.miro.render.getCardSig = getCardSig;

window.buildMiroCanvas = SM.miro.render.buildMiroCanvas;
window.buildMiroSticky = SM.miro.render.buildMiroSticky;
window.buildMiroImage = SM.miro.render.buildMiroImage;
window.buildMiroText = SM.miro.render.buildMiroText;
window.buildMiroShape = SM.miro.render.buildMiroShape;
window.buildMiroPen = SM.miro.render.buildMiroPen;
window.deleteMiroCard = deleteMiroCard;
window.getCardSig = getCardSig;
})();
