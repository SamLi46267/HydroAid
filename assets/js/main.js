/* ============================================================
   AquaSentry — Loopsii-Inspired Motion & Transition Engine
   Pure Vanilla JS + Canvas 2D (zero external runtime dependencies)
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const easeExpoInOut = (t) =>
    t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!reducedMotion) {
    document.documentElement.classList.add('js-motion');
  }

  /* ---------- 1. Morphing Pill Nav + WeightHover + Mobile Drawer ---------- */
  const nav = $('#nav');
  const toggle = $('.nav__toggle');
  const drawer = $('#mobile-drawer');
  const navLinks = $$('.nav__links a[href^="#"]');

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

  // Loopsii cursor-proximity WeightHover on nav links
  if (canHover && !reducedMotion) {
    navLinks.forEach((link) => {
      const text = link.textContent || '';
      link.textContent = '';
      const chars = Array.from(text).map((ch) => {
        const span = document.createElement('span');
        span.className = 'nav-char';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        link.appendChild(span);
        return span;
      });

      link.addEventListener('pointermove', (e) => {
        const rect = link.getBoundingClientRect();
        const radius = Math.max(48, rect.width * 0.9);
        chars.forEach((span) => {
          const cr = span.getBoundingClientRect();
          const cx = cr.left + cr.width * 0.5;
          const cy = cr.top + cr.height * 0.5;
          const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
          const influence = Math.max(0, 1 - dist / radius);
          const w = Math.round(500 + influence * 320);
          span.style.fontWeight = String(w);
          span.style.fontVariationSettings = `"wght" ${w}`;
        });
      });

      link.addEventListener('pointerleave', () => {
        chars.forEach((span) => {
          span.style.fontWeight = '';
          span.style.fontVariationSettings = '';
        });
      });
    });
  }

  /* ---------- 2. Masked Word-Slide Splitting (preserving .cycle & <br>) ---------- */
  const splitWordsInElement = (el) => {
    let idx = 0;
    const processNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const raw = node.textContent || '';
        if (!raw.trim()) return node;
        const frag = document.createDocumentFragment();
        const parts = raw.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          const mask = document.createElement('span');
          mask.className = 'split-word-mask';
          const inner = document.createElement('span');
          inner.className = 'split-word';
          inner.textContent = part;
          inner.style.transitionDelay = `${Math.min(idx * 24, 220)}ms`;
          idx += 1;
          mask.appendChild(inner);
          frag.appendChild(mask);
        });
        return frag;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.classList.contains('cycle') || node.tagName === 'BR') return node;
        Array.from(node.childNodes).forEach((child) => {
          const replacement = processNode(child);
          if (replacement !== child) node.replaceChild(replacement, child);
        });
      }
      return node;
    };

    Array.from(el.childNodes).forEach((child) => {
      const replacement = processNode(child);
      if (replacement !== child) el.replaceChild(replacement, child);
    });
  };

  const splitTargets = $$('[data-split-reveal]');
  if (!reducedMotion) {
    splitTargets.forEach(splitWordsInElement);
  }

  /* ---------- 3. Split-Pill CTA 4-Layer Diagonal Wipe + Char Dance + Pulse Gate ---------- */
  const setupWipeCTA = (cta) => {
    const label = $('.split-cta__text', cta);
    if (label && !label.dataset.split) {
      label.dataset.split = '1';
      const txt = label.textContent || '';
      label.textContent = '';
      Array.from(txt).forEach((ch, i) => {
        const span = document.createElement('span');
        span.className = 'btn-char';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        const deg = (i % 2 === 0 ? 1 : -1) * (3 + (i % 5));
        span.style.setProperty('--ci', String(i));
        span.style.setProperty('--deg', `${deg}deg`);
        label.appendChild(span);
      });
    }

    if (reducedMotion) return;

    let raf = 0;
    let progress = 0;
    let target = 0;
    let lastTime = 0;

    const applyVars = (p) => {
      // Stagger 4 layers cleanly along [0..1]
      const lags = [0, 0.08, 0.16, 0.24];
      for (let i = 0; i < 4; i++) {
        const local = clamp((p - lags[i]) / (1 - lags[i]), 0, 1);
        cta.style.setProperty(`--w${i + 1}`, easeExpoInOut(local).toFixed(4));
      }
    };

    const tick = (now) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const speed = target > progress ? 1.85 : 2.35;
      if (progress < target) progress = Math.min(target, progress + dt * speed);
      else if (progress > target) progress = Math.max(target, progress - dt * speed);
      applyVars(progress);
      if (Math.abs(progress - target) > 0.001) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        lastTime = 0;
      }
    };

    const setTarget = (val) => {
      target = val;
      if (!raf) {
        lastTime = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    cta.addEventListener('pointerenter', () => setTarget(1));
    cta.addEventListener('pointerleave', () => setTarget(0));
    cta.addEventListener('focus', () => setTarget(1));
    cta.addEventListener('blur', () => setTarget(0));
  };

  $$('[data-wipe-cta]').forEach(setupWipeCTA);

  const pulseWraps = $$('[data-pulse-wrap]');
  if (pulseWraps.length && 'IntersectionObserver' in window) {
    const po = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.target.classList.toggle('is-paused', !e.isIntersecting));
      },
      { threshold: 0.05 }
    );
    pulseWraps.forEach((w) => po.observe(w));
  }

  /* ---------- 4. Hero Character-Dance Cycling Word ---------- */
  const cycleRoot = $('[data-cycle-words]');
  if (cycleRoot) {
    const words = (cycleRoot.dataset.cycleWords || '')
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    const flashColors = ['#12c2c8', '#fa8e66', '#5f9eb8', '#7ba17b'];

    if (words.length > 1) {
      cycleRoot.textContent = '';
      const wordNodes = words.map((word, wIdx) => {
        const wSpan = document.createElement('span');
        wSpan.className = 'cycle__word' + (wIdx === 0 ? ' is-active' : '');
        Array.from(word).forEach((ch, cIdx) => {
          const cSpan = document.createElement('span');
          cSpan.className = 'cycle__char';
          cSpan.textContent = ch;
          const deg = ((cIdx * 7 + wIdx * 3) % 15) - 7;
          cSpan.style.setProperty('--deg', `${deg}deg`);
          cSpan.style.transitionDelay = `${cIdx * 22}ms`;
          wSpan.appendChild(cSpan);
        });
        cycleRoot.appendChild(wSpan);
        return wSpan;
      });

      if (!reducedMotion) {
        let activeIdx = 0;
        let swapCount = 0;
        setInterval(() => {
          if (document.hidden) return;
          const prev = wordNodes[activeIdx];
          activeIdx = (activeIdx + 1) % wordNodes.length;
          const next = wordNodes[activeIdx];
          const flash = flashColors[swapCount % flashColors.length];
          swapCount += 1;

          prev.classList.remove('is-active', 'is-entering');
          prev.classList.add('is-leaving');

          next.style.setProperty('--flash-color', flash);
          next.classList.remove('is-leaving');
          next.classList.add('is-active', 'is-entering');

          setTimeout(() => next.classList.remove('is-entering'), 380);
          setTimeout(() => prev.classList.remove('is-leaving'), 650);
        }, 3200);
      }
    }
  }

  /* ---------- 5. Hero Mosaic: Radial Entrance, Breathe Cycle & Spotlight ---------- */
  const wfStage = $('[data-wf-stage]');
  const mosaicTiles = $$('[data-mosaic-tile]');
  const wingLeft = $('.mosaic__wing--left');
  const wingRight = $('.mosaic__wing--right');

  // Stagger radial tile pop-in delays
  mosaicTiles.forEach((tile, i) => {
    const order = [2, 1, 3, 0, 0, 1, 2, 3][i] ?? (i % 4);
    tile.style.transitionDelay = `${0.16 + order * 0.06}s`;
  });

  if (wfStage && mosaicTiles.length && !reducedMotion) {
    let heroVisible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        heroVisible = entries[0].isIntersecting;
      }, { threshold: 0.05 }).observe(wfStage);
    }

    // Periodic subtle compact breathe & shape morph
    let breathTick = 0;
    setInterval(() => {
      if (document.hidden || !heroVisible) return;
      breathTick += 1;
      const compact = breathTick % 2 === 1;
      if (wingLeft) wingLeft.classList.toggle('is-compact-breath', compact);
      if (wingRight) wingRight.classList.toggle('is-compact-breath', compact);

      // Morph two random tiles cleanly
      mosaicTiles.forEach((t) => t.classList.remove('is-morphed-a', 'is-morphed-b'));
      const a = mosaicTiles[breathTick % mosaicTiles.length];
      const b = mosaicTiles[(breathTick + 5) % mosaicTiles.length];
      if (a) a.classList.add('is-morphed-a');
      if (b) b.classList.add('is-morphed-b');
    }, 4200);

    // Cursor proximity spotlight recoil
    if (canHover) {
      wfStage.addEventListener('pointermove', (e) => {
        const rect = wfStage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;

        mosaicTiles.forEach((tile, i) => {
          tile.style.transitionDelay = '0s';
          const depth = ((i % 3) + 1) * 4.5;
          const dir = i % 2 === 0 ? 1 : -1;
          const tr = tile.getBoundingClientRect();
          const dist = Math.hypot(e.clientX - (tr.left + tr.width * 0.5), e.clientY - (tr.top + tr.height * 0.5));
          const spot = dist < 135 ? 0.88 + (dist / 135) * 0.12 : 1;
          tile.style.setProperty('--px', `${(nx * depth * dir).toFixed(1)}px`);
          tile.style.setProperty('--py', `${(ny * depth).toFixed(1)}px`);
          tile.style.setProperty('--spot-scale', spot.toFixed(3));
        });
      });

      wfStage.addEventListener('pointerleave', () => {
        mosaicTiles.forEach((tile) => {
          tile.style.setProperty('--px', '0px');
          tile.style.setProperty('--py', '0px');
          tile.style.setProperty('--spot-scale', '1');
        });
      });
    }
  }

  /* ---------- 6. Trigger Hero Reveals & Wireframe Draw on First Frame ---------- */
  requestAnimationFrame(() => {
    $$('.reveal-hero').forEach((el, i) => {
      el.style.transitionDelay = `${i * 110}ms`;
      el.classList.add('is-in');
    });
    const heroH1 = $('.hero__h1[data-split-reveal]');
    if (heroH1) heroH1.classList.add('is-in');
    if (wfStage) wfStage.classList.add('is-drawn');
  });

  // Wireframe draw observer for lower wireframe cards (Sequence, Team, CTA)
  const wfCards = $$('[data-wf-draw]').filter((el) => el !== wfStage);
  if (wfCards.length && !reducedMotion && 'IntersectionObserver' in window) {
    const wfo = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-drawn');
            wfo.unobserve(e.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px -40px 0px' }
    );
    wfCards.forEach((el) => wfo.observe(el));
  } else {
    wfCards.forEach((el) => el.classList.add('is-drawn'));
  }

  /* ---------- 7. Card 3/4 Spring-Knob 3D Page-Peel Switcher ---------- */
  $$('[data-peel-switcher]').forEach((switcher) => {
    const toggleWrap = $('[data-peel-toggle]', switcher);
    const buttons = $$('[data-peel-btn]', switcher);
    const panels = $$('[data-peel-panel]', switcher);
    let activeIdx = 0;
    let animating = false;

    const getActivePanel = () => panels[activeIdx];

    if (canHover && !reducedMotion && toggleWrap) {
      toggleWrap.addEventListener('pointerenter', () => {
        const current = getActivePanel();
        if (current && !animating) current.classList.add('is-peeking');
      });
      toggleWrap.addEventListener('pointerleave', () => {
        panels.forEach((p) => p.classList.remove('is-peeking'));
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextIdx = Number(btn.dataset.peelBtn);
        if (nextIdx === activeIdx || animating) return;

        const outgoing = panels[activeIdx];
        const incoming = panels[nextIdx];
        activeIdx = nextIdx;

        if (toggleWrap) toggleWrap.dataset.active = String(nextIdx);
        buttons.forEach((b, i) => {
          const isAct = i === nextIdx;
          b.classList.toggle('is-active', isAct);
          b.setAttribute('aria-selected', String(isAct));
        });

        const outVid = $('video', outgoing);
        if (outVid && !outVid.paused) outVid.pause();

        if (reducedMotion) {
          outgoing.classList.remove('is-active', 'is-peeking', 'is-peeling-out', 'is-entering');
          outgoing.setAttribute('aria-hidden', 'true');
          incoming.classList.add('is-active');
          incoming.setAttribute('aria-hidden', 'false');
          return;
        }

        animating = true;
        outgoing.classList.remove('is-peeking', 'is-active');
        outgoing.classList.add('is-peeling-out');
        outgoing.setAttribute('aria-hidden', 'true');

        incoming.classList.remove('is-peeling-out');
        incoming.classList.add('is-entering');
        incoming.setAttribute('aria-hidden', 'false');

        setTimeout(() => {
          outgoing.classList.remove('is-peeling-out');
          incoming.classList.remove('is-entering');
          incoming.classList.add('is-active');
          animating = false;
        }, 780);
      });
    });
  });

  /* ---------- 8. Card 4/4 STM32 SVG Wire Draw on Scroll Enter ---------- */
  const controlDiagram = $('[data-control-diagram]');
  if (controlDiagram && !reducedMotion) {
    const wires = $$('[data-draw-wire]', controlDiagram);
    wires.forEach((w) => {
      const len = typeof w.getTotalLength === 'function' ? w.getTotalLength() : 160;
      w.style.strokeDasharray = `${len}`;
      w.style.strokeDashoffset = `${len}`;
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries, obs) => {
        if (!entries[0].isIntersecting) return;
        wires.forEach((w, i) => {
          setTimeout(() => {
            w.style.strokeDashoffset = '0';
          }, i * 100);
        });
        obs.disconnect();
      }, { threshold: 0, rootMargin: '0px 0px 40px 0px' }).observe(controlDiagram);
    } else {
      wires.forEach((w) => (w.style.strokeDashoffset = '0'));
    }
  }

  /* ---------- 9. Deployment Bento 3D Flip-Up & Off-Screen Glyph Pause ---------- */
  const bentoGrid = $('[data-bento-grid]');
  const bentoCards = $$('[data-bento-card]');
  if (bentoGrid && bentoCards.length) {
    if (!reducedMotion && 'IntersectionObserver' in window) {
      const bo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            bo.unobserve(entry.target);
          }
        });
      }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });
      bentoCards.forEach((card) => bo.observe(card));

      const po = new IntersectionObserver((entries) => {
        bentoGrid.classList.toggle('is-offscreen', !entries[0].isIntersecting);
      }, { threshold: 0 });
      po.observe(bentoGrid);
    } else {
      bentoCards.forEach((card) => card.classList.add('is-in'));
    }
  }

  /* ---------- 10. Parabolic Wave Outro + Canvas 2D Dithered Halftone Dissolve ---------- */
  const waveOutro = $('[data-wave-outro]');
  const waveWords = waveOutro ? $$('[data-wave-word]', waveOutro) : [];
  if (waveWords.length) {
    const maxIdx = Math.max(1, waveWords.length - 1);
    waveWords.forEach((w, i) => {
      const amp = 1 - Math.abs((2 * i) / maxIdx - 1);
      w.style.setProperty('--wave-amp', amp.toFixed(3));
    });
  }

  const outroStage = $('[data-outro-trigger]');
  const halftoneCanvas = $('[data-halftone-canvas]');
  let halftoneReveal = reducedMotion ? 1.05 : 0;
  let lastDrawnReveal = -1;
  let halftoneCtx = null;
  let htWidth = 0;
  let htHeight = 0;

  const htHash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  const resizeHalftone = () => {
    if (!halftoneCanvas || !outroStage) return;
    const rect = outroStage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    htWidth = Math.max(1, Math.floor(rect.width));
    htHeight = Math.max(1, Math.floor(rect.height));
    halftoneCanvas.width = Math.floor(htWidth * dpr);
    halftoneCanvas.height = Math.floor(htHeight * dpr);
    halftoneCtx = halftoneCanvas.getContext('2d');
    if (halftoneCtx) halftoneCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastDrawnReveal = -1;
  };

  const drawHalftone = (progress) => {
    if (!halftoneCtx || !htWidth || !htHeight) return;
    if (Math.abs(progress - lastDrawnReveal) < 0.012) return;
    lastDrawnReveal = progress;

    const ctx = halftoneCtx;
    ctx.clearRect(0, 0, htWidth, htHeight);

    const cell = htWidth < 640 ? 14 : 12;
    const cols = Math.ceil(htWidth / cell);
    const rows = Math.ceil(htHeight / cell);
    const dotR = cell * 0.28;

    for (let r = 0; r < rows; r++) {
      const yNorm = r / Math.max(1, rows - 1);
      for (let c = 0; c < cols; c++) {
        const threshold = yNorm * 0.44 + htHash(c, r) * 0.56;
        if (threshold > progress) continue;

        const x = c * cell;
        const y = r * cell;
        ctx.fillStyle = '#bce6fa';
        ctx.fillRect(x, y, cell + 0.5, cell + 0.5);

        ctx.fillStyle = (r + c) % 2 === 0 ? '#a1d8f4' : '#d5f0fd';
        ctx.beginPath();
        ctx.arc(x + cell * 0.5, y + cell * 0.5, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  if (halftoneCanvas && outroStage) {
    resizeHalftone();
    drawHalftone(halftoneReveal);
  }

  /* ---------- 11. Lerp-Damped Scroll Choreography Engine ---------- */
  const darkSection = $('[data-dark-section]');
  const crisisTrack = $('[data-crisis-track]');
  const crisisCanvas = $('[data-crisis-canvas]');
  const crisisPills = $$('[data-crisis-pill]');
  const stackCards = $$('[data-stack-card]');
  const revealItems = $$('.reveal, [data-split-reveal]:not(.hero__h1)');

  const revealNearViewport = (vh) => {
    const cutoff = vh - 40;
    revealItems.forEach((el) => {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < cutoff) {
        el.classList.add('is-in');
      }
    });
    wfCards.forEach((el) => {
      if (!el.classList.contains('is-drawn') && el.getBoundingClientRect().top < cutoff) {
        el.classList.add('is-drawn');
      }
    });
    bentoCards.forEach((el) => {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < cutoff) {
        el.classList.add('is-in');
      }
    });
  };

  const navLinksWrap = $('.nav__links');
  const navBar = $('.nav__bar');
  const navSlider = $('[data-nav-slider]');
  const navProgress = $('[data-nav-progress]');
  const navSections = navLinks
    .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);
  let activeNavId = '';
  let hoveredNavLink = null;

  const positionNavSlider = (link) => {
    if (!navSlider || !navLinksWrap) return;
    if (!link || link.offsetWidth === 0) {
      navSlider.classList.remove('is-visible');
      return;
    }
    const sx = link.offsetLeft;
    const sw = link.offsetWidth;
    navSlider.style.setProperty('--sx', `${sx.toFixed(1)}px`);
    navSlider.style.setProperty('--sw', `${sw.toFixed(1)}px`);
    navSlider.classList.add('is-visible');
  };

  const syncNavSlider = () => {
    const activeLink = activeNavId ? navLinks.find((l) => l.getAttribute('href') === '#' + activeNavId) : null;
    positionNavSlider(hoveredNavLink || activeLink || null);
  };

  const syncActiveNav = (vh, targetY) => {
    if (!navSections.length) return;
    const probeY = vh * 0.36;
    let nextId = '';
    for (let i = 0; i < navSections.length; i++) {
      const rect = navSections[i].getBoundingClientRect();
      if (rect.top <= probeY) {
        nextId = navSections[i].id;
      }
    }
    if (!nextId && targetY > 20 && navSections[0].getBoundingClientRect().top < vh * 0.85) {
      nextId = navSections[0].id;
    }
    if (nextId !== activeNavId) {
      activeNavId = nextId;
      navLinks.forEach((l) => {
        l.classList.toggle('is-active', Boolean(activeNavId) && l.getAttribute('href') === '#' + activeNavId);
      });
      syncNavSlider();
    }
  };

  if (navSlider && navLinksWrap && navLinks.length) {
    navLinksWrap.classList.add('has-slider');
    if (canHover) {
      navLinks.forEach((link) => {
        link.addEventListener('pointerenter', () => {
          hoveredNavLink = link;
          positionNavSlider(link);
        });
      });
      navLinksWrap.addEventListener('pointerleave', () => {
        hoveredNavLink = null;
        syncNavSlider();
      });
    }
    if (navBar) {
      navBar.addEventListener('transitionend', (e) => {
        if (e.propertyName === 'max-width' || e.propertyName === 'padding') syncNavSlider();
      });
    }
  }

  let smoothY = window.scrollY;
  let rafId = 0;

  const updateScroll = () => {
    rafId = 0;
    const targetY = window.scrollY;
    const delta = targetY - smoothY;
    smoothY = Math.abs(delta) < 0.6 || reducedMotion ? targetY : smoothY + delta * 0.18;

    const vh = window.innerHeight || 800;
    const vw = window.innerWidth || 1280;
    const crisisMotion = vw > 768;
    const stackSticky = vw > 1080 && vh >= 740;

    // 11a. Floating Pill Nav: compact width, mini hysteresis, continuous --nav-inverse, footer hide
    if (nav) {
      nav.classList.toggle('is-compact', targetY > 120);
      if (targetY > 100) nav.classList.add('is-mini');
      else if (targetY < 60) nav.classList.remove('is-mini');

      let inv = 0;
      if (darkSection) {
        const dr = darkSection.getBoundingClientRect();
        const bandTop = 16;
        const bandH = 54;
        const overlap = Math.max(0, Math.min(dr.bottom, bandTop + bandH) - Math.max(dr.top, bandTop));
        inv = clamp(overlap / bandH, 0, 1);
      }
      nav.style.setProperty('--nav-inverse', inv.toFixed(3));
      nav.classList.toggle('is-dark-btn', inv >= 0.5);

      if (outroStage && !reducedMotion) {
        const or = outroStage.getBoundingClientRect();
        const hide = or.top <= Math.min(vh * 0.34, 240) && (!drawer || drawer.hidden);
        nav.classList.toggle('is-hidden-footer', hide);
      }
    }

    // 11a-ii. Scroll Progress Beam & Deterministic Single-Active Scroll-Spy
    if (navProgress) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      navProgress.style.setProperty('--scroll-prog', clamp(targetY / maxScroll, 0, 1).toFixed(4));
    }
    syncActiveNav(vh, targetY);

    // Never leave blank sections on rapid scroll or hash jumps
    if (!reducedMotion) {
      revealNearViewport(vh);
    }

    if (reducedMotion) {
      drawHalftone(1.05);
      return;
    }

    // 11b. Dark 3-Phase Crisis Reveal (viewport-linked: no dead blank scroll track, early pill pop)
    if (crisisTrack && crisisCanvas) {
      if (crisisMotion) {
        const r = crisisTrack.getBoundingClientRect();
        const intro = clamp((vh * 0.95 - r.top) / (vh * 0.7), 0, 1);
        const introEased = 1 - Math.pow(1 - intro, 3);

        const split = clamp((vh * 0.75 - r.top) / (vh * 0.7), 0, 1);
        const splitEased = 1 - Math.pow(1 - split, 3);

        const leave = clamp((vh * 0.2 - r.bottom) / (vh * 0.5), 0, 1);
        const leaveEased = leave * leave * (3 - 2 * leave);

        crisisCanvas.style.setProperty('--intro', introEased.toFixed(4));
        crisisCanvas.style.setProperty('--split', splitEased.toFixed(4));
        crisisCanvas.style.setProperty('--leave', leaveEased.toFixed(4));

        // Center-outward stagger from pill index 2; all 6 pills reach 1.0 well before section passes mid-screen
        const pillProgress = clamp((vh * 0.7 - r.top) / (vh * 0.8), 0, 1);
        crisisPills.forEach((pill, i) => {
          const dist = Math.abs(i - 2);
          const start = 0.02 + dist * 0.07;
          const p = clamp((pillProgress - start) / 0.45, 0, 1);
          const eased = Math.min(1, p * p * (3 - 2 * p));
          pill.style.setProperty('--pp', eased.toFixed(3));
        });
      } else {
        crisisCanvas.style.setProperty('--intro', '1');
        crisisCanvas.style.setProperty('--split', '1');
        crisisCanvas.style.setProperty('--leave', '0');
        crisisPills.forEach((pill) => pill.style.setProperty('--pp', '1'));
      }
    }

    // 11c. 3D Perspective Sticky Stacking Cards (only when viewport >= 1081px wide & 740px tall)
    if (stackCards.length > 1) {
      if (stackSticky) {
        for (let i = 0; i < stackCards.length; i++) {
          const card = stackCards[i];
          let depth = 0;
          const cardTop = 78 + i * 18;
          const cardH = Math.max(card.offsetHeight, 380);

          for (let j = i + 1; j < stackCards.length; j++) {
            const nextRect = stackCards[j].getBoundingClientRect();
            const overlap = clamp((cardTop + cardH - nextRect.top) / cardH, 0, 1);
            depth += overlap;
          }

          const scaleTarget = 0.86 + i * 0.04;
          const capped = clamp(depth, 0, 2.5);
          const t = clamp(depth, 0, 1);
          const scale = 1 - (1 - scaleTarget) * t - Math.max(0, capped - 1) * 0.02;
          const rx = -7.5 * t;
          const dim = clamp(depth * 0.11, 0, 0.28);
          const contentOp = clamp(1 - depth * 0.28, 0.36, 1);

          card.style.setProperty('--stack-scale', scale.toFixed(4));
          card.style.setProperty('--stack-rx', `${rx.toFixed(2)}deg`);
          card.style.setProperty('--stack-dim', dim.toFixed(3));
          card.style.setProperty('--stack-content-op', contentOp.toFixed(3));
        }
      } else {
        stackCards.forEach((card) => {
          card.style.setProperty('--stack-scale', '1');
          card.style.setProperty('--stack-rx', '0deg');
          card.style.setProperty('--stack-dim', '0');
          card.style.setProperty('--stack-content-op', '1');
        });
      }
    }

    // 11d. Parabolic Wave Outro (flattens promptly as section enters reading view)
    if (waveOutro && vw > 900) {
      const wr = waveOutro.getBoundingClientRect();
      const px = clamp((wr.top - vh * 0.2) / (vh * 0.5), 0, 1);
      waveOutro.style.setProperty('--wave-px', px.toFixed(3));
    } else if (waveOutro) {
      waveOutro.style.setProperty('--wave-px', '0');
    }

    // 11e. Dithered Halftone Footer Canvas Dissolve (rich early as #contact approaches)
    if (outroStage && halftoneCanvas) {
      const or = outroStage.getBoundingClientRect();
      if (or.top < vh * 1.15 && or.bottom > -100) {
        const reveal = clamp((vh * 0.95 - or.top) / (vh * 0.7), 0, 1.05);
        halftoneReveal = reveal;
        drawHalftone(halftoneReveal);
      }
    }

    if (Math.abs(targetY - smoothY) >= 0.6) {
      rafId = requestAnimationFrame(updateScroll);
    }
  };

  const requestScrollUpdate = () => {
    if (!rafId) rafId = requestAnimationFrame(updateScroll);
  };

  updateScroll();
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', () => {
    resizeHalftone();
    syncNavSlider();
    requestScrollUpdate();
  }, { passive: true });
  window.addEventListener('load', () => {
    syncNavSlider();
    requestScrollUpdate();
  }, { once: true });

  /* ---------- 12. Scroll Reveals (Blocks + Masked Headings) ---------- */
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
      { threshold: 0, rootMargin: '0px 0px -40px 0px' }
    );
    revealItems.forEach((el) => io.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 13. Active Section Highlight (Single-Active Viewport Probe in updateScroll) ---------- */
  syncActiveNav(window.innerHeight || 800, window.scrollY);
  if (document.fonts && typeof document.fonts.ready === 'object') {
    document.fonts.ready.then(() => syncNavSlider()).catch(() => {});
  }

  /* ---------- 13b. Hero CAD 3D Pointer Tilt & Tactile Card Sheen ---------- */
  if (canHover && !reducedMotion) {
    const mosaicCenter = $('.mosaic__center');
    if (mosaicCenter) {
      mosaicCenter.addEventListener('pointermove', (e) => {
        const rect = mosaicCenter.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        mosaicCenter.classList.add('is-tilting');
        mosaicCenter.style.setProperty('--tilt-rx', `${(-ny * 6.5).toFixed(2)}deg`);
        mosaicCenter.style.setProperty('--tilt-ry', `${(nx * 7.5).toFixed(2)}deg`);
        mosaicCenter.style.setProperty('--tilt-ty', '-3px');
        mosaicCenter.style.setProperty('--tilt-s', '1.03');
      });
      mosaicCenter.addEventListener('pointerleave', () => {
        mosaicCenter.classList.remove('is-tilting');
        mosaicCenter.style.setProperty('--tilt-rx', '0deg');
        mosaicCenter.style.setProperty('--tilt-ry', '0deg');
        mosaicCenter.style.setProperty('--tilt-ty', '0px');
        mosaicCenter.style.setProperty('--tilt-s', '1');
      });
    }

    $$('.pillar-card, .telemetry__cell').forEach((card) => {
      const isPillar = card.classList.contains('pillar-card');
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const mx = ((e.clientX - rect.left) / rect.width) * 100;
        const my = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${mx.toFixed(1)}%`);
        card.style.setProperty('--my', `${my.toFixed(1)}%`);
        if (isPillar) {
          const nx = mx / 100 - 0.5;
          const ny = my / 100 - 0.5;
          card.classList.add('is-tilting');
          card.style.setProperty('--card-rx', `${(-ny * 4.2).toFixed(2)}deg`);
          card.style.setProperty('--card-ry', `${(nx * 4.8).toFixed(2)}deg`);
        }
      });
      card.addEventListener('pointerleave', () => {
        if (isPillar) {
          card.classList.remove('is-tilting');
          card.style.setProperty('--card-rx', '0deg');
          card.style.setProperty('--card-ry', '0deg');
        }
      });
    });
  }

  /* ---------- 14. Animated Telemetry Counters ---------- */
  const counters = $$('[data-count]');
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    if (reducedMotion) {
      el.textContent = decimals > 0 ? target.toFixed(decimals) : Math.round(target).toLocaleString('en-US');
      return;
    }
    const duration = 850;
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
      { threshold: 0, rootMargin: '0px 0px 40px 0px' }
    );
    counters.forEach((c) => co.observe(c));
  }

  /* ---------- 15. Promotional Competition Film ---------- */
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

  /* ---------- 16. Product Clips: Auto-Play Muted Only While Visible ---------- */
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
          const panel = v.closest('[data-peel-panel]');
          if (panel && panel.getAttribute('aria-hidden') === 'true') return;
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

  /* ---------- 17. Smooth Anchor Scrolling with Floating Nav Offset ---------- */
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

  /* ---------- 17b. Jump-to-Timestamp Film Links (IP Documentation @ 1:11) ---------- */
  $$('[data-film-seek]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = parseFloat(btn.dataset.filmSeek || '70');
      const filmSection = $('#film');
      if (filmSection) {
        const top = filmSection.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      if (video) {
        const seekAndPlay = () => {
          try {
            video.currentTime = sec;
          } catch (_) { /* ignore range errors before metadata */ }
          video.muted = false;
          const p = video.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        };
        if (video.readyState >= 1) {
          seekAndPlay();
        } else {
          video.addEventListener('loadedmetadata', seekAndPlay, { once: true });
          video.load();
        }
      }
    });
  });

  /* ---------- 17c. Accessible Photo Lightbox for Awards & Evidence ---------- */
  const lightbox = $('#evidence-lightbox');
  if (lightbox) {
    const lbImg = $('.lightbox__img', lightbox);
    const lbCap = $('#lightbox-caption', lightbox);
    const lbClose = $('.lightbox__close', lightbox);
    let lastTrigger = null;

    const closeLightbox = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
      lastTrigger = null;
    };

    const openLightbox = (trigger) => {
      const src = trigger.dataset.lightboxSrc;
      if (!src || !lbImg) return;
      lastTrigger = trigger;
      lbImg.src = src;
      lbImg.alt = trigger.dataset.lightboxAlt || '';
      if (lbCap) lbCap.textContent = trigger.dataset.lightboxCaption || '';
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    };

    $$('[data-lightbox-src]').forEach((trigger) => {
      trigger.addEventListener('click', () => openLightbox(trigger));
    });
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }

  /* ---------- 18. Footer Year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
