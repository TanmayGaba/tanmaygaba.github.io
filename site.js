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

  /* ---- lumos / nox: type the word anywhere, or click the wand ---- */
  var veil = $('#veil'), note = $('#lumosNote'), typed = '', noteT = 0;
  function say(msg) { note.textContent = msg; note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(function () { note.classList.remove('on'); }, 2600); }
  function lumos(on) {
    if (root.classList.contains('lumos') === on) return;
    root.classList.toggle('lumos', on);
    say(on ? 'Lumos. Type nox or press Esc to put it out.' : 'Nox.');
  }
  window.addEventListener('pointermove', function (e) {
    veil.style.setProperty('--lx', e.clientX + 'px'); veil.style.setProperty('--ly', e.clientY + 'px');
    if (root.classList.contains('lumos') && !reduced && Math.random() < 0.35) {
      var sp = doc.createElement('i'); sp.className = 'spark';
      sp.style.left = e.clientX + 'px'; sp.style.top = e.clientY + 'px';
      sp.style.setProperty('--sx', (Math.random() * 30 - 15).toFixed(0) + 'px');
      sp.style.setProperty('--sy', (Math.random() * 30 + 10).toFixed(0) + 'px');
      doc.body.appendChild(sp); setTimeout(function () { sp.remove(); }, 900);
    }
  }, { passive: true });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { lumos(false); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-5);
    if (/lumos$/.test(typed)) { lumos(true); typed = ''; }
    else if (/nox$/.test(typed)) { lumos(false); typed = ''; }
  });
  var wandBtn = $('#wandBtn');
  if (wandBtn) wandBtn.addEventListener('click', function (e) {
    veil.style.setProperty('--lx', e.clientX + 'px'); veil.style.setProperty('--ly', e.clientY + 'px');
    lumos(!root.classList.contains('lumos'));
  });

  /* ---- badminton rally: the shuttle crosses the net; click for a smash ---- */
  var court = $('#court'), shuttle = $('#shuttle'), rallyTxt = $('#rally');
  if (court && shuttle) {
    var rs = 0, dir = 1, rally = 0, smash = false, last = 0, courtOn = false;
    var place = function (s, peak) {
      var x = 40 + 240 * s, y = 140 - Math.sin(Math.PI * s) * peak;
      var ang = Math.atan2(-Math.cos(Math.PI * s) * Math.PI * peak, 240 * dir) * 180 / Math.PI; // follows the arc
      if (dir < 0) x = 280 - 240 * s;
      shuttle.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
    };
    place(0.5, 105);
    court.addEventListener('click', function () { smash = true; });
    if (!reduced) {
      new IntersectionObserver(function (es) { courtOn = es[0].isIntersecting; if (courtOn) { last = performance.now(); requestAnimationFrame(rallyLoop); } }).observe(court);
      var rallyLoop = function (now) {
        var dt = Math.min(50, now - last); last = now;
        rs += dt / (smash ? 420 : 1300);
        if (rs >= 1) {
          rs = 0; dir = -dir;
          if (smash) { smash = false; rallyTxt.textContent = 'smash! rally ' + rally; rally = 0; }
          else { rally++; rallyTxt.textContent = 'rally ' + rally; }
        }
        place(rs, smash ? 55 : 105);
        if (courtOn) requestAnimationFrame(rallyLoop);
      };
    }
  }

  /* ---- football: click to kick; it bounces, spins and sometimes scores ---- */
  var pitch = $('#pitch'), ballEl = $('#ball'), kickTxt = $('#kicks');
  if (pitch && ballEl) {
    var b = { x: 60, y: 135, vx: 0, vy: 0, rot: 0 }, kicks = 0, goals = 0, moving = false, scored = false;
    var drawBall = function () { ballEl.setAttribute('transform', 'translate(' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + ') rotate(' + b.rot.toFixed(0) + ')'); };
    drawBall();
    var step = function () {
      b.vy += 0.45; b.x += b.vx; b.y += b.vy; b.rot += b.vx * 4;
      if (b.y > 135) { b.y = 135; b.vy *= -0.55; b.vx *= 0.82; if (Math.abs(b.vy) < 1.2) b.vy = 0; }
      if (b.x < 15) { b.x = 15; b.vx *= -0.6; }
      if (b.x > 305) { b.x = 305; b.vx *= -0.4; }
      if (!scored && b.x > 270 && b.y > 100) {
        scored = true; goals++; pitch.classList.remove('goal-flash'); void pitch.offsetWidth; pitch.classList.add('goal-flash');
        kickTxt.textContent = 'goal! ' + goals + ' from ' + kicks + (kicks === 1 ? ' kick' : ' kicks');
      }
      drawBall();
      if (Math.abs(b.vx) > 0.05 || b.vy !== 0 || b.y < 135) requestAnimationFrame(step); else moving = false;
    };
    pitch.addEventListener('click', function () {
      kicks++; scored = false;
      var toGoal = b.x < 200;
      b.vx = (toGoal ? 1 : -1) * (5.5 + Math.random() * 3.5); b.vy = -(7 + Math.random() * 4);
      kickTxt.textContent = 'kicks ' + kicks + (goals ? ' \u00b7 goals ' + goals : '');
      if (reduced) { b.x = toGoal ? 285 : 60; b.y = 135; b.vx = b.vy = 0; drawBall(); return; }
      if (!moving) { moving = true; requestAnimationFrame(step); }
    });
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

  /* ---- split the headline into words and the wordmark into letters ---- */
  var h1 = $('.hero h1'), wi = 0;
  function splitWords(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = doc.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
          var w = doc.createElement('span'), inner = doc.createElement('span');
          w.className = 'w'; inner.textContent = part; inner.style.setProperty('--i', wi++);
          w.appendChild(inner); frag.appendChild(w);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1) splitWords(n);
    });
  }
  if (h1) { h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim()); splitWords(h1); }
  var wm = $('#wordmark');
  if (wm) wm.innerHTML = wm.textContent.split('').map(function (c, i) {
    return c === ' ' ? ' ' : '<span class="ch" style="--i:' + i + '">' + c + '</span>';
  }).join('');

  /* ---- loader: counts 0.00 to 1.00, then the page opens ---- */
  function openPage() { root.classList.add('loaded'); }
  if (!root.classList.contains('js')) openPage();
  else {
    var ldNum = $('#ldNum'), ldBar = $('#ldBar'), t0 = performance.now(), loadedAt = 0;
    window.addEventListener('load', function () { loadedAt = performance.now(); });
    if (doc.readyState === 'complete') loadedAt = t0;
    (function tickLoader(now) {
      var target = loadedAt ? 1 : 0.85, t = Math.min(1, (now - t0) / 1100), v = Math.min(target, t * (loadedAt ? 1 : 0.85));
      if (loadedAt && t >= 1) v = 1;
      ldNum.textContent = v.toFixed(2); ldBar.style.transform = 'scaleX(' + v + ')';
      if (v >= 1) { setTimeout(openPage, 220); return; }
      if (now - t0 > 4500) { openPage(); return; }
      requestAnimationFrame(tickLoader);
    })(t0);
  }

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

  /* ---- the mini stack drops in, then turns slowly; drag it to spin ---- */
  var mini = $('#mini');
  if (mini) {
    var ms = $('.mini-stack', mini), rz = -38, vel = 0, spinning = false, drag = null, moved = false, miniOn = false;
    new IntersectionObserver(function (es) {
      miniOn = es[0].isIntersecting;
      if (miniOn && !mini.classList.contains('in')) { mini.classList.add('in'); setTimeout(function () { spinning = true; }, 1700); }
      if (miniOn) requestAnimationFrame(spinLoop);
    }, { threshold: 0.3 }).observe(mini);
    function spinLoop() {
      if (!drag) { rz += spinning ? 0.12 + vel : vel; vel *= 0.95; }
      ms.style.setProperty('--rz', rz.toFixed(2) + 'deg');
      if (miniOn) requestAnimationFrame(spinLoop);
    }
    mini.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, last: e.clientX }; moved = false; });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.last; drag.last = e.clientX;
      if (Math.abs(e.clientX - drag.x) > 5) moved = true;
      rz -= dx * 0.4; vel = -dx * 0.25;
    });
    window.addEventListener('pointerup', function () { drag = null; });
    mini.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  /* ---- story chapters: text slides in when each chapter arrives ---- */
  var chio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { threshold: 0.3 });
  $$('.chapter:not(.hero)').forEach(function (c) { chio.observe(c); });

  /* ---- wordmark letters rise when the footer arrives ---- */
  if (wm) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { wm.classList.add('in'); o.disconnect(); } }, { threshold: 0.3 }).observe(wm);

  /* ---- outlined ghost words drift sideways with scroll ---- */
  var ghosts = $$('.sec[data-ghost]').map(function (sec) {
    var g = doc.createElement('div'); g.className = 'ghost'; g.setAttribute('aria-hidden', 'true');
    g.textContent = sec.dataset.ghost; sec.insertBefore(g, sec.firstChild); return { sec: sec, g: g };
  });
  function driftGhosts() {
    ghosts.forEach(function (o) {
      var r = o.sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      o.g.style.setProperty('--gx', ((r.top + r.height / 2 - innerHeight / 2) * -0.35).toFixed(1) + 'px');
    });
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(driftGhosts); }, { passive: true });
  driftGhosts();

  /* ---- cursor ring + magnetic buttons (mouse only) ---- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var ring = $('#curRing'), curTxt = $('#curTxt'), cx = -100, cy = -100, rx = -100, ry = -100;
    window.addEventListener('pointermove', function (e) {
      cx = e.clientX; cy = e.clientY; ring.classList.add('on');
      var t = e.target.closest ? e.target : null;
      var lab = t && t.closest('[data-cursor]'), hotScene = t && t.id === 'scene' && t.classList.contains('hot');
      var label = hotScene ? 'open' : lab ? lab.getAttribute('data-cursor') : '';
      var link = !label && t && t.closest('a, button, summary');
      ring.classList.toggle('label', !!label); ring.classList.toggle('link', !!link);
      curTxt.textContent = label;
    }, { passive: true });
    doc.addEventListener('mouseleave', function () { ring.classList.remove('on'); });
    (function follow() {
      rx += (cx - rx) * 0.2; ry += (cy - ry) * 0.2;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      requestAnimationFrame(follow);
    })();

    $$('.btn, .chip, .ctab, .mark, .totop, .nav-cta, .menu').forEach(function (el) {
      el.classList.add('magnet');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx2', ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + 'px');
        el.style.setProperty('--my2', ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--mx2', '0px'); el.style.setProperty('--my2', '0px'); });
    });
  }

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
