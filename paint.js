/* Painted type: small brushes paint big headings letter by letter, and the
   "sketch to shipped" polaroid fills with colour as the zero-to-one dial moves.
   Runs before site.js so section headings leave the generic scroll reveal. */
(function () {
  var doc = document, root = doc.documentElement;
  if (!root.classList.contains('js') || !('IntersectionObserver' in window)) return;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var small = matchMedia('(max-width: 899px)').matches;
  var BRUSH = '<path class="br-h" d="M25 39 58 6"/><path class="br-e" d="M51 13 58 6"/><path class="br-f" d="M16.5 47.5 26 38"/><path class="br-t" d="M11 42.5 21.5 53Q12.5 58 2 62Q6 51.5 11 42.5Z"/>';

  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function whenSeen(el, fn, th) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: th });
    io.observe(el);
  }

  /* ---- split a heading into words and letters (the .mono number stays whole) ---- */
  function split(el) {
    var letters = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var w = doc.createElement('span'); w.className = 'pw'; w.setAttribute('aria-hidden', 'true');
            Array.from(part).forEach(function (ch) {
              var l = doc.createElement('span'); l.className = 'pl'; l.textContent = ch;
              w.appendChild(l); letters.push(l);
            });
            frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains('mono')) walk(n);
      });
    })(el);
    el.classList.add('paint-me');
    el._letters = letters;
  }

  /* ---- brushes ---- */
  var layer = doc.createElement('div');
  layer.className = 'brushes'; layer.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(layer);
  var jobs = [], running = false, last = 0;
  var BANDS = [[.3, 1], [.52, -1], [.74, 1]]; // each letter is painted in three rows, zig-zag
  var VARS = ['--a', '--b', '--c'];

  function at(l, t, now) {
    var r = l.getBoundingClientRect();
    var k = Math.min(2, Math.floor(t * 3)), bt = t * 3 - k, band = BANDS[k];
    var fx = band[1] > 0 ? bt : 1 - bt;
    return { x: r.left + r.width * (.12 + .76 * fx), y: r.top + r.height * band[0] + Math.sin(now / 45) * r.height * .035, dir: band[1] };
  }
  function setMask(l, t) {
    for (var k = 0; k < 3; k++) l.style.setProperty(VARS[k], (Math.max(0, Math.min(1, t * 3 - k)) * 135).toFixed(1) + '%');
  }
  function dry(l) {
    l.classList.add('done');
    VARS.forEach(function (v) { l.style.removeProperty(v); });
  }

  function paint(el, n, opts) {
    var letters = el._letters;
    if (!letters || el._painting) return;
    el._painting = true; el.classList.add('painting');
    var r = el.getBoundingClientRect(), widths = 0;
    letters.forEach(function (l) { widths += l.getBoundingClientRect().width; });
    var job = { el: el, letters: letters, q: 0, left: letters.length, brushes: [], opts: opts, avg: widths / letters.length || 1 };
    for (var i = 0; i < Math.min(n, letters.length); i++) {
      var b = doc.createElement('div'); b.className = 'brush';
      b.style.setProperty('--bs', opts.size + 'px');
      b.innerHTML = '<svg viewBox="0 0 64 64">' + BRUSH + '</svg>';
      layer.appendChild(b);
      job.brushes.push({
        el: b, used: false, gone: false, task: null, delay: i * 70, rot: -30 + 60 * Math.random(), dir: 1,
        x: opts.scatter ? innerWidth * (.06 + .88 * Math.random()) : r.left + r.width * Math.random(),
        y: opts.scatter ? innerHeight * (.12 + .78 * Math.random()) : r.top - 50 - 90 * Math.random()
      });
    }
    jobs.push(job);
    job.safety = setTimeout(function () { finish(job); }, 9000);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }

  function finish(job) {
    if (job.over) return;
    job.over = true; clearTimeout(job.safety);
    job.letters.forEach(function (l) { if (!l.classList.contains('done')) dry(l); });
    job.brushes.forEach(function (b) { b.el.remove(); });
    job.el.classList.remove('painting'); job.el.classList.add('painted');
    jobs.splice(jobs.indexOf(job), 1);
  }

  function step(job, b, dt, now) {
    if (b.gone) return;
    if (b.delay > 0) { b.delay -= dt; return; }
    var k = b.task;
    if (!k) {
      if (job.q < job.letters.length) {
        var l = job.letters[job.q++];
        k = b.task = { ph: 0, l: l, t: 0, fx: b.x, fy: b.y, dur: b.used ? 130 : (job.opts.scatter ? 720 : 480) };
        b.el.style.setProperty('--paint', getComputedStyle(l).color);
      } else {
        k = b.task = { ph: 2, t: 0, fx: b.x, fy: b.y, tx: b.x + (Math.random() < .5 ? -1 : 1) * (80 + 120 * Math.random()), ty: b.y - 160 - 80 * Math.random(), dur: 650 };
      }
    }
    k.t += dt / k.dur;
    var t = Math.min(1, k.t), e = ease(t), p;
    if (k.ph === 0) { // fly to the start of the letter
      p = at(k.l, 0, now);
      b.x = k.fx + (p.x - k.fx) * e; b.y = k.fy + (p.y - k.fy) * e - Math.sin(Math.PI * e) * (b.used ? 10 : 40);
      if (t >= 1) {
        var w = k.l.getBoundingClientRect().width / job.avg;
        b.task = { ph: 1, l: k.l, t: 0, dur: job.opts.ms * Math.max(.45, Math.min(1.5, w)) };
      }
    } else if (k.ph === 1) { // paint it, row by row
      setMask(k.l, t);
      p = at(k.l, t, now); b.x = p.x; b.y = p.y; b.dir = p.dir;
      if (t >= 1) {
        dry(k.l); b.used = true; b.task = null;
        if (!--job.left) job.el.classList.add('painted');
      }
    } else { // done: lift off and fade
      b.x = k.fx + (k.tx - k.fx) * e; b.y = k.fy + (k.ty - k.fy) * e;
      b.el.style.opacity = String(1 - e);
      if (t >= 1) { b.gone = true; b.el.remove(); }
    }
  }

  function tick(now) {
    var dt = Math.min(50, now - last); last = now;
    jobs.slice().forEach(function (job) {
      job.brushes.forEach(function (b) {
        step(job, b, dt, now);
        if (b.gone) return;
        var painting = b.task && b.task.ph === 1;
        var want = painting ? (b.dir > 0 ? -12 : 14) + Math.sin(now / 70) * 6 : b.rot;
        b.r = b.r == null ? want : b.r + (want - b.r) * .2;
        b.el.style.transform = 'translate(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px) rotate(' + b.r.toFixed(1) + 'deg)';
      });
      if (!job.left && job.brushes.every(function (b) { return b.gone; })) finish(job);
    });
    if (jobs.length) requestAnimationFrame(tick); else running = false;
  }

  /* ---- hero headline: painted once the loader lifts ---- */
  var h1 = $('.hero h1');
  if (h1) {
    split(h1);
    var started = false;
    var start = function () {
      if (started) return; started = true;
      setTimeout(function () {
        whenSeen(h1, function () { paint(h1, small ? 5 : 6, { ms: 280, size: small ? 50 : 70, scatter: true }); }, .4);
      }, 380);
    };
    if (root.classList.contains('loaded')) start();
    else {
      new MutationObserver(function (m, o) { if (root.classList.contains('loaded')) { o.disconnect(); start(); } })
        .observe(root, { attributes: true, attributeFilter: ['class'] });
      setTimeout(start, 6000);
    }
  }

  /* ---- section headings: painted as they scroll in ---- */
  $$('.sec-t').forEach(function (h) {
    h.removeAttribute('data-reveal');
    split(h);
    whenSeen(h, function () {
      paint(h, Math.max(2, Math.min(5, Math.round(h._letters.length / 3))), { ms: 280, size: small ? 44 : 58 });
    }, .6);
  });

  /* ---- sketch to shipped: pencil drawing first, then colour follows the dial ---- */
  var sk = $('#sketch');
  if (sk) {
    var color = $('.sk-color', sk), pencil = $('.sk-pencil', sk), brush = $('#skBrush'), state = $('#skState'), clipR = $('#skClipR');
    $$(':scope > *', color).forEach(function (n) { pencil.appendChild(n.cloneNode(true)); });
    $$('.u-phone, .u-shadow', pencil).forEach(function (n) { n.setAttribute('fill', 'url(#hatch)'); });
    $$('.u-screen', pencil).forEach(function (n) { n.setAttribute('fill', '#fbf4ea'); });
    brush.innerHTML = '<g transform="scale(.6) translate(-2 -62)">' + BRUSH + '</g>';

    var strokes = $$('.sk-strokes path', sk);
    var lens = strokes.map(function (p) { return p.getTotalLength(); });
    var total = lens.reduce(function (a, b) { return a + b; }, 0);
    strokes.forEach(function (p, i) { p.style.strokeDasharray = lens[i] + ' ' + (lens[i] + 40); });

    var target = 0, cur = 0, pencilT = 0, visible = false, drawing = false, skLast = 0;
    var render = function (now, moving) {
      var len = cur * total, acc = 0, head = null;
      strokes.forEach(function (p, i) {
        var c = Math.max(0, Math.min(lens[i], len - acc)); acc += lens[i];
        p.style.strokeDashoffset = c > 0 ? lens[i] - c : lens[i] + 20;
        if (!head && c < lens[i]) head = { p: p, c: c, i: i };
      });
      if (!head) head = { p: strokes[strokes.length - 1], c: lens[lens.length - 1], i: strokes.length - 1 };
      var pt = head.p.getPointAtLength(head.c);
      brush.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ') rotate(' + ((head.i % 2 ? 14 : -12) + Math.sin(now / 70) * 6).toFixed(1) + ')');
      brush.classList.toggle('on', moving);
      state.textContent = cur < .01 ? 'pencil sketch' : cur > .995 ? 'shipped \u2713' : 'painting ' + Math.round(cur * 100) + '%';
      sk.classList.toggle('shipped', cur > .995);
    };
    var frame = function (now) {
      var dt = Math.min(50, now - skLast); skLast = now;
      if (pencilT < 1) { pencilT = Math.min(1, pencilT + dt / 1300); clipR.setAttribute('width', (220 * ease(pencilT)).toFixed(1)); }
      var d = target - cur, moving = pencilT >= 1 && Math.abs(d) > 1e-3;
      if (moving) cur += (d > 0 ? 1 : -1) * Math.min(Math.abs(d), dt / 1000 * (Math.abs(d) > .3 ? .75 : .4));
      render(now, moving);
      if (visible && (pencilT < 1 || Math.abs(target - cur) > 1e-3)) requestAnimationFrame(frame);
      else { drawing = false; brush.classList.remove('on'); }
    };
    var kick = function () { if (visible && !drawing) { drawing = true; skLast = performance.now(); requestAnimationFrame(frame); } };

    clipR.setAttribute('width', '0');
    render(0, false);
    window.addEventListener('zto', function (e) { target = e.detail; kick(); });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }, { threshold: .35 }).observe(sk);
  }
})();
