/* Small page behaviour that does not need 3D. */
(function () {
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* Count the finale numbers up when they come into view. */
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nums = document.querySelectorAll('.counters b[data-to]');
  if (reduced || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var el = e.target, to = +el.dataset.to, pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now();
      (function step(now) {
        var t = Math.min(1, (now - t0) / 1200), v = Math.round(to * (1 - Math.pow(1 - t, 3)));
        el.textContent = pre + v + suf;
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: 0.6 });
  nums.forEach(function (n) { io.observe(n); });
})();
