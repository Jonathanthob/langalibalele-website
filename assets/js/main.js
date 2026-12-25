/* Langalibalele Commuter Services — landing page behaviour */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Contact settings. Confirm these with LCS before launch
     (audit questions 3 and 10). Also update the matching numbers and
     addresses in index.html.
     ------------------------------------------------------------------ */
  var LCS = {
    email: 'info@langalibalele.co.za',
    phone: '063 495 0211',
    phoneIntl: '+27634950211'
  };

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function mailUrl(subject, body) {
    return 'mailto:' + LCS.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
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
  // With a mouse, the dots near the pointer swell, like a light passing over them
  var pathsSection = $('.paths');
  if (dotFans.length && pathsSection && !reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var fanDots = dotFans.map(function (svg) {
      return {
        svg: svg, w: svg.viewBox.baseVal.width,
        dots: $$('circle', svg).map(function (c) { return { el: c, x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), s: 1 }; })
      };
    });
    var DOT_REACH = 150;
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
    pathsSection.addEventListener('pointermove', function (e) { swellDots(e.clientX, e.clientY); });
    pathsSection.addEventListener('pointerleave', function () { swellDots(-9999, -9999); });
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

  /* ---------- Private hire: the photo opens out as it scrolls in ----------
     It starts inset (lined up with the text, or 9% in on screens where the text runs wide)
     and widens to 16px from the frame, zooming gently out as it goes. Wider screens only; reduced motion keeps it still. */
  var hireStage = $('[data-hire-stage]'), hireHead = $('.hire-head');
  if (hireStage && hireHead && !reduceMotion && window.matchMedia) {
    var hireWide = window.matchMedia('(min-width: 761px)');
    var HX_END = 16, hxStart = HX_END;
    var measureHire = function () {
      var pad = parseFloat(getComputedStyle(hireHead).paddingLeft) || 0;
      var sr = hireStage.getBoundingClientRect();
      hxStart = Math.max(HX_END, sr.width * .09, hireHead.getBoundingClientRect().left + pad - sr.left);
    };
    var openHire = function () {
      if (!hireWide.matches) {
        hireStage.style.removeProperty('--hx');
        hireStage.style.removeProperty('--hp');
        return;
      }
      var r = hireStage.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -120 || r.top > vh + 120) return;
      var p = Math.min(1, Math.max(0, (vh * .95 - r.top) / (vh * .75)));
      var e = p * p * (3 - 2 * p);   // eases in and out, so it starts and settles softly
      hireStage.style.setProperty('--hx', (hxStart + (HX_END - hxStart) * e).toFixed(1) + 'px');
      hireStage.style.setProperty('--hp', e.toFixed(3));
    };
    measureHire();
    openHire();
    window.addEventListener('scroll', openHire, { passive: true });
    window.addEventListener('resize', function () { measureHire(); openHire(); });
  }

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

  /* ---------- Dates: no trips in the past ---------- */
  var now = new Date();
  var today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $$('[data-min-today]').forEach(function (el) { el.min = today; });

  /* ---------- Year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = now.getFullYear(); });

  /* ---------- Pre-filled commuter emails ---------- */
  var mailTemplates = {
    enquiry: ['Website enquiry', 'Hello LCS,\n\n\n\nName:\nMobile number:'],
    feedback: ['Trip feedback', 'Hello LCS, I would like to give feedback on a trip.\n\nDate of trip:\nRoute:\nFleet number (on the front of the bus):\nMy feedback:\n\nName:\nMobile number:'],
    lost: ['Lost property', 'Hello LCS, I lost an item on one of your buses.\n\nDate of trip:\nRoute:\nFleet number (if known):\nItem description:\n\nName:\nMobile number:']
  };
  $$('[data-mail]').forEach(function (a) {
    var t = mailTemplates[a.getAttribute('data-mail')];
    if (t) a.href = mailUrl(t[0], t[1]);
  });

  /* ---------- Careers: mailto with a short template ---------- */
  $$('[data-apply]').forEach(function (a) {
    var role = a.getAttribute('data-apply');
    a.href = mailUrl('Job application: ' + role,
      'Position: ' + role + '\nFull name:\nMobile number:\nArea where I live:\n\n' +
      'Please attach: a copy of your ID, your CV with two references' +
      (/driver/i.test(role) ? ', your driver\'s licence and PrDP' : '') +
      (/mechanic/i.test(role) ? ', your trade certificates' : '') + '.');
  });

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
    function validPhone(value) {
      var d = value.replace(/\D/g, '');
      return (d.length === 10 && d.charAt(0) === '0') || (d.length === 11 && d.slice(0, 2) === '27');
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

      window.location.href = mailUrl(subject, body);
      qSetStatus('success', [
        'Your email app should now open with your quote request filled in. Press send and we will get back to you. Didn\u2019t open? Call ',
        { href: 'tel:' + LCS.phoneIntl, text: LCS.phone }, ' or email ',
        { href: 'mailto:' + LCS.email, text: LCS.email }, '.'
      ]);
      track('quote_submit', { form: 'quote', channel: 'email', trip_type: v.type || 'not set' });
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
