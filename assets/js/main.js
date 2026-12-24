/* ============================================================
   AquaSentry — Loopsii-Inspired Motion & Interaction Engine
   Pure Vanilla JS (zero external runtime dependencies)
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Morphing Floating Pill Nav + Mobile Drawer ---------- */
  const nav = $('#nav');
  const toggle = $('.nav__toggle');
  const drawer = $('#mobile-drawer');

  const closeDrawer = () => {
    if (!nav || !toggle || !drawer) return;
    nav.classList.remove('is-open');
    drawer.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };

  if (toggle && drawer) {
    toggle.addEventListener('click', () => {
      const opening = drawer.hidden;
      drawer.hidden = !opening;
      nav.classList.toggle('is-open', opening);
      toggle.setAttribute('aria-expanded', String(opening));
    });
    $$('a', drawer).forEach((a) => a.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) {
        closeDrawer();
        toggle.focus();
      }
    });
  }

  /* ---------- 2. Hero Headline Cycling Word ---------- */
  const cycleRoot = $('[data-cycle-words]');
  if (cycleRoot) {
    const words = (cycleRoot.dataset.cycleWords || '')
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);

    if (words.length > 1) {
      cycleRoot.innerHTML = '';
      const nodes = words.map((word, idx) => {
        const span = document.createElement('span');
        span.className = 'cycle__word' + (idx === 0 ? ' is-active' : '');
        span.textContent = word;
        cycleRoot.appendChild(span);
        return span;
      });

      if (!reducedMotion) {
        let activeIdx = 0;
        setInterval(() => {
          if (document.hidden) return;
          const prev = nodes[activeIdx];
          activeIdx = (activeIdx + 1) % nodes.length;
          const next = nodes[activeIdx];

          prev.classList.remove('is-active');
          prev.classList.add('is-leaving');
          next.classList.remove('is-leaving');
          next.classList.add('is-active');

          setTimeout(() => prev.classList.remove('is-leaving'), 700);
        }, 2800);
      }
    }
  }

  /* ---------- 3. Hero Mosaic Subtle Pointer Parallax ---------- */
  const wfStage = $('[data-wf-stage]');
  const mosaicTiles = $$('[data-mosaic-tile]');
  if (wfStage && mosaicTiles.length && !reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    wfStage.addEventListener('pointermove', (e) => {
      const rect = wfStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      mosaicTiles.forEach((tile, i) => {
        const depth = ((i % 3) + 1) * 5;
        const dir = i % 2 === 0 ? 1 : -1;
        tile.style.transform = `translate3d(${(nx * depth * dir).toFixed(1)}px, ${(ny * depth).toFixed(1)}px, 0)`;
      });
    });
    wfStage.addEventListener('pointerleave', () => {
      mosaicTiles.forEach((tile) => {
        tile.style.transform = '';
      });
    });
  }

  /* ---------- 4. Scroll-Scrubbed Choreography Loop ---------- */
  const darkSection = $('[data-dark-section]');
  const crisisTrack = $('[data-crisis-track]');
  const crisisCanvas = $('[data-crisis-canvas]');
  const stackCards = $$('[data-stack-card]');
  const tiltCards = $$('[data-tilt-card]');
  const waveOutro = $('[data-wave-outro]');
  const waveWords = waveOutro ? $$('[data-wave-word]', waveOutro) : [];

  let lastScrollY = window.scrollY;
  let velocity = 0;
  let rafId = 0;

  const updateScrollChoreography = () => {
    rafId = 0;
    const scrollY = window.scrollY;
    const vh = window.innerHeight || 800;
    const desktop = window.innerWidth > 900;

    // 4a. Morphing nav width & dark section inversion
    if (nav) {
      nav.classList.toggle('is-compact', scrollY > 48);
      if (darkSection) {
        const r = darkSection.getBoundingClientRect();
        const overDark = r.top <= 62 && r.bottom >= 72;
        nav.classList.toggle('is-dark', overDark);
      }
    }

    if (reducedMotion) return;

    // 4b. Dark clip-path crisis reveal (0 -> 1 as section locks into viewport)
    if (crisisTrack && crisisCanvas && desktop) {
      const r = crisisTrack.getBoundingClientRect();
      const raw = clamp((vh * 0.85 - r.top) / (vh * 0.85), 0, 1);
      const eased = 1 - Math.pow(1 - raw, 3);
      crisisCanvas.style.setProperty('--crisis-p', eased.toFixed(4));
    }

    // 4c. Sticky stacking engineering cards scale-back depth
    if (stackCards.length > 1 && window.innerWidth > 1080) {
      for (let i = 0; i < stackCards.length; i++) {
        const card = stackCards[i];
        const next = stackCards[i + 1];
        if (!next) {
          card.style.setProperty('--stack-scale', '1');
          card.style.setProperty('--stack-dim', '0');
          continue;
        }
        const cardTop = 88 + i * 18;
        const nextRect = next.getBoundingClientRect();
        const cardH = Math.max(card.offsetHeight, 360);
        const progress = clamp((cardTop + cardH - nextRect.top) / cardH, 0, 1);
        const scale = 1 - progress * 0.065;
        const dim = progress * 0.11;
        card.style.setProperty('--stack-scale', scale.toFixed(4));
        card.style.setProperty('--stack-dim', dim.toFixed(4));
      }
    }

    // 4d. Scroll-velocity tilt on Deployment bento cards
    const dy = scrollY - lastScrollY;
    lastScrollY = scrollY;
    velocity = velocity * 0.72 + clamp(dy * 0.14, -4.5, 4.5) * 0.28;

    if (tiltCards.length && desktop) {
      const tilt = Math.abs(velocity) < 0.06 ? 0 : velocity;
      tiltCards.forEach((card, idx) => {
        const factor = idx === 1 ? 0.75 : 1;
        card.style.setProperty('--tilt-deg', `${(tilt * factor).toFixed(2)}deg`);
      });
    }

    // 4e. Staggered wave outro subtle vertical ripple
    if (waveOutro && waveWords.length && desktop) {
      const wr = waveOutro.getBoundingClientRect();
      if (wr.top < vh && wr.bottom > 0) {
        const p = clamp((vh - wr.top) / (vh + wr.height), 0, 1);
        waveWords.forEach((word, i) => {
          const base = i % 2 === 1 ? 18 : 0;
          const wave = Math.sin(p * Math.PI * 1.4 + i * 0.85) * 14;
          word.style.transform = `translate3d(0, ${(base + wave).toFixed(1)}px, 0)`;
        });
      }
    }

    // Decay velocity tilt cleanly to 0 when scroll stops
    if (Math.abs(velocity) > 0.08 && desktop) {
      rafId = requestAnimationFrame(updateScrollChoreography);
    }
  };

  const requestUpdate = () => {
    if (!rafId) rafId = requestAnimationFrame(updateScrollChoreography);
  };

  updateScrollChoreography();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });

  /* ---------- 5. Algorithm Card Media Switcher ---------- */
  $$('[data-media-switcher]').forEach((switcher) => {
    const tabs = $$('[data-tab-target]', switcher);
    const panels = $$('[data-tab-panel]', switcher);

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tabTarget;
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        panels.forEach((panel) => {
          const match = panel.dataset.tabPanel === target;
          panel.hidden = !match;
          if (!match) {
            const vid = $('video', panel);
            if (vid && !vid.paused) vid.pause();
          }
        });
      });
    });
  });

  /* ---------- 6. Scroll Reveal ---------- */
  const revealables = $$('.reveal');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
    );
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 7. Active Section Highlight ---------- */
  const navLinks = $$('.nav__links a[href^="#"]');
  const sections = navLinks
    .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((l) =>
              l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id)
            );
          }
        });
      },
      { threshold: 0, rootMargin: '-40% 0px -52% 0px' }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- 8. Animated Telemetry Counters ---------- */
  const counters = $$('[data-count]');
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    if (reducedMotion) {
      el.textContent = decimals > 0 ? target.toFixed(decimals) : Math.round(target).toLocaleString('en-US');
      return;
    }
    const duration = 1200;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = target * eased;
      el.textContent =
        decimals > 0
          ? value.toFixed(decimals)
          : Math.round(value).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window && counters.length) {
    const co = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            co.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.45 }
    );
    counters.forEach((c) => co.observe(c));
  }

  /* ---------- 9. Promotional Competition Film ---------- */
  const frame = $('.film__frame');
  const video = $('#promo-video');
  const overlay = $('.film__overlay');

  if (frame && video && overlay) {
    const play = () => {
      video.muted = false;
      video.volume = 1;
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };
    const pause = () => video.pause();

    overlay.addEventListener('click', play);
    video.addEventListener('click', () => (video.paused ? play() : pause()));
    video.addEventListener('play', () => frame.classList.add('is-playing'));
    video.addEventListener('pause', () => frame.classList.remove('is-playing'));
    video.addEventListener('ended', () => frame.classList.remove('is-playing'));

    if ('IntersectionObserver' in window) {
      const vo = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting && !video.paused) video.pause();
          });
        },
        { threshold: 0.15 }
      );
      vo.observe(video);
    }
  }

  /* ---------- 10. Product Clips: Auto-Play Muted Only While Visible ---------- */
  const clips = $$('.clip video');
  if (clips.length && 'IntersectionObserver' in window) {
    clips.forEach((v) => {
      v.addEventListener('pointerdown', () => {
        v.dataset.manual = '1';
      });
    });
    const clipObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const v = e.target;
          if (v.dataset.manual === '1' || v.dataset.autoplay === 'off') return;
          if (v.closest('[hidden]')) return;
          if (e.isIntersecting) {
            const p = v.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } else if (!v.paused) {
            v.pause();
          }
        });
      },
      { threshold: 0.38 }
    );
    clips.forEach((v) => clipObserver.observe(v));
  }

  /* ---------- 11. Smooth Anchor Scrolling with Floating Nav Offset ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#' || id.length < 2) return;
      const target = document.getElementById(id.slice(1));
      if (!target) return;
      e.preventDefault();
      const offset = 90;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- 12. Footer Year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
