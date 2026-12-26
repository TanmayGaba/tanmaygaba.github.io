/* Page behaviour outside the 3D scene: menu, links, reveals, tilt, filters, counters. */
(function () {
  var doc = document, root = doc.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ---- mobile menu ---- */
  var menuBtn = $('#menuBtn'), nav = $('#nav');
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function () {
    var open = !nav.classList.contains('open');
    nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open));
  });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  doc.addEventListener('click', function (e) { if (!nav.contains(e.target) && e.target !== menuBtn) closeMenu(); });

  /* ---- every in-page link: open the target's details and flash it ---- */
  function arrive(id) {
    var t = doc.getElementById(id); if (!t) return;
    var d = t.tagName === 'DETAILS' ? t : $('details', t);
    if (d && t.closest('.timeline')) d.open = true;
    if (t.classList.contains('card')) { setFilter('all'); }
    if (t.classList.contains('card') || t.closest('.timeline')) {
      t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash');
    }
  }
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var t = doc.getElementById(id);
    if (!t) return;
    e.preventDefault();
    arrive(id);
    t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: t.classList.contains('chapter') ? 'start' : 'center' });
    history.replaceState(null, '', '#' + id);
  });
  window.goTo = function (id) { // used by the 3D scene when a layer is clicked
    var t = doc.getElementById(id); if (!t) return;
    arrive(id);
    t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: t.classList.contains('chapter') ? 'start' : 'center' });
  };
  if (location.hash) setTimeout(function () { arrive(location.hash.slice(1)); }, 300);

  /* ---- project filters (chips and the tags inside cards) ---- */
  var cards = $$('.card');
  function setFilter(f) {
    $$('.filters .chip').forEach(function (c) { var on = c.dataset.filter === f; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
    cards.forEach(function (c) { c.classList.toggle('is-hidden', f !== 'all' && c.dataset.tags.split(' ').indexOf(f) < 0); });
  }
  $$('.filters .chip, .tags button').forEach(function (b) {
    b.addEventListener('click', function () {
      setFilter(b.dataset.filter);
      if (b.closest('.tags')) $('#work').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---- copy email ---- */
  var copy = $('#copyMail');
  if (copy) copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'Copied \u2713'; setTimeout(function () { copy.textContent = 'Copy email'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText('tanmaygaba0024@gmail.com').then(done, function () { location.href = 'mailto:tanmaygaba0024@gmail.com'; });
    else location.href = 'mailto:tanmaygaba0024@gmail.com';
  });

  /* ---- scroll-linked bits: progress bar, header, back-to-top, timeline line, active nav ---- */
  var bar = $('#progress'), top = $('#topbar'), totop = $('#totop'), tl = $('#timeline'), story = $('#story');
  var navLinks = $$('#nav a[href^="#"]');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = root.scrollHeight - innerHeight, sy = scrollY;
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? sy / h : 0) + ')';
    var pastStory = story ? story.getBoundingClientRect().bottom < innerHeight * 0.5 : true;
    top.classList.toggle('solid', sy > 40 && pastStory);
    totop.classList.toggle('on', pastStory);
    if (tl && !reduced) {
      var r = tl.getBoundingClientRect();
      tl.style.setProperty('--tl', Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height)).toFixed(3));
    }
    var cur = null;
    navLinks.forEach(function (a) { var s = doc.getElementById(a.getAttribute('href').slice(1)); if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = a; });
    navLinks.forEach(function (a) { a.classList.toggle('active', a === cur); });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if (reduced || !('IntersectionObserver' in window)) {
    $$('.mini').forEach(function (m) { m.classList.add('in'); });
    return;
  }

  /* ---- reveal on scroll, staggered within each group ---- */
  $$('.cards, .grid3, .timeline').forEach(function (g) {
    $$('[data-reveal]', g).forEach(function (el, i) { el.style.setProperty('--d', (i % 3) * 0.1 + 's'); });
  });
  var rio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach(function (el) { rio.observe(el); });

  /* ---- the mini stack at the bottom drops in, then slowly turns ---- */
  var mini = $('#mini');
  if (mini) new IntersectionObserver(function (es, o) {
    if (!es[0].isIntersecting) return;
    mini.classList.add('in'); o.disconnect();
    setTimeout(function () { mini.classList.add('spin'); }, 1700);
  }, { threshold: 0.4 }).observe(mini);

  /* ---- 3D tilt + light that follows the pointer on project cards ---- */
  if (matchMedia('(hover: hover)').matches) cards.forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, yy = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg');
      c.style.setProperty('--rx', ((0.5 - yy) * 8).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--my', (yy * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* ---- count up the finale numbers ---- */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      var el = e.target, to = +el.dataset.to, pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now();
      (function step(now) {
        var t = Math.min(1, (now - t0) / 1200);
        el.textContent = pre + Math.round(to * (1 - Math.pow(1 - t, 3))) + suf;
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: 0.6 });
  $$('.counters b[data-to]').forEach(function (n) { cio.observe(n); });
})();
