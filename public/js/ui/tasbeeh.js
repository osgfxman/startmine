/**
 * @module TasbeehPane
 * @description Shared portrait side-pane factory (SM.ui.createPortraitSidePane) and digital Tasbeeh side pane manager
 * @namespace SM.ui.tasbeeh
 * @depends namespace.js
 * @provides SM.ui.createPortraitSidePane, window.openTasbeehPane, window.closeTasbeehPane, window.refreshTasbeehPane, window.toggleOrRefreshTasbeehPane, window.isTasbeehOpen
 * @safety Iframe is lazy-loaded strictly on demand to preserve zero initial page load overhead
 */
(function () {
  'use strict';

  const DEFAULT_WIDTH = 395; // Mobile phone portrait aspect default width

  /**
   * Creates a portrait-proportioned left side pane controller backed by a lazy iframe.
   */
  function createPortraitSidePane(cfg) {
    const defaultW = cfg.defaultWidth || DEFAULT_WIDTH;

    function getElements() {
      return {
        pane: document.getElementById(cfg.paneId),
        body: document.getElementById(cfg.bodyId),
        btn: document.getElementById(cfg.btnId),
        handle: document.getElementById(cfg.handleId),
        refreshBtn: document.getElementById(cfg.refreshBtnId),
        closeBtn: document.getElementById(cfg.closeBtnId),
        iframe: document.getElementById(cfg.iframeId),
      };
    }

    function isOpen() {
      const pane = document.getElementById(cfg.paneId);
      return !!(pane && pane.classList.contains('open'));
    }

    function showLoader(body) {
      if (!body) return;
      let loader = document.getElementById(cfg.loaderId);
      if (!loader) {
        loader = document.createElement('div');
        loader.id = cfg.loaderId;
        loader.className = 'tasbeeh-loader';
        loader.innerHTML = `<div class="tasbeeh-spinner"></div><span>${cfg.loadingText || 'جارٍ التحميل...'}</span>`;
        body.appendChild(loader);
      }
      loader.style.opacity = '1';
      loader.style.display = 'flex';
    }

    function hideLoader() {
      const loader = document.getElementById(cfg.loaderId);
      if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => {
          if (loader && loader.style.opacity === '0') {
            loader.style.display = 'none';
          }
        }, 250);
      }
    }

    function ensureIframe(forceReload, forceBypassNotice) {
      const els = getElements();
      if (!els.body) return null;

      if (!forceBypassNotice && typeof cfg.isFrameBlocked === 'function' && cfg.isFrameBlocked(cfg.url)) {
        renderBlockedNotice(els.body);
        return null;
      }

      const oldNotice = els.body.querySelector('.tasbeeh-blocked-card');
      if (oldNotice) oldNotice.remove();

      let iframe = document.getElementById(cfg.iframeId);
      if (!iframe) {
        showLoader(els.body);
        iframe = document.createElement('iframe');
        iframe.id = cfg.iframeId;
        iframe.className = 'tasbeeh-iframe';
        iframe.setAttribute('allow', 'fullscreen; clipboard-read; clipboard-write; autoplay');
        iframe.setAttribute('title', cfg.iframeTitle || 'Widget');
        iframe.setAttribute('loading', 'lazy');
        iframe.onload = () => hideLoader();
        iframe.onerror = () => hideLoader();
        iframe.src = cfg.url;
        els.body.appendChild(iframe);
      } else if (forceReload) {
        showLoader(els.body);
        // Cross-origin safe iframe reload
        try {
          iframe.contentWindow.location.reload();
        } catch (e) {
          const targetSrc = (iframe.src && iframe.src !== 'about:blank') ? iframe.src : cfg.url;
          iframe.src = 'about:blank';
          setTimeout(() => {
            iframe.src = targetSrc;
          }, 30);
        }
      }
      return iframe;
    }

    function openPortraitPopup() {
      const popupH = Math.max(640, Math.min((window.screen && window.screen.availHeight) || 844, 920));
      const features = `popup=yes,width=${defaultW},height=${popupH},left=0,top=0,resizable=yes,scrollbars=yes`;
      const win = window.open(cfg.url, cfg.popupWindowName || (cfg.paneId + '_popup'), features);
      if (win) {
        try { win.focus(); } catch (e) {}
        return true;
      }
      return false;
    }

    function renderBlockedNotice(body) {
      if (!body) return;
      if (body.querySelector('.tasbeeh-blocked-card')) return;
      hideLoader();
      body.innerHTML = '';

      const card = document.createElement('div');
      card.className = 'tasbeeh-blocked-card';
      card.innerHTML = `
        <div class="tbc-icon">📱</div>
        <div class="tbc-title">الويدجت يعمل بنافذة موبايل مستقلة</div>
        <p class="tbc-desc">
          الرابط الحالي (<code>ais-dev-...run.app</code>) هو رابط معاينة تطوير خاص من <b>Google AI Studio</b>، وخوادم Google ترسل معه سياسة أمان (<code>CSP: frame-ancestors</code>) تمنع عرضه داخل إطار مضمّن خارج نطاق <code>google.com</code>.
        </p>
        <button type="button" class="tbc-primary-btn">📱 فتح بأبعاد الموبايل (${defaultW}px بالطول)</button>
        <a href="${cfg.url}" target="_blank" rel="noopener noreferrer" class="tbc-secondary-btn">↗️ فتح في تبويب جديد</a>
        <div class="tbc-tip">
          💡 <b>لعرضه داخل اللوحة الجانبية مثل السبحة تماماً:</b><br>
          انشر التطبيق (<b>Deploy App</b>) من AI Studio واستبدل الرابط بالرابط المنشور بدلاً من رابط المعاينة <code>ais-dev</code>.
        </div>
        <button type="button" class="tbc-ghost-btn">🔌 محاولة التحميل داخل الإطار</button>
      `;

      const primaryBtn = card.querySelector('.tbc-primary-btn');
      if (primaryBtn) {
        primaryBtn.onclick = (e) => {
          e.stopPropagation();
          openPortraitPopup();
        };
      }

      const ghostBtn = card.querySelector('.tbc-ghost-btn');
      if (ghostBtn) {
        ghostBtn.onclick = (e) => {
          e.stopPropagation();
          ensureIframe(true, true);
        };
      }

      body.appendChild(card);
    }

    function open(forceReload, fromAutoRestore) {
      if (typeof cfg.onBeforeOpen === 'function') {
        cfg.onBeforeOpen();
      }
      const els = getElements();
      if (!els.pane) return;

      const blockedByCsp = typeof cfg.isFrameBlocked === 'function' && cfg.isFrameBlocked(cfg.url);
      if (blockedByCsp && !fromAutoRestore) {
        const openedPopup = openPortraitPopup();
        if (openedPopup) {
          close();
          if (typeof window.showToast === 'function') {
            window.showToast('📱 تم فتح الويدجت في نافذة موبايل بالطول (رابط ais-dev محظور داخل iframe)', 3500);
          }
          return;
        }
      }

      const savedW = localStorage.getItem(cfg.storageWidthKey);
      els.pane.style.width = savedW || (defaultW + 'px');
      els.pane.classList.add('open');
      if (els.btn) els.btn.classList.add('active-toggle');
      try {
        sessionStorage.setItem(cfg.sessionOpenKey, '1');
      } catch (e) {}

      ensureIframe(!!forceReload, false);
    }

    function close() {
      const els = getElements();
      if (!els.pane) return;

      els.pane.classList.remove('open');
      if (els.btn) els.btn.classList.remove('active-toggle');
      try {
        sessionStorage.removeItem(cfg.sessionOpenKey);
      } catch (e) {}
    }

    function refresh() {
      const els = getElements();
      if (els.refreshBtn) {
        els.refreshBtn.classList.remove('spin-once');
        void els.refreshBtn.offsetWidth;
        els.refreshBtn.classList.add('spin-once');
      }

      if (!isOpen()) {
        open(true);
      } else if (typeof cfg.isFrameBlocked === 'function' && cfg.isFrameBlocked(cfg.url) && !document.getElementById(cfg.iframeId)) {
        open(true, false);
      } else {
        ensureIframe(true, !!document.getElementById(cfg.iframeId));
        if (cfg.refreshToast && typeof window.showToast === 'function') {
          window.showToast(cfg.refreshToast, 1500);
        }
      }
    }

    function toggleOrRefresh() {
      if (!isOpen()) {
        open(true);
      } else {
        refresh();
      }
    }

    function initResize() {
      const els = getElements();
      if (!els.pane || !els.handle) return;

      let isDragging = false;
      els.handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isDragging = true;
        els.pane.style.transition = 'none';
        document.body.classList.add('tasbeeh-resizing');

        const onMove = (ev) => {
          if (!isDragging) return;
          const newW = ev.clientX;
          const minW = 280;
          const maxW = Math.min(window.innerWidth * 0.9, 900);
          if (newW >= minW && newW <= maxW) {
            els.pane.style.width = newW + 'px';
          }
        };

        const onUp = () => {
          if (!isDragging) return;
          isDragging = false;
          els.pane.style.transition = '';
          document.body.classList.remove('tasbeeh-resizing');
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);

          const finalW = els.pane.style.width;
          if (finalW) {
            localStorage.setItem(cfg.storageWidthKey, finalW);
          }
        };

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
    }

    function initHandlers() {
      const els = getElements();

      if (els.btn) {
        els.btn.onclick = (e) => {
          e.stopPropagation();
          toggleOrRefresh();
        };
      }
      if (els.refreshBtn) {
        els.refreshBtn.onclick = (e) => {
          e.stopPropagation();
          refresh();
        };
      }
      if (els.closeBtn) {
        els.closeBtn.onclick = (e) => {
          e.stopPropagation();
          close();
        };
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen()) {
          close();
          return;
        }

        const isReloadKey =
          (e.ctrlKey && e.shiftKey && (e.key === 'r' || e.key === 'R' || e.code === 'KeyR')) ||
          (e.ctrlKey && (e.key === 'F5' || e.code === 'F5')) ||
          (e.key === 'F5');

        if (isReloadKey && isOpen()) {
          try {
            sessionStorage.setItem(cfg.sessionOpenKey, '1');
          } catch (err) {}
        }

        if (cfg.shortcutMatcher && typeof cfg.shortcutMatcher === 'function') {
          if (e.target) {
            const tag = e.target.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable || e.target.contentEditable === 'true') {
              return;
            }
          }
          if (cfg.shortcutMatcher(e)) {
            e.preventDefault();
            toggleOrRefresh();
          }
        }
      });

      window.addEventListener('beforeunload', () => {
        try {
          if (isOpen()) {
            sessionStorage.setItem(cfg.sessionOpenKey, '1');
          } else {
            sessionStorage.removeItem(cfg.sessionOpenKey);
          }
        } catch (err) {}
      });

      try {
        if (sessionStorage.getItem(cfg.sessionOpenKey) === '1') {
          setTimeout(() => open(true, true), 150);
        }
      } catch (err) {}
    }

    function init() {
      initResize();
      initHandlers();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }

    return { open, close, refresh, toggleOrRefresh, isOpen };
  }

  window.SM = window.SM || {};
  window.SM.ui = window.SM.ui || {};
  window.SM.ui.createPortraitSidePane = createPortraitSidePane;

  const tasbeehPane = createPortraitSidePane({
    url: 'https://cloudtasbeeh.ai.studio/?sync=TSB-747',
    paneId: 'tasbeeh-sidepane',
    bodyId: 'tasbeeh-body',
    btnId: 'tasbeeh-btn',
    handleId: 'tasbeeh-resize-handle',
    refreshBtnId: 'tasbeeh-refresh-btn',
    closeBtnId: 'tasbeeh-close-btn',
    iframeId: 'tasbeeh-iframe',
    loaderId: 'tasbeeh-loader',
    iframeTitle: 'السبحة الإلكترونية',
    loadingText: 'جارٍ تحميل السبحة الإلكترونية...',
    refreshToast: '🔄 تم تحديث السبحة الإلكترونية',
    storageWidthKey: 'sm_tasbeeh_width',
    sessionOpenKey: 'sm_tasbeeh_open_state',
    defaultWidth: DEFAULT_WIDTH,
    onBeforeOpen: () => {
      if (typeof window.closeMobileWidgetPane === 'function') {
        window.closeMobileWidgetPane();
      }
    },
    shortcutMatcher: (e) => (
      !e.ctrlKey && !e.metaKey && !e.altKey &&
      (e.key === 'q' || e.key === 'Q' || e.key === 'ض' || e.code === 'KeyQ')
    ),
  });

  window.SM.ui.tasbeeh = tasbeehPane;
  window.openTasbeehPane = tasbeehPane.open;
  window.closeTasbeehPane = tasbeehPane.close;
  window.refreshTasbeehPane = tasbeehPane.refresh;
  window.toggleOrRefreshTasbeehPane = tasbeehPane.toggleOrRefresh;
  window.isTasbeehOpen = tasbeehPane.isOpen;
})();
