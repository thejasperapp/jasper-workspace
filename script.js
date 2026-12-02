/* Jasper Workspace — interactions */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById('themeBtn');
  var stored = null;
  try { stored = localStorage.getItem('jasper-theme'); } catch (e) {}
  if (stored === 'light' || stored === 'dark') setTheme(stored, false);

  function setTheme(mode, save) {
    root.setAttribute('data-theme', mode);
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', mode === 'light' ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', mode === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'light' ? '#f7f3ec' : '#101113');
    if (save) { try { localStorage.setItem('jasper-theme', mode); } catch (e) {} }
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true);
    });
  }

  /* ---------- header + progress ---------- */
  var head = document.getElementById('siteHead');
  var bar = document.querySelector('.progress span');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (head) head.classList.toggle('is-scrolled', y > 8);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var menu = document.getElementById('mobileMenu');
  if (menuBtn && menu) {
    function closeMenu() {
      menu.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Open menu');
    }
    menuBtn.addEventListener('click', function () {
      var open = menu.hidden;
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { closeMenu(); menuBtn.focus(); }
    });
  }

  /* ---------- reveals ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    // stagger siblings that enter together
    reveals.forEach(function (el) {
      var sibs = el.parentElement ? [].filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); }) : [];
      var i = sibs.indexOf(el);
      if (i > 0) el.style.setProperty('--d', Math.min(i * 70, 350) + 'ms');
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- hero tilt ---------- */
  var tilt = document.getElementById('tiltWindow');
  if (tilt && !reduce && window.matchMedia('(hover:hover)').matches) {
    var raf = null;
    var box = tilt.closest('.hero-art');
    box.addEventListener('pointermove', function (e) {
      var r = box.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        tilt.style.transform = 'rotateY(' + (-7 + px * 7).toFixed(2) + 'deg) rotateX(' + (3 - py * 6).toFixed(2) + 'deg) translateZ(0)';
      });
    });
    box.addEventListener('pointerleave', function () {
      tilt.style.transform = '';
    });
  }

  /* ---------- carousel ---------- */
  var track = document.getElementById('cTrack');
  var scroller = document.getElementById('carousel');
  var prev = document.getElementById('cPrev');
  var next = document.getElementById('cNext');
  var idxEl = document.getElementById('cIndex');
  var barEl = document.getElementById('cBar');

  if (track && scroller) {
    var cards = [].slice.call(track.children);
    var paused = false, autoTimer = null, resumeTimer = null;

    function cardStep() {
      if (cards.length < 2) return cards[0] ? cards[0].offsetWidth : 0;
      return cards[1].offsetLeft - cards[0].offsetLeft;
    }
    function maxScroll() { return scroller.scrollWidth - scroller.clientWidth; }

    function sync() {
      var step = cardStep() || 1;
      var i = Math.round(scroller.scrollLeft / step);
      i = Math.max(0, Math.min(cards.length - 1, i));
      if (idxEl) idxEl.textContent = String(i + 1).padStart(2, '0');
      if (prev) prev.disabled = scroller.scrollLeft <= 4;
      if (next) next.disabled = scroller.scrollLeft >= maxScroll() - 4;
      if (barEl) {
        var ratio = scroller.clientWidth / scroller.scrollWidth;
        var p = maxScroll() > 0 ? scroller.scrollLeft / maxScroll() : 0;
        var w = Math.max(scroller.clientWidth * 0.14, scroller.clientWidth * ratio);
        barEl.style.width = w + 'px';
        barEl.style.transform = 'translateX(' + (p * (scroller.clientWidth - w)) + 'px)';
      }
    }
    function goTo(i) {
      var step = cardStep();
      var target = Math.max(0, Math.min(maxScroll(), i * step));
      scroller.scrollTo({ left: target, behavior: reduce ? 'auto' : 'smooth' });
    }
    if (prev) prev.addEventListener('click', function () { pause(); goTo(Math.round(scroller.scrollLeft / cardStep()) - 1); });
    if (next) next.addEventListener('click', function () { pause(); goTo(Math.round(scroller.scrollLeft / cardStep()) + 1); });

    scroller.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);

    /* drag to scroll */
    var down = false, startX = 0, startLeft = 0, moved = 0;
    scroller.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      down = true; moved = 0; startX = e.clientX; startLeft = scroller.scrollLeft;
      scroller.classList.add('is-dragging');
      pause();
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      moved = Math.abs(dx);
      if (moved > 4) scroller.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      scroller.classList.remove('is-dragging');
      if (moved > 30) {
        var i = Math.round(scroller.scrollLeft / cardStep());
        goTo(i);
      }
      schedule();
    });

    /* keyboard */
    scroller.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); pause(); goTo(Math.round(scroller.scrollLeft / cardStep()) + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); pause(); goTo(Math.round(scroller.scrollLeft / cardStep()) - 1); }
      if (e.key === 'Home') { e.preventDefault(); pause(); goTo(0); }
      if (e.key === 'End') { e.preventDefault(); pause(); goTo(cards.length - 1); }
    });

    /* gentle autoplay */
    function tick() {
      if (paused || document.hidden) return;
      var atEnd = scroller.scrollLeft >= maxScroll() - 8;
      goTo(atEnd ? 0 : Math.round(scroller.scrollLeft / cardStep()) + 1);
    }
    function schedule() {
      clearInterval(autoTimer);
      if (reduce) return;
      autoTimer = setInterval(tick, 5200);
    }
    function pause() {
      paused = true;
      clearInterval(autoTimer);
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(function () { paused = false; schedule(); }, 9000);
    }
    scroller.addEventListener('pointerenter', function () { paused = true; clearInterval(autoTimer); });
    scroller.addEventListener('pointerleave', function () { paused = false; schedule(); });
    scroller.addEventListener('focusin', function () { paused = true; clearInterval(autoTimer); });
    scroller.addEventListener('touchstart', pause, { passive: true });

    requestAnimationFrame(function () { scroller.scrollLeft = 0; sync(); });
    sync();
    schedule();
  }

  /* ---------- faq: one open at a time ---------- */
  var faqs = [].slice.call(document.querySelectorAll('.faq-list details'));
  faqs.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) faqs.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- join form ---------- */
  var form = document.getElementById('joinForm');
  var note = document.getElementById('joinNote');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('email');
      var v = (input.value || '').trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      if (!ok) {
        note.textContent = 'That email does not look right — check it and try again.';
        note.classList.remove('ok');
        input.focus();
        return;
      }
      note.textContent = 'You are on the list — this demo does not send anything.';
      note.classList.add('ok');
      form.reset();
    });
  }

  /* ---------- smooth anchors with header offset ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    var y = target.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  });
})();
