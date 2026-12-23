/* V4: apply the Cloudflare country decision to current and dynamically added UI. */
(function () {
  'use strict';
  var blocked = false;
  var selectors = [
    'a[href*="submit-request"]', 'a[href*="track-request"]',
    'a[href*="chat-submit"]', 'a[href*="chat-track"]',
    'a[href*="/submit"]', 'a[href*="/track"]',
    '[data-ap-request-link]', '.ap-hero-actions',
    'button[data-service="application"]', 'button[data-service="tracking"]',
    '.ChatBot_cta__IGMGI', '#ap-local-chat'
  ].join(',');

  function hideServices() {
    if (!blocked) return;
    document.querySelectorAll(selectors).forEach(function (el) {
      el.hidden = true;
      el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('display', 'none', 'important');
      if (el.matches('a,button')) el.setAttribute('tabindex', '-1');
    });
    var form = document.querySelector('#requestForm, #trackForm');
    if (form) {
      form.hidden = true;
      form.setAttribute('aria-hidden', 'true');
    }
    if (!document.querySelector('.ap-geo-blocked')) {
      var notice = document.createElement('div');
      notice.className = 'ap-geo-blocked';
      notice.setAttribute('role', 'alert');
      notice.textContent = 'نعتذر، خدمات تقديم الطلبات والاستعلام غير متاحة حالياً من بلد اتصالك.';
      (form && (form.closest('.ap-card') || form.parentElement) || document.body).appendChild(notice);
    }
    document.documentElement.setAttribute('data-region-access', 'blocked');
  }

  fetch('/api/config', { cache: 'no-store', credentials: 'same-origin' })
    .then(function (response) {
      if (!response.ok) throw new Error('geo_config_unavailable');
      return response.json();
    })
    .then(function (data) {
      blocked = !!(data && data.isYemen && data.settings && data.settings.blockYemenAccess !== false);
      if (blocked) hideServices();
      else document.documentElement.setAttribute('data-region-access', 'allowed');
    })
    .catch(function () {
      /* UI remains available on lookup failure; the Worker still enforces the
         country restriction on submit/track APIs using Cloudflare's IP country. */
      document.documentElement.setAttribute('data-region-access', 'unknown');
    });

  if (window.MutationObserver) {
    var observer = new MutationObserver(function () { hideServices(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
  document.addEventListener('click', function (event) {
    if (!blocked) return;
    var target = event.target && event.target.closest ? event.target.closest(selectors) : null;
    if (target) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    }
  }, true);
})();
