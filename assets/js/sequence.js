(() => {
  'use strict';
  const root = document.querySelector('[data-sequence]');
  if (!root) return;
  const get = (name) => root.querySelector(`[data-${name}]`);
  const steps = Array.from(root.querySelectorAll('[data-sequence-step]'));
  const controls = get('sequence-controls');
  const stepControls = get('sequence-steps');
  const play = get('sequence-play');
  const replay = get('sequence-replay');
  const progress = get('sequence-progress');
  const timeLabel = get('sequence-time');
  const stageNumber = get('sequence-number');
  const stageTitle = get('sequence-title');
  const stageDescription = get('sequence-description');
  const stageSpec = get('sequence-spec');
  const person = get('person');
  const target = get('target');
  const armLeft = get('arm-left');
  const armRight = get('arm-right');
  const legLeft = get('leg-left');
  const legRight = get('leg-right');
  const scan = get('scan');
  const scanAxis = get('scan-axis');
  const aim = get('aim');
  const trajectory = get('trajectory');
  const capsule = get('capsule');
  const buoy = get('buoy');
  const splash = get('splash');
  const splashOuter = get('splash-outer');
  const targetPulse = get('target-pulse');
  const meterFill = get('sequence-meter-fill');
  const stageBody = root.querySelector('.sequence-stage__body');
  const calculation = get('sequence-calculation');
  const distanceMeasure = get('distance-measure');
  const distanceLine = get('distance-line');
  const distanceArrow = get('distance-arrow');
  const distanceLabel = get('distance-label');
  const angleMeasure = get('angle-measure');
  const angleLabel = get('angle-label');
  const angleText = get('angle-text');
  const equation = get('sequence-equation');
  const exampleDistance = 9, exampleSpeed = 10, gravity = 9.81;
  const exampleAngle = (Math.asin(gravity * exampleDistance / (exampleSpeed ** 2)) * 90 / Math.PI).toFixed(1);

  const I18N_SEQ = {
    en: {
      simSuffix: 'simulated',
      play: 'Play animation',
      pause: 'Pause animation',
      playAgain: 'Play again',
      timeUnit: 'seconds',
      of: 'of',
      simTitle: 'Interactive Ballistic Sandbox',
      simDesc: 'Adjust target distance and launch speed to inspect how the elevation angle and parabolic arc respond across the 10–30 m range.',
      simSpec: 'Simulated physics · illustrative, not measured field telemetry',
      simOutRange: 'Out of range (d > v²/g) — increase speed or shorten distance',
      simOutShort: 'Out of range',
      simNote: (maxR, v) => `Simulated physics model · max ${maxR.toFixed(1)} m @ ${v.toFixed(1)} m/s · illustrative, not measured field telemetry`,
      descriptions: [
        [
          'Detect',
          'An ultra-high-speed industrial camera keeps the water surface under continuous surveillance, day and night.',
          'Always on · ultra-high-speed industrial camera'
        ],
        [
          'Track',
          'The exclusive YOLOv8n model separates a drowning person from swimmers, reflections and surface clutter as they move.',
          '98.7% accuracy · exclusive YOLOv8n model'
        ],
        [
          'Calculate',
          'An example distance and launch speed give an estimated elevation angle on the local offline GPU.',
          '2 ms inference · real-time ballistic estimation'
        ],
        [
          'Aim',
          'A PID control loop and a high-precision IMU hold the target centred while the two-axis launcher aligns itself.',
          'Pitch + yaw · PID loop + high-precision IMU'
        ],
        [
          'Launch',
          'Two brushless motors spin a four-roller friction mechanism that throws the self-inflating lifebuoy to the target.',
          '10–30 m range · four-roller twin brushless launcher'
        ]
      ]
    },
    zh: {
      simSuffix: '模拟示意',
      play: '播放动画',
      pause: '暂停动画',
      playAgain: '重新播放',
      timeUnit: '秒',
      of: '共',
      simTitle: '交互式抛射弹道沙盒',
      simDesc: '拖动目标距离与发射初速滑块，实时观察 10–30 m 投送范围内的仰角与抛物线轨迹变化。',
      simSpec: '物理模拟示意 · 仅供原理说明，非实测遥测数据',
      simOutRange: '超出射程 (d > v²/g) — 请提高发射初速或缩短距离',
      simOutShort: '超出射程',
      simNote: (maxR, v) => `物理模拟模型 · 最大射程 ${maxR.toFixed(1)} m @ ${v.toFixed(1)} m/s · 仅供示意，非实测数据`,
      descriptions: [
        [
          '检测',
          '超高速工业相机对水平水面进行全天候连续监测，实时捕捉落水异常目标。',
          '全天候值守 · 超高速工业相机'
        ],
        [
          '追踪',
          '专属 YOLOv8n 模型在移动、反光与杂波干扰中持续锁定溺水目标。',
          '98.7% 识别准确率 · 专属 YOLOv8n 模型'
        ],
        [
          '解算',
          '根据模拟距离与发射初速，在本地离线 GPU 上估算最佳抛射仰角。',
          '2 ms 推理 · 实时弹道解算'
        ],
        [
          '瞄准',
          'PID 控制闭环与高精度 IMU 协同驱动双自由度云台水平对准目标方位。',
          '俯仰 + 偏航 · PID 闭环 + 高精度 IMU'
        ],
        [
          '发射',
          '双无刷电机驱动四滚轮摩擦发射机构，将自动充气救生圈精准投送至目标水面。',
          '10–30 m 射程 · 四滚轮双无刷发射头'
        ]
      ]
    }
  };
  let curLang = (window.__AQ_LANG === 'zh' || document.documentElement.lang === 'zh-CN') ? 'zh' : 'en';
  const tSeq = () => I18N_SEQ[curLang];

  equation.textContent = `θ = ½ sin⁻¹((${gravity} × ${exampleDistance}) / ${exampleSpeed}²) ≈ ${exampleAngle}°`;
  angleText.textContent = `θ ≈ ${exampleAngle}° · ${tSeq().simSuffix}`;
  const duration = 10000;
  const stageStarts = [0, 1600, 3200, 5200, 6800];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed = 0;
  let previousTime = null;
  let playing = false;
  let userPaused = false;
  let inView = false;
  let frame = 0;
  let loopTimer = 0;
  let stage = -1;
  const loopPauseMs = 1400;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const smooth = (n) => { const x = clamp(n, 0, 1); return x * x * (3 - 2 * x); };
  const opacity = (element, value) => element.setAttribute('opacity', String(clamp(value, 0, 1)));
  function setStage(index) {
    if (index === stage) return;
    const isInitial = stage === -1;
    stage = index;
    const descriptions = tSeq().descriptions;
    calculation.hidden = index !== 2 && index !== 3;
    stageNumber.textContent = `${String(index + 1).padStart(2, '0')} / 05`;
    stageTitle.textContent = descriptions[index][0];
    stageDescription.textContent = descriptions[index][1];
    if (stageSpec) stageSpec.textContent = descriptions[index][2];
    if (stageBody && !isInitial && !reducedMotion) {
      stageBody.classList.remove('is-stage-entering');
      void stageBody.offsetWidth;
      stageBody.classList.add('is-stage-entering');
    }
    steps.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }
  function render() {
    const seconds = elapsed / 400;
    const index = seconds < 4 ? 0 : seconds < 8 ? 1 : seconds < 13 ? 2 : seconds < 17 ? 3 : 4;
    const loc = tSeq();
    setStage(index);
    const x = 685 + 30 * smooth((seconds - 4) / 4);
    const y = 252 + 1.5 * Math.sin(seconds * 3);
    const motion = Math.sin(seconds * 4);
    const otherMotion = Math.sin(seconds * 4 + 1.4);
    armLeft.setAttribute('transform', `rotate(${motion * 20} -6 19)`);
    armRight.setAttribute('transform', `rotate(${otherMotion * 20} 6 19)`);
    legLeft.setAttribute('transform', `rotate(${otherMotion * 16} -5 38)`);
    legRight.setAttribute('transform', `rotate(${-motion * 16} 5 38)`);
    person.setAttribute('transform', `translate(${x} ${y})`);
    target.setAttribute('transform', `translate(${x} ${y})`);
    opacity(target, smooth((seconds - 1) / 1.2));
    if (targetPulse) {
      targetPulse.setAttribute('cx', String(x));
      targetPulse.setAttribute('cy', String(y + 16));
      const inDetectTrack = smooth((seconds - 1) / 1.1) * (1 - smooth((seconds - 8.2) / 1.8));
      if (reducedMotion) {
        targetPulse.setAttribute('r', '44');
        opacity(targetPulse, inDetectTrack * 0.35);
      } else {
        const pulseCycle = (seconds * 0.9) % 1;
        targetPulse.setAttribute('r', String(36 + pulseCycle * 46));
        opacity(targetPulse, inDetectTrack * (1 - pulseCycle) * 0.85);
      }
    }
    // Strictly horizontal optical scan cone centered on y = 248 (same level as swimmer)
    scan.setAttribute('d', `M260 248L${x + 56} 214L${x + 56} 282Z`);
    opacity(scan, seconds < 8 ? .8 : .25);
    if (scanAxis) {
      scanAxis.setAttribute('x1', '260');
      scanAxis.setAttribute('y1', '248');
      scanAxis.setAttribute('x2', String(x));
      scanAxis.setAttribute('y2', '248');
      opacity(scanAxis, seconds < 8 ? 0.55 : 0.15);
    }
    const showingDistance = smooth((seconds - 8) / 1) * (1 - smooth((seconds - 17) / 1));
    const showingAngle = smooth((seconds - 10) / 1) * (1 - smooth((seconds - 17) / 1));
    distanceLine.setAttribute('d', `M270 378H${x}M270 369v18M${x} 369v18`);
    distanceArrow.setAttribute('d', `M${x - 11} 372l11 6-11 6`);
    distanceLabel.setAttribute('x', String((270 + x) / 2));
    distanceLabel.textContent = `d = ${exampleDistance} m · ${loc.simSuffix}`;
    angleText.textContent = `θ ≈ ${exampleAngle}° · ${loc.simSuffix}`;
    opacity(distanceMeasure, showingDistance); opacity(distanceLabel, showingDistance);
    opacity(angleMeasure, showingAngle); opacity(angleLabel, showingAngle);
    const alignment = smooth((seconds - 13) / 3);
    // Horizontal same-level aiming sightline extending from robot camera (260, 248) to target
    aim.setAttribute('d', `M260 248L${260 + (x - 260) * alignment} 248`);
    if (!reducedMotion) {
      aim.setAttribute('stroke-dashoffset', String(-seconds * 28));
      trajectory.setAttribute('stroke-dashoffset', String(-seconds * 34));
    }
    opacity(aim, smooth((seconds - 13) / 1.3) * (1 - smooth((seconds - 17) / 1)));
    opacity(trajectory, smooth((seconds - 16.5) / 1) * (1 - smooth((seconds - 21) / 1)));
    const t = smooth((seconds - 17) / 4);
    const startX = 254, startY = 224, endX = 715, endY = 286;
    const arcX = (1 - t) ** 2 * startX + 2 * (1 - t) * t * 484 + t ** 2 * endX;
    const arcY = (1 - t) ** 2 * startY + 2 * (1 - t) * t * 72 + t ** 2 * endY;
    capsule.setAttribute('transform', `translate(${arcX} ${arcY}) rotate(${t * 270})`);
    opacity(capsule, seconds >= 17 && seconds < 21 ? 1 : 0);
    const inflate = smooth((seconds - 21) / 1.7);
    buoy.setAttribute('transform', `translate(715 286) scale(${Math.max(.02, inflate)})`);
    opacity(buoy, seconds >= 21 ? 1 : 0);
    splash.setAttribute('cx', '715'); splash.setAttribute('cy', '286');
    splash.setAttribute('r', String(4 + 42 * smooth((seconds - 21) / 1.4)));
    opacity(splash, seconds >= 21 ? (1 - smooth((seconds - 21) / 1.4)) * .8 : 0);
    if (splashOuter) {
      splashOuter.setAttribute('cx', '715');
      splashOuter.setAttribute('cy', '286');
      const outerP = smooth((seconds - 21.35) / 1.75);
      splashOuter.setAttribute('r', String(6 + 70 * outerP));
      opacity(splashOuter, seconds >= 21.35 ? (1 - outerP) * 0.62 : 0);
    }
    if (meterFill) {
      meterFill.style.transform = `scaleX(${clamp(elapsed / duration, 0, 1).toFixed(4)})`;
    }
    progress.value = String(Math.round(elapsed / 100));
    const whole = Math.floor(elapsed / 1000);
    timeLabel.textContent = `0:${String(whole).padStart(2, '0')} / 0:10`;
    progress.setAttribute('aria-valuetext', `${whole} ${loc.timeUnit} (${loc.of} 10 ${loc.timeUnit}), ${loc.descriptions[index][0]}`);
  }
  function clearLoopTimer() {
    if (loopTimer) { clearTimeout(loopTimer); loopTimer = 0; }
  }
  function setPlaying(value) {
    clearLoopTimer();
    playing = value;
    previousTime = null;
    cancelAnimationFrame(frame);
    const loc = tSeq();
    play.textContent = value ? loc.pause : (elapsed >= duration ? loc.playAgain : loc.play);
    if (value) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    if (!playing) return;
    if (previousTime !== null) elapsed = Math.min(duration, elapsed + now - previousTime);
    previousTime = now;
    render();
    if (elapsed >= duration) {
      if (!userPaused && inView && !document.hidden) {
        previousTime = null;
        loopTimer = setTimeout(() => {
          loopTimer = 0;
          if (!userPaused && inView && !document.hidden) {
            elapsed = 0;
            render();
            frame = requestAnimationFrame(tick);
          }
        }, loopPauseMs);
      } else {
        setPlaying(false);
      }
    } else {
      frame = requestAnimationFrame(tick);
    }
  }
  /* ---------- Interactive Ballistic Trajectory Sandbox (loopsii-11) ---------- */
  const sandboxRoot = get('ballistic-sandbox');
  const sandboxToggle = get('sandbox-toggle');
  const sandboxPanel = get('sandbox-panel');
  const sandboxDist = get('sandbox-dist');
  const sandboxSpeed = get('sandbox-speed');
  const sandboxDistVal = get('sandbox-dist-val');
  const sandboxSpeedVal = get('sandbox-speed-val');
  const sandboxLaunch = get('sandbox-launch');
  const sandboxExit = get('sandbox-exit');
  const sandboxEq = get('sandbox-eq');
  const sandboxNote = get('sandbox-note');

  const anglePaths = angleMeasure ? Array.from(angleMeasure.querySelectorAll('path')) : [];
  const origAngleRaysD = anglePaths[0] ? anglePaths[0].getAttribute('d') : 'M278 224h78M278 224l67-40';
  const origAngleArcD = anglePaths[1] ? anglePaths[1].getAttribute('d') : 'M318 224a40 40 0 0 0-5.7-20.6';
  const origAngleY = angleLabel ? angleLabel.getAttribute('y') : '212';
  const origTrajectoryD = trajectory ? trajectory.getAttribute('d') : 'M254 224Q484 72 715 286';

  let sandboxActive = false;
  let sandboxRaf = 0;
  let sandboxGeom = { sx: 254, sy: 224, cx: 484, cy: 72, ex: 689, ey: 286, ok: true };

  function cancelSandboxAnim() {
    if (sandboxRaf) {
      cancelAnimationFrame(sandboxRaf);
      sandboxRaf = 0;
    }
  }

  function renderSandbox() {
    if (!sandboxActive || !sandboxDist || !sandboxSpeed) return;
    cancelSandboxAnim();
    const loc = tSeq();
    const d = parseFloat(sandboxDist.value);
    const v = parseFloat(sandboxSpeed.value);
    const targetX = Math.min(895, 365 + d * 18);
    const maxRange = (v * v) / gravity;
    const ratio = (gravity * d) / (v * v);

    if (sandboxDistVal) sandboxDistVal.textContent = `${d.toFixed(0)} m`;
    if (sandboxSpeedVal) sandboxSpeedVal.textContent = `${v.toFixed(1)} m/s`;
    if (sandboxNote) sandboxNote.textContent = loc.simNote(maxRange, v);

    // Align swimmer horizontally with camera (y=248) & exact SVG range ticks (0m=365..30m=905)
    person.setAttribute('transform', `translate(${targetX} 252)`);
    target.setAttribute('transform', `translate(${targetX} 252)`);
    opacity(target, 1);
    if (targetPulse) opacity(targetPulse, 0);
    scan.setAttribute('d', `M260 248L${Math.min(945, targetX + 44)} 214L${Math.min(945, targetX + 44)} 282Z`);
    opacity(scan, 0.22);
    if (scanAxis) {
      scanAxis.setAttribute('x1', '260');
      scanAxis.setAttribute('y1', '248');
      scanAxis.setAttribute('x2', String(targetX));
      scanAxis.setAttribute('y2', '248');
      opacity(scanAxis, 0.32);
    }
    opacity(aim, 0);
    opacity(capsule, 0);
    opacity(buoy, 0);
    opacity(splash, 0);
    if (splashOuter) opacity(splashOuter, 0);

    distanceLine.setAttribute('d', `M270 378H${targetX}M270 369v18M${targetX} 369v18`);
    distanceArrow.setAttribute('d', `M${targetX - 11} 372l11 6-11 6`);
    distanceLabel.setAttribute('x', String((270 + targetX) / 2));
    distanceLabel.textContent = `d = ${d.toFixed(0)} m · ${loc.simSuffix}`;
    opacity(distanceMeasure, 1);
    opacity(distanceLabel, 1);

    if (ratio > 1) {
      sandboxGeom.ok = false;
      if (sandboxPanel) sandboxPanel.classList.add('is-out-of-range');
      if (sandboxLaunch) sandboxLaunch.disabled = true;
      if (sandboxEq) sandboxEq.textContent = loc.simOutRange;
      angleText.textContent = loc.simOutShort;
      opacity(angleMeasure, 0.35);
      opacity(angleLabel, 1);
      trajectory.setAttribute('d', `M254 224Q${((254 + targetX) / 2).toFixed(1)} 135 ${targetX} 286`);
      opacity(trajectory, 0.22);
      return;
    }

    if (sandboxPanel) sandboxPanel.classList.remove('is-out-of-range');
    if (sandboxLaunch) sandboxLaunch.disabled = false;
    const thetaRad = 0.5 * Math.asin(ratio);
    const thetaDeg = (thetaRad * 180) / Math.PI;
    const cx = (254 + targetX) / 2;
    const cy = clamp(208 - Math.sin(thetaRad) * (targetX - 254) * 0.52, 24, 175);
    sandboxGeom = { sx: 254, sy: 224, cx, cy, ex: targetX, ey: 286, ok: true };

    if (anglePaths[0] && anglePaths[1]) {
      const rayLen = 78;
      const rx = 278 + rayLen * Math.cos(thetaRad);
      const ry = 224 - rayLen * Math.sin(thetaRad);
      const arcR = 40;
      const ax = 278 + arcR * Math.cos(thetaRad);
      const ay = 224 - arcR * Math.sin(thetaRad);
      anglePaths[0].setAttribute('d', `M278 224h78M278 224L${rx.toFixed(1)} ${ry.toFixed(1)}`);
      anglePaths[1].setAttribute('d', `M318 224A40 40 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`);
      if (angleLabel) angleLabel.setAttribute('y', String(Math.min(220, Math.max(198, (224 + ry) / 2 + 4)).toFixed(1)));
    }
    angleText.textContent = `θ ≈ ${thetaDeg.toFixed(1)}° · ${loc.simSuffix}`;
    opacity(angleMeasure, 1);
    opacity(angleLabel, 1);

    trajectory.setAttribute('d', `M254 224Q${cx.toFixed(1)} ${cy.toFixed(1)} ${targetX} 286`);
    trajectory.setAttribute('stroke-dashoffset', '0');
    opacity(trajectory, 1);
    if (sandboxEq) {
      sandboxEq.textContent = `θ = ½ sin⁻¹((${gravity} × ${d.toFixed(0)}) / ${v.toFixed(1)}²) = ${thetaDeg.toFixed(1)}°`;
    }
  }

  function launchSandboxCapsule() {
    if (!sandboxActive || !sandboxGeom.ok) return;
    cancelSandboxAnim();
    const g = sandboxGeom;
    if (reducedMotion) {
      opacity(capsule, 0);
      buoy.setAttribute('transform', `translate(${g.ex} ${g.ey}) scale(1)`);
      opacity(buoy, 1);
      return;
    }
    const flightMs = 900;
    const splashMs = 550;
    const start = performance.now();
    opacity(buoy, 0);
    opacity(splash, 0);
    if (splashOuter) opacity(splashOuter, 0);
    const stepAnim = (now) => {
      const dt = now - start;
      if (dt < flightMs) {
        const t = dt / flightMs;
        const u = 1 - t;
        const x = u * u * g.sx + 2 * u * t * g.cx + t * t * g.ex;
        const y = u * u * g.sy + 2 * u * t * g.cy + t * t * g.ey;
        capsule.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(t * 270).toFixed(1)})`);
        opacity(capsule, 1);
        sandboxRaf = requestAnimationFrame(stepAnim);
      } else if (dt < flightMs + splashMs) {
        const p = (dt - flightMs) / splashMs;
        const sp = smooth(p);
        opacity(capsule, 0);
        buoy.setAttribute('transform', `translate(${g.ex} ${g.ey}) scale(${Math.max(0.05, sp).toFixed(3)})`);
        opacity(buoy, 1);
        splash.setAttribute('cx', String(g.ex));
        splash.setAttribute('cy', String(g.ey));
        splash.setAttribute('r', String((4 + 42 * sp).toFixed(1)));
        opacity(splash, (1 - sp) * 0.85);
        if (splashOuter) {
          const op = smooth((p - 0.16) / 0.84);
          splashOuter.setAttribute('cx', String(g.ex));
          splashOuter.setAttribute('cy', String(g.ey));
          splashOuter.setAttribute('r', String((6 + 68 * op).toFixed(1)));
          opacity(splashOuter, p > 0.16 ? (1 - op) * 0.62 : 0);
        }
        sandboxRaf = requestAnimationFrame(stepAnim);
      } else {
        opacity(capsule, 0);
        opacity(splash, 0);
        if (splashOuter) opacity(splashOuter, 0);
        buoy.setAttribute('transform', `translate(${g.ex} ${g.ey}) scale(1)`);
        opacity(buoy, 1);
        sandboxRaf = 0;
      }
    };
    sandboxRaf = requestAnimationFrame(stepAnim);
  }

  function exitSandbox(shouldRender = true) {
    if (!sandboxActive && (!sandboxPanel || sandboxPanel.hidden)) return;
    cancelSandboxAnim();
    sandboxActive = false;
    if (sandboxPanel) {
      sandboxPanel.hidden = true;
      sandboxPanel.classList.remove('is-out-of-range');
    }
    if (sandboxToggle) sandboxToggle.setAttribute('aria-expanded', 'false');
    if (anglePaths[0] && origAngleRaysD) anglePaths[0].setAttribute('d', origAngleRaysD);
    if (anglePaths[1] && origAngleArcD) anglePaths[1].setAttribute('d', origAngleArcD);
    if (angleLabel) angleLabel.setAttribute('y', origAngleY);
    if (trajectory && origTrajectoryD) trajectory.setAttribute('d', origTrajectoryD);
    const loc = tSeq();
    distanceLabel.textContent = `d = ${exampleDistance} m · ${loc.simSuffix}`;
    angleText.textContent = `θ ≈ ${exampleAngle}° · ${loc.simSuffix}`;
    stage = -1;
    if (shouldRender) render();
  }

  function enterSandbox() {
    userPaused = true;
    setPlaying(false);
    sandboxActive = true;
    const loc = tSeq();
    if (sandboxPanel) sandboxPanel.hidden = false;
    if (sandboxToggle) sandboxToggle.setAttribute('aria-expanded', 'true');
    if (calculation) calculation.hidden = true;
    stageNumber.textContent = 'SIM / LIVE';
    stageTitle.textContent = loc.simTitle;
    stageDescription.textContent = loc.simDesc;
    if (stageSpec) stageSpec.textContent = loc.simSpec;
    renderSandbox();
  }

  if (sandboxRoot && sandboxToggle && sandboxPanel) {
    sandboxToggle.addEventListener('click', () => {
      if (sandboxActive) exitSandbox(true);
      else enterSandbox();
    });
    if (sandboxDist) sandboxDist.addEventListener('input', renderSandbox);
    if (sandboxSpeed) sandboxSpeed.addEventListener('input', renderSandbox);
    if (sandboxLaunch) sandboxLaunch.addEventListener('click', launchSandboxCapsule);
    if (sandboxExit) sandboxExit.addEventListener('click', () => exitSandbox(true));
  }

  window.addEventListener('langchange', (e) => {
    curLang = (e.detail && e.detail.lang === 'zh') ? 'zh' : 'en';
    const loc = tSeq();
    play.textContent = playing ? loc.pause : (elapsed >= duration ? loc.playAgain : loc.play);
    if (sandboxActive) {
      stageTitle.textContent = loc.simTitle;
      stageDescription.textContent = loc.simDesc;
      if (stageSpec) stageSpec.textContent = loc.simSpec;
      renderSandbox();
    } else {
      stage = -1;
      render();
    }
  });

  play.addEventListener('click', () => {
    if (sandboxActive) exitSandbox(false);
    if (playing) { userPaused = true; setPlaying(false); return; }
    userPaused = false;
    if (elapsed >= duration) { elapsed = 0; render(); }
    setPlaying(true);
  });
  replay.addEventListener('click', () => { if (sandboxActive) exitSandbox(false); userPaused = false; elapsed = 0; render(); setPlaying(true); });
  progress.addEventListener('input', () => { if (sandboxActive) exitSandbox(false); userPaused = true; setPlaying(false); elapsed = Number(progress.value) * 100; render(); });
  steps.forEach((button, index) => button.addEventListener('click', () => { if (sandboxActive) exitSandbox(false); userPaused = true; setPlaying(false); elapsed = stageStarts[index]; render(); }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (playing || loopTimer) setPlaying(false);
    } else if (!reducedMotion && inView && !userPaused && !playing && !sandboxActive) {
      if (elapsed >= duration) { elapsed = 0; render(); }
      setPlaying(true);
    }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) {
        if (!reducedMotion && !userPaused && !playing && !document.hidden && !sandboxActive) {
          if (elapsed >= duration) { elapsed = 0; render(); }
          setPlaying(true);
        }
      } else if (playing || loopTimer) {
        setPlaying(false);
      }
    }, { threshold: 0.25 }).observe(root);
  } else if (!reducedMotion) {
    inView = true;
    setPlaying(true);
  }
  person.setAttribute('transform', 'translate(685 252)');
  controls.hidden = false;
  stepControls.hidden = false;
  render();
})();
