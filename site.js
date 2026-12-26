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

  /* ---- zero to one: case tabs + flip card ---- */
  var CASES = {
    refunds: ['4 days', 'refund turnaround for insurer Care at pre-issuance', 'Same day', 'Instant Refunds live for Care at pre-issuance', 'Team Lead \u00b7 Policybazaar', '#exp-tl'],
    ocr: ['0%', 'of endorsement documents verified automatically', '47%', 'verified by OCR automatically, with processing TAT down 1 day', 'Associate Product Manager \u00b7 Policybazaar', '#work-ocr'],
    voice: ['Manual', 'RMs collected endorsement documents themselves', '25 RMs', 'moved to core lines of business by an outbound voice bot', 'Associate Product Manager \u00b7 Policybazaar', '#work-voice'],
    email: ['3 days', 'to resolve customer email requests', 'Same day', 'automated resolution for 3% of request volume', 'Associate Product Manager \u00b7 Policybazaar', '#work-email'],
    ahc: ['Agent-led', 'health check-up bookings depended on agents', '70%', 'of booked appointments now go through the PB App journey', 'Associate Product Manager \u00b7 Policybazaar', '#work-ahc']
  };
  var flip = $('#flip'), wrap = $('.case-wrap'), flipTimer = 0;
  function setFlip(one) { flip.classList.toggle('is-one', one); flip.setAttribute('aria-pressed', String(one)); }
  function showCase(key, animate) {
    var c = CASES[key]; if (!c) return;
    $$('.ctab').forEach(function (t) { var on = t.dataset.case === key; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', String(on)); });
    $('#c0big').textContent = c[0]; $('#c0txt').textContent = c[1];
    $('#c1big').textContent = c[2]; $('#c1txt').textContent = c[3];
    $('#cRole').textContent = c[4]; $('#cLink').setAttribute('href', c[5]);
    setFlip(false);
    if (animate && !reduced) { wrap.classList.remove('swap'); void wrap.offsetWidth; wrap.classList.add('swap'); }
    clearTimeout(flipTimer); flipTimer = setTimeout(function () { setFlip(true); }, reduced ? 0 : 900);
  }
  if (flip) {
    $$('.ctab').forEach(function (t) { t.addEventListener('click', function () { showCase(t.dataset.case, true); }); });
    flip.addEventListener('click', function () { clearTimeout(flipTimer); setFlip(!flip.classList.contains('is-one')); });
  }

  /* ---- zero to one: dial follows the step in the middle of the screen ---- */
  var steps = $$('#ztoSteps .step'), dial = $('.dial'), dialNum = $('#dialNum'), dialLbl = $('#dialLbl'), dialFg = $('#dialFg'), curStep = -1;
  function updateSteps() {
    if (!steps.length) return;
    var idx = 0;
    steps.forEach(function (st, i) { if (st.getBoundingClientRect().top < innerHeight * 0.55) idx = i; });
    if (idx === curStep) return;
    curStep = idx;
    steps.forEach(function (st, i) { st.classList.toggle('on', i === idx); st.classList.toggle('past', i < idx); });
    var v = parseFloat(steps[idx].dataset.v);
    dialNum.textContent = v.toFixed(1);
    dialLbl.textContent = steps[idx].dataset.l;
    dialFg.style.setProperty('--off', String(100 - v * 100));
    dial.classList.toggle('done', v === 1);
    if (!reduced) { dial.classList.remove('bump'); void dial.offsetWidth; dial.classList.add('bump'); }
  }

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
    updateSteps();
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if (reduced || !('IntersectionObserver' in window)) {
    $$('.mini').forEach(function (m) { m.classList.add('in'); });
    if (flip) setFlip(true);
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

  /* ---- flip the first case card when it scrolls into view ---- */
  if (flip) new IntersectionObserver(function (es, o) {
    if (!es[0].isIntersecting) return;
    o.disconnect(); clearTimeout(flipTimer); flipTimer = setTimeout(function () { setFlip(true); }, 700);
  }, { threshold: 0.6 }).observe(flip);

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
