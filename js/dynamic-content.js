/* Public managed sections backed by the existing Cloudflare Worker + KV. */
(function () {
  'use strict';
  function safeImage(value) {
    try { var u = new URL(value, location.origin); return (u.protocol === 'https:' || u.origin === location.origin) ? u.href : ''; }
    catch (_) { return ''; }
  }
  function makeCard(post, lang) {
    var title = lang === 'en' ? (post.titleEn || post.titleAr) : (post.titleAr || post.titleEn);
    var desc = lang === 'en' ? (post.descEn || post.descAr) : (post.descAr || post.descEn);
    var el = document.createElement('article'); el.className = 'ap-managed-card';
    var src = safeImage(post.image || '');
    if (src) { var img = document.createElement('img'); img.src = src; img.alt = title || ''; img.loading = 'lazy'; el.appendChild(img); }
    var body = document.createElement('div'); body.className = 'ap-managed-card-body';
    var h = document.createElement('h3'); h.textContent = title || (lang === 'en' ? 'Update' : 'تحديث');
    var p = document.createElement('p'); p.textContent = desc || '';
    var a = document.createElement('a'); a.href = '/post.html?slug=' + encodeURIComponent(post.slug || post.id) + '&lang=' + lang; a.textContent = lang === 'en' ? 'Read more' : 'اقرأ المزيد';
    body.append(h, p, a); el.appendChild(body); return el;
  }
  function insertPoint(root, key) {
    if (key === 'news') {
      var headings = root.querySelectorAll('[class*="CardThumbnail_title"]');
      if (headings.length) {
        var node = headings[headings.length - 1];
        for (var i = 0; i < 6 && node.parentElement; i++) node = node.parentElement;
        if (node && node.parentNode) return { root: node.parentNode, before: node.nextSibling };
      }
    }
    var footer = root.querySelector('footer');
    return { root: root, before: footer || null };
  }
  function renderRoot(root, lang, sections, posts) {
    if (!root) return;
    sections.forEach(function (section) {
      if (section.enabled === false) return;
      var items = posts.filter(function (p) { return (p.sectionKey || 'news') === section.key; }).slice(0, 6);
      if (!items.length) return;
      var id = 'ap-managed-' + lang + '-' + String(section.key).replace(/[^a-z0-9_-]/gi, '-');
      if (root.querySelector('#' + id)) return;
      var block = document.createElement('section'); block.id = id; block.className = 'ap-managed-section'; block.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
      var h = document.createElement('h2'); h.textContent = lang === 'en' ? (section.titleEn || section.titleAr) : (section.titleAr || section.titleEn);
      var grid = document.createElement('div'); grid.className = 'ap-managed-grid';
      items.forEach(function (post) { grid.appendChild(makeCard(post, lang)); });
      block.append(h, grid);
      var point = insertPoint(root, section.key); point.root.insertBefore(block, point.before);
    });
  }
  function render(data) {
    var posts = Array.isArray(data.posts) ? data.posts : [];
    var sections = Array.isArray(data.sections) ? data.sections.slice() : [];
    sections.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var arPanel = document.getElementById('site-ar');
    var enPanel = document.getElementById('site-en');
    if (arPanel || enPanel) {
      renderRoot(arPanel, 'ar', sections, posts);
      renderRoot(enPanel, 'en', sections, posts);
    } else {
      var lang = (document.documentElement.lang || 'ar').toLowerCase().indexOf('en') === 0 ? 'en' : 'ar';
      renderRoot(document.getElementById('__next') || document.body, lang, sections, posts);
    }
  }
  fetch('/api/config', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('feed'); return r.json(); }).then(render).catch(function () {});
})();
