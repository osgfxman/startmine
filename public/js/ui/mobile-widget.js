/**
 * @module MobileWidgetPane
 * @description Manages the portrait mobile-aspect widget side pane (Cloud Run / AI Studio widget), lazy loading, resize gestures, and reload persistence
 * @namespace SM.ui.mobileWidget
 * @depends namespace.js, tasbeeh.js
 * @provides window.openMobileWidgetPane, window.closeMobileWidgetPane, window.refreshMobileWidgetPane, window.toggleOrRefreshMobileWidgetPane, window.isMobileWidgetOpen
 * @safety Depends on SM.ui.createPortraitSidePane loaded before this script. Iframe is lazy-loaded strictly on demand.
 */
(function () {
  'use strict';

  const WIDGET_URL = 'https://ais-dev-g7vcyngd2zjw7vscugqxov-362558764247.europe-west2.run.app/?view=widget';

  if (!window.SM || !window.SM.ui || typeof window.SM.ui.createPortraitSidePane !== 'function') {
    console.error('[MobileWidgetPane] SM.ui.createPortraitSidePane is required before mobile-widget.js');
    return;
  }

  const widgetPane = window.SM.ui.createPortraitSidePane({
    url: WIDGET_URL,
    paneId: 'mobile-widget-sidepane',
    bodyId: 'mobile-widget-body',
    btnId: 'mobile-widget-btn',
    handleId: 'mobile-widget-resize-handle',
    refreshBtnId: 'mobile-widget-refresh-btn',
    closeBtnId: 'mobile-widget-close-btn',
    iframeId: 'mobile-widget-iframe',
    loaderId: 'mobile-widget-loader',
    iframeTitle: 'ويدجت الموبايل',
    loadingText: 'جارٍ تحميل الويدجت...',
    refreshToast: '🔄 تم تحديث الويدجت',
    storageWidthKey: 'sm_mobile_widget_width',
    sessionOpenKey: 'sm_mobile_widget_open_state',
    defaultWidth: 395,
    isFrameBlocked: (url) => /^https:\/\/ais-dev-/i.test(url || ''),
    popupWindowName: 'sm_mobile_widget_popup',
    onBeforeOpen: () => {
      if (typeof window.closeTasbeehPane === 'function') {
        window.closeTasbeehPane();
      }
    },
  });

  window.SM.ui.mobileWidget = widgetPane;
  window.openMobileWidgetPane = widgetPane.open;
  window.closeMobileWidgetPane = widgetPane.close;
  window.refreshMobileWidgetPane = widgetPane.refresh;
  window.toggleOrRefreshMobileWidgetPane = widgetPane.toggleOrRefresh;
  window.isMobileWidgetOpen = widgetPane.isOpen;
})();
