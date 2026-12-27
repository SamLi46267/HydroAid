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
  const wrapNavChars = (link) => {
    const text = link.textContent || '';
    link.textContent = '';
    link.__navChars = Array.from(text).map((ch) => {
      const span = document.createElement('span');
      span.className = 'nav-char';
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      link.appendChild(span);
      return span;
    });
  };
  if (canHover && !reducedMotion) {
    navLinks.forEach((link) => {
      wrapNavChars(link);
      link.addEventListener('pointermove', (e) => {
        const chars = link.__navChars || [];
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
        (link.__navChars || []).forEach((span) => {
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
  const wrapBtnChars = (label) => {
    if (!label) return;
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
    label.dataset.split = '1';
  };
  const setupWipeCTA = (cta) => {
    const label = $('.split-cta__text', cta);
    if (label && !label.dataset.split) {
      wrapBtnChars(label);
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
  let cycleTimer = 0;
  const rebuildCycleWords = () => {
    if (!cycleRoot) return;
    if (cycleTimer) { clearInterval(cycleTimer); cycleTimer = 0; }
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
        cycleTimer = setInterval(() => {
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
  };
  rebuildCycleWords();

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
      const offset = 112;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- 17b. Jump-to-Timestamp Film Links & Chapter Sync ---------- */
  const filmChapterBtns = $$('[data-film-chapters] [data-film-seek]');
  const syncFilmChapters = (curTime) => {
    if (!filmChapterBtns.length) return;
    let matched = filmChapterBtns[0];
    filmChapterBtns.forEach((b) => {
      const start = parseFloat(b.dataset.filmSeek || '0');
      const end = parseFloat(b.dataset.chapterEnd || '9999');
      if (curTime >= start && curTime < end) matched = b;
    });
    filmChapterBtns.forEach((b) => {
      const active = b === matched;
      b.classList.toggle('is-active', active);
      if (active) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  };
  if (video && filmChapterBtns.length) {
    video.addEventListener('timeupdate', () => syncFilmChapters(video.currentTime || 0));
    video.addEventListener('seeked', () => syncFilmChapters(video.currentTime || 0));
  }

  $$('[data-film-seek]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = parseFloat(btn.dataset.filmSeek || '70');
      const inFilmSection = Boolean(btn.closest('#film'));
      const filmSection = $('#film');
      if (filmSection && !inFilmSection) {
        const top = filmSection.getBoundingClientRect().top + window.scrollY - 112;
        window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      if (filmChapterBtns.length) syncFilmChapters(sec);
      if (video) {
        const seekAndPlay = () => {
          try {
            video.currentTime = sec;
          } catch (_) { /* ignore range errors before metadata */ }
          syncFilmChapters(sec);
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

  /* ---------- 19. Hydro-Telemetry Fluid Field Background Canvas ---------- */
  const aquaCanvas = $('[data-aqua-bg]');
  if (aquaCanvas && aquaCanvas.getContext) {
    const ctx = aquaCanvas.getContext('2d');
    const isMobileViewport = () => width < 768;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let ambientTimer = 0;
    let running = false;
    let lastTime = 0;
    let elapsed = 1.65; // Start sweep beam partway into view for immediate legibility
    let bgOp = 1;
    let lastAppliedOp = -1;

    // Scroll coupling state
    let lastScrollY = window.scrollY || 0;
    let bgScrollVel = 0;

    // Pointer & ripple state
    const pointer = {
      x: -9999,
      y: -9999,
      tx: -9999,
      ty: -9999,
      lastRippleX: -9999,
      lastRippleY: -9999,
      lastRippleAt: 0,
      active: false,
    };

    const ripples = [];
    const MAX_RIPPLES = 16;
    const sonarPings = [];
    const MAX_SONAR = 6;
    let ambientSide = 0;

    const resizeAquaBg = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      aquaCanvas.width = Math.floor(width * dpr);
      aquaCanvas.height = Math.floor(height * dpr);
      aquaCanvas.style.width = `${width}px`;
      aquaCanvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) {
        renderAquaFrame(0, true);
      }
    };

    const computeOutroOpacity = () => {
      if (!outroStage) return 1;
      const vh = Math.max(1, window.innerHeight);
      const top = outroStage.getBoundingClientRect().top;
      const fadeStart = vh * 0.68;
      const fadeEnd = vh * 0.08;
      return clamp((top - fadeEnd) / Math.max(1, fadeStart - fadeEnd), 0, 1);
    };

    const applyBgOpacity = (op) => {
      bgOp = op;
      if (Math.abs(op - lastAppliedOp) > 0.004) {
        lastAppliedOp = op;
        aquaCanvas.style.setProperty('--aqua-bg-op', op.toFixed(3));
      }
    };

    const spawnRipple = (x, y, maxR = 145, duration = 1.65, strength = 1) => {
      if (ripples.length >= MAX_RIPPLES) {
        ripples.shift();
      }
      ripples.push({
        x,
        y,
        r: 6,
        maxR,
        age: 0,
        duration,
        strength,
      });
    };

    const spawnSonarPing = (x, y) => {
      if (sonarPings.length >= MAX_SONAR) {
        sonarPings.shift();
      }
      sonarPings.push({
        x,
        y,
        r: 8,
        maxR: 290,
        age: 0,
        duration: 1.55,
      });
    };

    const spawnAmbientDroplet = () => {
      if (document.hidden || bgOp <= 0.05 || !running) return;
      const onLeft = ambientSide % 2 === 0;
      ambientSide += 1;
      const x = onLeft
        ? width * (0.04 + Math.random() * 0.12)
        : width * (0.84 + Math.random() * 0.12);
      const y = height * (0.14 + Math.random() * 0.72);
      spawnRipple(x, y, 138, 2.2, 0.88);
    };

    // Wave curve evaluator (shared by ribbons, contours, and crest glints)
    const evalWaveY = (i, count, x, t, scrollY, vel, mobile) => {
      const frac = count > 1 ? i / (count - 1) : 0.5;
      const baseY = height * (0.07 + frac * 0.87);
      const parallax = ((scrollY * (0.032 + i * 0.006)) % (height * 0.22));
      const pShift = (parallax - height * 0.11) * 0.26;
      const freq1 = (mobile ? 0.0054 : 0.0036) + (i % 3) * 0.00055;
      const freq2 = (mobile ? 0.0112 : 0.0082) + (i % 2) * 0.0014;
      const speed1 = 0.62 + (i % 4) * 0.12;
      const speed2 = 1.05 + (i % 3) * 0.18;
      const amp1 = (mobile ? 15 : 22) + (i % 3) * 4.5;
      const amp2 = (mobile ? 6 : 9) + (i % 2) * 3;
      const phase = i * 1.17;

      let y =
        baseY +
        pShift +
        Math.sin(x * freq1 + t * speed1 + phase) * amp1 +
        Math.cos(x * freq2 - t * speed2 + phase * 1.4) * amp2;

      // Hydrodynamic scroll-velocity surge crest
      if (Math.abs(vel) > 0.01) {
        const surgeWave = Math.sin(x * 0.0042 + t * 2.1 + i * 0.7);
        y += vel * (11 + (i % 3) * 3.5) * (0.45 + 0.55 * surgeWave);
      }

      // Smooth Gaussian pointer surface wave bending (up to 28px)
      if (!reducedMotion && canHover && pointer.active) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 235 * 235) {
          const dist = Math.sqrt(distSq);
          const falloff = Math.exp(-(distSq) / (2 * 96 * 96));
          const edgeTap = clamp(1 - dist / 235, 0, 1);
          const smoothDir = Math.tanh(dy / 46);
          y += smoothDir * 28 * falloff * (0.45 + 0.55 * edgeTap);
        }
      }

      return y;
    };

    const renderAquaFrame = (t, isStatic) => {
      ctx.clearRect(0, 0, width, height);

      const mobile = isMobileViewport();
      const scrollY = window.scrollY || 0;
      const vel = isStatic ? 0 : bgScrollVel;

      // Optical 24/7 surface scan beam position (6.5s cycle)
      const scanPeriod = 6.5;
      const scanH = 96;
      const scanProgress = (t % scanPeriod) / scanPeriod;
      const scanLeadY = isStatic ? -999 : -scanH + scanProgress * (height + scanH + 48);

      // ----- Layer A: Bathymetric Wave Isobars & Luminous Caustic Ribbons -----
      const waveCount = mobile ? 6 : 8;
      const xStep = mobile ? 28 : 22;
      const curves = [];
      const xs = [];
      for (let x = 0; x < width; x += xStep) xs.push(x);
      if (xs[xs.length - 1] !== width) xs.push(width);

      for (let i = 0; i < waveCount; i++) {
        const ys = new Float32Array(xs.length);
        for (let k = 0; k < xs.length; k++) {
          ys[k] = evalWaveY(i, waveCount, xs[k], t, scrollY, vel, mobile);
        }
        curves.push(ys);
      }

      // Paired sky-to-aqua caustic ribbons
      for (let i = 0; i + 1 < waveCount; i += 2) {
        const topYs = curves[i];
        const botYs = curves[i + 1];
        let minY = height;
        let maxY = 0;
        for (let k = 0; k < xs.length; k++) {
          if (topYs[k] < minY) minY = topYs[k];
          if (botYs[k] > maxY) maxY = botYs[k];
        }
        const grad = ctx.createLinearGradient(0, minY, 0, maxY);
        grad.addColorStop(0, 'rgba(188, 230, 250, 0.34)');
        grad.addColorStop(0.55, 'rgba(18, 194, 200, 0.14)');
        grad.addColorStop(1, 'rgba(188, 230, 250, 0)');

        ctx.beginPath();
        ctx.moveTo(xs[0], topYs[0]);
        for (let k = 1; k < xs.length; k++) ctx.lineTo(xs[k], topYs[k]);
        for (let k = xs.length - 1; k >= 0; k--) ctx.lineTo(xs[k], botYs[k]);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Crisp wave contour strokes
      for (let i = 0; i < waveCount; i++) {
        const ys = curves[i];
        const even = i % 2 === 0;
        const alphaBase = even ? 0.32 + (i / waveCount) * 0.14 : 0.30 + (i / waveCount) * 0.12;
        ctx.beginPath();
        ctx.moveTo(xs[0], ys[0]);
        for (let k = 1; k < xs.length; k++) ctx.lineTo(xs[k], ys[k]);
        ctx.strokeStyle = even
          ? `rgba(10, 162, 171, ${alphaBase.toFixed(3)})`
          : `rgba(18, 194, 200, ${alphaBase.toFixed(3)})`;
        ctx.lineWidth = even ? 1.55 + (i % 3) * 0.32 : 1.5 + (i % 2) * 0.35;
        ctx.stroke();
      }

      // Luminous white/aqua crest glints gliding along 3 primary curves
      if (!isStatic) {
        const glintIndices = mobile ? [1, 2, 4] : [1, 3, 5];
        glintIndices.forEach((ci, gi) => {
          if (ci >= waveCount) return;
          const glintSpan = mobile ? 140 : 210;
          const speed = 78 + gi * 22;
          const center = ((t * speed + gi * width * 0.37) % (width + glintSpan * 2)) - glintSpan;
          const startX = Math.max(0, center - glintSpan * 0.5);
          const endX = Math.min(width, center + glintSpan * 0.5);
          if (endX <= startX + 8) return;

          const grad = ctx.createLinearGradient(startX, 0, endX, 0);
          grad.addColorStop(0, 'rgba(188, 230, 250, 0)');
          grad.addColorStop(0.35, 'rgba(18, 194, 200, 0.62)');
          grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.88)');
          grad.addColorStop(0.75, 'rgba(188, 230, 250, 0.72)');
          grad.addColorStop(1, 'rgba(188, 230, 250, 0)');

          ctx.beginPath();
          const segs = 14;
          for (let s = 0; s <= segs; s++) {
            const gx = startX + ((endX - startX) * s) / segs;
            const gy = evalWaveY(ci, waveCount, gx, t, scrollY, vel, mobile);
            if (s === 0) ctx.moveTo(gx, gy);
            else ctx.lineTo(gx, gy);
          }
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        });
      }

      // ----- Layer B: Hydrographic '+' Survey Crosshair Matrix -----
      const gridStep = mobile ? 96 : 72;
      const offsetX = (width % gridStep) * 0.5;
      const offsetY = (height % gridStep) * 0.5;
      const baseArm = 3.5;

      const litCrosshairs = [];
      ctx.beginPath();
      for (let gy = offsetY; gy <= height; gy += gridStep) {
        const scanInf = isStatic ? 0 : Math.max(0, 1 - Math.abs(gy - scanLeadY) / 58);

        for (let gx = offsetX; gx <= width; gx += gridStep) {
          let aquaInf = scanInf * 0.78;
          let coralInf = 0;

          if (!isStatic && canHover && pointer.active) {
            const pd = Math.hypot(gx - pointer.x, gy - pointer.y);
            if (pd < 230) {
              aquaInf = Math.max(aquaInf, Math.pow(1 - pd / 230, 1.25));
            }
          }

          if (!isStatic) {
            for (let ri = 0; ri < ripples.length; ri++) {
              const rp = ripples[ri];
              const rd = Math.hypot(gx - rp.x, gy - rp.y);
              const band = Math.abs(rd - rp.r);
              if (band < 34) {
                const lifeFade = 1 - rp.age / rp.duration;
                aquaInf = Math.max(aquaInf, (1 - band / 34) * lifeFade * rp.strength);
              }
            }

            for (let si = 0; si < sonarPings.length; si++) {
              const sp = sonarPings[si];
              const sd = Math.hypot(gx - sp.x, gy - sp.y);
              const band = Math.abs(sd - sp.r);
              if (band < 34) {
                const lifeFade = 1 - sp.age / sp.duration;
                coralInf = Math.max(coralInf, (1 - band / 34) * lifeFade);
              }
            }
          }

          if (aquaInf > 0.06 || coralInf > 0.06) {
            litCrosshairs.push({ gx, gy, aquaInf, coralInf });
          } else {
            ctx.moveTo(gx - baseArm, gy);
            ctx.lineTo(gx + baseArm, gy);
            ctx.moveTo(gx, gy - baseArm);
            ctx.lineTo(gx, gy + baseArm);
          }
        }
      }
      ctx.strokeStyle = 'rgba(6, 35, 47, 0.11)';
      ctx.lineWidth = 1;
      ctx.lineCap = 'butt';
      ctx.stroke();

      for (let li = 0; li < litCrosshairs.length; li++) {
        const ch = litCrosshairs[li];
        const intensity = Math.max(ch.aquaInf, ch.coralInf);
        const arm = baseArm + intensity * 3.0; // scales 3.5px -> 6.5px
        const isCoral = ch.coralInf >= ch.aquaInf && ch.coralInf > 0.08;
        const color = isCoral
          ? `rgba(232, 98, 57, ${(0.22 + ch.coralInf * 0.56).toFixed(3)})`
          : `rgba(10, 162, 171, ${(0.18 + ch.aquaInf * 0.54).toFixed(3)})`;

        ctx.beginPath();
        ctx.moveTo(ch.gx - arm, ch.gy);
        ctx.lineTo(ch.gx + arm, ch.gy);
        ctx.moveTo(ch.gx, ch.gy - arm);
        ctx.lineTo(ch.gx, ch.gy + arm);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1 + intensity * 0.45;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ch.gx, ch.gy, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      if (isStatic) return;

      // ----- Layer C: Cursor Sheen, Water Ripples & Rescue Sonar Pings -----
      if (canHover && pointer.active) {
        const sheen = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          240
        );
        sheen.addColorStop(0, 'rgba(18, 194, 200, 0.15)');
        sheen.addColorStop(0.55, 'rgba(188, 230, 250, 0.07)');
        sheen.addColorStop(1, 'rgba(188, 230, 250, 0)');
        ctx.fillStyle = sheen;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 240, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dual-crest concentric water ripples
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        const p = clamp(rp.age / rp.duration, 0, 1);
        const fade = Math.pow(1 - p, 1.45) * rp.strength;
        if (fade <= 0.01) continue;

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(18, 194, 200, ${(0.56 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const innerR = rp.r * 0.72;
        if (innerR > 4) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, innerR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(10, 162, 171, ${(0.38 * fade).toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.stroke();
        }
      }

      // Click Rescue Sonar Pings
      for (let i = 0; i < sonarPings.length; i++) {
        const sp = sonarPings[i];
        const p = clamp(sp.age / sp.duration, 0, 1);
        const fade = Math.pow(1 - p, 1.35);
        if (fade <= 0.01) continue;

        // Translucent aqua fill flash
        const flashAlpha = 0.16 * Math.pow(1 - p, 2.2);
        if (flashAlpha > 0.005) {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(18, 194, 200, ${flashAlpha.toFixed(3)})`;
          ctx.fill();
        }

        // Primary aqua ring
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(10, 162, 171, ${(0.88 * fade).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Lagging coral echo ring
        const echoR = Math.max(0, sp.r - 22);
        if (echoR > 5) {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, echoR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(232, 98, 57, ${(0.82 * fade).toFixed(3)})`;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        // 4 cardinal 0/90/180/270 deg crosshair ticks around circumference
        const tickHalf = 7;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y - sp.r - tickHalf);
        ctx.lineTo(sp.x, sp.y - sp.r + tickHalf);
        ctx.moveTo(sp.x + sp.r - tickHalf, sp.y);
        ctx.lineTo(sp.x + sp.r + tickHalf, sp.y);
        ctx.moveTo(sp.x, sp.y + sp.r - tickHalf);
        ctx.lineTo(sp.x, sp.y + sp.r + tickHalf);
        ctx.moveTo(sp.x - sp.r - tickHalf, sp.y);
        ctx.lineTo(sp.x - sp.r + tickHalf, sp.y);
        ctx.strokeStyle = `rgba(232, 98, 57, ${(0.86 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // ----- Layer D: Autonomous 24/7 Optical Surface Scan Beam -----
      const beamTop = scanLeadY - scanH;
      const beamGrad = ctx.createLinearGradient(0, beamTop, 0, scanLeadY);
      beamGrad.addColorStop(0, 'rgba(188, 230, 250, 0)');
      beamGrad.addColorStop(0.7, 'rgba(188, 230, 250, 0.28)');
      beamGrad.addColorStop(1, 'rgba(18, 194, 200, 0.16)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, beamTop, width, scanH);

      if (scanLeadY >= 0 && scanLeadY <= height) {
        ctx.beginPath();
        ctx.moveTo(0, scanLeadY);
        ctx.lineTo(width, scanLeadY);
        ctx.strokeStyle = 'rgba(18, 194, 200, 0.48)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    const tick = (now) => {
      if (!running) return;
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      elapsed += dt;
      bgScrollVel *= Math.exp(-dt * 5.2);
      if (Math.abs(bgScrollVel) < 0.002) bgScrollVel = 0;

      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 11);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 11);
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.age += dt;
        const p = rp.age / rp.duration;
        if (p >= 1) {
          ripples.splice(i, 1);
        } else {
          const eased = 1 - Math.pow(1 - p, 2.1);
          rp.r = 6 + (rp.maxR - 6) * eased;
        }
      }

      for (let i = sonarPings.length - 1; i >= 0; i--) {
        const sp = sonarPings[i];
        sp.age += dt;
        const p = sp.age / sp.duration;
        if (p >= 1) {
          sonarPings.splice(i, 1);
        } else {
          const eased = 1 - Math.pow(1 - p, 2.25);
          sp.r = 8 + (sp.maxR - 8) * eased;
        }
      }

      renderAquaFrame(elapsed, false);
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      running = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (ambientTimer) {
        window.clearInterval(ambientTimer);
        ambientTimer = 0;
      }
    };

    const startLoop = () => {
      if (reducedMotion || running || document.hidden || bgOp <= 0.01) return;
      running = true;
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
      if (!ambientTimer) {
        ambientTimer = window.setInterval(spawnAmbientDroplet, 2600);
      }
    };

    const syncVisibilityAndScroll = () => {
      const sy = window.scrollY || 0;
      const dy = sy - lastScrollY;
      lastScrollY = sy;
      if (Math.abs(dy) > 0) {
        bgScrollVel = clamp(bgScrollVel + dy * 0.028, -2.2, 2.2);
      }

      const op = computeOutroOpacity();
      applyBgOpacity(op);

      if (!reducedMotion) {
        if (op <= 0.01 || document.hidden) {
          stopLoop();
        } else {
          startLoop();
        }
      }
    };

    resizeAquaBg();
    applyBgOpacity(computeOutroOpacity());

    window.addEventListener('resize', resizeAquaBg, { passive: true });
    window.addEventListener('scroll', syncVisibilityAndScroll, { passive: true });

    if (!reducedMotion) {
      // Seed one gentle margin ripple immediately so initial frame reads as alive
      spawnRipple(width * 0.11, height * 0.32, 138, 2.2, 0.85);
      ripples[0].age = 0.35;
      ripples[0].r = 44;

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopLoop();
        } else {
          syncVisibilityAndScroll();
        }
      });

      if (canHover) {
        window.addEventListener(
          'pointermove',
          (e) => {
            if (e.pointerType === 'touch') return;
            if (!pointer.active) {
              pointer.x = e.clientX;
              pointer.y = e.clientY;
              pointer.active = true;
            }
            pointer.tx = e.clientX;
            pointer.ty = e.clientY;

            const now = performance.now();
            const moved = Math.hypot(
              e.clientX - pointer.lastRippleX,
              e.clientY - pointer.lastRippleY
            );
            if (moved > 38 && now - pointer.lastRippleAt >= 105) {
              pointer.lastRippleX = e.clientX;
              pointer.lastRippleY = e.clientY;
              pointer.lastRippleAt = now;
              spawnRipple(e.clientX, e.clientY, 145, 1.65, 1);
            }
          },
          { passive: true }
        );

        document.documentElement.addEventListener(
          'pointerleave',
          () => {
            pointer.active = false;
          },
          { passive: true }
        );
      }

      document.addEventListener(
        'click',
        (e) => {
          if (document.hidden || bgOp <= 0.05) return;
          spawnSonarPing(e.clientX, e.clientY);
        },
        { passive: true }
      );

      startLoop();
    }
  }

  /* ---------- 20. Consistency & Engagement Upgrades (loopsii-11) ---------- */

  // 20a. C3: Reliable poster fallback overlay for product clip videos
  $$('.stack-media__frame video[poster]').forEach((v) => {
    const posterSrc = v.getAttribute('poster');
    const host = v.closest('.stack-media__frame');
    if (!posterSrc || !host || $('.clip-poster-fallback', host)) return;
    v.preload = 'metadata';
    const fallbackImg = document.createElement('img');
    fallbackImg.className = 'clip-poster-fallback';
    fallbackImg.src = posterSrc;
    fallbackImg.alt = '';
    fallbackImg.setAttribute('aria-hidden', 'true');
    host.appendChild(fallbackImg);
    const markLive = () => {
      if (v.videoWidth > 0 && v.currentTime > 0.08) {
        host.classList.add('is-frame-live');
      }
    };
    v.addEventListener('timeupdate', markLive);
    v.addEventListener('playing', () => setTimeout(markLive, 120));
  });

  // 20b. E2: Hero CAD Hotspot Pins & Quick-Jump Mosaic Tiles
  const CAD_HOTSPOTS_I18N = {
    en: [
      { num: '01', title: 'Four-Roller Friction Launcher', spec: '10–30 m twin brushless friction head', href: '#tech-card-1' },
      { num: '02', title: 'Self-Inflating Lifebuoy Capsule', spec: 'Breech-loaded auto-inflating flotation payload', href: '#how-it-works' },
      { num: '03', title: '2-DOF Pitch & Yaw Gear Turret', spec: 'STM32 + IMU + PID tracking assembly', href: '#tech-card-4' },
      { num: '04', title: '9 kg Detachable Yaw Ring Base', spec: 'Two-person portable setup in < 60 s', href: '#partners' },
    ],
    zh: [
      { num: '01', title: '四滚轮摩擦发射机构', spec: '10–30 m 双无刷高速摩擦发射头', href: '#tech-card-1' },
      { num: '02', title: '自动充气救生圈胶囊', spec: '后膛装载式自动充气漂浮载荷', href: '#how-it-works' },
      { num: '03', title: '双自由度俯仰偏航云台', spec: 'STM32 + IMU + PID 闭环追踪机构', href: '#tech-card-4' },
      { num: '04', title: '9 kg 可拆卸偏航环底座', spec: '双人便携搬运，60 s 内完成部署', href: '#partners' },
    ],
  };
  let curLangMain = (window.__AQ_LANG === 'zh' || document.documentElement.lang === 'zh-CN') ? 'zh' : 'en';
  let activeCadIdx = 0;
  const cadPins = $$('[data-cad-pin]');
  const cadNum = $('[data-cad-num]');
  const cadTitle = $('[data-cad-title]');
  const cadSpec = $('[data-cad-spec]');
  const cadLink = $('[data-cad-link]');

  const activateCadPin = (idx, focusPin = false) => {
    const list = CAD_HOTSPOTS_I18N[curLangMain];
    const safeIdx = (idx + list.length) % list.length;
    activeCadIdx = safeIdx;
    const item = list[safeIdx];
    cadPins.forEach((pin, i) => {
      const on = i === safeIdx;
      pin.classList.toggle('is-active', on);
      pin.setAttribute('aria-pressed', String(on));
      if (on && focusPin) pin.focus();
    });
    if (cadNum) cadNum.textContent = item.num;
    if (cadTitle) cadTitle.textContent = item.title;
    if (cadSpec) cadSpec.textContent = item.spec;
    if (cadLink) {
      cadLink.setAttribute('href', item.href);
      cadLink.textContent = curLangMain === 'zh' ? '查看子系统 →' : 'Inspect subsystem →';
    }
  };

  if (cadPins.length) {
    activateCadPin(0);
    cadPins.forEach((pin, idx) => {
      pin.addEventListener('click', () => activateCadPin(idx));
      pin.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          activateCadPin(idx + 1, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          activateCadPin(idx - 1, true);
        }
      });
    });
  }

  $$('[data-tile-jump]').forEach((tile) => {
    const jump = () => {
      const dest = tile.dataset.tileJump;
      if (!dest || dest[0] !== '#') return;
      const el = document.getElementById(dest.slice(1));
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 112;
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    };
    tile.addEventListener('click', jump);
    tile.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        jump();
      }
    });
  });

  // 20c. E4: Deployment Scenario Tabs & Pilot Readiness Panel
  const PILOT_PROFILES_I18N = {
    en: {
      schools: {
        badge: '01 · SCHOOLS',
        title: 'Campus lake & pool edge readiness',
        s1v: '10–30 m shoreline arc',
        s1d: 'Four-roller twin brushless friction head sized for campus lakes and swimming zones.',
        s2v: '9 kg · < 60 s placement',
        s2d: 'Detachable two-person carry unit deployable along bank walkways or pool decks.',
        s3v: '2 ms offline RTX 3060',
        s3d: 'Local YOLOv8n inference (98.7% dataset accuracy, 1.12% packet loss) with no cloud dependency.',
        ctaLabel: 'Inquire for Schools pilot ↗',
        subject: 'AquaSentry Pilot Inquiry — Schools',
      },
      parks: {
        badge: '02 · PARKS',
        title: 'Public waterfront peak-season readiness',
        s1v: '10–30 m delivery span',
        s1d: 'Self-inflating lifebuoy launch covers open promenade water beyond immediate reach.',
        s2v: '9 kg rapid repositioning',
        s2d: 'Two-person carry allows moving between seasonal crowd zones in under a minute.',
        s3v: '24/7 local edge monitoring',
        s3d: 'Offline GPU runs 2 ms/frame YOLOv8n recognition without relying on cellular backhaul.',
        ctaLabel: 'Inquire for Parks pilot ↗',
        subject: 'AquaSentry Pilot Inquiry — Parks',
      },
      reservoirs: {
        badge: '03 · RESERVOIRS',
        title: 'Remote & unattended shoreline readiness',
        s1v: '10–30 m precision arc',
        s1d: '2-DOF pitch/yaw gimbal and IMU + PID control target open reservoir water from the bank.',
        s2v: '9 kg detachable hardware',
        s2d: 'Portable frame packs cleanly for field vehicles inspecting remote embankments.',
        s3v: 'Offline · 1.12% packet loss',
        s3d: 'Self-contained STM32 + RTX 3060 pipeline operates locally with multi-protocol bus stability.',
        ctaLabel: 'Inquire for Reservoirs pilot ↗',
        subject: 'AquaSentry Pilot Inquiry — Reservoirs',
      },
    },
    zh: {
      schools: {
        badge: '01 · 学校校园',
        title: '校园人工湖与泳池岸边试点配置',
        s1v: '10–30 m 岸边投送弧线',
        s1d: '四滚轮双无刷高速摩擦发射头，覆盖校园湖泊与游泳教学水域。',
        s2v: '9 kg · 60 s 内快速架设',
        s2d: '可拆卸模块化机身，双人即可沿湖岸步道或泳池边迅速展开。',
        s3v: '2 ms 离线 RTX 3060 推理',
        s3d: '本地运行 YOLOv8n（数据集准确率 98.7%，丢包率 1.12%），不依赖云端网络。',
        ctaLabel: '咨询校园试点合作 ↗',
        subject: 'AquaSentry 试点咨询 — 学校校园',
      },
      parks: {
        badge: '02 · 公园景区',
        title: '公共滨水区高峰期试点配置',
        s1v: '10–30 m 救生圈抛射跨度',
        s1d: '自动充气救生圈覆盖亲水栈道以外的开阔水面盲区。',
        s2v: '9 kg 机动快速转场',
        s2d: '双人便携搬运，可在节假日客流高峰区域之间一分钟内切换点位。',
        s3v: '24/7 本地边缘持续监测',
        s3d: '离线 GPU 以 2 ms/帧执行 YOLOv8n 识别，不受蜂窝网络信号波动影响。',
        ctaLabel: '咨询公园试点合作 ↗',
        subject: 'AquaSentry 试点咨询 — 公园景区',
      },
      reservoirs: {
        badge: '03 · 水库大坝',
        title: '偏远无人值守水域试点配置',
        s1v: '10–30 m 精准投送弧线',
        s1d: '双自由度俯仰偏航云台配合 IMU 与 PID 控制，从岸边对开阔库区定向投送。',
        s2v: '9 kg 可拆卸便携机身',
        s2d: '模块化结构便于装车随巡检车辆前往偏远堤坝与防汛现场。',
        s3v: '离线运行 · 1.12% 丢包率',
        s3d: 'STM32 + RTX 3060 本地闭环系统，多协议总线稳定协同通信。',
        ctaLabel: '咨询水库试点合作 ↗',
        subject: 'AquaSentry 试点咨询 — 水库大坝',
      },
    },
  };
  let activePilotKey = 'schools';
  const pilotTabs = $$('[data-pilot-tab]');
  const pilotBadge = $('[data-pilot-badge]');
  const pilotTitle = $('[data-pilot-title]');
  const pilotS1V = $('[data-pilot-s1-v]');
  const pilotS1D = $('[data-pilot-s1-d]');
  const pilotS2V = $('[data-pilot-s2-v]');
  const pilotS2D = $('[data-pilot-s2-d]');
  const pilotS3V = $('[data-pilot-s3-v]');
  const pilotS3D = $('[data-pilot-s3-d]');
  const pilotCta = $('[data-pilot-cta]');

  const selectPilotTab = (key, focusTab = false) => {
    const profile = PILOT_PROFILES_I18N[curLangMain][key];
    if (!profile) return;
    activePilotKey = key;
    pilotTabs.forEach((tab) => {
      const on = tab.dataset.pilotTab === key;
      tab.classList.toggle('is-selected', on);
      tab.setAttribute('aria-selected', String(on));
      if (on && focusTab) tab.focus();
    });
    if (pilotBadge) pilotBadge.textContent = profile.badge;
    if (pilotTitle) pilotTitle.textContent = profile.title;
    if (pilotS1V) pilotS1V.textContent = profile.s1v;
    if (pilotS1D) pilotS1D.textContent = profile.s1d;
    if (pilotS2V) pilotS2V.textContent = profile.s2v;
    if (pilotS2D) pilotS2D.textContent = profile.s2d;
    if (pilotS3V) pilotS3V.textContent = profile.s3v;
    if (pilotS3D) pilotS3D.textContent = profile.s3d;
    if (pilotCta) {
      pilotCta.textContent = profile.ctaLabel;
      pilotCta.href = `mailto:lilcash_2023@outlook.com?subject=${encodeURIComponent(profile.subject)}`;
    }
  };

  if (pilotTabs.length) {
    selectPilotTab('schools');
    pilotTabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectPilotTab(tab.dataset.pilotTab));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectPilotTab(tab.dataset.pilotTab);
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = pilotTabs[(idx + 1) % pilotTabs.length];
          selectPilotTab(next.dataset.pilotTab, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = pilotTabs[(idx - 1 + pilotTabs.length) % pilotTabs.length];
          selectPilotTab(prev.dataset.pilotTab, true);
        }
      });
    });
  }

  // 20d. E4: 1-Click Copy buttons for phone & email in #contact
  const copyStatus = $('[data-copy-status]');
  const copyTextFallback = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  };
  const copyBtns = $$('[data-copy-value]');
  copyBtns.forEach((btn) => {
    let resetTimer = 0;
    btn.addEventListener('click', async () => {
      const val = btn.dataset.copyValue || '';
      let ok = false;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(val);
          ok = true;
        } catch (_) {
          ok = copyTextFallback(val);
        }
      } else {
        ok = copyTextFallback(val);
      }
      if (!ok) {
        if (copyStatus) copyStatus.textContent = (curLangMain === 'zh' ? '无法复制 — 内容：' : 'Copy unavailable — value: ') + val;
        return;
      }
      if (resetTimer) clearTimeout(resetTimer);
      btn.textContent = curLangMain === 'zh' ? '已复制 ✓' : 'Copied ✓';
      btn.classList.add('is-copied');
      if (copyStatus) copyStatus.textContent = curLangMain === 'zh' ? `已复制 ${val}` : `Copied ${val} to clipboard`;
      resetTimer = window.setTimeout(() => {
        btn.textContent = curLangMain === 'zh' ? '复制' : 'Copy';
        btn.classList.remove('is-copied');
      }, 2200);
    });
  });

  // 20e. Sync dynamic animations & localized widgets on EN / 中文 toggle
  window.addEventListener('langchange', (e) => {
    curLangMain = (e.detail && e.detail.lang === 'zh') ? 'zh' : 'en';
    if (canHover && !reducedMotion) {
      navLinks.forEach((link) => wrapNavChars(link));
    }
    $$('[data-wipe-cta] .split-cta__text').forEach((lbl) => wrapBtnChars(lbl));
    rebuildCycleWords();
    activateCadPin(activeCadIdx);
    selectPilotTab(activePilotKey);
    copyBtns.forEach((btn) => {
      btn.textContent = btn.classList.contains('is-copied')
        ? (curLangMain === 'zh' ? '已复制 ✓' : 'Copied ✓')
        : (curLangMain === 'zh' ? '复制' : 'Copy');
    });
    requestAnimationFrame(() => {
      syncNavSlider();
      syncActiveNav(window.innerHeight || 800, window.scrollY || 0);
    });
  });
})();
