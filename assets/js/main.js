/* =====================================================================
   AquaSentry / Hydro AI-D — Main Site Interactions
   Vanilla JS · zero CDNs · reduced-motion & keyboard accessible
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!reducedMotion) {
    root.classList.add('js-motion');
  }

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); };
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  /* ---------- 1. Adaptive Header & Scroll Progress ---------- */
  var hdr = $('#hdr');
  var navLinks = $$('.hdr__link');
  var themeBands = $$('[data-nav-theme]');
  var heroEl = $('#top');

  function updateScroll() {
    var y = window.scrollY || 0;
    var vh = window.innerHeight || 800;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    root.style.setProperty('--page-progress', clamp(y / maxScroll, 0, 1).toFixed(4));

    if (hdr && themeBands.length) {
      var probe = 48;
      var active = themeBands[0];
      for (var i = 0; i < themeBands.length; i++) {
        var r = themeBands[i].getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          active = themeBands[i];
          break;
        }
      }
      var theme = active.getAttribute('data-nav-theme') || 'dark';
      hdr.classList.toggle('theme-light', theme === 'light');
      var aid = active.id;
      navLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + aid);
      });
    }

    revealNearViewport(vh);
  }

  var rafPending = false;
  function onScroll() {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(function () {
        rafPending = false;
        updateScroll();
      });
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  /* ---------- 2. Mobile Navigation Drawer ---------- */
  var burger = $('#burger');
  var drawer = $('#drawer');
  var drawerClose = $('#drawer-close');

  function setDrawer(open) {
    if (!drawer || !burger) return;
    drawer.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && drawerClose) drawerClose.focus();
    else if (!open) burger.focus();
  }

  if (burger && drawer) {
    burger.addEventListener('click', function () { setDrawer(drawer.hidden); });
    if (drawerClose) drawerClose.addEventListener('click', function () { setDrawer(false); });
    $$('a', drawer).forEach(function (a) {
      a.addEventListener('click', function () { setDrawer(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hidden) setDrawer(false);
    });
  }

  /* ---------- 3. Subtle Hero Pointer Parallax & Offscreen Pause ---------- */
  var heroStage = $('#hero-stage');
  if (heroStage && finePointer && !reducedMotion) {
    heroStage.addEventListener('pointermove', function (e) {
      var r = heroStage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = clamp((e.clientX - r.left) / r.width, 0, 1) - 0.5;
      var py = clamp((e.clientY - r.top) / r.height, 0, 1) - 0.5;
      heroStage.style.setProperty('--tilt-y', (px * 7).toFixed(2) + 'deg');
      heroStage.style.setProperty('--tilt-x', (-py * 5.5).toFixed(2) + 'deg');
      heroStage.style.setProperty('--cad-py', (py * -8).toFixed(1) + 'px');
    });
    heroStage.addEventListener('pointerleave', function () {
      heroStage.style.setProperty('--tilt-y', '0deg');
      heroStage.style.setProperty('--tilt-x', '0deg');
      heroStage.style.setProperty('--cad-py', '0px');
    });
  }

  if (heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      heroEl.classList.toggle('is-offscreen', !entries[0].isIntersecting);
    }, { threshold: 0.01 }).observe(heroEl);
  }

  /* ---------- 4. Progressive Scroll Reveals (Safe Bottom Trigger) ---------- */
  var reveals = $$('.reveal');
  function revealNearViewport(vh) {
    if (reducedMotion) return;
    var atBottom = (window.scrollY + vh) >= (document.documentElement.scrollHeight - 24);
    var cutoff = atBottom ? vh + 240 : vh * 0.92;
    reveals.forEach(function (el) {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < cutoff) {
        el.classList.add('is-in');
      }
    });
  }

  if (!reducedMotion && 'IntersectionObserver' in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          ro.unobserve(entry.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 5. Four Subsystems Tab Switcher + Algorithm Toggle ---------- */
  var subTabs = $$('[data-sub-tab]');
  var subPanels = $$('[data-sub-panel]');

  function activateSub(idx) {
    subTabs.forEach(function (t, i) {
      var on = i === idx;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    subPanels.forEach(function (p, i) {
      var on = i === idx;
      p.classList.toggle('is-active', on);
      p.hidden = !on;
      if (!on) {
        $$('video', p).forEach(function (v) { if (!v.paused) v.pause(); });
      }
    });
  }

  subTabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { activateSub(i); });
    tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        var n = (i + 1) % subTabs.length;
        activateSub(n);
        subTabs[n].focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var p = (i - 1 + subTabs.length) % subTabs.length;
        activateSub(p);
        subTabs[p].focus();
      }
    });
  });

  var algoBtns = $$('[data-algo-tab]');
  var algoViews = $$('[data-algo-view]');
  algoBtns.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      algoBtns.forEach(function (b, i) { b.setAttribute('aria-selected', String(i === idx)); });
      algoViews.forEach(function (v, i) {
        v.classList.toggle('is-active', i === idx);
        if (i !== idx) {
          $$('video', v).forEach(function (vid) { if (!vid.paused) vid.pause(); });
        }
      });
    });
  });

  /* ---------- 6. Competition Film Theater ---------- */
  var theater = $('#film-theater');
  var filmVideo = $('#film-video');
  var filmPlay = $('#film-play');

  if (theater && filmVideo) {
    var startFilm = function () {
      filmVideo.setAttribute('controls', 'controls');
      var pr = filmVideo.play();
      if (pr && typeof pr.catch === 'function') pr.catch(function () {});
      theater.classList.add('is-playing');
    };
    if (filmPlay) filmPlay.addEventListener('click', startFilm);
    filmVideo.addEventListener('play', function () { theater.classList.add('is-playing'); });
    filmVideo.addEventListener('ended', function () { theater.classList.remove('is-playing'); });
  }

  /* ---------- 7. Lightbox Viewer ---------- */
  var lightbox = $('#lightbox');
  var lbImg = $('#lightbox-img');
  var lbCap = $('#lightbox-cap');
  var lbClose = $('#lightbox-close');
  var lastTrigger = null;

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  }

  $$('[data-lightbox-src]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!lightbox || !lbImg || !lbCap) return;
      lastTrigger = btn;
      lbImg.src = btn.getAttribute('data-lightbox-src');
      lbImg.alt = btn.getAttribute('data-lightbox-alt') || '';
      lbCap.textContent = btn.getAttribute('data-lightbox-cap') || '';
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
  });

  /* ---------- 8. Initial state ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = String(new Date().getFullYear());
  updateScroll();
})();
