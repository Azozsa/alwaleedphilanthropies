/*
 * Alwaleed Philanthropies — durable local request navigation.
 * Next.js hydrates/replaces server-rendered markup. The previous version
 * inserted buttons before hydration, so React removed them moments later.
 * This script runs deferred and re-attaches the additions after hydration,
 * while observing later route/DOM updates without touching original widgets.
 */
(function () {
  'use strict';
  var REQUESTS = [
    { ar: 'تقديم الطلب', en: 'Submit a Request', href: '/submit-request.html' },
    { ar: 'الاستعلام عن الطلب', en: 'Track a Request', href: '/track-request.html' }
  ];

  function isArabic(node) {
    if (!node) return document.documentElement.lang === 'ar';
    var text = (node.textContent || '').slice(0, 500);
    return /الرئيسية|ابحث|من نحن|معًا من أجل الإنسان|نحن شركاء/.test(text) ||
      (node.closest && !!node.closest('.ar'));
  }

  function addHeroActions(cover) {
    if (!cover || cover.querySelector(':scope > .ap-hero-actions')) return;
    var arabic = isArabic(cover);
    var box = document.createElement('nav');
    box.className = 'ap-hero-actions';
    box.setAttribute('aria-label', arabic ? 'خدمات الطلبات' : 'Request services');
    REQUESTS.forEach(function (item, index) {
      var a = document.createElement('a');
      a.className = 'ap-hero-btn ' + (index === 0 ? 'ap-primary' : 'ap-secondary');
      a.href = item.href;
      a.textContent = arabic ? item.ar : item.en;
      box.appendChild(a);
    });
    // Append after the original video layer so the controls are always above it.
    cover.appendChild(box);
  }

  function addMenuLinks(list) {
    if (!list || list.querySelector('[data-ap-request-link="submit"]')) return;
    var arabic = isArabic(list);
    REQUESTS.forEach(function (item, index) {
      var li = document.createElement('li');
      li.className = 'Menu_localRequestLink ap-menu-request-link';
      li.setAttribute('data-ap-request-link', index === 0 ? 'submit' : 'track');
      var a = document.createElement('a');
      a.href = item.href;
      var span = document.createElement('span');
      span.textContent = arabic ? item.ar : item.en;
      a.appendChild(span);
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function ensureAdditions() {
    document.querySelectorAll('#cover').forEach(addHeroActions);
    document.querySelectorAll('.Menu_menuContent__bas7l .Menu_menuContainer__Xop_j ul').forEach(addMenuLinks);
  }

  function openChat() {
    var old = document.getElementById('ap-local-chat');
    if (old) { old.remove(); return; }
    var arabic = document.documentElement.lang === 'ar' || !!document.querySelector('.ChatBot_ar__eJgrL');
    var panel = document.createElement('section');
    panel.id = 'ap-local-chat';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', arabic ? 'خيارات المساعدة' : 'Help options');
    panel.innerHTML =
      '<div class="ap-chat-head"><strong>' + (arabic ? 'مساعد الوليد للإنسانية' : 'Alwaleed Philanthropies Help') + '</strong><button type="button" class="ap-chat-close" aria-label="' + (arabic ? 'إغلاق' : 'Close') + '">×</button></div>' +
      '<p class="ap-chat-intro">' + (arabic ? 'اختر الخدمة المطلوبة لتقديم الطلب أو متابعة حالته.' : 'Choose a service to submit a request or check its status.') + '</p>' +
      '<a class="ap-chat-option" href="/chat-submit.html">' + (arabic ? 'تقديم الطلب' : 'Submit a Request') + '<span aria-hidden="true">←</span></a>' +
      '<a class="ap-chat-option" href="/chat-track.html">' + (arabic ? 'الاستعلام عن الطلب' : 'Track a Request') + '<span aria-hidden="true">←</span></a>';
    document.body.appendChild(panel);
    panel.querySelector('.ap-chat-close').addEventListener('click', function () { panel.remove(); });
  }

  function start() {
    ensureAdditions();
    // React hydration may replace the initial HTML after DOMContentLoaded.
    // Re-add only our two small UI regions if that happens.
    if (window.MutationObserver) {
      var queued = false;
      var observer = new MutationObserver(function () {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(function () { queued = false; ensureAdditions(); });
      });
      observer.observe(document.getElementById('__next') || document.body, { childList: true, subtree: true });
    }
    // Capture the original chatbot trigger while leaving its visual button intact.
    document.addEventListener('click', function (event) {
      var trigger = event.target && event.target.closest ? event.target.closest('.ChatBot_cta__IGMGI') : null;
      if (!trigger) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      openChat();
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
