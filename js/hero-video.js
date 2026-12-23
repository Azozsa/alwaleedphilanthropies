/* V5: lightweight local hero video with a local poster and safe autoplay fallback. */
(function () {
  'use strict';
  var video = document.querySelector('.Cover_video__cpW9G video');
  if (!video) return;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  if (!video.hasAttribute('poster')) video.poster = '/assets/media/hero-video-poster.jpg';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.pause();
    return;
  }
  var start = function () {
    var p = video.play();
    if (p && p.catch) p.catch(function () { video.pause(); });
  };
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { start(); io.disconnect(); }
    }, { rootMargin: '160px' });
    io.observe(video);
  } else { start(); }
  video.addEventListener('error', function () { video.pause(); }, { once: true });
})();
