(function () {
  'use strict';
  var video = document.querySelector('.Cover_video__cpW9G video');
  if (!video) return;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.pause();
    return;
  }
  var play = video.play();
  if (play && typeof play.catch === 'function') {
    play.catch(function () {
      video.pause();
      video.setAttribute('data-autoplay-blocked', 'true');
      /* The poster remains visible; never show an endless loading layer. */
    });
  }
  video.addEventListener('error', function () {
    video.pause();
    video.setAttribute('data-video-failed', 'true');
  }, { once: true });
})();
