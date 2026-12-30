/* Langalibalele Commuter Services — landing page behaviour */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Contact settings, confirmed by LCS. If they change, also update the
     matching numbers and addresses in index.html.
     Quote requests go to both the email and the WhatsApp line; lost and
     stolen property reports go to the WhatsApp line.
     ------------------------------------------------------------------ */
  var LCS = {
    email: 'info@langalibalele.co.za',
    phone: '079 697 5709',
    phoneIntl: '+27796975709',
    whatsapp: '27796975709'   // the same number for WhatsApp links: country code, no plus or spaces
  };

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function mailUrl(subject, body) {
    return 'mailto:' + LCS.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  // WhatsApp opens in a new tab so this page, and its next step, stays open behind it.
  // If the browser blocks the new tab, WhatsApp opens in this one instead.
  function openWhatsApp(text) {
    var url = 'https://wa.me/' + LCS.whatsapp + '?text=' + encodeURIComponent(text);
    var w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (err) { /* already cut off */ } }
    else window.location.href = url;
  }
  // Forms that send both ways (WhatsApp and email): tick the buttons already used and point to the rest
  function markSent(buttons, sent) {
    buttons.forEach(function (b) {
      var c = b.getAttribute('data-via');
      b.classList.toggle('is-sent', !!sent[c]);
      b.classList.toggle('is-next', !sent[c]);
    });
  }
  function listOf(names) {   // ['a', 'b', 'c'] -> 'a, b and c'
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || '';
  }
  function prettyDate(value) {
    if (!value) return '';
    var d = new Date(value + 'T00:00:00');
    if (isNaN(d)) return value;
    return d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function lines(pairs) {
    return pairs.filter(function (p) { return p[1]; }).map(function (p) { return p[0] + ': ' + p[1]; }).join('\n');
  }
  function validPhone(value) {   // a South African number: 0XX XXX XXXX or +27 XX XXX XXXX
    var d = value.replace(/\D/g, '');
    return (d.length === 10 && d.charAt(0) === '0') || (d.length === 11 && d.slice(0, 2) === '27');
  }

  /* ---------- Welcome intro ----------
     The script in <head> shows it on every load. Here it leaves when its clock animation
     ends, or straight away on any click, tap, key or scroll (none of which is blocked).
     The page opens through an iris centred on the moon in the logo. */
  (function () {
    var root = document.documentElement;
    var welcome = $('[data-welcome]');
    if (!welcome) return;
    if (!root.classList.contains('welcome-on')) { welcome.parentNode.removeChild(welcome); return; }
    window.lcsWelcome = true;   // tells the script in <head> that the exit is handled here
    var gone = false, skipOn = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    function done() {
      if (welcome.parentNode) welcome.parentNode.removeChild(welcome);
      root.classList.remove('welcome-on', 'welcome-hold');
    }
    function leave(quick) {
      if (gone) return;
      gone = true;
      skipOn.forEach(function (t) { window.removeEventListener(t, skip, true); });
      var core = $('.wl-core', welcome), r = core && core.getBoundingClientRect();
      if (r && r.width) {   // aim the iris at the moon exactly as laid out
        welcome.style.setProperty('--cx', (r.left + r.width / 2) + 'px');
        welcome.style.setProperty('--cy', (r.top + r.height / 2) + 'px');
      }
      welcome.classList.add('is-out');
      if (quick) welcome.classList.add('is-quick');
      root.classList.remove('welcome-hold');
      setTimeout(function () { welcome.classList.add('is-through'); }, 400);   // then clicks reach the page
      welcome.addEventListener('animationend', function (e) { if (e.target === welcome) done(); });
      setTimeout(done, quick ? 1100 : 1800);
    }
    function skip() { leave(true); }
    skipOn.forEach(function (t) { window.addEventListener(t, skip, { capture: true, passive: true }); });
    var clock = welcome.getAnimations && welcome.getAnimations({ subtree: true }).filter(function (a) { return a.animationName === 'wl-clock'; })[0];
    if (clock) clock.finished.then(function () { leave(false); }, function () {});
    // Fallback exit, timed from when the visitor can see the page (a background tab waits)
    var waited = root.classList.contains('welcome-wait');
    function fallback() { setTimeout(function () { leave(false); }, clock ? 5000 : waited ? 3200 : Math.max(600, 3200 - performance.now())); }
    if (!waited) fallback();
    else document.addEventListener('visibilitychange', function seen() {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', seen);
      fallback();
    });
  })();

  /* ---------- Header and floating logo ----------
     At the top: the full header. Once the visitor scrolls, the logo glides to the
     top centre and floats there as the menu button (a FLIP animation: measure the
     logo where it is, measure where it ends up, animate the difference). */
  var header = $('[data-header]');
  var brandImg = $('.brand-logo', header);
  var floatLogo = $('[data-float-logo]');
  var floatImg = floatLogo && $('img', floatLogo);
  var callFloat = $('.call-float');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var floating = false, flipToken = 0;
  var FLIP_MS = 750;

  function flipTo(fromRect, toEl) {
    // Place the floating logo so its image sits exactly over fromRect, then let it travel home.
    var to = toEl.getBoundingClientRect(), box = floatLogo.getBoundingClientRect();
    floatLogo.style.transformOrigin = (to.left - box.left) + 'px ' + (to.top - box.top) + 'px';
    return 'translate(' + (fromRect.left - to.left) + 'px,' + (fromRect.top - to.top) + 'px) scale(' + (fromRect.height / to.height) + ')';
  }
  function setFloating(on, instant) {
    floating = on;
    var token = ++flipToken;
    var animate = !instant && !reduceMotion;
    floatLogo.style.transition = 'none';
    floatLogo.style.transform = '';
    if (on) {
      var from = brandImg.getBoundingClientRect();
      header.classList.add('is-floating', 'brand-away');
      floatLogo.classList.add('is-visible');
      floatLogo.removeAttribute('aria-hidden');
      floatLogo.tabIndex = 0;
      if (!animate) { floatLogo.classList.add('is-settled'); return; }
      floatLogo.classList.toggle('is-settled', false);
      floatLogo.style.transform = flipTo(from, floatImg);
      void floatLogo.offsetWidth;
      floatLogo.style.transition = 'transform ' + FLIP_MS + 'ms cubic-bezier(.2, .7, .2, 1)';
      floatLogo.style.transform = '';
      setTimeout(function () { if (token === flipToken) floatLogo.classList.add('is-settled'); }, 200);
    } else {
      // The header returns; its own logo stays hidden until the floating one lands.
      header.classList.toggle('is-floating', false);
      floatLogo.classList.toggle('is-settled', false);
      floatLogo.setAttribute('aria-hidden', 'true');
      floatLogo.tabIndex = -1;
      if (document.activeElement === floatLogo) floatLogo.blur();
      var land = function () {
        if (token !== flipToken) return;
        floatLogo.classList.toggle('is-visible', false);
        floatLogo.style.transition = 'none';
        floatLogo.style.transform = '';
        header.classList.toggle('brand-away', false);
      };
      if (!animate) { land(); return; }
      var target = brandImg.getBoundingClientRect();
      var back = flipTo(target, floatImg);
      void floatLogo.offsetWidth;
      floatLogo.style.transition = 'transform ' + (FLIP_MS - 150) + 'ms cubic-bezier(.2, .7, .2, 1)';
      floatLogo.style.transform = back;
      setTimeout(land, FLIP_MS - 130);
    }
  }
  function onScroll(e) {
    var y = window.scrollY || window.pageYOffset;
    if (floatLogo) {
      if (!floating && y > 140) setFloating(true, !e);
      else if (floating && y < 70) setFloating(false, !e);
    }
    if (callFloat) callFloat.classList.toggle('is-visible', y > window.innerHeight * 0.6);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Frame shine ----------
     The glint follows the part of the gold frame that is on screen. Its box matches the
     frame but never reaches more than a little past the screen edges, so mid-page the
     light runs down one side and up the other, and near the top and bottom it also
     sweeps the rounded corners and the edge between them. */
  var siteFrame = $('.site-frame'), shine = $('.frame-shine');
  if (siteFrame && shine && !reduceMotion && getComputedStyle(shine).display !== 'none') {
    var shineGlint = $('.frame-shine-glint', shine), SHINE_OFF = 72;
    // Scroll events already arrive at most once a frame, so this runs straight from them
    var placeShine = function () {
      var r = siteFrame.getBoundingClientRect();
      var top = Math.max(r.top, -SHINE_OFF), bottom = Math.min(r.bottom, window.innerHeight + SHINE_OFF);
      shine.style.top = top + 'px';
      shine.style.left = r.left + 'px';
      shine.style.width = r.width + 'px';
      shine.style.height = Math.max(bottom - top, 0) + 'px';
    };
    var paceShine = function () {
      // A calm, even pace on every screen: about 450px of frame a second
      var perimeter = 2 * (window.innerWidth + window.innerHeight);
      shineGlint.style.animationDuration = Math.min(Math.max(perimeter / 450, 7), 14).toFixed(2) + 's';
      placeShine();
    };
    paceShine();
    window.addEventListener('scroll', placeShine, { passive: true });
    window.addEventListener('resize', paceShine);
  }

  /* ---------- How can we help: photo cards ----------
     With a mouse or trackpad the photo drifts a few pixels against the pointer and a
     soft light follows it. Touch screens and reduced motion keep the cards still. */
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.path-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--px', (x * 2 - 1).toFixed(3));
        card.style.setProperty('--py', (y * 2 - 1).toFixed(3));
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.removeProperty('--px');
        card.style.removeProperty('--py');
      });
    });
  }

  /* ---------- Logo dots ----------
     The dot fans only animate while they are on screen. */
  var dotFans = $$('.dot-fan');
  if (dotFans.length && 'IntersectionObserver' in window) {
    var fanIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { entry.target.classList.toggle('is-live', entry.isIntersecting); });
    }, { rootMargin: '80px 0px' });
    dotFans.forEach(function (f) { fanIo.observe(f); });
  } else {
    dotFans.forEach(function (f) { f.classList.add('is-live'); });
  }
  // With a mouse, the dots near the pointer swell, like a light passing over them. Each section
  // swells only its own corner fans (not the small fan inside the permit card in Our standards).
  if (dotFans.length && !reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var DOT_REACH = 150;
    $$('.paths, .standards').forEach(function (section) {
      var fanDots = dotFans.filter(function (svg) { return svg.parentNode === section; }).map(function (svg) {
        return {
          svg: svg, w: svg.viewBox.baseVal.width,
          dots: $$('circle', svg).map(function (c) { return { el: c, x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), s: 1 }; })
        };
      });
      if (!fanDots.length) return;
      var swellDots = function (px, py) {
        fanDots.forEach(function (f) {
          var r = f.svg.getBoundingClientRect();
          if (!r.width) return;
          var k = r.width / f.w;
          f.dots.forEach(function (d) {
            var dx = r.left + d.x * k - px, dy = r.top + d.y * k - py;
            var near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / DOT_REACH);
            var s = 1 + near * near * 0.9;
            if (Math.abs(s - d.s) > 0.01) { d.s = s; d.el.style.scale = s.toFixed(3); }
          });
        });
      };
      section.addEventListener('pointermove', function (e) { swellDots(e.clientX, e.clientY); });
      section.addEventListener('pointerleave', function () { swellDots(-9999, -9999); });
    });
  }

  /* ---------- Quote form backdrop ----------
     The soft lights behind the glass quote form drift only while it is on screen. */
  var qqWrap = $('.quickquote-wrap');
  if (qqWrap && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      qqWrap.classList.toggle('is-live', entries[0].isIntersecting);
    }).observe(qqWrap);
  } else if (qqWrap) {
    qqWrap.classList.add('is-live');
  }

  /* ---------- Private hire: the words band and emblem move only while the section is on screen ---------- */
  var hireSec = $('.hire');
  if (hireSec && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { hireSec.classList.toggle('is-live', entries[0].isIntersecting); }).observe(hireSec);
  } else if (hireSec) { hireSec.classList.add('is-live'); }

  /* ---------- Occasion gallery: the panel under the pointer or focus opens ----------
     A short pause stops panels flicking open as the pointer sweeps across them.
     Touch skips this: a tap goes straight to the quote with the occasion picked. */
  var occList = $('.occasions');
  if (occList) {
    var occItems = $$('.occ', occList), occTimer = null;
    var openOcc = function (li) {
      occItems.forEach(function (x) { x.classList.toggle('is-open', x === li); });
    };
    occItems.forEach(function (li) {
      li.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        clearTimeout(occTimer);
        occTimer = setTimeout(function () { openOcc(li); }, 90);
      });
      li.addEventListener('pointerleave', function () { clearTimeout(occTimer); });
      li.addEventListener('focusin', function () { clearTimeout(occTimer); openOcc(li); });
    });
  }

  /* ---------- How it works: the explainer film ----------
     A 21-second loop drawn in HTML and SVG. The timeline below writes a few CSS custom
     properties on single elements (--a in, --z out, --x travel, --p press, --c change) and
     the stylesheet turns them into movement. It plays only while the film is on screen,
     waits for a press with reduced motion, and the chapter list jumps to each step. */
  var film = $('[data-film]');
  if (film) (function () {
    var stage = $('.film-stage', film);
    var toggle = $('[data-film-toggle]', film);
    var chapters = $$('.film-chapters .chapter');
    var LOOP = 21;
    var CHAPTERS = [[0, 6.8, 5.25], [6.8, 13.6, 13.05], [13.6, LOOP, 18.1]];   // start, end, still frame
    var ease = {
      lin: function (p) { return p; },
      settle: function (p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); },
      out: function (p) { return 1 - Math.pow(1 - p, 3); },
      glide: function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
      exit: function (p) { return p * p * p; },
      // four settled steps: the calendar checks one day at a time
      step4: function (p) { var s = p * 4, i = Math.min(Math.floor(s), 3); return (i + ease.settle(Math.min((s - i) * 1.25, 1))) / 4; },
      // out and back with a small rebound: a body settling on its springs (ends at 0)
      bump: function (p) { return Math.sin(p * Math.PI * 2) * Math.exp(-3.2 * p) / .53; }
    };

    var tracks = [], texts = [], flags = [];
    function trackFor(el, prop) {
      for (var i = 0; i < tracks.length; i++) if (tracks[i].el === el && tracks[i].prop === prop) return tracks[i];
      var tr = { el: el, prop: prop, segs: [], last: null };
      tracks.push(tr);
      return tr;
    }
    // c(selector, property, start, duration, options): move a property from 0 to 1 (or o.from to o.to)
    function c(sel, prop, t0, dur, o) {
      o = o || {};
      $$(sel, stage).forEach(function (el, i) {
        var s = t0 + i * (o.st || 0);
        trackFor(el, prop).segs.push({ t0: s, t1: s + dur, e: ease[o.e || 'settle'], from: o.from == null ? 0 : o.from, to: o.to == null ? 1 : o.to });
      });
    }
    function text(sel, fn) { $$(sel, stage).forEach(function (el) { texts.push({ el: el, fn: fn, full: el.textContent, last: null }); }); }
    function type(sel, t0, dur) {
      text(sel, function (t, full) { return t < t0 ? '' : full.slice(0, Math.round(Math.min((t - t0) / dur, 1) * full.length)); });
    }
    function count(sel, t0, dur, n, suffix) {
      text(sel, function (t) { return t < t0 ? '' : Math.max(1, Math.round(ease.out(Math.min((t - t0) / dur, 1)) * n)) + suffix; });
    }
    function steps(sel, list) {
      text(sel, function (t) { var v = list[0][1]; list.forEach(function (s) { if (t >= s[0]) v = s[1]; }); return v; });
    }
    function flag(sel, cls, t0, t1) { $$(sel, stage).forEach(function (el) { flags.push({ el: el, cls: cls, t0: t0, t1: t1, last: null }); }); }
    function titleIn(sel, t0) {
      c(sel + ' .fs-num', '--a', t0, .55);
      c(sel + ' .mr > span', '--a', t0 + .05, .8, { st: .09 });
      c(sel + ' .fs-sub', '--a', t0 + .4, .7);
    }
    function titleOut(sel, t0) {
      c(sel + ' .fs-num', '--z', t0, .3, { e: 'exit' });
      c(sel + ' .mr > span', '--z', t0, .32, { e: 'exit', st: .04 });
      c(sel + ' .fs-sub', '--z', t0, .28, { e: 'exit' });
    }
    function field(sel, t0, dur) {
      flag(sel, 'is-typing', t0, t0 + dur + .15);
      c(sel + ' .fs-rule', '--a', t0, dur + .1, { e: 'glide' });       // gold underline draws as it fills
      c(sel + ' .fs-rule', '--z', t0 + dur + .25, .4, { e: 'lin' });   // then settles to navy
    }

    // The loop opens from, and closes to, the plain ground
    c('.fs-world', '--a', 0, .45, { e: 'lin' });
    c('.fs-world', '--z', 20.55, .45, { e: 'lin' });
    steps('.fs-step', [[0, '01'], [6.8, '02'], [13.6, '03']]);

    // 01 Share your trip: the request fills in, field by field, and is sent
    titleIn('.fs-t1', .15);
    c('.fs-trip', '--a', .35, .9);
    field('.fs-f1', 1.1, .7);   type('.fs-f1 .fs-typed', 1.15, .62);
    field('.fs-f2', 1.95, .75); type('.fs-f2 .fs-typed', 2.0, .66);
    field('.fs-f3', 2.85, .9);  type('.fs-f3 .fs-typed', 2.9, .82);
    field('.fs-f4', 3.95, .55); count('.fs-f4 .fs-count', 4.0, .5, 60, ' people');
    c('.fs-pick', '--a', 4.7, .35, { e: 'out' });
    c('.fs-send', '--p', 5.35, .12, { e: 'out' });
    c('.fs-send', '--p', 5.47, .3, { from: 1, to: 0 });
    c('.fs-send', '--c', 5.38, .3, { e: 'out' });
    c('.fs-send .icon', '--x', 5.35, .5);
    c('.fs-trip', '--z', 5.95, .45, { e: 'glide' });
    titleOut('.fs-t1', 6.45);

    // 02 Get your quote: the request reaches LCS, the date is checked, the quote goes out
    c('.fs-ticket', '--a', 6.1, .4);
    c('.fs-hub', '--a', 6.4, .6);
    c('.fs-route-line', '--a', 6.5, .6, { e: 'glide' });
    titleIn('.fs-t2', 6.85);
    c('.fs-ticket', '--x', 6.95, .8, { e: 'glide' });
    c('.fs-ticket', '--z', 7.55, .22, { e: 'exit' });
    c('.fs-hub-ring circle', '--a', 7.65, .6, { e: 'glide' });
    c('.fs-hub-label', '--a', 7.85, .45);
    c('.fs-route-line', '--z', 8.7, .3, { e: 'exit' });
    c('.fs-hub', '--z', 8.7, .3, { e: 'exit' });
    c('.fs-cal', '--a', 8.9, .6);
    c('.fs-days > span', '--a', 9.0, .45, { st: .04 });
    c('.fs-cal-pick', '--a', 9.4, .2, { e: 'lin' });
    c('.fs-cal-pick', '--x', 9.45, .85, { e: 'step4' });
    c('.fs-day-pick b', '--c', 10.25, .25, { e: 'out' });
    c('.fs-avail', '--a', 9.3, .5);
    c('.fs-avail', '--c', 10.35, .35, { e: 'out' });
    c('.fs-cal', '--z', 11.45, .3, { e: 'exit' });
    c('.fs-quote', '--a', 11.6, .65);
    c('.fs-quote-rows > div', '--a', 11.8, .45, { st: .08 });
    c('.fs-chan-phone', '--a', 12.45, .3, { e: 'out' });
    c('.fs-chan-mail', '--a', 12.7, .3, { e: 'out' });
    titleOut('.fs-t2', 13.25);

    // 03 Confirm and travel: the quote is accepted, the gold line becomes the road, the bus arrives
    titleIn('.fs-t3', 13.65);
    c('.fs-sent', '--z', 13.7, .25, { e: 'exit' });
    c('.fs-accept', '--a', 13.85, .4);
    c('.fs-tap', '--a', 14.55, .55, { e: 'out' });
    c('.fs-accept', '--p', 14.55, .12, { e: 'out' });
    c('.fs-accept', '--p', 14.67, .3, { from: 1, to: 0 });
    c('.fs-accept', '--c', 14.65, .35, { e: 'out' });
    c('.fs-quote', '--z', 15.45, .3, { e: 'exit' });
    c('.fs-road', '--on', 15.55, .25, { e: 'lin' });
    c('.fs-t3', '--x', 15.4, .9, { e: 'glide' });
    c('.fs-yellow', '--a', 15.6, .9, { e: 'glide' });                // the gold line becomes the road's yellow line
    c('.fs-sun', '--a', 15.7, 2.4, { e: 'glide' });
    // tracking shot: the coach and the scenery decelerate together, so the camera seems to follow it in
    c('.fs-bus, .fs-bus-body, .fs-wheel, .fs-pan', '--a', 15.85, 1.6, { e: 'out' });
    c('.fs-bus-body', '--k', 16.95, 1.1, { e: 'bump' });              // the nose dips as it brakes
    c('.fs-bus-sheen', '--x', 17.2, 1.4, { e: 'glide' });             // one slow reflection across the coach
    c('.fs-tag-bus', '--a', 17.15, .45);
    c('.fs-tag-driver', '--a', 17.4, .45);
    c('.fs-tag', '--z', 18.4, .25, { e: 'exit' });
    titleOut('.fs-t3', 18.4);
    c('.fs-bus-body', '--k', 18.5, .9, { e: 'bump', to: -.6 });       // and lifts as it pulls away
    c('.fs-bus, .fs-wheel', '--z', 18.55, 1.05, { e: 'exit' });
    titleIn('.fs-tend', 18.85);

    tracks.forEach(function (tr) { tr.segs.sort(function (a, b) { return a.t0 - b.t0; }); });
    function valueAt(segs, t) {
      var v = segs[0].from;
      for (var i = 0; i < segs.length && t >= segs[i].t0; i++) {
        var s = segs[i];
        v = s.from + (s.to - s.from) * s.e(t >= s.t1 ? 1 : (t - s.t0) / (s.t1 - s.t0));
      }
      return v;
    }
    var bars = chapters.map(function (li) { return { li: li, bar: $('.chapter-bar i', li), btn: $('.chapter-btn', li), prog: null, on: null }; });
    function render(t) {
      tracks.forEach(function (tr) {
        var v = Math.round(valueAt(tr.segs, t) * 10000) / 10000;
        if (v !== tr.last) { tr.el.style.setProperty(tr.prop, v); tr.last = v; }
      });
      texts.forEach(function (tx) { var s = tx.fn(t, tx.full); if (s !== tx.last) { tx.el.textContent = s; tx.last = s; } });
      flags.forEach(function (f) { var on = t >= f.t0 && t < f.t1; if (on !== f.last) { f.el.classList.toggle(f.cls, on); f.last = on; } });
      bars.forEach(function (b, i) {
        var ch = CHAPTERS[i], p = Math.round(Math.max(0, Math.min(1, (t - ch[0]) / (ch[1] - ch[0]))) * 1000) / 1000;
        var on = t >= ch[0] && t < ch[1];
        if (p !== b.prog) { b.bar.style.setProperty('--prog', p); b.prog = p; }
        if (on !== b.on) { b.li.classList.toggle('is-active', on); on ? b.btn.setAttribute('aria-current', 'step') : b.btn.removeAttribute('aria-current'); b.on = on; }
      });
    }

    // Player: runs while wanted (not paused), on screen and the tab is visible
    var t = reduceMotion ? CHAPTERS[0][2] : 0, wanted = !reduceMotion, onScreen = false, loop = 0;
    function sync() {
      var go = wanted && onScreen && !document.hidden;
      if (go && !loop) {
        var id = loop = requestAnimationFrame(function tick(now) {
          if (loop !== id) return;
          if (tick.last) t = (t + Math.min(now - tick.last, 100) / 1000) % LOOP;
          tick.last = now;
          render(t);
          id = loop = requestAnimationFrame(tick);
        });
      } else if (!go && loop) {
        cancelAnimationFrame(loop);
        loop = 0;
      }
      film.classList.toggle('is-paused', !wanted);
      toggle.setAttribute('aria-label', wanted ? 'Pause the animation' : 'Play the animation');
    }
    toggle.addEventListener('click', function () { wanted = !wanted; sync(); });
    bars.forEach(function (b, i) {
      b.btn.addEventListener('click', function () {
        if (loop) { cancelAnimationFrame(loop); loop = 0; }
        t = wanted ? CHAPTERS[i][0] : CHAPTERS[i][2];
        render(t);
        sync();
      });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[entries.length - 1].intersectionRatio >= .35;
        sync();
      }, { threshold: [0, .35] }).observe(film);
    } else {
      onScreen = true;
    }
    document.addEventListener('visibilitychange', sync);
    render(t);
    sync();
    // For checking frames by hand (and in tests): lcsFilm.seek(12) pauses on that second
    window.lcsFilm = {
      seek: function (s) { wanted = false; sync(); t = s % LOOP; render(t); },
      play: function () { wanted = true; sync(); },
      time: function () { return t; }
    };
  })();

  /* ---------- Site menu ---------- */
  var menu = $('#site-menu');
  var menuButtons = $$('[data-menu-open]');
  function setExpanded(open) { menuButtons.forEach(function (b) { b.setAttribute('aria-expanded', String(open)); }); }
  function openMenu() {
    if (!menu || typeof menu.showModal !== 'function' || menu.open) return;
    menu.showModal();
    document.documentElement.classList.add('menu-open');
    setExpanded(true);
    track('menu_open', { from: floating ? 'floating_logo' : 'menu_button' });
  }
  if (menu) {
    var pendingHash = null;
    menuButtons.forEach(function (b) { b.addEventListener('click', openMenu); });
    menu.addEventListener('close', function () {
      document.documentElement.classList.toggle('menu-open', false);
      setExpanded(false);
      // Scroll only once the page is unlocked, so the glide is never cut short
      var hash = pendingHash;
      pendingHash = null;
      if (!hash) return;
      var behavior = reduceMotion ? 'auto' : 'smooth';
      if (hash === '#top') window.scrollTo({ top: 0, behavior: behavior });
      else document.querySelector(hash).scrollIntoView({ behavior: behavior, block: 'start' });
      if (history.replaceState) history.replaceState(null, '', hash);
    });
    $('[data-menu-close]', menu).addEventListener('click', function () { menu.close(); });
    // Links close the menu first, then glide to their section
    $$('[data-menu-link]', menu).forEach(function (a) {
      a.addEventListener('click', function (e) {
        var hash = a.getAttribute('href');
        if (hash !== '#top' && !document.querySelector(hash)) return;
        e.preventDefault();
        pendingHash = hash;
        menu.close();
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Our standards: four live cards ----------
     Each card plays once when most of it is on screen, by adding s1, s2… in turn (the CSS
     draws each step), then ticks its box in the bar. Resting the mouse on a card, or tapping
     it, plays it again. The departures board keeps time while it is on screen, and so does
     the emblem pattern behind the section. With reduced motion nothing moves: every card
     stays in its finished state and the pattern stands still. */
  var stdSec = $('[data-standards]');
  if (stdSec && !reduceMotion && 'IntersectionObserver' in window) (function () {
    var cards = $$('[data-std]', stdSec), bar = $('.std-bar', stdSec);
    var CHECK = '<svg class="icon"><use href="#i-check"/></svg>';
    var STEPS = { cred: [0, 950, 1750, 2600], report: [0, 450, 1900, 2800, 3800], bio: [0, 800, 1450, 2750] };   // bio: terminals, CRM clock-in, fingerprint scan, depot staff listed
    var defects = ['Passenger window latch loose', 'Interior light flickering', 'Wiper blade worn', 'Mirror bracket loose'], di = 0;
    var finished = {};
    bar.classList.add('js-std');

    function tick(name) {
      if (finished[name]) return;
      finished[name] = true;
      var box = $('[data-check="' + name + '"]', bar);
      if (box) box.classList.add('is-done');
      if (Object.keys(finished).length === cards.length) bar.classList.add('is-cleared');
    }
    function clear(card) {
      (card._t || []).forEach(clearTimeout);
      clearInterval(card._iv);
      card._t = [];
      for (var i = 1; i <= 6; i++) card.classList.remove('s' + i);
      card.classList.remove('is-typing');
    }
    function typeDefect(card) {
      var el = $('[data-report-text]', card), text = defects[di++ % defects.length], n = 0;
      card.classList.add('is-typing');
      card._iv = setInterval(function () {
        el.textContent = text.slice(0, ++n);
        if (n >= text.length) { clearInterval(card._iv); card.classList.remove('is-typing'); }
      }, 1250 / text.length);
    }
    function play(card) {
      var name = card.getAttribute('data-std');
      if (name === 'board') { board.start(); return; }
      if (card._busy) return;
      var again = card._played;
      clear(card);
      card._busy = card._played = true;
      var wait = again ? 600 : 0;   // a replay first lets the finished state fade back
      STEPS[name].forEach(function (ms, k) {
        card._t.push(setTimeout(function () {
          card.classList.add('s' + (k + 1));
          if (name === 'report' && k === 0) { $('[data-report-text]', card).textContent = ''; card.classList.add('is-typing'); }
          if (name === 'report' && k === 1) typeDefect(card);
        }, wait + ms));
      });
      var last = STEPS[name][STEPS[name].length - 1];
      card._t.push(setTimeout(function () { card._busy = false; tick(name); }, wait + last + 700));
    }

    // Departures board: one minute every 0.7s; a bus boards four minutes before it leaves
    var board = (function () {
      var card = $('[data-std="board"]', stdSec);
      if (!card) return { start: function () {}, stop: function () {} };
      var clockEl = $('[data-board-clock]', card), list = $('[data-board-rows]', card);
      var routes = ['Route 03', 'Route 01', 'Route 04', 'Route 02', 'Route 05', 'Route 06'];
      var now = 5 * 60 + 16, next = 5 * 60 + 10, ri = 0, rows = [], timer = null;
      function fmt(m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
      function addRow(slot) {
        var li = document.createElement('li');
        li.className = 'board-row';
        li.style.setProperty('--slot', slot);
        li.innerHTML = '<b>' + fmt(next) + '</b><span>' + routes[ri++ % routes.length] + '</span><em></em>';
        list.appendChild(li);
        rows.push({ t: next, el: li });
        next += 10;
        return li;
      }
      function paint() {
        rows.forEach(function (r) {
          var st = r.t <= now ? 'departed' : r.t - now <= 4 ? 'boarding' : 'ontime';
          if (r.st === st) return;
          r.st = st;
          r.el.classList.toggle('is-departed', st === 'departed');
          r.el.classList.toggle('is-boarding', st === 'boarding');
          $('em', r.el).innerHTML = st === 'departed' ? CHECK + 'Departed' : st === 'boarding' ? 'Boarding' : 'On time';
        });
      }
      list.innerHTML = '';
      for (var i = 0; i < 4; i++) addRow(i);
      paint();
      function step() {
        now++;
        clockEl.textContent = fmt(now);
        clockEl.classList.remove('is-tick'); void clockEl.offsetWidth; clockEl.classList.add('is-tick');
        var before = rows.filter(function (r) { return r.st === 'departed'; }).length;
        paint();
        var departed = rows.filter(function (r) { return r.st === 'departed'; }).length;
        if (departed > before) tick('board');
        if (departed > 1) {   // keep one departed bus on top: the board moves up a row
          var old = rows.shift();
          old.el.classList.add('is-gone');
          old.el.style.setProperty('--slot', -1);
          setTimeout(function () { if (old.el.parentNode) old.el.parentNode.removeChild(old.el); }, 900);
          rows.forEach(function (r, k) { r.el.style.setProperty('--slot', k); });
          var li = addRow(4);
          void li.offsetWidth;
          li.style.setProperty('--slot', 3);
          paint();
        }
      }
      return {
        start: function () { if (!timer) timer = setInterval(step, 700); },
        stop: function () { clearInterval(timer); timer = null; },
        step: step
      };
    })();

    var pattern = $('.std-pattern', stdSec);
    if (pattern) new IntersectionObserver(function (entries) {
      pattern.classList.toggle('is-live', entries[0].isIntersecting);
    }).observe(stdSec);

    stdSec.classList.add('std-prep');   // hide the visuals without a fade, ready to play
    cards.forEach(function (card) { if (card.getAttribute('data-std') !== 'board') card.classList.add('js-std'); });
    void stdSec.offsetWidth;
    stdSec.classList.remove('std-prep');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var card = e.target, isBoard = card.getAttribute('data-std') === 'board';
        if (e.isIntersecting && e.intersectionRatio >= .45) { if (isBoard || !card._played) play(card); }
        else if (isBoard && !e.isIntersecting) board.stop();
      });
    }, { threshold: [0, .45] });
    cards.forEach(function (card) { io.observe(card); });

    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    cards.forEach(function (card) {
      var dwell, cred = $('.cred', card);
      card.addEventListener('click', function () { if (card._played) play(card); });
      if (!finePointer) return;
      card.addEventListener('pointerenter', function () { dwell = setTimeout(function () { if (card._played) play(card); }, 450); });
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        if (cred) {   // the permit card leans toward the pointer
          var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          cred.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg');
          cred.style.setProperty('--rx', (y * -12).toFixed(2) + 'deg');
        }
      });
      card.addEventListener('pointerleave', function () {
        clearTimeout(dwell);
        if (cred) { cred.style.setProperty('--ry', '0deg'); cred.style.setProperty('--rx', '0deg'); }
      });
    });
    window.lcsStandards = { play: play, board: board, cards: cards };   // for checking in the console
  })();

  /* ---------- Dates: no trips in the past ---------- */
  var now = new Date();
  var today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $$('[data-min-today]').forEach(function (el) { el.min = today; });

  /* ---------- Year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = now.getFullYear(); });

  /* ---------- Pre-filled commuter emails ---------- */
  var mailTemplates = {
    enquiry: ['Website enquiry', 'Hello LCS,\n\n\n\nName:\nMobile number:'],
    feedback: ['Trip feedback', 'Hello LCS, I would like to give feedback on a trip.\n\nDate of trip:\nRoute:\nFleet number (on the front of the bus):\nMy feedback:\n\nName:\nMobile number:']
  };   // lost and stolen property has its own report form: see "Lost or stolen property" below
  $$('[data-mail]').forEach(function (a) {
    var t = mailTemplates[a.getAttribute('data-mail')];
    if (t) a.href = mailUrl(t[0], t[1]);
  });

  /* ---------- Ride with us ----------
     The line shapes behind the section turn only while it is on screen. */
  var ride = $('[data-ride]');
  if (ride) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { ride.classList.toggle('is-live', entries[0].isIntersecting); }, { rootMargin: '80px 0px' }).observe(ride);
    } else ride.classList.add('is-live');
  }

  /* ---------- Careers: mailto with a short template ---------- */
  function applyUrl(role) {
    return mailUrl('Job application: ' + role,
      'Position: ' + role + '\nFull name:\nMobile number:\nArea where I live:\n\n' +
      'Please attach: a copy of your ID, your CV with two references' +
      (/driver/i.test(role) ? ', your driver\'s licence and PrDP' : '') +
      (/mechanic/i.test(role) ? ', your trade certificates' : '') + '.');
  }
  $$('[data-apply]').forEach(function (a) { a.href = applyUrl(a.getAttribute('data-apply')); });

  /* ---------- Join LCS: a route of roles and an application pass ----------
     Picking a stop moves the emblem along the route and prints a new pass: the old one slides
     back into its slot and comes out with the new role. Documents ticked are remembered
     across roles (an ID counts for every role); each one punches a hole in the stub. */
  var jobsSec = $('[data-jobs]');
  if (jobsSec) (function () {
    var DOCS = { driver: ['id', 'licence', 'cv'], mechanic: ['id', 'trade', 'cv'], cleaner: ['id', 'cv'] };
    var route = $('[data-jobs-route]', jobsSec), btns = $$('.stop-btn', jobsSec);
    var line = $('.route-line', jobsSec), done = $('.route-done', jobsSec), puck = $('.route-puck', jobsSec);
    var wrap = $('[data-pass-wrap]', jobsSec), pass = $('.pass', jobsSec), apply = $('[data-pass-apply]', jobsSec);
    var holes = $$('[data-pass-holes] i', jobsSec), labels = $$('[data-doc]', jobsSec);
    var have = {}, current = 'driver', punched = 0, printTimer;
    jobsSec.classList.add('is-live');

    function active() { return btns.filter(function (b) { return b.getAttribute('data-job') === current; })[0]; }
    function centre(el) {
      var r = el.getBoundingClientRect(), b = route.getBoundingClientRect();
      return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 };
    }
    function place() {   // the route can run down or across; it follows the stops
      var dots = btns.map(function (b) { return centre($('.stop-dot', b)); });
      var a = dots[0], z = dots[dots.length - 1], p = dots[btns.indexOf(active())];
      var down = Math.abs(z.y - a.y) > Math.abs(z.x - a.x);
      line.style.cssText = down ? 'left:' + (a.x - 1) + 'px;top:' + a.y + 'px;width:2px;height:' + (z.y - a.y) + 'px'
                                : 'top:' + (a.y - 1) + 'px;left:' + a.x + 'px;height:2px;width:' + (z.x - a.x) + 'px';
      done.style.cssText = down ? 'left:' + (a.x - 1) + 'px;top:' + a.y + 'px;width:2px;height:' + (p.y - a.y) + 'px'
                                : 'top:' + (a.y - 1) + 'px;left:' + a.x + 'px;height:2px;width:' + (p.x - a.x) + 'px';
      puck.style.transform = 'translate(' + (p.x - puck.offsetWidth / 2) + 'px,' + (p.y - puck.offsetHeight / 2) + 'px)';
    }
    function count() {
      var list = DOCS[current], n = list.filter(function (d) { return have[d]; }).length;
      $('[data-pass-count]', pass).textContent = n + ' of ' + list.length + ' ready';
      holes.forEach(function (h, i) {
        h.hidden = i >= list.length;
        var on = i < n;
        h.classList.toggle('is-new', on && i >= punched);
        h.classList.toggle('is-punched', on);
      });
      punched = n;
      pass.classList.toggle('is-ready', n === list.length);
    }
    function render() {
      var b = active();
      $('[data-pass-role]', pass).textContent = b.getAttribute('data-title');
      $('[data-pass-desc]', pass).textContent = b.getAttribute('data-desc');
      $('[data-pass-team]', pass).textContent = b.getAttribute('data-team');
      $('[data-pass-no]', pass).textContent = b.getAttribute('data-no');
      apply.href = applyUrl(b.getAttribute('data-role'));
      labels.forEach(function (l) {
        var d = l.getAttribute('data-doc');
        l.hidden = DOCS[current].indexOf(d) < 0;
        $('input', l).checked = !!have[d];
      });
      punched = 0;   // a fresh pass: its holes punch in again
      count();
    }
    function select(key) {
      if (key === current) return;
      current = key;
      btns.forEach(function (b) {
        var on = b.getAttribute('data-job') === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      place();
      clearTimeout(printTimer);
      if (reduceMotion) return render();
      wrap.classList.add('is-retract');
      printTimer = setTimeout(function () { render(); void pass.offsetWidth; wrap.classList.remove('is-retract'); }, 340);
    }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { select(b.getAttribute('data-job')); });
      b.addEventListener('keydown', function (e) {   // arrows move along the route
        var step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        var next = btns[(i + step + btns.length) % btns.length];
        next.focus();
        select(next.getAttribute('data-job'));
      });
    });
    pass.addEventListener('change', function (e) {
      var l = e.target.closest('[data-doc]');
      if (!l) return;
      have[l.getAttribute('data-doc')] = e.target.checked;
      count();
    });
    render();
    place();
    window.addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

    // The first pass prints as the section comes into view
    if (!reduceMotion && 'IntersectionObserver' in window) {
      pass.style.transition = 'none';
      wrap.classList.add('is-retract');
      void pass.offsetWidth;
      pass.style.transition = '';
      var printIO = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        printIO.disconnect();
        setTimeout(function () { wrap.classList.remove('is-retract'); }, 350);
      }, { threshold: .35 });
      printIO.observe(wrap);
    }
    window.lcsJobs = { select: select, place: place };   // for checking in the console
  })();

  /* ---------- Status helper ---------- */
  function setStatus(form, msg, type) {
    var el = $('[data-form-status]', form);
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-error', type === 'error');
    el.classList.toggle('is-success', type === 'success');
  }
  function validate(form) {
    form.classList.add('was-validated');
    if (form.checkValidity()) return true;
    var firstInvalid = $(':invalid:not(fieldset)', form);
    if (firstInvalid) firstInvalid.focus();
    setStatus(form, 'Please complete the highlighted fields and tick the consent box.', 'error');
    return false;
  }

  /* ---------- Conversion tracking ----------
     Pushes events to window.dataLayer. Connect Google Tag Manager or GA4 later
     to see how many people start and send quotes. */
  function track(event, params) {
    window.dataLayer = window.dataLayer || [];
    var payload = { event: event };
    for (var k in params) { if (Object.prototype.hasOwnProperty.call(params, k)) payload[k] = params[k]; }
    window.dataLayer.push(payload);
  }

  /* ---------- Exact addresses ----------
     Visitors type the full address themselves. A bare town or suburb name
     ("Soshanguve", "Durban") is too vague to plan a pick-up, so it is refused. */
  var BROAD_PLACES = ['soshanguve', 'mabopane', 'ga-rankuwa', 'garankuwa', 'winterveldt', 'hammanskraal', 'akasia',
    'pretoria', 'pretoria north', 'pretoria cbd', 'pretoria central', 'tshwane', 'mamelodi', 'atteridgeville', 'centurion',
    'midrand', 'johannesburg', 'joburg', 'jhb', 'soweto', 'durban', 'polokwane', 'rustenburg', 'bela-bela', 'mbombela',
    'nelspruit', 'cape town', 'bloemfontein', 'gauteng', 'limpopo', 'mpumalanga', 'north west', 'kwazulu-natal', 'kzn'];

  function isExactAddress(input) {
    var v = String(input.value || '').trim().toLowerCase().replace(/[.,]+$/, '').replace(/\s+/g, ' ');
    if (!v) return false;
    if (BROAD_PLACES.indexOf(v) !== -1) return false;
    if (/^(soshanguve,? )?block [a-z]{1,3}$/.test(v)) return false;   // a whole block, no stand number
    if (!/\d/.test(v) && v.split(' ').length < 2) return false;        // one word and no number
    return true;
  }
  function addressHint(inputs) {
    if (inputs.length > 1) return 'Please type the full pick-up and destination addresses (house or stand number, street or block, and area, or the venue name).';
    return inputs[0].dataset.location === 'destination'
      ? 'Please type the full destination: the venue name or street address and town.'
      : 'Please type the full pick-up address: house or stand number, street or block, and area.';
  }

  /* ---------- Quote form (the only one, at the top of the page) ---------- */
  var quick = $('[data-quickquote]');
  var smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (quick) {
    var qe = quick.elements;
    var qStatus = $('[data-qq-status]', quick);
    var qPassengers = $('#qq-passengers');
    var started = false;
    // The request goes out on WhatsApp and by email: the visitor sends it one way, then the other
    // button is pointed out so it lands in both places. Enter in a field sends it on WhatsApp.
    var qVia = $$('[data-via]', quick), via = 'whatsapp', sent = {};
    quick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-via]');
      if (b) via = b.getAttribute('data-via');
    });

    // parts: strings and {href, text} links
    function qSetStatus(type, parts) {
      qStatus.className = 'qq-status' + (type ? ' is-' + type : '');
      qStatus.textContent = '';
      (parts || []).forEach(function (part) {
        if (typeof part === 'string') { qStatus.appendChild(document.createTextNode(part)); return; }
        var a = document.createElement('a');
        a.href = part.href; a.textContent = part.text;
        qStatus.appendChild(a);
      });
    }

    // The whole field box is clickable; date and time open their pickers.
    function openPicker(input) {
      if (input && (input.type === 'date' || input.type === 'time') && typeof input.showPicker === 'function') {
        try { input.showPicker(); } catch (err) { /* needs a user gesture; ignore */ }
      }
    }
    $$('.qq-field', quick).forEach(function (field) {
      field.addEventListener('click', function (e) {
        if (e.target.closest('button, a')) return;
        var input = $('input, textarea', field);
        if (!input) return;
        if (e.target !== input) input.focus();
        openPicker(input);
      });
    });

    // Passenger stepper
    $$('[data-step]', quick).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = parseInt(qPassengers.value, 10) || 0;
        v = Math.min(999, Math.max(1, v + parseInt(btn.getAttribute('data-step'), 10)));
        qPassengers.value = v;
        qPassengers.closest('.qq-field').classList.remove('is-invalid');
      });
    });

    // Notes box grows with its text
    qe.notes.addEventListener('input', function () {
      qe.notes.style.height = 'auto';
      qe.notes.style.height = qe.notes.scrollHeight + 'px';
    });

    // Clear an error as soon as the visitor fixes the field
    quick.addEventListener('input', function (e) {
      var f = e.target.closest('.qq-field');
      if (f) f.classList.remove('is-invalid');
      if (qStatus.classList.contains('is-error') && !$('.qq-field.is-invalid', quick)) qSetStatus('', []);
    });

    quick.addEventListener('focusin', function () {
      if (!started) { started = true; track('quote_start', { form: 'quote' }); }
    });

    function qValues() {
      var type = $('input[name=type]:checked', quick);
      return {
        type: type ? type.value : '',
        journey: ($('input[name=journey]:checked', quick) || {}).value || 'Return',
        date: qe.date.value,
        time: qe.time.value,
        pickup: qe.pickup.value.trim(),
        destination: qe.destination.value.trim(),
        passengers: qe.passengers.value,
        name: qe.name.value.trim(),
        phone: qe.phone.value.trim(),
        email: qe.email.value.trim(),
        notes: qe.notes.value.trim()
      };
    }
    function flag(message, fields, label) {
      fields.forEach(function (el) { el.closest('.qq-field').classList.add('is-invalid'); });
      qSetStatus('error', [message]);
      fields[0].focus();
      track('quote_error', { form: 'quote', missing: label });
    }

    quick.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = qValues();
      var checks = [
        ['pickup', !!v.pickup, 'pick-up address'],
        ['destination', !!v.destination, 'destination'],
        ['date', !!v.date, 'trip date'],
        ['time', !!v.time, 'pick-up time'],
        ['passengers', parseInt(v.passengers, 10) >= 1, 'number of passengers'],
        ['name', !!v.name, 'name'],
        ['phone', !!v.phone, 'cell number']
      ];
      var missing = checks.filter(function (c) { return !c[1]; });
      checks.forEach(function (c) { qe[c[0]].closest('.qq-field').classList.toggle('is-invalid', !c[1]); });
      if (missing.length) {
        var names = missing.map(function (c) { return c[2]; });
        var list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
        flag('Please add your ' + list + ' to get your quote.', missing.map(function (c) { return qe[c[0]]; }), names.join(','));
        return;
      }
      var vague = [qe.pickup, qe.destination].filter(function (el) { return !isExactAddress(el); });
      if (vague.length) { flag(addressHint(vague), vague, 'exact address'); return; }
      if (!validPhone(v.phone)) { flag('Please check your cell number, for example 082 123 4567.', [qe.phone], 'phone format'); return; }
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) {
        flag('Please check your email address, or leave it empty.', [qe.email], 'email format');
        return;
      }

      var subject = 'Bus hire quote request: ' + (v.type ? v.type + ', ' : '') + prettyDate(v.date);
      var body = 'Hello Langalibalele Commuter Services, I would like a bus hire quote.\n\n' + lines([
        ['Trip type', v.type],
        ['Date', prettyDate(v.date)],
        ['Pick-up time', v.time],
        ['Journey', v.journey],
        ['Pick-up', v.pickup],
        ['Destination', v.destination],
        ['Passengers', v.passengers]
      ]) + '\n\n' + lines([
        ['Name', v.name],
        ['Cell number', v.phone],
        ['Email', v.email]
      ]) + (v.notes ? '\n\nNotes: ' + v.notes : '') + '\n\n(Sent from the website quote form)';

      var chan = (e.submitter && e.submitter.getAttribute('data-via')) || via;
      if (chan === 'email') {
        window.location.href = mailUrl(subject, body);
      } else {
        chan = 'whatsapp';
        openWhatsApp('*Bus hire quote request*\n' + body);
      }
      sent[chan] = true;
      var both = sent.whatsapp && sent.email;
      markSent(qVia, sent);
      qSetStatus('success', both
        ? ['Your request is now open in WhatsApp and in your email. Press send in each and we will get back to you. Didn\u2019t open? Call ',
           { href: 'tel:' + LCS.phoneIntl, text: LCS.phone }, '.']
        : chan === 'whatsapp'
          ? ['WhatsApp should now open with your quote request. Press send there, then tap \u201cSend by email\u201d so our office has a copy too. Didn\u2019t open? Call ',
             { href: 'tel:' + LCS.phoneIntl, text: LCS.phone }, '.']
          : ['Your email app should now open with your quote request. Press send there, then tap \u201cSend on WhatsApp\u201d so it reaches our phone too. Didn\u2019t open? Call ',
             { href: 'tel:' + LCS.phoneIntl, text: LCS.phone }, '.']);
      track('quote_submit', { form: 'quote', channel: chan, both: !!both, trip_type: v.type || 'not set' });
    });

    // Every "Get a quote" button glides to the form and draws the eye to it
    $$('a[href="#quote"]').forEach(function (a) {
      a.addEventListener('click', function () {
        quick.classList.remove('is-highlight');
        setTimeout(function () {
          quick.classList.add('is-highlight');
          setTimeout(function () { quick.classList.remove('is-highlight'); }, 1600);
        }, smooth ? 600 : 0);
      });
    });

    // Occasion tiles in the hire section pick their occasion on the form on the way there
    $$('[data-occasion]').forEach(function (a) {
      a.addEventListener('click', function () {
        var pick = $('input[name="type"][value="' + a.getAttribute('data-occasion') + '"]', quick);
        if (!pick) return;
        pick.checked = true;
        pick.dispatchEvent(new Event('change', { bubbles: true }));
        track('occasion_pick', { from: 'hire', trip_type: pick.value });
      });
    });
  }

  /* ---------- Dialogs ---------- */
  $$('[data-open-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dlg = document.getElementById(btn.getAttribute('data-open-dialog'));
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
  });
  $$('dialog').forEach(function (dlg) {
    $$('[data-close-dialog]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });  // click on backdrop
  });

  /* ---------- After hours: book a call ----------
     From 18:00 to 08:00 on the office clock (South African time, UTC+2 all year, so it is right
     wherever the visitor is) nobody is there to answer. The "Talk to us" button and the phone call
     button then stop dialling and open a booking form: the visitor picks a half-hour slot from 08:00
     on the next morning (or this morning, after midnight) and sends the booking on WhatsApp and by
     email, like the quote form (after one, the other button is pointed out). At
     08:00 both buttons go back to calling. Add ?preview=after-hours to the address to see the
     evening version during the day. */
  (function () {
    var dlg = $('#book-dialog'), form = dlg && $('[data-book-form]', dlg), talk = $('.header-phone');
    if (!form || !talk || typeof dlg.showModal !== 'function') return;
    var OPEN = 8, CLOSE = 18, SAST = 2 * 3600 * 1000;
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var preview = /[?&]preview=after-hours(&|$)/.test(location.search);
    var callBtn = $('.call-float');
    var parts = [
      { el: talk, use: $('.header-phone-icon use', talk), texts: $$('.header-phone-text > span', talk) },
      callBtn && { el: callBtn, use: $('use', callBtn), texts: [$('.call-float-label', callBtn)] }
    ].filter(Boolean);
    parts.forEach(function (p) {   // remember the office-hours version
      p.day = { aria: p.el.getAttribute('aria-label'), icon: p.use.getAttribute('href'), texts: p.texts.map(function (t) { return t.textContent; }) };
    });
    var after = null, booking = null;
    var bookVia = $$('[data-via]', form), via = 'whatsapp', sent = {};
    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-via]');
      if (b) via = b.getAttribute('data-via');
    });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    // The office clock: shift UTC by two hours and read the UTC fields
    function officeNow() { return new Date(Date.now() + SAST); }
    function callDay(now) {   // the day the call happens: today before 08:00, otherwise tomorrow
      var ahead = now.getUTCHours() < OPEN ? 0 : 1;
      var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + ahead));
      var wd = DAYS[d.getUTCDay()], mo = MONTHS[d.getUTCMonth()];
      return {
        when: ahead ? 'Tomorrow' : 'Today',
        date: wd + ' ' + d.getUTCDate() + ' ' + mo,
        full: wd + ' ' + d.getUTCDate() + ' ' + mo + ' ' + d.getUTCFullYear(),
        short: wd.slice(0, 3) + ' ' + d.getUTCDate() + ' ' + mo.slice(0, 3)
      };
    }
    function update() {
      var now = officeNow(), h = now.getUTCHours();
      var isAfter = preview || h >= CLOSE || h < OPEN;
      var day = callDay(now);
      document.documentElement.classList.toggle('after-hours', isAfter);
      parts.forEach(function (p) {
        var t = p.el === talk ? ['Book a call with us', day.when + ' from 08:00'] : ['Book a call'];
        p.texts.forEach(function (el, i) { el.textContent = isAfter ? t[i] : p.day.texts[i]; });
        p.use.setAttribute('href', isAfter ? '#i-calendar' : p.day.icon);
        p.el.setAttribute('aria-label', isAfter ? 'Book a call with us: choose a time ' + day.when.toLowerCase() + ' from 08:00' : p.day.aria);
        if (isAfter) p.el.setAttribute('aria-haspopup', 'dialog'); else p.el.removeAttribute('aria-haspopup');
      });
      if (after !== null && after !== isAfter) track('after_hours_switch', { after_hours: isAfter });
      after = isAfter;
    }

    // Half-hour slots from opening to closing, in two groups
    var am = $('[data-slots="am"]', form), pm = $('[data-slots="pm"]', form);
    for (var m = OPEN * 60; m < CLOSE * 60; m += 30) {
      var t = pad(Math.floor(m / 60)) + ':' + pad(m % 60), slot = document.createElement('label');
      slot.className = 'slot';
      slot.innerHTML = '<input type="radio" name="slot" value="' + t + '" required><span>' + t + '</span>';
      (m < 12 * 60 ? am : pm).appendChild(slot);
    }

    function open(e) {
      if (!after) return;   // office hours: the button dials as usual
      e.preventDefault();
      booking = callDay(officeNow());   // fixed while the form is open
      $('[data-book-when]', form).textContent = booking.when;
      $('[data-book-date]', form).textContent = booking.date;
      setStatus(form, '', '');
      sent = {};
      bookVia.forEach(function (b) { b.classList.remove('is-sent', 'is-next'); });
      dlg.showModal();
      track('call_booking_open', { from: e.currentTarget === talk ? 'header' : 'call button' });
    }
    parts.forEach(function (p) { p.el.addEventListener('click', open); });

    form.addEventListener('change', function () {   // fixing a field clears the warning
      if (form.classList.contains('was-validated') && form.checkValidity()) setStatus(form, '', '');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, chosen = $('input[name=slot]:checked', form);
      var name = f.name.value.trim(), phone = f.phone.value.trim();
      f.phone.setCustomValidity(phone && !validPhone(phone) ? 'Please check your cell number' : '');
      form.classList.add('was-validated');
      var add = [!name && 'your name', !phone && 'your cell number'].filter(Boolean).join(' and ');
      var msg = !chosen ? 'Please choose a time' + (add ? ' and add ' + add : '') + '.'
        : add ? 'Please add ' + add + '.'
        : !validPhone(phone) ? 'Please check your cell number, for example 082 123 4567.'
        : !f.consent.checked ? 'Please tick the box so we may use your details to call you.' : '';
      if (msg) {
        setStatus(form, msg, 'error');
        var first = $(':invalid:not(fieldset)', form);
        if (first) first.focus();
        track('call_booking_error', { reason: msg });
        return;
      }
      var day = booking || callDay(officeNow()), slotTime = chosen.value;
      var bookSubject = 'Call booking: ' + day.short + ' at ' + slotTime + ', ' + name;
      var bookBody = 'Hello Langalibalele Commuter Services,\n\nPlease call me back at this time.\n\n' + lines([
        ['Day', day.full],
        ['Time', slotTime],
        ['Name', name],
        ['Cell number', phone]
      ]) + '\n\n(Booked after hours on the website)';
      var chan = (e.submitter && e.submitter.getAttribute('data-via')) || via;
      if (chan === 'email') {
        window.location.href = mailUrl(bookSubject, bookBody);
      } else {
        chan = 'whatsapp';
        openWhatsApp('*' + bookSubject + '*\n\n' + bookBody);
      }
      sent[chan] = true;
      markSent(bookVia, sent);
      var callAt = ' we will call you ' + day.when.toLowerCase() + ', ' + day.date + ', at ' + slotTime + '.';
      setStatus(form, sent.whatsapp && sent.email
        ? 'Your booking is now open in WhatsApp and in your email. Press send in each and' + callAt
        : chan === 'whatsapp'
          ? 'WhatsApp should now open with your booking. Press send there, then tap \u201cBook by email\u201d so our office has it too. Once it is sent,' + callAt
          : 'Your email app should now open with your booking. Press send there, then tap \u201cBook on WhatsApp\u201d so it reaches our phone too. Once it is sent,' + callAt, 'success');
      track('call_booking', { slot: slotTime, channel: chan, both: !!(sent.whatsapp && sent.email) });
    });

    update();
    setInterval(update, 30000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') update(); });
    window.lcsHours = { update: update, isAfterHours: function () { return after; } };   // for checking in the console
  })();

  /* ---------- Lost or stolen property ----------
     The "Lost or stolen property" row in Ride with us opens a short report. It asks for what the
     depot needs to find an item (what it is, the trip, where the person sat) and sends it to the
     WhatsApp line so it is seen quickly. "Email it instead" sends the same report to the office
     inbox. A theft also asks for a police case number, and a lost phone asks for another number. */
  (function () {
    var dlg = $('#report-dialog'), form = dlg && $('[data-report-form]', dlg);
    if (!form || typeof dlg.showModal !== 'function') return;
    var f = form.elements, more = f.more;
    var stolenOnly = $$('[data-stolen]', form), phoneHint = $('[data-phone-hint]', form);

    function localToday() {
      var d = new Date();
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    }
    function isStolen() { return f.kind.value === 'Stolen'; }
    function sync() {
      var stolen = isStolen();
      stolenOnly.forEach(function (el) { el.hidden = !stolen; });
      more.placeholder = more.getAttribute(stolen ? 'data-stolen-hint' : 'data-lost-hint');
      phoneHint.hidden = f.what.value !== 'Phone';
    }

    $$('[data-report]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var t = localToday();
        f.date.max = t;
        if (!f.date.value) f.date.value = t;
        sync();
        setStatus(form, '', '');
        dlg.showModal();
        track('property_report_open', {});
      });
    });

    form.addEventListener('change', function () {
      sync();
      if (form.classList.contains('was-validated') && form.checkValidity()) setStatus(form, '', '');
    });

    // Returns true when the report is complete; otherwise says what is missing
    function check(channel) {
      var phone = f.phone.value.trim();
      f.phone.setCustomValidity(phone && !validPhone(phone) ? 'Please check your cell number' : '');
      form.classList.add('was-validated');
      var need = [
        [!f.what.value, 'what is missing'],
        [!f.desc.value.trim(), 'a short description'],
        [!f.date.value, 'the date of the trip'],
        [!f.time.value, 'about what time it was'],
        [!f.from.value.trim(), 'where you got on'],
        [!f.to.value.trim(), 'where you got off'],
        [!f.name.value.trim(), 'your name'],
        [!phone, 'a cell number']
      ].filter(function (n) { return n[0]; }).map(function (n) { return n[1]; });
      var msg = need.length ? 'Please add ' + listOf(need) + '.'
        : f.date.validity.rangeOverflow ? 'The date of the trip cannot be after today.'
        : !validPhone(phone) ? 'Please check the cell number, for example 082 123 4567.'
        : !f.consent.checked ? 'Please tick the box so we may use your details to look for it and contact you.' : '';
      if (!msg) return true;
      setStatus(form, msg, 'error');
      var first = $(':invalid:not(fieldset)', form);
      if (first) first.focus();
      track('property_report_error', { channel: channel, reason: msg });
      return false;
    }

    function details() {
      var stolen = isStolen();
      return lines([
        ['Item', f.what.value],
        ['Description', f.desc.value.trim()],
        ['Date of trip', prettyDate(f.date.value)],
        ['Time', f.time.value && 'about ' + f.time.value],
        ['Got on at', f.from.value.trim()],
        ['Got off at', f.to.value.trim()],
        ['Fleet number', f.fleet.value.trim()],
        ['Where I sat', f.seat.value],
        ['Police case number', stolen && f.caseno.value.trim()],
        ['More details', f.more.value.trim()]
      ]) + '\n\n' + lines([
        ['Name', f.name.value.trim()],
        ['Cell number', f.phone.value.trim()]
      ]);
    }
    function sentNote(start) {
      return start + (isStolen() ? ' If you have not yet, please also report the theft at your nearest police station.' : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!check('whatsapp')) return;
      var title = isStolen() ? 'Stolen property report' : 'Lost property report';
      openWhatsApp('*' + title + '*\n\n' + details() + '\n\n(Sent from the website)');
      setStatus(form, sentNote('WhatsApp should now open with your report. Press send there and we will start looking.'), 'success');
      track('property_report', { channel: 'whatsapp', kind: f.kind.value, item: f.what.value });
    });

    $('[data-report-email]', form).addEventListener('click', function () {
      if (!check('email')) return;
      var stolen = isStolen();
      var reportSubject = (stolen ? 'Stolen' : 'Lost') + ' property report: ' + f.what.value + ', ' + prettyDate(f.date.value);
      var reportBody = 'Hello Langalibalele Commuter Services,\n\n' +
        (stolen ? 'Something was stolen from me' : 'I lost something') + ' on one of your buses.\n\n' + details() + '\n\n(Sent from the website)';
      window.location.href = mailUrl(reportSubject, reportBody);
      setStatus(form, sentNote('Your email app should now open with your report. Press send there and we will start looking.'), 'success');
      track('property_report', { channel: 'email', kind: f.kind.value, item: f.what.value });
    });
  })();

  /* ---------- Compliance pack request ---------- */
  var docsForm = $('[data-docs-form]');
  if (docsForm) {
    docsForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(docsForm)) return;
      var f = docsForm.elements;
      var docs = $$('input[name=docs]:checked', docsForm).map(function (c) { return c.value; }).join(', ');
      var body = 'Hello Langalibalele Commuter Services,\n\nPlease send us the following documents.\n\n' + lines([
        ['Documents', docs || 'Company profile'],
        ['Organisation', f.org.value.trim()],
        ['Contact person', f.name.value.trim()],
        ['Email', f.email.value.trim()],
        ['Phone', f.phone.value.trim()],
        ['Tender or contract reference', f.ref.value.trim()],
        ['Notes', f.notes.value.trim()]
      ]);
      window.location.href = mailUrl('Compliance pack request: ' + f.org.value.trim(), body);
      setStatus(docsForm, 'Your email app should now open with the request. Press send to reach us.', 'success');
    });
  }
})();
