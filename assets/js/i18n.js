/* ============================================================
   AquaSentry — Bilingual EN / 简体中文 Switcher (English Default)
   Snapshot-reversible DOM localization preserving all motion wrappers.
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'aquasentry-lang';
  var stored = '';
  try { stored = window.localStorage.getItem(STORAGE_KEY) || ''; } catch (_) { stored = ''; }
  var initialLang = stored === 'zh' ? 'zh' : 'en';
  window.__AQ_LANG = initialLang;

  var origText = new Map();
  var origHtml = new Map();
  var origAttr = new Map();

  function rememberText(el) {
    if (el && !origText.has(el)) origText.set(el, el.textContent);
  }
  function rememberHtml(el) {
    if (el && !origHtml.has(el)) origHtml.set(el, el.innerHTML);
  }
  function rememberAttr(el, name) {
    if (!el) return;
    var key = name;
    var map = origAttr.get(el);
    if (!map) { map = {}; origAttr.set(el, map); }
    if (!(key in map)) map[key] = el.getAttribute(name);
  }

  function setText(sel, val, isZh) {
    var el = document.querySelector(sel);
    if (!el) return;
    rememberText(el);
    el.textContent = isZh ? val : origText.get(el);
  }
  function setHtml(sel, val, isZh) {
    var el = document.querySelector(sel);
    if (!el) return;
    rememberHtml(el);
    el.innerHTML = isZh ? val : origHtml.get(el);
  }
  function setAllText(sel, list, isZh) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length && i < list.length; i++) {
      rememberText(els[i]);
      els[i].textContent = isZh ? list[i] : origText.get(els[i]);
    }
  }
  function setAllHtml(sel, list, isZh) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length && i < list.length; i++) {
      rememberHtml(els[i]);
      els[i].innerHTML = isZh ? list[i] : origHtml.get(els[i]);
    }
  }
  function setAttr(sel, attr, val, isZh) {
    var el = document.querySelector(sel);
    if (!el) return;
    rememberAttr(el, attr);
    var map = origAttr.get(el);
    el.setAttribute(attr, isZh ? val : map[attr]);
  }
  function setAllAttr(sel, attr, list, isZh) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length && i < list.length; i++) {
      rememberAttr(els[i], attr);
      var map = origAttr.get(els[i]);
      els[i].setAttribute(attr, isZh ? list[i] : map[attr]);
    }
  }

  var ZH_TITLE = 'AquaSentry — 自动水上救援机器人';
  var ORIG_TITLE = document.title;

  function applyLang(lang, emitEvent) {
    var isZh = lang === 'zh';
    window.__AQ_LANG = lang;
    document.documentElement.lang = isZh ? 'zh-CN' : 'en';
    document.title = isZh ? ZH_TITLE : ORIG_TITLE;

    // Update top-bar toggle buttons
    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      var active = btn.getAttribute('data-lang-btn') === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Save hero cycle element snapshot before updating h1 so EN restores cleanly
    var cycleEl = document.querySelector('[data-cycle-words]');
    if (cycleEl) {
      rememberAttr(cycleEl, 'data-cycle-words');
      cycleEl.setAttribute('data-cycle-words', isZh ? '泳池,湖泊,公园,水域' : origAttr.get(cycleEl)['data-cycle-words']);
    }

    // 1. Nav & Mobile Drawer
    var navLabels = ['概览', '流程', '技术', '影片', '荣誉', '部署', '团队'];
    setAllText('.nav__links a[href^="#"]', navLabels, isZh);
    setAllText('#mobile-drawer > a:not(.split-cta)', navLabels, isZh);
    setAllText('.split-cta__text', ['联系合作', '联系合作', '观看竞赛影片', '申请试点场地', '开启合作对话'], isZh);
    setAttr('.nav__bar .brand', 'aria-label', 'AquaSentry 首页', isZh);
    setAttr('.nav__toggle', 'aria-label', '切换菜单', isZh);

    // 2. Hero & Mosaic Overview
    setText('.hero .hand-eyebrow', '2025 全国金奖（前20）· Maker Faire 广州杰出创客奖', isZh);
    var heroH1 = document.querySelector('.hero__h1');
    if (heroH1 && cycleEl) {
      if (!origHtml.has(heroH1)) origHtml.set(heroH1, heroH1.innerHTML);
      // Update text nodes around <br> and <span class="cycle"> without destroying cycleEl
      var keepCycle = cycleEl;
      if (isZh) {
        heroH1.innerHTML = '守护每一片<br />';
        heroH1.appendChild(keepCycle);
        heroH1.appendChild(document.createTextNode('的自主救援'));
      } else {
        heroH1.innerHTML = 'Autonomous rescue<br />for your ';
        heroH1.appendChild(keepCycle);
      }
      heroH1.classList.add('is-in');
    }
    setText('.hero__lead', 'AquaSentry 实时监测水面，自动识别溺水者、持续追踪目标并精准发射自动充气救生圈——让水上救援不再受限于人工视线反应。', isZh);
    setText('.hero__actions .pill-btn', '探索救援流程', isZh);

    setAllText('#overview .wf-tag', ['检测', '追踪', '瞄准', '发射'], isZh);
    setAllText('#overview .mosaic__wing--left .m-tile__sub', ['全天候值守', '自动瞄准', '快速部署', '自动救生圈'], isZh);
    setAllText('#overview .mosaic__wing--right .m-tile__sub', ['投送射程', '视觉识别', '本地 GPU', 'IMU + PID'], isZh);
    setAllText('#overview .mosaic__wing--left .m-tile__label', ['24/7', '2-DOF', '60 s', '自动'], isZh);
    setAllText('#overview .mosaic__wing--right .m-tile__label', ['10–30 m', 'YOLOv8n', '离线', 'STM32'], isZh);
    setAllText('#overview .mosaic__badge-row .mono-chip', ['YOLOv8n · PID · 双自由度', '目标锁定 · 待发射'], isZh);
    setAllText('#overview .mosaic__caption span', ['9 kg 可拆卸便携平台', '双人搬运 · 60 s 内完成部署'], isZh);

    // Telemetry strip (4 cells)
    setAllText('.telemetry__label', ['识别准确率', '单帧推理耗时', '整机总重量', '通信丢包率'], isZh);
    setAllText('.telemetry__cell p', [
      '基于 12,000 张增强标注溺水图像训练。',
      '在 NVIDIA GeForce RTX 3060 Laptop GPU 上本地离线推理。',
      '可拆卸结构，双人搬运，一分钟内完成架设。',
      '视觉、控制与发射机构间稳定的多协议通信链路。'
    ], isZh);

    // 3 Core Pillars
    setText('.pillars__intro .hand-eyebrow', '什么是 AquaSentry', isZh);
    setText('.pillars__intro .h2', '在人群反应之前率先行动的救援机器人', isZh);
    setText('.pillars__intro .lead', '融合创新机械结构与前沿视觉控制算法，AquaSentry 在各类水域自主定位溺水者并投送自动充气救生圈，提升救援效率并降低对人力的依赖。', isZh);
    setAllText('.pillar-card .stage-pill', ['自动化', '便携性', '高精度'], isZh);
    setAllText('.pillar-card .h3', ['高度自动化执行', '便携与多场景适应', '低延迟与高精度'], isZh);
    setAllText('.pillar-card p', [
      '依托 YOLOv8n 算法与 PID 闭环控制，AquaSentry 自主识别溺水者并精准发射救生圈，全程无需人工介入。',
      '整机仅重 9 kg 且支持快速拆卸，在室内泳池、户外湖泊及灾后应急救援场景中均可高效部署。',
      '软硬件深度协同使每次发射在高压环境下依旧保持精准稳定，性能远超同类传统设备。'
    ], isZh);
    setAllText('.pillar-card__meta', ['检测 → 追踪 → 发射，全流程无人值守', '一套系统 · 泳池、湖泊与防汛应急', '2 ms 推理 · 1.12% 丢包率'], isZh);

    // 3. Dark Crisis Section
    setText('#why-automation .hand-eyebrow', '为什么需要自动化', isZh);
    setHtml('#crisis-title', '专为最危急的<br />那一分钟而生', isZh);
    setAllText('.crisis-top__meta .mono-chip', ['全天候水面监测', '零人工反应延迟'], isZh);
    setAllText('.crisis-stat__cap', ['国内溺水事故中最终成功获救的比例', '快速投送救生圈可将黄金救援窗口延长至'], isZh);
    setAllText('.crisis-pill', ['水体浑浊', '无救生员值守', '数秒干预窗口', '水面反光与杂波', '下水施救风险', '离线边缘推理'], isZh);
    setAllText('.crisis-points li', [
      '持续全天候自动监测，弥补间歇性人工巡视盲区。',
      '无需施救人员冒险下水，救生圈直达遇险者身旁。',
      '一套 9 kg 设备即可覆盖泳池、湖泊与灾后洪涝场景。'
    ], isZh);
    setHtml('[data-crisis-br]', '消除最慢的<br /><em>响应环节</em>', isZh);

    // 4. Interactive Rescue Sequence & Ballistic Sandbox
    setText('#how-it-works .hand-eyebrow', 'AquaSentry 工作原理', isZh);
    setText('#sequence-title', '从水面异常波纹到救生圈精准投送', isZh);
    setText('#how-it-works .lead', '五个自主阶段全部在设备本地完成——监测、识别、解算、瞄准与发射，无需等待人工操作员响应。图示为原理示意，非实测画面。', isZh);
    setText('.sequence-topbar .mono-chip', '端侧自主救援闭环', isZh);
    setAllText('.sequence-svg-kicker', ['AQUASENTRY', '原理示意序列'], isZh);
    setAllText('.sequence-svg-small', ['发射机构总成', '基于产品真实 CAD 模型的机器人示意'], isZh);
    setText('.sequence-calculation__label', '模拟示例 · 非实测机器人参数', isZh);
    setAllHtml('.sequence-calculation ol li', ['距离 <b>d = 9 m</b>', '发射初速 <b>v = 10 m/s</b>', '重力加速度 <b>g = 9.81 m/s²</b>'], isZh);
    setText('.sequence-calculation p:last-child', '理想化示例：假设发射与落点同高，忽略空气阻力与风速。场景非严格等比例，实际参数以设备标定为准。', isZh);
    setText('[data-sandbox-toggle]', '体验交互式弹道沙盒', isZh);
    setText('.sandbox-badge', '物理模拟 · 10–30 m', isZh);
    setText('label[for="sandbox-dist"]', '目标距离', isZh);
    setText('label[for="sandbox-speed"]', '发射初速', isZh);
    setText('[data-sandbox-launch]', '发射模拟救生圈', isZh);
    setText('[data-sandbox-exit]', '返回五阶段动画', isZh);
    setText('[data-sequence-replay]', '重播', isZh);
    setAllHtml('[data-sequence-step]', [
      '<span>01</span> 检测',
      '<span>02</span> 追踪',
      '<span>03</span> 解算',
      '<span>04</span> 瞄准',
      '<span>05</span> 发射'
    ], isZh);

    // 5. Technology Stacking Cards (1/4–4/4)
    setText('#technology .hand-eyebrow', '核心技术 · 四大耦合子系统', isZh);
    setText('#tech-title', '每一次精准发射背后的工程体系', isZh);
    setText('#technology .lead', '四大高度耦合的子系统将相机画面转化为落水救生圈——机械、传感、算法与控制。', isZh);
    setAllText('.stack-card .stage-pill', ['机械结构', '传感追踪', '视觉算法', '控制系统'], isZh);
    setAllText('.stack-card__title', [
      '双自由度结构与摩擦发射机构',
      '高精度传感与实时追踪系统',
      '高效软件算法与边缘推理优化',
      '高精度控制与多协议通信架构'
    ], isZh);
    setAllText('.stack-card__text', [
      '具备俯仰与偏航双自由度旋转能力，结合双无刷电机驱动的四滚轮高速摩擦发射机构，可灵活调整仰角，实现自动充气救生圈远距离精准投送。',
      '搭载高清超高速工业相机传感器并匹配 PID 控制算法，在各类水域中实时定位并自动追踪溺水者；实测画面中即便水面波动，锁定框依然稳定跟随目标。',
      '基于 12,000 张标注溺水图像及数据增强训练专属 YOLOv8n 模型，识别准确率达 98.7%，丢包率 1.12%，在 RTX 3060 Laptop GPU 上离线推理仅需 2 ms/帧。',
      '基于自研 STM32 控制板与高精度 IMU 惯性导航芯片构建，支持多协议总线通信，在完整救援周期内保持稳定定位与发射控制。'
    ], isZh);
    setAllHtml('#tech-card-1 .stack-specs li', [
      '<span>俯仰偏航云台</span><em>双自由度云台</em>',
      '<span>摩擦发射头</span><em>四滚轮 · 双无刷电机</em>',
      '<span>9 kg 可拆卸机身</span><em>10–30 m 射程</em>'
    ], isZh);
    setAllHtml('#tech-card-2 .stack-specs li', [
      '<span>光学传感器</span><em>超高速工业相机</em>',
      '<span>追踪闭环</span><em>PID 闭环控制</em>',
      '<span>验证方式</span><em>开阔水域实拍验证</em>'
    ], isZh);
    setAllHtml('#tech-card-3 .stack-specs li', [
      '<span>训练数据集</span><em>12,000 张增强帧</em>',
      '<span>模型指标</span><em>98.7% 准确率 · 2 ms/帧</em>',
      '<span>边缘算力</span><em>离线 RTX 3060 Laptop GPU</em>'
    ], isZh);
    setAllHtml('#tech-card-4 .stack-specs li', [
      '<span>核心控制器</span><em>自研 STM32 控制板</em>',
      '<span>姿态感知</span><em>高精度 IMU 芯片</em>',
      '<span>总线可靠性</span><em>多协议 · 1.12% 丢包率</em>'
    ], isZh);
    setAllText('[data-peel-btn]', ['控制与代码片段', '实时检测画面'], isZh);
    setAllHtml('.stack-card figcaption', [
      '<strong>爆炸装配演示</strong> — 发射头、传感云台与 9 kg 底座可清晰分离与复位。',
      '<strong>实测水面追踪</strong> — 边界框在波纹与反光干扰下持续稳定锁定目标。',
      '<strong>端侧运行管线</strong> — 瞄准与发射控制代码在本地以 2 ms/帧运行。',
      '<strong>实时检测输出</strong> — YOLOv8n 模型从水面杂波中精准分离溺水目标。'
    ], isZh);
    setAllText('.control-diagram .ctrl-tag', ['视觉节点', '主控 MCU', '反馈环', '瞄准', '发射', '链路质量'], isZh);
    setAllText('.control-diagram .ctrl-title', ['YOLOv8n', 'STM32 控制板', 'IMU + PID', '2-DOF', '四滚轮', '1.12% 丢包'], isZh);
    setAllText('.control-diagram .ctrl-sub', ['RTX 3060 · 2 ms', '多协议总线', '姿态稳定', '俯仰/偏航', '无刷驱动'], isZh);
    setHtml('.control-diagram__cap', '<strong>闭环遥测控制</strong> — 实时目标坐标同步驱动俯仰角、偏航角与滚轮转速。', isZh);

    // 6. Competition Film Theater
    setText('#film .hand-eyebrow', '竞赛宣传片 · 时长 1:36', isZh);
    setText('#film-title', 'AquaSentry 亮相中国国际大学生创新大赛', isZh);
    setText('#film .lead', '全国总决赛现场展示的官方宣传片——团队凭借该项目斩获萌芽赛道最高金奖荣誉“创新潜力奖”，全国仅 20 个项目入选。', isZh);
    setText('.film__play-label', '播放竞赛影片 · 1:36', isZh);
    setText('.film__caption', '官方竞赛影片 · Hydro AI-D · AquaSentry 团队出品', isZh);
    setAllHtml('[data-film-chapters] .film-chapter', [
      '<span>0:00</span> 项目缘起',
      '<span>0:24</span> 全天候系统',
      '<span>0:43</span> 实水检测',
      '<span>0:51</span> 模型与数据',
      '<span>1:00</span> 发射与专利',
      '<span>1:15</span> 社会价值'
    ], isZh);
    setAllText('.film__meta .honor-pill', [
      '中国国际大学生创新大赛（2025）',
      '创新潜力奖 · 全国金奖',
      '全国前 20 项目',
      '1 项实用新型专利 · 1 项软件著作权',
      'Maker Faire Guangzhou 2025 · 杰出创客奖 ↓'
    ], isZh);
    setHtml('.film__note', '<strong>影片看点：</strong>团队依次讲述项目缘起、视觉模型训练、双自由度发射机构研发，以及更快速响应对落水者的意义。', isZh);

    // 7. Awards & IP Exhibition
    setText('#awards .hand-eyebrow', '荣誉与知识产权', isZh);
    setText('#awards-title', '奖项荣誉与已归档知识产权', isZh);
    setText('#awards .lead', '在自主水上救援领域获得的国家级与国际展会认可，并配套已授权硬件专利与原创视觉控制软件著作权。', isZh);
    setAllText('#awards .wf-tag', ['MAKER FAIRE GZ', 'CICSIC 2025', '已授权专利', '软件著作权'], isZh);
    setAllText('.award-badge', ['杰出荣誉 · 2025年10月', '全国金奖 · 2025'], isZh);
    setAllText('.award-card__event', ['Maker Faire Guangzhou 2025 · 首届展会', '中国国际大学生创新大赛（CICSIC 2025）'], isZh);
    setAllText('.award-card__title', ['杰出创客奖', '创新潜力奖'], isZh);
    setAllText('.award-card__subtitle', ['首届展会六大杰出创客获奖项目之一', '全国前 20 项目 · 萌芽赛道'], isZh);
    setAllText('.award-stat-strip__val', ['1 / 6', 'Top 20'], isZh);
    setAllText('.award-stat-strip__meta', ['首届盛会', '619 万参赛项目'], isZh);
    setAllText('.award-card--featured .award-specs dt', ['赛道', '地点与时间'], isZh);
    setAllText('.award-card--featured .award-specs dd', ['前沿创新科技赛道（展位 B2）', '2025年10月18–19日 · 广州国际科技成果转化天河基地'], isZh);
    setAllText('.award-card:not(.award-card--featured) .award-specs dt', ['赛道', '主办单位'], isZh);
    setAllText('.award-card:not(.award-card--featured) .award-specs dd', ['萌芽赛道（Emerging Talent）', '中华人民共和国教育部 · 全国总决赛'], isZh);
    setHtml('.award-card--featured .award-card__body', '凭借 AquaSentry 自主湖泊救援机器人，从首届 Maker Faire Guangzhou 中脱颖而出，获评全场仅 6 个席位的<strong>杰出创客奖</strong>，并向全球创客、工程师与科技媒体进行了现场演示。', isZh);
    setHtml('.award-card:not(.award-card--featured) .award-card__body', '萌芽赛道最高金奖荣誉，从全球 161 个国家和地区的 619 万个项目、2,443 万名参赛者中仅评出 20 项；此前团队在广东省 48.46 万个项目中晋级全省前十。', isZh);
    setAllText('.award-card__links .award-link', ['Make: 杂志报道 ↗', 'NowShenzhen 展会报道 ↗', '观看全国总决赛影片 ↑'], isZh);

    setText('.ip-block__head .stage-pill', '知识产权', isZh);
    setText('.ip-block__sub', '竞赛影片第 01:11 处现场展示的硬件与软件知识产权记录', isZh);
    setAllText('.ip-code', ['国家知识产权局 · 实用新型专利', '软件著作权 · V1.0'], isZh);
    setAllText('.ip-status', ['已授权', '已登记/受理'], isZh);
    setAllText('.ip-card__title', [
      '双自由度救生圈发射机构硬件结构',
      '基于YOLO目标检测算法的智能充气救生圈发射自动控制系统 V1.0'
    ], isZh);
    setAllHtml('.ip-card__body', [
      '涵盖 AquaSentry 可拆卸铝合金双自由度瞄准云台与四滚轮摩擦发射机构，用于 10–30 m 自动充气救生圈精准投送。官方《实用新型专利证书》已在全国总决赛影片中直接展示。',
      '原创视觉与控制软件（<em>基于YOLO目标检测算法的智能充气救生圈发射自动控制系统 V1.0</em>），打通 YOLOv8n 溺水识别、STM32 PID 云台追踪与四滚轮同步发射。'
    ], isZh);
    setAllText('.ip-card .ip-link', ['在影片中查看专利证书 (1:11) ↗', '在影片中查看软著登记 (1:11) ↗'], isZh);
    setText('.ip-film-preview__badge', '影片实拍 · 01:12', isZh);
    setText('.ip-film-preview__content .mono-chip', '影片现场展示档案', isZh);
    setText('.ip-film-preview__title', '国家知识产权局实用新型专利与软件著作权 V1.0', isZh);
    setText('.ip-film-preview__copy', '直接截取自全国总决赛宣传片画面，展示实验室四滚轮实物样机与两份官方知识产权记录。', isZh);
    setAllText('.ip-film-preview__actions .ip-link', ['查看高清大图 ↗', '跳转至影片 1:11 ↗'], isZh);
    setText('.evidence-thumb__pill', '查看照片 ↗', isZh);
    setText('.evidence-meta .mono-chip', '已核验参赛记录', isZh);
    setHtml('.evidence-copy', '<strong>六人参赛团队</strong> — 李彦锋（Sam Li）、刘昂桦、徐楚航、杨楷锐、倪证原、杨浩（华南师范大学附属中学）。奖项与知识产权状态均源自教育部官方记录、Maker Faire Guangzhou 2025 媒体报道及全国总决赛影片档案。', isZh);
    setText('.evidence-meta .ip-link', '打开团队与样机高清合照 ↗', isZh);

    // 8. Deployment Bento & Pilot Readiness Panel
    setText('#partners .deploy-sticky .stage-pill', '部署场景', isZh);
    setText('#partners .deploy-sticky .hand-eyebrow', '潜在合作方向', isZh);
    setText('#deploy-title', 'AquaSentry 适用水域', isZh);
    setText('#partners .deploy-sticky .lead', '凡是有人游泳、训练或临水作业的地方，我们正在寻找首批试点场地与合作伙伴。', isZh);
    setAllText('.bento-card__tag', ['校园水域', '公共滨水', '偏远与防汛'], isZh);
    setAllText('.bento-card__title', ['学校校园', '公园景区', '水库大坝'], isZh);
    setAllText('.bento-card__note', ['校园值守', '高峰客流', '无人水域'], isZh);
    setAllText('.bento-card__desc', [
      '校园人工湖、游泳教学项目与寄宿学校，提供超越人力编制的持续水面监护。',
      '城市公园、滨水栈道与开阔景区水面，应对节假日与夏季客流高峰。',
      '水库、大坝与防汛设施等长期无人值守的偏远水域安全辅助。'
    ], isZh);
    setAllText('#partners .bento-card[data-pilot-tab="schools"] .bento-card__specs span', ['10–30 m 覆盖', '< 60 s 架设'], isZh);
    setAllText('#partners .bento-card[data-pilot-tab="parks"] .bento-card__specs span', ['24/7 值守', '零云端延迟'], isZh);
    setAllText('#partners .bento-card[data-pilot-tab="reservoirs"] .bento-card__specs span', ['9 kg 便携', '离线 GPU'], isZh);
    setText('.pilot-panel__meta .mono-chip', '试点目标配置 · 拟议部署', isZh);
    setAllText('.pilot-spec__k', ['投送范围', '架设与体积', '监测配置'], isZh);
    setText('.pilot-panel__disclaimer', '拟议试点目标配置——样机用于辅助受训人员，尚无商业化部署宣称。', isZh);

    // 9. Team Section (Verified names from competition film)
    setText('#team .hand-eyebrow', '核心团队 · 6 位机器人建造者', isZh);
    setText('#team-title', '六位同学，一台机器人，一个共同执念', isZh);
    setText('#team .lead', '我们是相识多年的老朋友，来自同一支机器人战队。彼此信任、享受共同建造的过程，并怀揣同一个信念：用机器人工程能力去帮助他人。', isZh);
    setHtml('.slogan-card figcaption', '<strong>团队心声</strong> — 全体成员出镜，讲述 AquaSentry 的研发初心。', isZh);
    setText('.founder-card__sub', '项目负责人 · 战略与对外合作', isZh);
    setText('.founder-card__name', '李彦锋 (Sam Li)', isZh);
    setText('.founder-card__quote', '“如果当时岸边就有一个救生圈……”——去年夏天一位同学在校园湖中溺水，因湖水浑浊难以搜寻，直到黎明才被打捞上岸。', isZh);
    setText('.founder-card__story > p', '李彦锋在影片开篇讲述了那个夜晚，并将其转化为行动方向：一台 FRC 机器人也可以被改造成拯救生命的装备。他确立了产品逻辑，带领团队打入全国总决赛，并负责项目路线图、战略规划与全部对外沟通。', isZh);
    setAllText('.founder-card .member-tags span', ['愿景与战略', '全国总决赛路演', '合作拓展'], isZh);
    setText('.founder-card .team-film-link', '观看李彦锋片段 · 0:00 ↗', isZh);

    setAllText('.member-card h3', ['刘昂桦', '徐楚航', '杨楷锐', '倪证原', '杨浩'], isZh);
    setAllText('.member-card__role-sub', [
      '系统架构 · 自主巡航',
      '视觉感知 · 实时识别',
      '数据集 · 模型训练与优化',
      '机械设计 · 发射机构与专利',
      '影响建模 · 试点与商业计划'
    ], isZh);
    setAllText('.member-card > p', [
      '刘昂桦在影片中亲自演示整机：一台 AI 联网水上救援机器人，可自主识别溺水者并 24 小时无人工值守巡查湖面。他负责整体架构——控制板、驱动与供电系统、感知与发射间的通信链路，以及四大子系统的水面联调集成。',
      '徐楚航负责视觉感知。他在影片中站立于湖岸边演示机器人实时从水中锁定遇险泳者，并展示背后的训练脚本。他搭建了采帧、推理、目标锁定与发射触发全链路，并在真实开阔水域完成验证。',
      '杨楷锐构建了模型学习的数据底座：超过 12,000 帧标注并增强的溺水图像库，以及基于其训练的专属 YOLOv8n 模型。他的优化工作使推理速度达到 2 ms/帧、准确率 98.7%，让机器先于人类反应做出救援决策。',
      '倪证原将构想变为现实硬件。他设计了双自由度机械臂与可将自动充气救生圈精准投送至 10–30 m 处的四滚轮摩擦发射机构，并推动硬件获得实用新型专利授权，算法与系统也已取得软件著作权登记。',
      '杨浩用数据论证项目价值。他在影片中分析溺水救援时间账：延迟每增加一分钟生存率便骤降，而 Hydro AI-D 可将黄金救援窗口延长至 27 分钟。他负责推进学校、公园与水库试点合作及公益商业计划。'
    ], isZh);
    setAllText('.member-card:nth-child(1) .member-tags span', ['系统架构', '控制与电子', '24/7 巡航'], isZh);
    setAllText('.member-card:nth-child(2) .member-tags span', ['计算机视觉', '实时检测', '实水验证'], isZh);
    setAllText('.member-card:nth-child(3) .member-tags span', ['数据增强', 'YOLOv8n 训练', '推理加速'], isZh);
    setAllText('.member-card:nth-child(4) .member-tags span', ['机械结构', '发射机构', '专利与知产'], isZh);
    setAllText('.member-card:nth-child(5) .member-tags span', ['影响建模', '试点拓展', '商业计划'], isZh);
    setAllText('.member-card .team-film-link', [
      '观看片段 · 0:24 ↗',
      '观看片段 · 0:43 ↗',
      '观看片段 · 0:56 ↗',
      '观看片段 · 1:00 ↗',
      '观看片段 · 1:15 ↗'
    ], isZh);
    setHtml('.team-note', '<strong>角色分工与影片一一对应。</strong>每位成员在竞赛影片中依次介绍自己负责的模块——李彦锋讲述缘起，团队接力呈现整机、感知、数据、机械与社会价值。', isZh);

    // 10. Outro, Contact & Footer
    setAllText('.wave-outro span', ['秒级', '响应，', '只为', '守护', '生命。'], isZh);
    setAllText('.cta-card .wf-tag', ['合作', '试点', '广州', 'HYDROAID.CN'], isZh);
    setText('.cta-card .hand-eyebrow', '与我们同行', isZh);
    setText('#cta-title', '将 AquaSentry 带到您的水域', isZh);
    setText('.cta-card__lead', '我们正在向学校、公园管理部门与水库运营方开放首批试点部署。告诉我们您的场地情况，我们将为您定制部署方案。', isZh);
    setText('.cta-card__actions .pill-btn', '再次观看影片', isZh);
    setAllText('.contact-item__label', ['电话', '邮箱', '地址'], isZh);
    setText('.contact-item--wide span:last-child', '广东省广州市天河区', isZh);
    setAllText('.footer__links a', ['概览', '流程', '技术', '影片', '荣誉', '部署', '团队', 'hydroaid.cn'], isZh);
    setText('.footer__legal span', '© 2026 AquaSentry · Hydro AI-D · 2025 全国金奖与杰出创客奖', isZh);
    setText('.portfolio-bridge__label', '姐妹机器人项目', isZh);
    setText('.portfolio-bridge__desc', '自主森林地表枯叶处理机器人', isZh);
    setText('.lightbox__bar .mono-chip', '真实档案照片', isZh);
    setText('.lightbox__close', '关闭 ✕', isZh);

    // Update localized aria-labels on interactive controls
    setAllAttr('#overview .m-tile[data-tile-jump]', 'aria-label', [
      '24/7 全天候值守 — 跳转至救援流程',
      '双自由度自动瞄准 — 跳转至机械子系统',
      '60 s 快速部署 — 跳转至部署场景',
      '自动救生圈 — 跳转至救援流程',
      '10–30 m 投送射程 — 跳转至救援流程',
      'YOLOv8n 视觉识别 — 跳转至算法子系统',
      '本地离线 GPU — 跳转至算法子系统',
      'STM32 IMU + PID — 跳转至控制子系统'
    ], isZh);

    if (emitEvent) {
      window.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
    }
  }

  function bindLangButtons() {
    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-lang-btn') === 'zh' ? 'zh' : 'en';
        try { window.localStorage.setItem(STORAGE_KEY, next); } catch (_) { /* ignore */ }
        applyLang(next, true);
      });
    });
  }

  // Apply immediately when parsed (defer scripts execute in order before main.js/sequence.js)
  if (initialLang === 'zh') {
    applyLang('zh', false);
  } else {
    document.documentElement.lang = 'en';
  }
  bindLangButtons();
})();
