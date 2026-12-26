/* =====================================================================
   AquaSentry — Deterministic 5-Stage Waterfront Rescue Sequence
   Timeline: 0.0s – 12.0s · Educational illustration (NOT remote control)
   Pure renderAt(t): seeking backward or Replay resets 100% of state.
   ===================================================================== */
(function () {
  'use strict';

  var card = document.getElementById('seq-demo');
  if (!card) return;

  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    card.classList.add('is-reduced');
  }

  var TOTAL = 12.0;
  var HOLD_END = 1.6;

  var STAGES = [
    {
      id: 'detect',
      label: 'Detect',
      start: 0.0,
      end: 2.4,
      snap: 1.6,
      status: 'STAGE 01 / 05 · DETECT',
      title: 'Optical observation of the water surface',
      desc: 'Shore-mounted vision continuously scans the designated swimming zone. A restrained detection overlay marks a candidate distress posture against surface ripples and glare.',
      calloutLabel: 'Subsystem · Sensing (Simulated)',
      calloutVal: 'Candidate distress silhouette localized inside shoreline field of view. Illustrative example — not live camera telemetry.'
    },
    {
      id: 'track',
      label: 'Track',
      start: 2.4,
      end: 4.8,
      snap: 3.8,
      status: 'STAGE 02 / 05 · TRACK',
      title: 'Continuous surface tracking across wave motion',
      desc: 'As the person bobs and drifts slightly with surface currents, the tracking filter maintains a steady lock and short drift vector instead of jumping noisily between frames.',
      calloutLabel: 'Subsystem · YOLOv8n + Tracking',
      calloutVal: 'Offline local inference (reported 2 ms/frame GPU inference latency; excludes full confirmation, aim, and flight time).'
    },
    {
      id: 'calculate',
      label: 'Calculate',
      start: 4.8,
      end: 7.2,
      snap: 6.2,
      status: 'STAGE 03 / 05 · CALCULATE',
      title: 'Conceptual delivery-path estimation',
      desc: 'Using shoreline range and relative bearing, the controller estimates a launch elevation angle and flight arc to place the flotation capsule safely near the swimmer.',
      calloutLabel: 'Illustrative Physics Example (Simulated)',
      calloutVal: 'Range d ≈ 9.0 m · release v₀ ≈ 10.0 m/s · elevation θ ≈ 31.0° · flight Δt ≈ 1.05 s (flat-water textbook curve, no wind).'
    },
    {
      id: 'aim',
      label: 'Aim',
      start: 7.2,
      end: 9.4,
      snap: 8.8,
      status: 'STAGE 04 / 05 · AIM',
      title: 'Two-axis gimbal alignment & roller spin-up',
      desc: 'The machined azimuth base plate indexes toward the swimmer while the geared pitch elevation arm lifts the 4-roller brushless launcher head to the calculated angle.',
      calloutLabel: 'Subsystem · STM32 + IMU + PID',
      calloutVal: 'Closed-loop elevation aligns the aluminum-alloy launcher arm; dual brushless motors bring the four friction rollers up to speed.'
    },
    {
      id: 'launch',
      label: 'Launch',
      start: 9.4,
      end: 12.0,
      snap: 11.4,
      status: 'STAGE 05 / 05 · LAUNCH',
      title: 'Capsule delivery & illustrative flotation assistance',
      desc: 'The self-inflating lifebuoy capsule travels along the arc, contacts the water beside the swimmer, and inflates to provide buoyancy while trained responders mobilize.',
      calloutLabel: 'Outcome · Illustrative Aid Only',
      calloutVal: 'Flotation assistance supports—and never replaces—lifeguards or emergency medical responders. Not a guaranteed rescue outcome.'
    }
  ];

  /* DOM refs */
  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $('seq-status');
  var titleEl = $('seq-stage-title');
  var descEl = $('seq-desc');
  var calloutLbl = $('seq-callout-label');
  var calloutVal = $('seq-callout-value');
  var playBtn = $('seq-play');
  var replayBtn = $('seq-replay');
  var scrubber = $('seq-scrubber');
  var timeEl = $('seq-time');
  var stepBtns = [].slice.call(card.querySelectorAll('[data-seq-step]'));

  /* SVG refs */
  var waveA = $('seq-wave-a');
  var waveB = $('seq-wave-b');
  var fovCone = $('seq-fov-cone');
  var detectBox = $('seq-detect-box');
  var detectLabel = $('seq-detect-label');
  var trackRing = $('seq-track-ring');
  var trackVector = $('seq-track-vector');
  var arcPath = $('seq-arc-path');
  var arcGhost = $('seq-arc-ghost');
  var calcCard = $('seq-calc-card');
  var aimArc = $('seq-aim-arc');
  var aimReadout = $('seq-aim-readout');
  var yawIndicator = $('seq-yaw-indicator');
  var launcherHead = $('seq-launcher-head');
  var rollerGroups = [].slice.call(card.querySelectorAll('[data-seq-roller]'));
  var gearPitch = $('seq-gear-pitch');
  var breechCapsule = $('seq-breech-capsule');
  var swimmer = $('seq-swimmer');
  var swimmerRipple = $('seq-swimmer-ripple');
  var flightCapsule = $('seq-flight-capsule');
  var splashGroup = $('seq-splash-group');
  var splash1 = $('seq-splash-1');
  var splash2 = $('seq-splash-2');
  var inflatedBuoy = $('seq-inflated-buoy');
  var outcomeBanner = $('seq-outcome-banner');
  var muzzleGlow = $('seq-muzzle-glow');

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); }
  function easeInOut(x) {
    x = clamp(x, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }
  function fmtTime(sec) {
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : r);
  }

  /* Ballistic curve coordinates in SVG space (960x440)
     Pivot of launcher arm: (224, 244)
     Muzzle at -31deg pitch: around (265, 212) -> hits water beside swimmer near (692, 274) */
  var P0 = { x: 266, y: 210 };
  var P1 = { x: 478, y: 42 };
  var P2 = { x: 690, y: 274 };

  function quadPoint(u) {
    var inv = 1 - u;
    return {
      x: inv * inv * P0.x + 2 * inv * u * P1.x + u * u * P2.x,
      y: inv * inv * P0.y + 2 * inv * u * P1.y + u * u * P2.y
    };
  }

  function quadAngleDeg(u) {
    var dx = 2 * (1 - u) * (P1.x - P0.x) + 2 * u * (P2.x - P1.x);
    var dy = 2 * (1 - u) * (P1.y - P0.y) + 2 * u * (P2.y - P1.y);
    return Math.atan2(dy, dx) * (180 / Math.PI);
  }

  var arcLen = 0;
  if (arcPath && typeof arcPath.getTotalLength === 'function') {
    arcLen = arcPath.getTotalLength();
    arcPath.style.strokeDasharray = String(arcLen);
  }

  var t = 0;
  var playing = false;
  var userPaused = false;
  var inView = false;
  var holdTimer = 0;
  var rafId = 0;
  var lastTs = 0;
  var currentStageIdx = -1;

  function stageIndexAt(time) {
    for (var i = STAGES.length - 1; i >= 0; i--) {
      if (time >= STAGES[i].start) return i;
    }
    return 0;
  }

  function setStageCopy(idx) {
    if (idx === currentStageIdx) return;
    currentStageIdx = idx;
    var s = STAGES[idx];
    card.dataset.stage = s.id;
    if (statusEl) statusEl.textContent = s.status;
    if (titleEl) titleEl.innerHTML = '<span>0' + (idx + 1) + ' / 05</span>' + s.title;
    if (descEl) descEl.textContent = s.desc;
    if (calloutLbl) calloutLbl.textContent = s.calloutLabel;
    if (calloutVal) calloutVal.textContent = s.calloutVal;
    stepBtns.forEach(function (b, i) {
      if (i === idx) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
  }

  function renderAt(time) {
    t = clamp(time, 0, TOTAL);
    var idx = stageIndexAt(t);
    setStageCopy(idx);

    if (scrubber) {
      scrubber.value = t.toFixed(2);
      scrubber.setAttribute('aria-valuetext', STAGES[idx].label + ', ' + fmtTime(t) + ' of ' + fmtTime(TOTAL));
    }
    if (timeEl) timeEl.textContent = fmtTime(t) + ' / ' + fmtTime(TOTAL);

    /* Subtle ambient water wave drift tied deterministically to t */
    if (waveA) waveA.setAttribute('transform', 'translate(' + (Math.sin(t * 1.1) * 14).toFixed(2) + ', 0)');
    if (waveB) waveB.setAttribute('transform', 'translate(' + (Math.cos(t * 0.85) * -18).toFixed(2) + ', 0)');

    /* Swimmer gentle drift + bobbing */
    var swX = 720 + Math.sin(t * 0.72) * 8 - easeInOut((t - 2.4) / 2.4) * 14;
    var swY = 266 + Math.sin(t * 2.1) * 3.5;
    if (swimmer) swimmer.setAttribute('transform', 'translate(' + swX.toFixed(2) + ',' + swY.toFixed(2) + ')');
    if (swimmerRipple) {
      var ripP = (t * 0.9) % 1;
      swimmerRipple.setAttribute('cx', swX.toFixed(1));
      swimmerRipple.setAttribute('rx', (26 + ripP * 30).toFixed(1));
      swimmerRipple.setAttribute('ry', (5 + ripP * 4).toFixed(1));
      swimmerRipple.setAttribute('opacity', (0.65 * (1 - ripP)).toFixed(3));
    }

    /* Stage 01: Detect (0.0 – 2.4s) */
    var detectIn = easeOutCubic(t / 0.75);
    var detectLock = easeOutCubic((t - 0.85) / 0.65);
    var fovFade = t < 2.6 ? detectIn * 0.95 : (t < 7.2 ? 0.25 : 0.08);
    if (fovCone) fovCone.setAttribute('opacity', fovFade.toFixed(3));
    if (detectBox) {
      var showBox = t < 4.9 ? detectLock : (1 - easeOutCubic((t - 4.9) / 0.5)) * 0.5;
      var boxScale = 1.24 - 0.24 * detectLock;
      detectBox.setAttribute('transform', 'translate(' + swX.toFixed(1) + ',' + (swY - 8).toFixed(1) + ') scale(' + boxScale.toFixed(3) + ')');
      detectBox.setAttribute('opacity', showBox.toFixed(3));
    }
    if (detectLabel) {
      detectLabel.setAttribute('opacity', (t >= 1.1 && t < 5.0 ? easeOutCubic((t - 1.1) / 0.4) * (t < 4.6 ? 1 : 1 - (t - 4.6) / 0.4) : 0).toFixed(3));
    }

    /* Stage 02: Track (2.4 – 4.8s) */
    var trackOp = 0;
    if (t >= 2.25 && t < 9.8) {
      trackOp = easeOutCubic((t - 2.25) / 0.45);
      if (t > 9.3) trackOp *= (1 - easeOutCubic((t - 9.3) / 0.5));
    }
    if (trackRing) {
      trackRing.setAttribute('transform', 'translate(' + swX.toFixed(1) + ',' + (swY - 6).toFixed(1) + ') rotate(' + ((t * 36) % 360).toFixed(1) + ')');
      trackRing.setAttribute('opacity', trackOp.toFixed(3));
    }
    if (trackVector) {
      var vecOp = (t >= 2.6 && t < 5.4) ? easeOutCubic((t - 2.6) / 0.45) * (t < 4.9 ? 1 : 1 - (t - 4.9) / 0.5) : 0;
      trackVector.setAttribute('transform', 'translate(' + swX.toFixed(1) + ',' + (swY - 6).toFixed(1) + ')');
      trackVector.setAttribute('opacity', vecOp.toFixed(3));
    }

    /* Stage 03: Calculate (4.8 – 7.2s) */
    var arcDraw = easeInOut((t - 4.9) / 1.45);
    if (arcPath) {
      arcPath.style.strokeDashoffset = String((arcLen * (1 - arcDraw)).toFixed(2));
      var arcOp = t >= 4.85 ? (t > 10.6 ? clamp(1 - (t - 10.6) / 0.9, 0.18, 1) : 1) : 0;
      arcPath.setAttribute('opacity', arcOp.toFixed(3));
    }
    if (arcGhost) {
      arcGhost.setAttribute('opacity', (t >= 4.9 ? 0.25 : 0).toFixed(3));
    }
    if (calcCard) {
      var calcOp = (t >= 5.0 && t < 9.5) ? easeOutCubic((t - 5.0) / 0.45) : (t >= 9.5 ? Math.max(0.28, 1 - (t - 9.5) / 1.1) : 0);
      calcCard.setAttribute('opacity', calcOp.toFixed(3));
    }

    /* Stage 04: Aim (7.2 – 9.4s) */
    var pitchP = easeInOut((t - 7.3) / 1.5);
    var pitchDeg = -31 * pitchP; /* negative rotates muzzle upward */
    if (launcherHead) {
      launcherHead.setAttribute('transform', 'rotate(' + pitchDeg.toFixed(2) + ' 224 244)');
    }
    if (gearPitch) {
      gearPitch.setAttribute('transform', 'rotate(' + (pitchP * 74).toFixed(1) + ' 224 244)');
    }
    if (yawIndicator) {
      var yawP = easeInOut((t - 7.15) / 0.9);
      yawIndicator.setAttribute('transform', 'translate(' + (-12 + yawP * 12).toFixed(2) + ', 0)');
      yawIndicator.setAttribute('opacity', (0.35 + yawP * 0.65).toFixed(3));
    }
    if (aimArc) {
      aimArc.setAttribute('opacity', (t >= 7.2 && t < 10.6 ? easeOutCubic((t - 7.2) / 0.35) : 0).toFixed(3));
    }
    if (aimReadout) {
      aimReadout.textContent = 'θ = ' + Math.round(pitchP * 31) + '°';
      aimReadout.setAttribute('opacity', (t >= 7.2 && t < 11.4 ? 1 : 0).toFixed(3));
    }

    /* Roller flywheel spin during Aim & Launch */
    var rollerSpin = 0;
    if (t >= 7.6) {
      rollerSpin = Math.pow(clamp(t - 7.6, 0, 4.4), 1.65) * 420;
    }
    rollerGroups.forEach(function (g, idx) {
      var dir = idx % 2 === 0 ? 1 : -1;
      var cx = g.getAttribute('data-cx');
      var cy = g.getAttribute('data-cy');
      g.setAttribute('transform', 'rotate(' + ((rollerSpin * dir) % 360).toFixed(1) + ' ' + cx + ' ' + cy + ')');
    });

    /* Stage 05: Launch (9.4 – 12.0s) */
    var launched = t >= 9.45;
    if (breechCapsule) breechCapsule.setAttribute('opacity', launched ? '0' : '1');
    if (muzzleGlow) {
      var mg = (t >= 9.35 && t < 9.95) ? Math.sin(((t - 9.35) / 0.6) * Math.PI) : 0;
      muzzleGlow.setAttribute('opacity', mg.toFixed(3));
    }

    var flightP = clamp((t - 9.45) / 1.05, 0, 1);
    var inFlight = t >= 9.45 && flightP < 1;
    if (flightCapsule) {
      if (inFlight) {
        var fp = quadPoint(flightP);
        var fa = quadAngleDeg(flightP);
        flightCapsule.setAttribute('transform', 'translate(' + fp.x.toFixed(2) + ',' + fp.y.toFixed(2) + ') rotate(' + fa.toFixed(1) + ')');
        flightCapsule.setAttribute('opacity', '1');
      } else {
        flightCapsule.setAttribute('opacity', '0');
      }
    }

    /* Water splash plume at 10.50s */
    var splashP = clamp((t - 10.50) / 0.85, 0, 1);
    if (splashGroup) {
      if (splashP > 0 && splashP < 1) {
        splashGroup.setAttribute('opacity', '1');
        var r1 = 10 + easeOutCubic(splashP) * 52;
        var r2 = 6 + easeOutCubic(clamp((splashP - 0.14) / 0.86, 0, 1)) * 38;
        if (splash1) {
          splash1.setAttribute('rx', r1.toFixed(1));
          splash1.setAttribute('ry', (r1 * 0.22).toFixed(1));
          splash1.setAttribute('opacity', (1 - splashP).toFixed(3));
        }
        if (splash2) {
          splash2.setAttribute('ry', (Math.sin(splashP * Math.PI) * 34).toFixed(1));
          splash2.setAttribute('rx', r2.toFixed(1));
          splash2.setAttribute('opacity', (Math.sin(splashP * Math.PI) * 0.9).toFixed(3));
        }
      } else {
        splashGroup.setAttribute('opacity', '0');
      }
    }

    /* Self-inflating lifebuoy appears and expands beside swimmer (10.55s – 12.0s) */
    var buoyP = easeOutCubic((t - 10.55) / 0.65);
    if (inflatedBuoy) {
      if (buoyP > 0) {
        var bx = 686 + Math.sin(t * 1.4) * 3;
        var by = 274 + Math.sin(t * 2.1 + 0.6) * 3;
        var bs = 0.25 + 0.75 * buoyP;
        inflatedBuoy.setAttribute('transform', 'translate(' + bx.toFixed(1) + ',' + by.toFixed(1) + ') scale(' + bs.toFixed(3) + ')');
        inflatedBuoy.setAttribute('opacity', buoyP.toFixed(3));
      } else {
        inflatedBuoy.setAttribute('opacity', '0');
      }
    }

    /* Outcome banner */
    if (outcomeBanner) {
      var obOp = easeOutCubic((t - 10.95) / 0.5);
      outcomeBanner.setAttribute('opacity', obOp.toFixed(3));
    }
  }

  function setPlayLabel() {
    if (!playBtn) return;
    if (playing) playBtn.textContent = 'Pause sequence';
    else if (t >= TOTAL - 0.05) playBtn.textContent = 'Play again';
    else if (t > 0.05) playBtn.textContent = 'Resume sequence';
    else playBtn.textContent = 'Play sequence';
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = 0;
    }
    playing = false;
    lastTs = 0;
    setPlayLabel();
  }

  function tick(ts) {
    if (!playing) {
      rafId = 0;
      return;
    }
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    var next = t + dt;
    if (next >= TOTAL) {
      renderAt(TOTAL);
      rafId = 0;
      lastTs = 0;
      if (!userPaused && inView && !document.hidden && !reducedMotion) {
        holdTimer = setTimeout(function () {
          holdTimer = 0;
          if (!userPaused && inView && !document.hidden && !reducedMotion) {
            renderAt(0);
            rafId = requestAnimationFrame(tick);
          }
        }, HOLD_END * 1000);
      } else {
        playing = false;
        setPlayLabel();
      }
      return;
    }
    renderAt(next);
    rafId = requestAnimationFrame(tick);
  }

  function start(fromStart) {
    stopLoop();
    if (fromStart || t >= TOTAL - 0.05) renderAt(0);
    playing = true;
    lastTs = 0;
    setPlayLabel();
    rafId = requestAnimationFrame(tick);
  }

  if (playBtn) {
    playBtn.addEventListener('click', function () {
      if (playing) {
        userPaused = true;
        stopLoop();
      } else {
        userPaused = false;
        start(t >= TOTAL - 0.05);
      }
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      userPaused = false;
      start(true);
    });
  }

  if (scrubber) {
    scrubber.addEventListener('input', function () {
      userPaused = true;
      stopLoop();
      renderAt(parseFloat(scrubber.value) || 0);
    });
  }

  stepBtns.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      if (playing) {
        stopLoop();
        renderAt(STAGES[idx].start);
        playing = true;
        lastTs = 0;
        setPlayLabel();
        rafId = requestAnimationFrame(tick);
      } else {
        renderAt(STAGES[idx].snap);
        setPlayLabel();
      }
    });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (playing || holdTimer) stopLoop();
    } else if (!reducedMotion && inView && !userPaused && !playing) {
      start(false);
    }
  });

  /* Initial render: static clear frame if reduced motion, Detect start otherwise */
  renderAt(reducedMotion ? 11.4 : 1.45);
  setPlayLabel();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) {
          if (!reducedMotion && !userPaused && !playing && !document.hidden) {
            if (t >= 1.4 && t < 1.5) renderAt(0);
            start(false);
          }
        } else if (playing || holdTimer) {
          stopLoop();
        }
      },
      { threshold: 0.25 }
    ).observe(card);
  }
})();
