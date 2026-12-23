/* V5: no IP-based exclusion or hidden notice. Eligibility should be published and assessed transparently. */
(function () {
  'use strict';
  document.querySelectorAll('.ap-geo-blocked').forEach(function (node) { node.remove(); });
  document.documentElement.removeAttribute('data-region-access');
})();
