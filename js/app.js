/* 四运演武 · 主程序
 * 选择题模式：每个环节先播放高亮提示，再让玩家选出自己的正确安全区 / 处理方式。
 * 不再提供键盘或鼠标走位；答对后由角色自动跑位，人机队友同步就位。
 */
(function () {
  "use strict";
  const R = window.SimRules;
  const $ = (id) => document.getElementById(id);
  const ROLE_IDS = R.ROLE_IDS, ROLE = R.ROLES;
  const TASK_ORDER = ["ghost", "bluePreview", "intercept", "comboDodge", "towerAssign", "volley", "towerSoak", "towerEffect", "rangeGuide", "blackhole", "reprisal1", "blueDodge", "reprisal2", "finalDodge", "ending"];
  const TASK_STEP = { ghost: 1, bluePreview: 2, intercept: 3, comboDodge: 4, towerAssign: 4, volley: 5, towerSoak: 6, towerEffect: 6, rangeGuide: 6, blackhole: 6, reprisal1: 7, blueDodge: 8, reprisal2: 9, finalDodge: 9, ending: 9 };
  const TASK_SEAL = { ghost: "壹", bluePreview: "贰", intercept: "叁", comboDodge: "肆", towerAssign: "肆", volley: "伍", towerSoak: "陆", towerEffect: "陆", rangeGuide: "陆", blackhole: "陆", reprisal1: "柒", blueDodge: "捌", reprisal2: "玖", finalDodge: "玖", ending: "成" };
  const FREE_CHOICE_DELAY = 0.9; // 自动演示在选项出现后稍等片刻再作答

  const ICONS = {
    MT: '<svg viewBox="0 0 24 24"><path d="M12 2.5 20 5.5v6.2c0 4.8-3.2 8.3-8 10.1-4.8-1.8-8-5.3-8-10.1V5.5L12 2.5Z"/><path d="M12 7v9M8.5 11h7"/></svg>',
    ST: '<svg viewBox="0 0 24 24"><path d="M12 2.5 20 5.5v6.2c0 4.8-3.2 8.3-8 10.1-4.8-1.8-8-5.3-8-10.1V5.5L12 2.5Z"/><path d="M12 7.5 15.5 12 12 16.5 8.5 12 12 7.5Z"/></svg>',
    H1: '<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z"/></svg>',
    H2: '<svg viewBox="0 0 24 24"><path d="M9.5 3h5v6.2H21v5h-6.5V21h-5v-6.8H3v-5h6.5V3Z"/><path d="M12 9.5v5M9.5 12h5"/></svg>',
    D1: '<svg viewBox="0 0 24 24"><path d="m4 4 4.5 4.5M20 4l-4.5 4.5M5 6.5 17.5 19M19 6.5 6.5 19"/><circle cx="12" cy="12" r="2.2"/></svg>',
    D2: '<svg viewBox="0 0 24 24"><path d="m4 20 3-7L19 4l1 1-9 12-7 3Z"/><path d="m8.5 14.5 1 1M14 5l5 5"/></svg>',
    D3: '<svg viewBox="0 0 24 24"><path d="M5 3c6 2 10 6.5 11.5 13M5 3l-1 6 5-1M9 13c3-1 6.5.5 9 4M9 13l-1 5 4.5-2"/><path d="m15.5 7.5 4 9-4.5.5"/></svg>',
    D4: '<svg viewBox="0 0 24 24"><path d="m12 2.8 2.4 6.1 6.1 2.4-6.1 2.4-2.4 6.1-2.4-6.1L3.5 11.3l6.1-2.4L12 2.8Z"/><circle cx="18.5" cy="18" r="1.4"/><circle cx="5.5" cy="5.2" r="1"/></svg>',
  };
  const el = {
    landing: $("landing"), game: $("game"), roleGrid: $("roleGrid"), btnStart: $("btnStart"), btnDemo: $("btnDemo"), btnLandingGuide: $("btnLandingGuide"),
    arenaShell: $("arenaShell"), canvas: $("arena"), worldStat: $("worldStat"), worldName: $("worldName"), statRole: $("statRole"), statMode: $("statMode"), statFails: $("statFails"),
    worldTag: $("worldTag"), worldSubTag: $("worldSubTag"), arenaModeTag: $("arenaModeTag"), arenaLegend: $("arenaLegend"),
    castOverlay: $("castOverlay"), castIcon: $("castIcon"), castName: $("castName"), castTime: $("castTime"), castFill: $("castFill"),
    roleBanner: $("roleBanner"), memoryList: $("memoryList"), notesBadge: $("notesBadge"), boardFootText: $("boardFootText"),
    stepKicker: $("stepKicker"), taskTitle: $("taskTitle"), stepSeal: $("stepSeal"), taskWorldTag: $("taskWorldTag"), taskSkillTag: $("taskSkillTag"), taskBrief: $("taskBrief"),
    callout: $("callout"), calloutIcon: $("calloutIcon"), calloutRole: $("calloutRole"), calloutTitle: $("calloutTitle"), calloutDetail: $("calloutDetail"),
    timerWrap: $("timerWrap"), timerLabel: $("timerLabel"), timerValue: $("timerValue"), timerFill: $("timerFill"),
    partyList: $("partyList"), btnGuide: $("btnGuide"), btnPause: $("btnPause"), btnRestart: $("btnRestart"), btnAuto: $("btnAuto"),
    modalRoot: $("modalRoot"), modalBackdrop: $("modalBackdrop"), modalCard: $("modalCard"),
  };
  const ctx = el.canvas.getContext("2d");

  // ── 开场选角 ────────────────────────────────────────────────
  let selectedRole = "MT", selectedMode = "open", state = null, guideReturn = null, lastPanelRefresh = 0;
  function renderLanding() {
    el.roleGrid.innerHTML = R.ROLE_LIST.map((r) => `<button class="role-card${r.id === selectedRole ? " selected" : ""}" style="--rc:${R.ROLE_COLOR[r.id]}" data-role="${r.id}" role="radio" aria-checked="${r.id === selectedRole}">
      <span class="role-icon">${ICONS[r.id]}</span><span class="role-text"><strong>${r.id}<small>${r.job}</small></strong><em>${r.desc}</em></span></button>`).join("");
    document.querySelectorAll(".mode-card").forEach((b) => { const on = b.dataset.mode === selectedMode; b.classList.toggle("selected", on); b.setAttribute("aria-checked", on ? "true" : "false"); });
  }
  el.roleGrid.addEventListener("click", (e) => { const b = e.target.closest("[data-role]"); if (!b) return; selectedRole = b.dataset.role; renderLanding(); });
  document.querySelectorAll(".mode-card").forEach((b) => b.addEventListener("click", () => { selectedMode = b.dataset.mode; renderLanding(); }));
  el.btnStart.addEventListener("click", () => startGame({ autopilot: false }));
  el.btnDemo.addEventListener("click", () => startGame({ autopilot: true }));
  el.btnLandingGuide.addEventListener("click", () => openGuide());
  renderLanding();

  function createState(role, mode, autopilot, seed) {
    const scenario = R.generateScenario(seed);
    const s = {
      id: Date.now(), role, mode, autopilot, scenario, task: "ghost", taskIndex: 0, taskTime: 0, phaseTime: 0, phase: "show",
      duration: 4, round: 0, qIndex: 0, questions: [], question: null, showDuration: 4, timed: true,
      world: "green", layout: "arena", running: true, paused: false, modal: null, finished: false, victoryShown: false,
      fails: 0, elapsed: 0, flash: 0, party: {}, learned: {}, fresh: {}, results: [], mistakes: [],
      expectedPos: {}, targetAnchors: {}, hints: [], resolveHints: [], effect: null, effectRoles: {}, roundPos: {},
      ghostPhase: "observe", ghostAnchors: null, lastChoice: null, lastFailure: null, blueTargets: [],
    };
    ROLE_IDS.forEach((id) => { s.party[id] = { id, x: 0, y: 0, tx: null, ty: null, speed: 520, stateLabel: "待命", movingLabel: "跑位" }; });
    return s;
  }
  function startGame({ autopilot, seed }) {
    const mode = autopilot ? "open" : selectedMode;
    state = createState(selectedRole, mode, autopilot, seed);
    el.landing.classList.add("hidden"); el.game.classList.remove("hidden"); hideModal();
    el.btnAuto.classList.toggle("on", state.autopilot);
    el.btnAuto.querySelector("span").textContent = state.autopilot ? "自动作答中" : "自动演示";
    el.statRole.textContent = state.role; el.statFails.textContent = "0";
    el.partyList.innerHTML = ROLE_IDS.map((id) => `<div class="party-row${id === state.role ? " you" : ""}" data-prow="${id}">
      <span class="party-role" style="--rc:${R.ROLE_COLOR[id]}">${id}</span><span class="party-name">${id === state.role ? "你" : ROLE[id].job}</span><span class="party-state" data-pstate="${id}">待命</span></div>`).join("");
    enterTask("ghost");
    requestAnimationFrame(resizeCanvas);
  }

  function resizeCanvas() {
    const rect = el.canvas.getBoundingClientRect(); if (rect.width < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), size = Math.round(rect.width * dpr);
    if (el.canvas.width !== size) { el.canvas.width = size; el.canvas.height = size; }
  }

  // ── 定位与移动（全部由系统在答对后自动执行）──────────────────
  function resetInitialPositions() {
    ROLE_IDS.forEach((id, i) => { const a = (-90 + i * 45) * Math.PI / 180; const t = state.party[id]; t.x = Math.cos(a) * 116; t.y = Math.sin(a) * 116; t.tx = null; t.ty = null; t.stateLabel = "待命"; });
  }
  function placeAll(map) { ROLE_IDS.forEach((id) => { const t = state.party[id], p = map[id]; if (!p) return; t.x = p.x; t.y = p.y; t.tx = null; t.ty = null; }); }
  function moveToward(p, x, y, step) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d <= step || d < .001) return { x, y }; return { x: p.x + dx / d * step, y: p.y + dy / d * step }; }
  function clampArena(p) { const r = Math.hypot(p.x, p.y); return r > R.PLAY_R ? { x: p.x / r * R.PLAY_R, y: p.y / r * R.PLAY_R } : p; }
  /** 给所有八人（包括玩家角色）安排正确答案对应的落点；动画只在 resolve 阶段发生。 */
  function assignAnchors(map, opts = {}) {
    const groups = new Map();
    ROLE_IDS.forEach((r) => { const b = map[r]; const k = `${Math.round(b.x)},${Math.round(b.y)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    ROLE_IDS.forEach((r) => {
      const base = map[r], list = groups.get(`${Math.round(base.x)},${Math.round(base.y)}`), off = R.ringOffset(list.indexOf(r), list.length, opts.spread ?? 13);
      const p = { x: base.x + off.x, y: base.y + off.y }, t = state.party[r];
      state.expectedPos[r] = { ...p }; state.targetAnchors[r] = { ...base };
      t.tx = p.x; t.ty = p.y; t.speed = opts.speed || 620;
      t.stateLabel = typeof opts.label === "function" ? opts.label(r) : (opts.label || "跑位");
      t.movingLabel = typeof opts.movingLabel === "function" ? opts.movingLabel(r) : (opts.movingLabel || (typeof opts.label === "string" ? opts.label : "跑位"));
    });
  }
  function updateParty(dt) {
    if (!state || state.phase !== "resolve" || !state.question || state.question.moveOnResolve === false) return;
    ROLE_IDS.forEach((id) => {
      const t = state.party[id]; if (t.tx == null) return;
      let p = moveToward(t, t.tx, t.ty, t.speed * dt); if (state.layout === "arena") p = clampArena(p); t.x = p.x; t.y = p.y;
      if (R.dist(t, { x: t.tx, y: t.ty }) < 2.5) { t.x = t.tx; t.y = t.ty; t.tx = null; t.ty = null; t.stateLabel = "已就位"; }
    });
  }
  // 只改变状态文字，保留 tx/ty：高亮期间冻结移动，答对进入 resolve 后才真正出发。
  function freezeParty(label) { ROLE_IDS.forEach((id) => { state.party[id].stateLabel = label || "观察中"; }); }

  // ── 记忆小抄 ────────────────────────────────────────────────
  const firstParityName = () => (state.scenario.firstBatch === "card" ? "正点先出" : "斜点先出");
  const sharingName = () => (state.scenario.sharingAt === "card" ? "正点分摊" : "斜点分摊");
  const platformShort = (k) => (k === "W" ? "D 方向西侧平台" : "B 方向东侧平台");
  function learn(key) {
    if (!state.learned[key]) state.learned[key] = true;
    state.fresh[key] = performance.now() + 2900;
    window.setTimeout(() => { if (state) renderMemory(); }, 2950);
  }
  function memoData() {
    const s = state.scenario, role = state.role;
    const ghost = s.ghostAt[role], gType = R.ghostSkillType(ghost), gLab = R.GHOST_GROUP_34.includes(ghost) ? "A/B/3/4" : "C/D/1/2";
    const line = R.interceptForRole(s, role), lineType = R.cloneSkillType(line, s.sharingAt), right = R.lineIsRight(line);
    const pre = R.preSlotPos(role), preT = R.TOWER_INFO[pre.type], fin = R.finalSlotPos(role, s.lightGroup), finT = R.TOWER_INFO[fin.type], finInfo = R.finalAssignments(s.lightGroup)[role];
    const info = R.fanCloneInfo(s), hitGroup = s.lightGroup === "TN" ? "4 名坦克 / 治疗" : "4 名输出", hit = (s.lightGroup === "TN" ? R.LIGHT_TN : R.LIGHT_DPS).includes(role);
    return [
      { key: "order", n: 1, title: "伪人刷新顺序", main: firstParityName(), sub: `先出现的那组在时空重现第一轮先判定。你的伪人：<b>${ghost} 点</b>（${gLab}组）→ 记录 <em>${gType}</em>。` },
      { key: "knife", n: 2, title: "蓝世界 · 力量喷涌", main: `${s.verticalAt} 放上下刀`, sub: s.verticalAt === "A" ? "每只分身向相反方向各喷一个 90° 扇形；暗色安全口袋在 <em>1、4 点方向上方</em>，同时远离中央蛇踢橙圆。" : "每只分身向相反方向各喷一个 90° 扇形；暗色安全口袋在 <em>2、3 点方向下方外侧</em>，同时远离中央蛇踢橙圆。" },
      { key: "share", n: 3, title: "八分身 · 分摊在哪", main: sharingName(), sub: `你接 <b>${line} 点线（${lineType}）</b> · ${right ? "A1B2 右半场" : "C3D4 左半场"}<br>四轮：<em>${R.volleyMacro(s.sharingAt).join(" → ")}</em>` },
      { key: "tower", n: 4, title: "境中奇奥 · 踩塔", main: `点光：${hitGroup}`, sub: `预站位 <em>${preT.name}</em>${finInfo.swapped ? " → 与搭档换位" : " · 不换位"} → 最终 <b>${finT.name}</b>（${platformShort(fin.platform)}）。${hit ? "你被点光，只能踩单属性塔。" : "你未被点光，去三属性塔补位。"}` },
      { key: "hole", n: 5, title: "空间裂断 · 安全平台", main: `扇形分身 → ${platformShort(info.safePlatform)}`, sub: `黑洞吸走 <b>${s.absorbed} 点</b>分身（${info.verticalAbsorbed ? "上下刀" : "左右刀"}）。剩余那只扇形分身飞去的平台，才是可利用安全区的平台。` },
      { key: "final", n: 6, title: "最终扇形 · 安全法则", main: info.verticalAbsorbed ? "两侧安全" : "目标圈安全", sub: info.verticalAbsorbed ? "上下刀分身被吸入 → 平台扇形站<em>分身左右两侧</em>；北侧最终分身也站<em>左右两侧</em>。" : "上下刀分身没被吸入 → 平台扇形躲<em>中央 BOSS 目标圈</em>；北侧最终分身同样进<em>目标圈</em>。" },
    ];
  }
  function renderMemory() {
    if (!state) return;
    const open = state.mode === "open";
    el.notesBadge.textContent = open ? "开卷" : "闭卷"; el.notesBadge.classList.toggle("closed", !open);
    el.boardFootText.textContent = open ? "小抄只显示本局已经揭晓的线索；金色描边是刚刚记录的新信息。" : "闭卷挑战：本局随机答案已隐藏，只根据特效高亮与记忆作答。";
    const now = performance.now();
    const seen = { order: state.learned.firstBatch, knife: state.learned.verticalAt, share: state.learned.assignedLine, tower: state.learned.finalSlots, hole: state.learned.safePlatform, final: state.learned.finalMode };
    el.memoryList.innerHTML = memoData().map((m) => {
      if (!open) return `<div class="memo masked"><div class="memo-no">${m.n}</div><div class="memo-content"><h4>${m.title}<span class="memo-state">闭卷 · 已隐藏</span></h4><p class="memo-main">？ ？ ？</p><p class="memo-sub">依靠特效观察与记忆作答。</p></div></div>`;
      if (!seen[m.key]) return `<div class="memo locked"><div class="memo-no">${m.n}</div><div class="memo-content"><h4>${m.title}<span class="memo-state">尚未揭晓</span></h4><p class="memo-main">…</p></div></div>`;
      const fresh = state.fresh[m.key] && state.fresh[m.key] > now;
      return `<div class="memo revealed${fresh ? " fresh" : ""}"><div class="memo-no">${m.n}</div><div class="memo-content"><h4>${m.title}<span class="memo-state">${fresh ? "刚刚记录" : "已记录"}</span></h4><p class="memo-main">${m.main}</p><p class="memo-sub">${m.sub}</p></div></div>`;
    }).join("");
  }

  // ── 出题：每个小问题都先 show（高亮提示），再 choose（选择题）──
  const O = (id, label, sub = "", icon = "") => ({ id, label, sub, icon });
  const ZONE_OPTIONS = [
    O("upper14", "1、4 点方向上方", "上方两块暗色口袋", "北"),
    O("lower23", "2、3 点方向下方外侧", "下方两块暗色口袋", "南"),
    O("center", "中央 BOSS 目标圈内", "蛇踢橙圆正中心", "中"),
    O("edge", "场地最外圈任意处", "橙色范围仍然覆盖", "外"),
  ];
  const TOWER_OPTIONS = [
    O("TL", "上左 · 风塔", "三属性 · 光风雷", "风"),
    O("TR", "上右 · 土塔", "单属性 · 延迟石笋", "土"),
    O("BL", "下左 · 火塔", "单属性 · 热病禁动", "火"),
    O("BR", "下右 · 暗塔", "三属性 · 光暗雷", "暗"),
  ];
  const GUIDE_OPTIONS = [
    O("windLanding", "对面平台靠 BOSS 绿色风塔位", "风塔被击飞 · 到对面引导远雷", "风"),
    O("darkNear", "己方平台靠 BOSS 内侧紫色暗塔位", "暗塔 · 贴近 BOSS 引导近雷", "暗"),
    O("rangedOuter", "己方平台外侧橙色远程位", "火 / 土塔 · 远程去外侧", "远"),
    O("meleeInner", "己方平台靠 BOSS 内侧橙色近战位", "火 / 土塔 · 近战去内侧", "近"),
  ];
  const OUTER_OPTIONS = [
    O("A", "A 点外侧", "正点 · 北侧集合", "A"), O("B", "B 点外侧", "正点 · 东侧集合", "B"),
    O("3", "3 点外侧", "斜点 · 西南集合", "3"), O("4", "4 点外侧", "斜点 · 西北集合", "4"),
  ];
  const STACK_OPTIONS = [
    O("stackR", "1 点附近集合", "右半场 A1B2 · 分摊点", "1"),
    O("stackL", "4 点附近集合", "左半场 C3D4 · 分摊点", "4"),
    O("edgeR", "2 点外侧贴边放圈", "右半场 · 大圈持有者出人群", "2"),
    O("edgeL", "3 点外侧贴边放圈", "左半场 · 大圈持有者出人群", "3"),
  ];

  function enterTask(id) {
    Object.assign(state, { task: id, taskIndex: TASK_ORDER.indexOf(id), taskTime: 0, phaseTime: 0, phase: "show", round: 0, qIndex: 0, questions: [], question: null, hints: [], resolveHints: [], expectedPos: {}, targetAnchors: {}, roundPos: {}, lastChoice: null, timed: true });
    state.showDuration = 3; state.duration = 3; state.flash = Math.max(state.flash, .28);
    ROLE_IDS.forEach((r) => { const t = state.party[r]; t.tx = null; t.ty = null; t.movingLabel = "跑位"; });
    const s = state.scenario, role = state.role, myInfo = R.guideInfoFor(role, s.lightGroup);
    const myFinal = R.finalSlotPos(role, s.lightGroup), myAssigned = R.finalAssignments(s.lightGroup)[role];
    switch (id) {
      case "ghost": {
        state.world = "green"; state.layout = "arena"; state.ghostPhase = "observe";
        resetInitialPositions();
        const map = {}; ROLE_IDS.forEach((r) => { map[r] = { ...R.pointAt(R.GHOST_R - 62, s.ghostAt[r]) }; });
        state.ghostAnchors = map; assignAnchors(map, { speed: 580, spread: 0, label: "预站位", movingLabel: "预站位" });
        freezeParty("观察伪人");
        state.questions = [
          { id: "ghost-order", showDuration: 6.4, resolveDuration: .38, moveOnResolve: false,
            prompt: "刚才两批红灵先后出现。本局第一批亮起的是哪一组？", layout: "grid2", options: [O("card", "正点先出", "A · B · C · D 先亮", "正"), O("diag", "斜点先出", "1 · 2 · 3 · 4 先亮", "斜")], correctId: s.firstBatch,
            title: "刷新顺序记错了", failReason: `本局第一批亮起的是 <b>${R.parityName(s.firstBatch)}</b>：<b>${R.marksOfParity(s.firstBatch).join("、")}</b>；随后才是另一组。`, tip: "正点 = 上/右/下/左的 A、B、C、D；斜点 = 四个角的 1、2、3、4。先亮的那组先判定，时空重现第二轮一定换另一组。" },
          { id: "ghost-locate", showDuration: 0, resolveDuration: .9, moveOnResolve: true,
            prompt: "顺着金色连线，你的伪人在哪个点？", layout: "grid4", options: R.ALL_MARKS.map((m) => O(m, `${m} 点`, R.ghostSkillType(m) === "分摊" ? "记录分摊" : "记录大圈", m)), correctId: s.ghostAt[role],
            title: "认错了自己的伪人", failReason: `连向你的金色虚线停在 <b>${s.ghostAt[role]} 点</b>的红色伪人。伪人点位决定它存储的技能：A/B/3/4 记录分摊，C/D/1/2 记录大圈。`, tip: "只记与自己相连的那条金色虚线；A/B/3/4 → 分摊线，C/D/1/2 → 大圈线。" },
        ];
        state.resolveHints = [{ ...state.expectedPos[role], r: 34, label: "你的伪人就在这附近" }];
        break;
      }
      case "bluePreview": {
        state.world = "blue"; state.layout = "arena"; state.showDuration = 6.2; state.duration = 6.2;
        freezeParty("观察预兆"); learn("verticalAt");
        break;
      }
      case "intercept": {
        state.world = "green"; state.layout = "arena"; state.showDuration = 4.4;
        const start = {}; ROLE_IDS.forEach((r) => { start[r] = { ...R.pointAt(R.GHOST_R - 62, s.ghostAt[r]) }; }); placeAll(start);
        const map = {}; ROLE_IDS.forEach((r) => { map[r] = { ...R.pointAt(R.CLONE_R, R.interceptForRole(s, r)) }; });
        assignAnchors(map, { speed: 700, spread: 0, label: "接线", movingLabel: "接线" }); freezeParty("观察连线标记");
        const ghost = s.ghostAt[role], pair = R.SAME_COLOR_PAIRS.find((p) => p.includes(ghost));
        state.questions = [{ id: "intercept-line", showDuration: 4.4, resolveDuration: 1.0, moveOnResolve: true,
          prompt: `你的伪人在 <b>${ghost} 点</b>，记录【${R.ghostSkillType(ghost)}】。应该去哪个点位的分身接线？`, layout: "grid2",
          options: pair.map((m) => O(m, `${m} 点分身`, `接取 ${R.cloneSkillType(m, s.sharingAt)}线`, m)), correctId: R.interceptForRole(s, role),
          title: "接错了分身线", failReason: `你的伪人在 <b>${ghost}</b>（${R.GHOST_GROUP_34.includes(ghost) ? "A/B/3/4 → 分摊" : "C/D/1/2 → 大圈"}）。本局是 <b>${sharingName()}</b>，同色对 ${pair.join(" / ")} 中只有 <b>${R.interceptForRole(s, role)} 点</b>在放${R.cloneSkillType(R.interceptForRole(s, role), s.sharingAt)}。`, tip: "先看自己的伪人组决定线型，再在同色对里找正在放这种线的分身。A–1、B–2、C–3、D–4 同色。" }];
        state.resolveHints = [{ ...R.pointAt(R.CLONE_R, R.interceptForRole(s, role)), r: 38, label: "你的接线分身" }];
        break;
      }
      case "comboDodge": {
        state.world = "blue"; state.layout = "arena"; state.showDuration = 3.8;
        const anchors = R.comboAnchors(s.verticalAt), caps = [4, 4], map = {};
        ROLE_IDS.forEach((r) => {
          const p = state.party[r], d0 = R.dist(p, anchors[0]), d1 = R.dist(p, anchors[1]); let k = d0 <= d1 ? 0 : 1; if (caps[k] <= 0) k = 1 - k; caps[k]--; map[r] = { ...anchors[k] };
        });
        assignAnchors(map, { speed: 760, spread: 17, label: "进安全区", movingLabel: "躲剑击" }); freezeParty("看出招");
        state.questions = [{ id: "combo-safe", showDuration: 3.8, resolveDuration: 1.05, moveOnResolve: true,
          prompt: "橙色预兆即将生效。<b>你的正确安全区</b>是哪一个？", layout: "grid2", options: ZONE_OPTIONS, correctId: s.verticalAt === "A" ? "upper14" : "lower23",
          title: "选错了力量喷涌的安全区", failReason: `本局 <b>${s.verticalAt} 点放上下刀</b>：${s.verticalAt === "A" ? "A 向正上、正下竖喷，C 向左、正右横喷；四片 90° 扇形之外，只有上方 1、4 点方向的暗色口袋安全。" : "C 向正上、正下竖喷，A 向正左、正右横喷；四片 90° 扇形之外，只有下方 2、3 点方向的暗色口袋安全。"}中央橙色圆是蛇踢钢铁。`, tip: "A 上下 → 「1、4 点上安全」；C 上下 → 「2、3 外躲钢铁」。不要选中央，也不要选橙色扇形内的位置。" }];
        state.resolveHints = anchors.map((a) => ({ ...a, r: 57, label: "暗色安全口袋" }));
        break;
      }
      case "towerAssign": {
        state.world = "blue"; state.layout = "platforms"; state.showDuration = 4.8;
        const start = {}; ROLE_IDS.forEach((r) => { start[r] = R.preSlotPos(r); }); placeAll(start);
        const map = {}; ROLE_IDS.forEach((r) => { map[r] = R.finalSlotPos(r, s.lightGroup); });
        assignAnchors(map, { speed: 820, spread: 0, label: myAssigned.swapped ? "搭档换位" : "踩最终塔位", movingLabel: myAssigned.swapped ? "换位中" : "就位中" }); freezeParty("看光点名");
        state.questions = [{ id: "tower-final", showDuration: 4.8, resolveDuration: 1.02, moveOnResolve: true,
          prompt: `境中奇奥点了 <b>${s.lightGroup === "TN" ? "4TN（坦克 / 治疗）" : "4DPS（输出）"}</b>。作为 <b>${role}</b>，你最终应踩哪座塔？`, layout: "grid2", options: TOWER_OPTIONS, correctId: myAssigned.slot,
          title: "选错了自己的最终塔位", failReason: `${myAssigned.swapped ? "你的预站位是三属性塔，被光点名后必须与搭档换到单属性塔。" : "根据光点名与预站位，你的最终塔位是固定的。"}你的最终塔位是 <b>${myFinal.platform === "W" ? "西侧 D 方向平台" : "东侧 B 方向平台"} ${R.TOWER_INFO[myFinal.type].name}</b>。`, tip: "被点光者只能踩单属性塔（土 / 火）。若三属性塔上的人被点光，就与同列搭档换位：MT↔D1、H1↔D3、ST↔D2、H2↔D4。" }];
        state.resolveHints = [{ ...state.expectedPos[role], r: 37, label: "你的最终塔位" }];
        break;
      }
      case "volley": {
        state.world = "green"; state.layout = "arena";
        const start = {}; ROLE_IDS.forEach((r) => { start[r] = R.finalSlotPos(r, s.lightGroup); }); placeAll(start);
        state.questions = [0, 1, 2, 3].map((round) => {
          const vp = R.volleyPositionFor(s, role, round), plan = R.volleyPlan(s.sharingAt)[round];
          const correctId = vp.isBigCarrier ? (vp.right ? "edgeR" : "edgeL") : (vp.right ? "stackR" : "stackL");
          return { id: `volley-${round}`, round, showDuration: round === 0 ? 2.4 : 1.8, resolveDuration: .88, moveOnResolve: true,
            prompt: `第 ${round + 1} 轮：${plan.pair.join("、")} 点 → <b>${plan.type}</b>。你是接 <b>${vp.line} 点线</b>的 ${role}（${vp.right ? "右半场 A1B2" : "左半场 C3D4"}），应站在哪里？`, layout: "grid2", options: STACK_OPTIONS, correctId,
            title: `第 ${round + 1} 轮站位选错`, failReason: `本轮 ${plan.pair.join("、")} 放 <b>${plan.type}</b>。你接了 ${vp.line} 点线，属于${vp.right ? "右半场 A1B2 → 1 点附近集合，大圈出到 2 点外" : "左半场 C3D4 → 4 点附近集合，大圈出到 3 点外"}。${vp.isBigCarrier ? "你是本轮的大圈持有者，必须出人群贴边。" : plan.type === "大圈" ? "你不是本轮的大圈持有者，继续留在分摊点。" : "分摊轮没有大圈，所有人留在本方集合点。"}`, tip: `四轮固定顺序：${R.volleyMacro(s.sharingAt).join(" → ")}。只有大圈持有者轮到自己时出人群；其余时间留在本半场集合点。` };
        });
        state.resolveHints = [];
        break;
      }
      case "towerSoak": {
        state.world = "blue"; state.layout = "platforms"; state.showDuration = 2.8;
        const start = {}; ROLE_IDS.forEach((r) => { start[r] = R.volleyPositionFor(s, r, 3).anchor; }); placeAll(start);
        const map = {}; ROLE_IDS.forEach((r) => { map[r] = R.finalSlotPos(r, s.lightGroup); });
        assignAnchors(map, { speed: 960, spread: 0, label: "回最终塔位", movingLabel: "回塔位" }); freezeParty("落塔预告");
        state.questions = [{ id: "tower-return", showDuration: 2.8, resolveDuration: .96, moveOnResolve: true,
          prompt: "蓝世界落塔将至。四轮结束后，你应该回到哪座塔？", layout: "grid2", options: TOWER_OPTIONS, correctId: myAssigned.slot,
          title: "回错了塔位", failReason: `四轮分摊结束，所有人要回到自己的<b>最终塔位</b>。你是 <b>${myFinal.platform === "W" ? "西侧 D 方向平台" : "东侧 B 方向平台"} ${R.TOWER_INFO[myFinal.type].name}</b>；${myAssigned.swapped ? "这与你最初预站位不同，因为搭档做了换位。" : "与预站位相同，不需要换位。"}`, tip: "被点光与未点光的人搭档同换；换位只在同平台同列之间。记住自己最终是风 / 土 / 火 / 暗哪一座。" }];
        state.resolveHints = [{ ...state.expectedPos[role], r: 37, label: "回到最终塔位" }];
        break;
      }
      case "towerEffect": {
        state.world = "blue"; state.layout = "platforms"; state.showDuration = 3.0;
        const finalMap = {}; ROLE_IDS.forEach((r) => { finalMap[r] = R.finalSlotPos(r, s.lightGroup); }); placeAll(finalMap);
        state.effect = { type: myInfo.type, finalMap, darkMoved: false, launched: false };
        state.effectRoles = {}; ROLE_IDS.forEach((r) => { state.effectRoles[r] = R.guideInfoFor(r, s.lightGroup); });
        const actionMap = {}; ROLE_IDS.forEach((r) => { const inf = state.effectRoles[r]; actionMap[r] = inf.type === "fire" ? { ...finalMap[r] } : { ...inf.anchor }; });
        const effectLabel = (r) => { const tp = state.effectRoles[r].type; return tp === "wind" ? "被击飞" : tp === "earth" ? "躲石笋" : tp === "dark" ? "引导激光" : "原地处理热病"; };
        const effectMoving = (r) => { const tp = state.effectRoles[r].type; return tp === "wind" ? "被击飞" : tp === "earth" ? "躲石笋" : tp === "dark" ? "引导中" : "原地"; };
        assignAnchors(actionMap, { speed: 880, spread: 14, label: effectLabel, movingLabel: effectMoving }); freezeParty("看塔效果");
        const byType = {
          fire: { prompt: "你脚下是<b>火塔</b>，身上出现【热病】。接下来正确的处理是？", options: [O("stay", "原地不动", "等热病读条结束再跑", "停"), O("leave", "立刻离开塔位", "塔已经结算，可以走", "走"), O("jump", "原地跳跃躲开", "跳跃不能解除热病", "跳"), O("stack", "跑向人群中央", "把热病带进人群", "聚")], correctId: "stay", fail: "热病期间一旦移动，会被热病反噬。火塔结算后要原地不动，等负面状态结束。", tip: "火塔 = 热病禁动。先停住，热病过后才进入远近震雷引导。" },
          earth: { prompt: "你是<b>土塔</b>玩家，塔位脚下亮起橙色预警。正确做法是？", options: [O("leave", "立刻离开塔位", "避开脚下的延迟石笋范围", "离"), O("stay", "原地不动等它爆炸", "延迟石笋会落在塔位上", "守"), O("toward", "跑向塔的中心贴紧", "范围覆盖塔位中央", "进"), O("jump", "原地起跳硬吃", "石笋仍然判定", "跳")], correctId: "leave", fail: "土塔会留下延迟触发的橙色石笋圈，必须立刻离开塔位，而不是站在原地硬吃。", tip: "土塔 = 延迟石笋，立刻离开塔位。离开后按自己的远程/近战引导位站位。" },
          wind: { prompt: "你是<b>风塔</b>玩家，读条结束时风会把你击飞并带【远雷】。应如何落位？", options: [O("windLanding", "被击飞到对面平台，靠 BOSS 目标圈站位", "带着远雷远离人群", "风"), O("stay", "留在己方风塔不动", "风会强制击飞", "留"), O("rangedOuter", "去己方平台最外侧", "方向相反且远离引导点", "外"), O("center", "去中央 BOSS 脚下", "会被近战与 AOE 波及", "中")], correctId: "windLanding", fail: "风塔会自动把玩家击飞到<b>对面平台</b>，并附带<b>远雷</b>：落地后要靠对面平台 BOSS 目标圈，带着雷远离人群。", tip: "风塔 = 被击飞到对面平台，靠 BOSS 引导远雷。无需自己跑过去，落点会自动把你送过去。" },
          dark: { prompt: "你是<b>暗塔</b>玩家，身上有【死宣】。正确的引导方式是？", options: [O("darkNear", "让治疗驱散前先朝场外引导激光，随后靠近 BOSS 引导近雷", "死宣激光朝场外，近雷贴 BOSS", "暗"), O("center", "面向人群中心让激光扫过队友", "会打到人群", "中"), O("outer", "一直站在己方平台最外侧", "近雷需要靠近 BOSS", "外"), O("stay", "留在暗塔不动", "激光方向不对且没处理近雷", "停")], correctId: "darkNear", fail: "暗塔附带光暗雷与需要治疗驱散的【死宣】。死宣激光要朝<b>场外</b>引导，避免扫到队友；随后要移动到己方平台靠 BOSS 的内侧引导<b>近雷</b>。", tip: "暗塔 = 死宣激光朝场外引，随后靠 BOSS 引近雷。治疗会按顺序完成驱散。" },
        }[myInfo.type];
        state.questions = [{ id: "tower-handle", showDuration: 3.0, resolveDuration: 1.12, moveOnResolve: true,
          prompt: byType.prompt, layout: "stack", options: byType.options, correctId: byType.correctId, title: "塔效果处理选错", failReason: byType.fail, tip: byType.tip }];
        state.resolveHints = myInfo.type === "fire" ? [] : [{ ...state.expectedPos[role], r: 42, label: myInfo.type === "wind" ? "远雷引导落点" : myInfo.type === "earth" ? "离开石笋后的引导位" : "暗塔引导位" }];
        break;
      }
      case "rangeGuide": {
        state.world = "blue"; state.layout = "platforms"; state.showDuration = 3.0;
        const start = {}; ROLE_IDS.forEach((r) => { const inf = R.guideInfoFor(r, s.lightGroup); start[r] = inf.type === "wind" ? { ...inf.anchor } : R.finalSlotPos(r, s.lightGroup); }); placeAll(start);
        const map = {}; ROLE_IDS.forEach((r) => { map[r] = { ...R.guideInfoFor(r, s.lightGroup).anchor }; });
        assignAnchors(map, { speed: 900, spread: 16, label: "远近引导", movingLabel: "去引导位" }); freezeParty("看远近震雷");
        state.questions = [{ id: "guide-point", showDuration: 3.0, resolveDuration: 1.05, moveOnResolve: true,
          prompt: `你是 <b>${role}</b>（${ROLE[role].ranged ? "远程" : "近战"}，踩 <b>${myInfo.tower.name}</b>）。远近震雷判定前，应去哪个引导位？`, layout: "stack", options: GUIDE_OPTIONS, correctId: myInfo.kind,
          title: "引导站位选错", failReason: myInfo.type === "wind" ? "风塔带的是<b>远雷</b>：你会被击飞到对面平台，在对面靠 BOSS 的目标圈处落位，把雷带离人群。" : myInfo.type === "dark" ? "暗塔带的是<b>近雷</b>：要靠近 BOSS，才能让近雷排到安全位置；你应去己方平台内侧的暗塔引导点。" : `火 / 土塔不看塔，看站位者：你属于<b>${ROLE[role].ranged ? "远程" : "近战"}</b>，应去己方平台${ROLE[role].ranged ? "外侧" : "靠 BOSS 的内侧"}，而不是只记塔的颜色。`, tip: "风 → 对面平台靠 BOSS（远雷）；暗 → 己方内侧靠 BOSS（近雷）；火 / 土 → 远程去外侧、近战去内侧。" }];
        state.resolveHints = [{ ...state.expectedPos[role], r: 40, label: myInfo.title.split(" · ")[0] + "引导位" }];
        break;
      }
      case "blackhole": {
        state.world = "blue"; state.layout = "platforms"; state.showDuration = 7.6; state.duration = 7.6;
        freezeParty("观察黑洞"); learn("absorbedSkill"); learn("safePlatform"); learn("finalMode");
        break;
      }
      case "reprisal1": {
        state.world = "green"; state.layout = "arena"; state.showDuration = 3.4;
        resetInitialPositions();
        const map = {}; ROLE_IDS.forEach((r) => { map[r] = { ...R.reprisalPosition(s.firstBatch, 1, r).anchor }; });
        assignAnchors(map, { speed: 820, spread: 18, label: "外侧分摊", movingLabel: "去外侧集合" }); freezeParty("观察影子");
        const rp = R.reprisalPosition(s.firstBatch, 1, role), group = R.MT_GROUP.includes(role) ? "MT" : "ST";
        state.questions = [{ id: "reprisal1-point", showDuration: 3.4, resolveDuration: .98, moveOnResolve: true,
          prompt: `时空重现·第一轮先复读 <b>${R.parityName(s.firstBatch)}</b> 伪人。作为 <b>${group} 组</b>的 ${role}，红圈变大时你要去哪个点外侧？`, layout: "grid4", options: OUTER_OPTIONS, correctId: rp.mark,
          title: "第一轮影子集合点选错", failReason: `本局先出现的是 <b>${R.parityName(s.firstBatch)}</b>伪人。第一轮 MT 组去 <b>${s.firstBatch === "card" ? "A" : "4"} 点外侧</b>，ST 组去 <b>${s.firstBatch === "card" ? "B" : "3"} 点外侧</b>；你属于 ${group} 组，应去 <b>${rp.mark} 点外侧</b>。`, tip: "先正点 → 第一轮 MT 去 A 外、ST 去 B 外；先斜点 → 第一轮 MT 去 4 外、ST 去 3 外。第二轮交换正斜。" }];
        state.resolveHints = [{ ...state.expectedPos[role], r: 54, label: "你的外侧集合点" }];
        break;
      }
      case "blueDodge": {
        state.world = "blue"; state.layout = "platforms"; state.showDuration = 4.2;
        const start = {}; ROLE_IDS.forEach((r) => { const pf = R.PLATFORM[ROLE[r].platform]; start[r] = { x: pf.x, y: pf.y }; }); placeAll(start);
        const info = R.fanCloneInfo(s), targets = R.blueDodgeTargets(s), assign = {};
        ROLE_IDS.forEach((r, i) => { assign[r] = { ...(info.verticalAbsorbed ? targets[i % 2] : targets[0]) }; });
        assignAnchors(assign, { speed: 880, spread: info.verticalAbsorbed ? 20 : 36, label: "平台扇形安全区", movingLabel: "进扇形安全区" }); freezeParty("看平台扇形");
        const otherLabel = info.safePlatform === "W" ? "B 方向（东）钢铁平台" : "D 方向（西）钢铁平台";
        state.questions = [{ id: "platform-safe", showDuration: 4.2, resolveDuration: 1.1, moveOnResolve: true,
          prompt: "剩余两只分身再次施放技能。哪一个才是<b>你的正确安全区</b>？", layout: "stack", options: [
            O("fanSides", `${info.safePlatformLabel} · 站在分身的左侧或右侧`, "扇形平台 · 左右两侧安全", "侧"), O("fanRing", `${info.safePlatformLabel} · 进入 BOSS 目标圈内`, "扇形平台 · 目标圈内安全", "圈"),
            O("steelSides", `${otherLabel} · 分身左右两侧`, "钢铁分身所在平台整块危险", "错"), O("steelRing", `${otherLabel} · BOSS 目标圈内`, "钢铁分身所在平台整块危险", "错")], correctId: info.verticalAbsorbed ? "fanSides" : "fanRing",
          title: "平台扇形安全区选错", failReason: info.verticalAbsorbed ? `上下刀分身被黑洞吸走 → 剩余的是<b>左右刀扇形</b>。先去扇形分身飞去的 <b>${info.safePlatformLabel}</b>，再站到它的<b>左侧或右侧</b>。另一座是钢铁分身平台，整块都不安全。` : `上下刀分身没有被吸走 → 剩余分身放<b>上下刀</b>。先去扇形分身飞去的 <b>${info.safePlatformLabel}</b>，再躲进<b>中央 BOSS 目标圈内</b>。另一座钢铁分身平台整块危险。`, tip: "记忆⑤：剩余扇形分身飞去的平台才有安全区。记忆④：上下刀被吸 → 两侧安全；上下刀没被吸 → 目标圈安全。" }];
        state.resolveHints = info.verticalAbsorbed ? targets.map((a, i) => ({ ...a, r: 58, label: i === 0 ? "分身一侧" : "分身另一侧" })) : [{ x: 0, y: 0, r: R.BOSS_RING_R, kind: "region", label: "目标圈内 · 靠安全平台一侧" }];
        state.blueTargets = targets;
        break;
      }
      case "reprisal2": {
        state.world = "green"; state.layout = "arena"; state.showDuration = 3.4;
        const map = {}; ROLE_IDS.forEach((r) => { map[r] = { ...R.reprisalPosition(s.firstBatch, 2, r).anchor }; });
        assignAnchors(map, { speed: 900, spread: 18, label: "第二轮外侧分摊", movingLabel: "去第二轮外侧" }); freezeParty("观察第二轮影子");
        const rp = R.reprisalPosition(s.firstBatch, 2, role), group = R.MT_GROUP.includes(role) ? "MT" : "ST", secondParity = s.firstBatch === "card" ? "diag" : "card";
        state.questions = [{ id: "reprisal2-point", showDuration: 3.4, resolveDuration: 1.0, moveOnResolve: true,
          prompt: `时空重现·第二轮先复读 <b>${R.parityName(secondParity)}</b> 伪人。作为 <b>${group} 组</b>的 ${role}，这次去哪个点外侧？`, layout: "grid4", options: OUTER_OPTIONS, correctId: rp.mark,
          title: "第二轮影子集合点选错", failReason: `第二轮与第一轮相反，先复读的是 <b>${R.parityName(secondParity)}</b>伪人。第二轮 MT 组去 <b>${secondParity === "card" ? "A" : "4"} 点外侧</b>，ST 组去 <b>${secondParity === "card" ? "B" : "3"} 点外侧</b>；你属于 ${group} 组，应去 <b>${rp.mark} 点外侧</b>。`, tip: "两轮正斜相反。先正点：第一轮 A/B，第二轮 4/3；先斜点：第一轮 4/3，第二轮 A/B。MT 永远取每轮组内偏西的那个。" }];
        state.resolveHints = [{ ...state.expectedPos[role], r: 54, label: "第二轮外侧集合点" }];
        break;
      }
      case "finalDodge": {
        state.world = "green"; state.layout = "arena"; state.showDuration = 4.0;
        const sides = s.absorbed === s.verticalAt, map = {};
        ROLE_IDS.forEach((r, i) => { map[r] = sides ? { ...R.FINAL_SIDE_ANCHORS[i % 2] } : { x: 0, y: 0 }; });
        assignAnchors(map, { speed: 880, spread: sides ? 20 : 46, label: sides ? "北侧分身两翼" : "进入目标圈", movingLabel: sides ? "去两翼" : "进目标圈" }); freezeParty("看最终扇形");
        state.questions = [{ id: "final-safe", showDuration: 4.0, resolveDuration: 1.08, moveOnResolve: true,
          prompt: "北侧被黑洞放出的分身固定面向正南，释放最后一次扇形。你应该躲到哪里？", layout: "stack", options: [
            O("sides", "北侧分身的左侧或右侧（两翼）", "站到扇形射线以外", "翼"), O("ring", "中央 BOSS 目标圈内", "躲进中央的安全法则", "圈"), O("front", "北侧分身正前方的扇形内", "会被面向正南的扇形命中", "前"), O("far", "任意角落都安全", "其他位置仍在判定里", "远")], correctId: sides ? "sides" : "ring",
          title: "最终扇形安全法则选错", failReason: sides ? "上下刀分身被吸入黑洞 → 之后两只分身都按<b>两侧安全</b>处理。北侧分身固定面向正南，所以站在它的<b>左侧或右侧</b>两只侧翼，不要站在它正前方，也不要进中央。" : "上下刀分身没被吸入黑洞 → 之后两只分身都按<b>目标圈安全</b>处理。北侧分身固定面向正南，放的是上下刀，请躲进<b>中央 BOSS 目标圈内</b>。", tip: "记忆④：上下刀被吸 → 两侧安全；没被吸 → 目标圈安全。最终北侧分身一定面向正南，所以两侧就是它的左、右两翼。" }];
        state.resolveHints = sides ? R.FINAL_SIDE_ANCHORS.map((a) => ({ ...a, r: 62, label: "分身侧翼" })) : [{ x: 0, y: 0, r: R.BOSS_RING_R, kind: "region", label: "BOSS 目标圈" }];
        break;
      }
      case "ending": {
        state.world = "ending"; state.layout = "arena"; state.showDuration = 1.6; state.duration = 1.6;
        freezeParty("过本"); state.finished = false; state.victoryShown = false; state.flash = .72;
        ["firstBatch", "ghostAt", "storedType", "verticalAt", "sharingAt", "assignedLine", "volleyMacro", "lightGroup", "finalSlots", "absorbedSkill", "safePlatform", "finalMode"].forEach((k) => { state.learned[k] = true; });
        break;
      }
    }
    if (state.questions.length) state.question = state.questions[0];
    if (id === "volley") setupVolleyQuizRound(0, true);
    state.showDuration = state.question && state.question.showDuration > 0 ? state.question.showDuration : state.showDuration;
    state.duration = state.showDuration;
    refreshPanels(); applyWorldUI();
  }

  function setupVolleyQuizRound(round, initial) {
    const s = state.scenario;
    state.round = round; state.roundPos = {}; state.resolveHints = [];
    const full = {};
    ROLE_IDS.forEach((r) => {
      const pos = R.volleyPositionFor(s, r, round); state.roundPos[r] = pos; full[r] = { x: pos.anchor.x, y: pos.anchor.y };
      state.party[r].stateLabel = pos.isBigCarrier ? "贴边放圈" : (pos.type === "分摊" ? "留在分摊点" : "留在集合点");
    });
    assignAnchors(full, { speed: 900, spread: 17, label: (r) => state.roundPos[r].isBigCarrier ? "出人群放圈" : "留在集合点", movingLabel: "跑向本轮站位" });
    freezeParty("看本轮范围");
    state.questions.forEach((q) => { if (q.round === round) q.correctId = state.roundPos[state.role].isBigCarrier ? (state.roundPos[state.role].right ? "edgeR" : "edgeL") : (state.roundPos[state.role].right ? "stackR" : "stackL"); });
    state.volleyMarkPositions = {}; ROLE_IDS.forEach((r) => { state.volleyMarkPositions[r] = { ...state.roundPos[r].anchor }; });
    state.resolveHints = state.mode === "open" ? [{ ...R.volleyPositionFor(s, state.role, round).anchor, r: 47, label: state.roundPos[state.role].isBigCarrier ? "贴边放圈" : (state.roundPos[state.role].right ? "1 点附近集合" : "4 点附近集合") }] : [];
    if (!initial) state.flash = Math.max(state.flash, .12);
  }

  function beginQuestionShow(qIndex) {
    state.qIndex = qIndex; state.question = state.questions[qIndex]; state.phase = "show"; state.phaseTime = 0; state.lastChoice = null; state.hints = [];
    if (state.task === "ghost") state.ghostPhase = qIndex === 0 ? "observe" : "locate";
    if (state.task === "volley") { setupVolleyQuizRound(state.question.round); state.round = state.question.round; }
    state.showDuration = state.question.showDuration; state.duration = state.showDuration; state.timed = state.showDuration > 0;
    state.taskTime = state.taskTime || 0;
    refreshPanels();
    if (state.question.showDuration <= 0) enterChoose();
  }
  function enterChoose() {
    state.phase = "choose"; state.phaseTime = 0; state.hints = []; state.timed = false; state.duration = 0;
    if (state.task === "ghost" && state.qIndex === 0) state.ghostPhase = "recall";
    state.flash = Math.max(state.flash, .16);
    refreshPanels();
  }
  function optionById(q, id) { return q.options.find((o) => o.id === id); }
  function submitAnswer(choiceId, automatic = false) {
    if (!state || state.paused || state.phase !== "choose" || !state.question) return;
    const q = state.question, picked = optionById(q, choiceId);
    if (!picked) return;
    state.lastChoice = choiceId;
    if (choiceId !== q.correctId) {
      if (state.autopilot || automatic) return;
      const right = optionById(q, q.correctId);
      return failTask({ title: q.title, reason: q.failReason, actual: picked.label, correct: right.label, tip: q.tip });
    }
    if (q.id === "ghost-order") { learn("firstBatch"); state.ghostPhase = "locate"; }
    else if (q.id === "ghost-locate") { learn("ghostAt"); learn("storedType"); state.ghostPhase = "placed"; }
    else if (q.id === "intercept-line") { learn("sharingAt"); learn("assignedLine"); }
    else if (q.id === "tower-final") { learn("lightGroup"); learn("finalSlots"); }
    else if (q.id.startsWith("volley-")) { learn("volleyMacro"); state.results.push({ task: "volley", step: 5, label: `第 ${state.qIndex + 1} 轮 · ${R.volleyMacro(state.scenario.sharingAt)[state.qIndex]}` }); }
    state.phase = "resolve"; state.phaseTime = 0;
    state.hints = state.mode === "open" ? (state.resolveHints || []).map((h) => ({ ...h })) : [];
    if (state.task === "ghost" && state.qIndex === 0 && state.mode === "open") state.hints = [{ ...state.ghostAnchors[state.role], r: 35, label: "你的伪人附近" }];
    state.flash = Math.max(state.flash, .2);
    refreshPanels();
  }
  function failTask(info) {
    if (!state || state.autopilot) return;
    state.fails++; state.mistakes.push({ task: state.task, round: state.round, title: info.title, reason: info.reason });
    state.paused = true; state.modal = "fail"; state.lastFailure = info;
    el.statFails.textContent = state.fails;
    el.modalCard.className = "modal-card fail";
    el.modalCard.innerHTML = `<div class="modal-kicker">CHOICE FAILED · 这题选错了</div>
      <h2 class="modal-title">${info.title || "这次选错了"}</h2>
      <p class="modal-lead">别担心，选择题就是用来把机制记牢的。看懂这一处，再试一次。</p>
      <div class="verdict-box bad"><h4>为什么不对</h4><p>${info.reason}</p></div>
      <div class="verdict-arrow"><span class="you">你的选择：${info.actual}</span><i>→</i><span class="right">正确答案：${info.correct}</span></div>
      <div class="verdict-box"><h4>记住这一条</h4><p>${info.tip || ""}</p></div>
      <div class="modal-actions"><button class="btn btn-primary" data-action="retry">重做本关</button><button class="btn btn-soft" data-action="open-guide">打开机制图鉴</button><button class="btn btn-text" data-action="home">返回选角</button></div>
      <p class="modal-hint">重做不会更换本局随机种子；本关的高亮提示与问题会从头开始。</p>`;
    el.modalRoot.classList.remove("hidden");
  }
  function retryCurrentTask() { hideModal(); state.paused = false; state.modal = null; state.flash = .35; enterTask(state.task); }

  function rankFor(fails) {
    if (fails === 0) return { grade: "极", title: "零失误 · 机制全通", note: "每个环节都一次选对，九步时间轴已经变成清楚的肌肉记忆。" };
    if (fails <= 2) return { grade: "优", title: "稳健通关 · 思路清晰", note: "只错了一点细节，再看一遍错题提示就能做到无伤。" };
    if (fails <= 5) return { grade: "良", title: "渐入佳境 · 机制已通", note: "已经能独立判断大部分安全区，多练两局记住循环与站位。" };
    return { grade: "修", title: "在试错中成长", note: "每道错题都揭晓了一条记忆点。熟悉后可以再挑战闭卷。" };
  }
  const RESULT_ROWS = ["ghost", "bluePreview", "intercept", "comboDodge", "towerAssign", "volley", "towerSoak", "towerEffect", "rangeGuide", "reprisal1", "blueDodge", "reprisal2", "finalDodge"];
  const REVIEW_LABEL = { ghost: "① 辨认红灵", bluePreview: "② 蓝刀高亮", intercept: "③ 八分身接线", comboDodge: "④ 剑击安全区", towerAssign: "④ 换位选塔", volley: "⑤ 四轮分摊/大圈", towerSoak: "⑥ 返回塔位", towerEffect: "⑥ 塔效果", rangeGuide: "⑥ 远近引导", reprisal1: "⑦ 第一轮影子", blueDodge: "⑧ 平台扇形", reprisal2: "⑨ 第二轮影子", finalDodge: "⑨ 最终扇形" };
  function reviewFor(task) {
    const stepMap = { towerSoak: "towerAssign", towerEffect: "towerAssign", rangeGuide: "towerAssign" };
    const here = state.mistakes.filter((m) => m.task === task || (stepMap[task] && m.task === stepMap[task]));
    return here.length ? { bad: true, note: `重做 ${here.length} 次` } : { bad: false, note: "一次选对" };
  }
  function showVictory() {
    if (!state || state.modal === "victory") return;
    state.victoryShown = true; state.finished = true; state.paused = true; state.modal = "victory";
    const rk = rankFor(state.autopilot ? 0 : state.fails), t = state.scenario, role = state.role;
    const mm = Math.floor(state.elapsed / 60), ss = Math.floor(state.elapsed % 60);
    const rows = RESULT_ROWS.map((task) => {
      const rv = state.autopilot ? { bad: false, note: "自动演示" } : reviewFor(task);
      return `<div class="review-item${rv.bad ? " bad" : ""}"><i>${rv.bad ? "×" : "✓"}</i><span>${REVIEW_LABEL[task]}</span><b>${rv.note}</b></div>`;
    }).join("");
    const info = R.fanCloneInfo(t), myTower = R.TOWER_INFO[R.finalSlotPos(role, t.lightGroup).type];
    el.modalCard.className = "modal-card success";
    el.modalCard.innerHTML = `
      <div class="victory-hero"><div class="victory-seal">${state.autopilot ? "演" : "破"}</div>
        <div><div class="modal-kicker">IDYLLIC DREAM · COMPLETE</div><h2>${state.autopilot ? "自动演示完成" : "四运，破梦！"}</h2><p>境中奇梦的全屏光芒散去，林德布鲁姆的篇章翻到最后一页。<br>${state.autopilot ? "这一局由系统自动作答，完整展示了盗火改的选择题流程。" : "从红灵现身到北侧黑洞，你选对了每一个环节的安全区。"}</p></div>
      </div>
      <div class="victory-rank"><span class="grade">${state.autopilot ? "演" : rk.grade}</span><div><strong>${state.autopilot ? "盗火改 · 自动演示" : rk.title}</strong><small>${state.autopilot ? "可以返回选角，选择角色后亲自作答。" : rk.note}</small></div>
        <div class="vr-right"><div class="vr-stat"><b>${state.autopilot ? "0" : state.fails}</b><span>选错次数</span></div><div class="vr-stat"><b>${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}</b><span>演武用时</span></div><div class="vr-stat"><b>${role}</b><span>你的角色</span></div></div>
      </div>
      <div class="verdict-box good"><h4>本局随机世界线</h4><div class="fact-list">
        <span class="fact-chip">红灵顺序<b>${firstParityName()}</b></span><span class="fact-chip">分摊位置<b>${sharingName()}</b></span><span class="fact-chip">蓝刀<b>${t.verticalAt}放上下刀</b></span>
        <span class="fact-chip">你的接线<b>${R.interceptForRole(t, role)}点 · ${R.ghostSkillType(t.ghostAt[role])}</b></span><span class="fact-chip">光点名<b>${t.lightGroup === "TN" ? "4TN" : "4DPS"}</b></span>
        <span class="fact-chip">你的最终塔<b>${myTower.name}</b></span><span class="fact-chip">黑洞吸收<b>${t.absorbed}点 · ${info.verticalAbsorbed ? "上下刀" : "左右刀"}</b></span>
        <span class="fact-chip">安全平台<b>${platformShort(info.safePlatform)}</b></span><span class="fact-chip">最终安全法则<b>${info.verticalAbsorbed ? "两侧安全" : "目标圈安全"}</b></span></div>
      </div>
      <div class="verdict-box" style="margin-bottom:0"><h4>逐项复盘</h4><div class="review-grid">${rows}</div></div>
      ${state.mistakes.length ? `<details style="margin-top:10px"><summary style="cursor:pointer;color:#ffb0b8;font-size:11.5px;padding:4px 0">查看本局 ${state.mistakes.length} 次选错回顾</summary><div style="margin-top:7px;display:flex;flex-direction:column;gap:6px">${state.mistakes.map((m, i) => `<div class="verdict-box bad" style="margin:0;padding:8px 11px"><h4>${i + 1}. ${m.title}</h4><p>${m.reason}</p></div>`).join("")}</div></details>` : ""}
      <div class="modal-actions"><button class="btn btn-primary" data-action="new-run">${state.autopilot ? "亲自作答 · 返回选角" : "再来一局 · 新随机"}</button><button class="btn btn-ghost" data-action="review-guide">复盘机制图鉴</button>
      ${state.autopilot ? `<button class="btn btn-soft" data-action="demo-again">再自动演示一次</button>` : `<button class="btn btn-soft" data-action="retry-same">用同一局重练</button>`}</div>`;
    el.modalRoot.classList.remove("hidden");
  }

  // ── 每帧更新：show 高亮 → choose 等待点选 → resolve 自动跑位 ──
  function update(dt) {
    if (!state || state.paused || state.finished || !state.running) return;
    if (state.task !== "ending") state.elapsed += dt;
    state.flash = Math.max(0, state.flash - dt * 2.2);
    state.taskTime += dt;
    if (state.task === "ending") {
      state.phaseTime += dt;
      if (state.phaseTime >= state.showDuration) showVictory();
      return;
    }
    updateParty(dt);
    if (state.phase === "show") {
      state.phaseTime += dt;
      const wait = state.questions.length && state.question ? state.question.showDuration : state.showDuration;
      if (state.phaseTime >= wait) { if (state.questions.length) enterChoose(); else finishAutoTask(); }
    } else if (state.phase === "choose") {
      state.phaseTime += dt;
      if (state.autopilot && state.phaseTime >= FREE_CHOICE_DELAY && state.question) submitAnswer(state.question.correctId, true);
    } else if (state.phase === "resolve") {
      state.phaseTime += dt;
      if (state.task === "towerEffect" && state.effect) state.effect.windDone = state.phaseTime > .32;
      if (state.phaseTime >= (state.question ? state.question.resolveDuration : .8)) advanceQuestion();
    }
  }
  function finishAutoTask() {
    if (state.task === "bluePreview") { state.flash = Math.max(state.flash, .3); completeTask(); }
    else if (state.task === "blackhole") { state.flash = Math.max(state.flash, .38); completeTask(); }
  }
  function advanceQuestion() {
    if (state.qIndex + 1 < state.questions.length) beginQuestionShow(state.qIndex + 1);
    else completeTask();
  }
  const RESULT_LABELS = {
    ghost: "辨认两批红灵与自己的伪人", bluePreview: "观察力量喷涌与蛇踢高亮", intercept: "判断接线分身", comboDodge: "选择组合技安全区", towerAssign: "选择光易伤后的最终塔",
    towerSoak: "返回最终塔位", towerEffect: "选择塔效果处理", rangeGuide: "选择远近震雷引导位", blackhole: "观察空间裂断", reprisal1: "第一轮时空重现集合点", blueDodge: "选择平台扇形安全区",
    reprisal2: "第二轮时空重现集合点", finalDodge: "选择北侧最终扇形安全区",
  };
  function completeTask() {
    const task = state.task;
    if (task !== "volley" && RESULT_LABELS[task]) state.results.push({ task, step: TASK_STEP[task], label: RESULT_LABELS[task] });
    const i = TASK_ORDER.indexOf(task); state.flash = Math.max(state.flash, .3);
    if (i < TASK_ORDER.length - 1) enterTask(TASK_ORDER[i + 1]);
  }

  // ── 界面与题目渲染 ────────────────────────────────────────
  function applyWorldUI() {
    el.arenaShell.classList.remove("world-green", "world-blue", "world-ending"); el.arenaShell.classList.add(`world-${state.world}`);
    el.worldStat.classList.remove("blue", "ending"); if (state.world === "blue") el.worldStat.classList.add("blue"); if (state.world === "ending") el.worldStat.classList.add("ending");
    el.worldName.textContent = state.world === "green" ? "绿世界" : state.world === "blue" ? "蓝世界" : "境中奇梦";
    el.worldTag.textContent = state.world === "green" ? "绿世界" : state.world === "blue" ? "蓝世界" : "境中奇梦";
    el.worldSubTag.textContent = state.world === "green" ? "GREEN WORLD · 赤红利齿与影子" : state.world === "blue" ? "BLUE WORLD · 预兆与双塔" : "IDYLLIC DREAM · 破梦";
    el.statRole.textContent = state.role; el.statFails.textContent = state.fails;
    el.statMode.textContent = `${state.mode === "open" ? "开卷" : "闭卷"}${state.autopilot ? " · 自动" : " · 选择题"}`;
  }
  function renderRoleBanner() {
    const r = ROLE[state.role], rc = R.ROLE_COLOR[state.role];
    el.roleBanner.style.setProperty("--rc", rc);
    el.roleBanner.innerHTML = `<div class="rb-icon">${ICONS[state.role]}</div><div class="rb-text"><h3>${state.role}<small>${r.job}</small></h3><p>${r.desc}</p></div>
      <div class="rb-tags"><span class="rb-tag gold">${R.raidGroupOf(state.role)}</span><span class="rb-tag">${r.ranged ? "远程位" : "近战位"}</span><span class="rb-tag">选择题</span></div>`;
  }
  function optionsHtml(q) {
    return `<div class="quiz-options quiz-${q.layout || "stack"}">${q.options.map((o, i) => `<button class="quiz-option" data-choice="${o.id}" title="选择 ${o.label}">
      <span class="qo-num">${i + 1}</span><span class="qo-icon">${o.icon || "◆"}</span><span class="qo-text"><b>${o.label}</b><small>${o.sub || ""}</small></span><span class="qo-key">${i + 1}</span></button>`).join("")}</div>
      <p class="quiz-foot">先看高亮，再点选正确的一项${state.autopilot ? "；当前为自动演示，系统会替你选择。" : "。也可以按数字键 1–9。"}</p>`;
  }
  function buildTaskView() {
    const s = state.scenario, role = state.role, task = state.task, q = state.question, myInfo = R.guideInfoFor(role, s.lightGroup);
    const base = { title: "", skillTag: "", worldTag: "", castName: "", castIcon: "◆", castStyle: "", timerLabel: "高亮提示剩余", brief: "", legend: "", showTitle: "先看高亮特效", showDetail: "", calloutIcon: role, calloutRole: role, hasTimer: false };
    switch (task) {
      case "ghost": {
        base.title = "模仿细胞"; base.skillTag = "记忆① · 红色伪人"; base.worldTag = "绿世界"; base.castName = state.ghostPhase === "recall" ? "回忆刷新顺序" : "模仿细胞 · 红色伪人"; base.castIcon = "✦"; base.castStyle = "observation";
        base.brief = "四运开场，Boss 会分两批召唤八只醒目的<b>红色伪人</b>：每批四只同时出现并连线各自主人，第一批隐去后才出现第二批。先看高亮，再判断刷新顺序并找到自己的伪人。";
        base.legend = '<span class="lg"><i class="gold"></i>红色伪人</span>　<span class="lg"><i class="safe"></i>金色虚线 = 连到你</span>';
        if (state.ghostPhase === "recall") { base.showTitle = "凭记忆作答：哪一组红灵先亮？"; base.showDetail = "两批红灵已经依次隐去。现在场上不再显示提示，请看右侧选项选出本局先出现的是哪组四点。"; base.hasTimer = false; }
        else if (state.ghostPhase === "locate") { base.showTitle = "顺藤摸瓜：找到连向你的红色伪人"; base.showDetail = "八只红灵与金色虚线都已显现。看右侧选项，选出与你相连的那只伪人所在的点位。"; base.hasTimer = false; }
        else { base.showTitle = "盯住场上的高亮红灵：先亮一批，隐去后再亮另一批"; base.showDetail = "第一批四只红色伪人亮起并出现连线；隐去后才轮到第二批。金色虚线连到你的角色，请同时记住它属于哪一批、停在哪个点。"; base.hasTimer = true; }
        base.calloutIcon = state.ghostPhase === "recall" ? "？" : "✦"; base.calloutRole = "观察"; break;
      }
      case "bluePreview": {
        base.title = "力量喷涌 · 蛇踢"; base.skillTag = "记忆② · 蓝世界预兆"; base.worldTag = "蓝世界"; base.castName = "心象投影 → 力量喷涌高亮"; base.castIcon = "◈"; base.castStyle = "observation";
        base.brief = "蓝世界预兆阶段。每只扇形分身朝相反方向各喷一个 <b>90° 橙色扇形</b>：上下刀 = 正上＋正下；左右刀 = 正左＋正右。中央橙色大圆是<b>蛇踢钢铁</b>。先看高亮，下一关会考你的正确安全区。";
        base.legend = '<span class="lg"><i class="orange"></i>橙色 = 伤害范围</span>　<span class="lg"><i class="dark"></i>暗色口袋 = 安全区</span>';
        base.showTitle = "高亮观察：四片 90° 扇形 + 中央橙色圆"; base.showDetail = `本局 <b>${s.verticalAt} 点放上下刀</b>。${s.verticalAt === "A" ? "A 向上、向下竖喷，C 向左、右横喷；暗色口袋留在 1、4 点方向上方。" : "C 向上、向下竖喷，A 向左、右横喷；暗色口袋留在 2、3 点方向下方外侧。"}此时不判定，记住橙色范围与暗色口袋在哪里。`; base.hasTimer = true; base.calloutIcon = "观"; base.calloutRole = "观察预兆"; break;
      }
      case "intercept": {
        base.title = "自我复制 · 八分身接线"; base.skillTag = "八分身标记 · 选接线点"; base.worldTag = "绿世界"; base.castName = "八分身连线 · 先看标记"; base.castIcon = "⟡";
        base.brief = "八只 Boss 分身沿外圈排开：<b>金色四瓣 = 分摊线，黑紫圆球 = 大圈线</b>，各四只交替。先观察高亮标记，再根据你的伪人点位与同色对规则，选出自己该去接线的分身。"; base.legend = '<span class="lg"><i class="gold"></i>金色四瓣 = 分摊</span>　<span class="lg"><i class="dark"></i>黑紫圆球 = 大圈</span>';
        base.showTitle = "高亮观察：八个分身分别挂着哪种连线标记？"; base.showDetail = openText("你的伪人决定该接的线型；同色对 A–1、B–2、C–3、D–4 里，本局只有一只分身放你要的线。观察完再选择接线点。", "看自己的伪人属于 A/B/3/4 还是 C/D/1/2，再看清八只分身的标记。");
        base.hasTimer = true; base.calloutIcon = "八"; base.calloutRole = "看标记"; break;
      }
      case "comboDodge": {
        base.title = "力量喷涌 · 蛇踢判定"; base.skillTag = "记忆② · 选安全区"; base.worldTag = "蓝世界"; base.castName = "蓝世界组合技 · 橙色高亮"; base.castIcon = "⚠"; base.castStyle = "danger";
        base.brief = "橙色预兆即将判定！四片 90° 扇形与中央蛇踢橙圆都是<b>实际伤害范围</b>。先看高亮，再选出<b>自己的正确安全区</b>；答对后全队会自动跑到正确落点。";
        base.legend = '<span class="lg"><i class="orange"></i>橙色扇形 = 力量喷涌</span>　<span class="lg"><i class="orange"></i>橙圆 = 蛇踢</span>　<span style="color:#9ce9cd">暗色口袋 = 安全</span>';
        base.showTitle = "高亮提示：哪些地方被橙色覆盖？"; base.showDetail = `本局 <b>${s.verticalAt} 点放上下刀</b>。${s.verticalAt === "A" ? "安全区是 1、4 点方向上方的两块暗色口袋。" : "安全区是 2、3 点方向下方外侧的两块暗色口袋。"}中央橙圆是蛇踢，绝不能选。`; base.hasTimer = true; base.calloutIcon = "⚠"; base.calloutRole = "看出招"; break;
      }
      case "towerAssign": {
        base.title = "林德布鲁姆陨石 · 境中奇奥"; base.skillTag = "记忆④ · 选最终塔位"; base.worldTag = "蓝世界"; base.castName = "双平台八塔 · 看光点名"; base.castIcon = "♜";
        base.brief = "全屏陨石把场地分成西侧 D 方向与东侧 B 方向两座平台，每座四塔：<b>上左风（三属性）、上右土（单属性）、下左火（单属性）、下右暗（三属性）</b>。境中奇奥会点 4TN 或 4DPS，先看金色高亮与点名，再选出自己的最终塔。";
        base.legend = '<span class="lg"><i class="gold"></i>金色高亮 = 光点名</span>　<span class="lg"><i class="safe"></i>塔位 = 风 / 土 / 火 / 暗</span>';
        base.showTitle = `高亮观察：境中奇奥点了 ${s.lightGroup === "TN" ? "4TN" : "4DPS"}，你的预站位在哪里？`; base.showDetail = openText(`被点光者只能踩单属性塔；三属性塔上被点光的人要和同列搭档交换：MT↔D1、H1↔D3、ST↔D2、H2↔D4。选出你<b>最终</b>应踩的塔。`, "被点光者只能踩单属性土 / 火塔；若三属性风 / 暗塔上的人被点光，与同列搭档换位。看高亮后选择自己的最终塔。");
        base.hasTimer = true; base.calloutIcon = "塔"; base.calloutRole = "看点名"; break;
      }
      case "volley": {
        const rp = state.roundPos[role] || R.volleyPositionFor(s, role, state.round), plan = R.volleyPlan(s.sharingAt)[state.round];
        base.title = `真实八分身 · 第 ${state.round + 1} / 4 轮`; base.skillTag = "记忆③ · 看本轮，选站位"; base.worldTag = "绿世界"; base.castName = `${plan.pair.join("、")} 点分身 → ${plan.type}`; base.castIcon = "◎"; base.castStyle = plan.type === "分摊" ? "" : "danger";
        base.brief = "八只真实分身四轮交替判定：本轮先看<b>哪一对点位</b>在放技能、放的是<b>分摊还是大圈</b>。橙色高亮圈 = 大圈落点，金色柔光 = 分摊集合点。先看特效，再选你的站位；答对后全队自动跑位。";
        base.legend = '<span class="lg"><i class="gold"></i>金色 = 分摊集合</span>　<span class="lg"><i class="orange"></i>橙色圈 = 大圈落点</span>';
        base.showTitle = `第 ${state.round + 1} 轮高亮：${plan.pair.join("、")} 点 → ${plan.type}`; base.showDetail = `看场上的高亮范围：${plan.type === "分摊" ? "本轮是分摊，没有大圈，所有人留在本方半场集合点。" : "本轮是大圈，橙色圈标出大圈持有者要出到人群外的落点，其余人留在分摊点。"}随后选择 ${role} 本轮应站的位置。`; base.hasTimer = true; base.calloutIcon = "◎"; base.calloutRole = "看本轮"; break;
      }
      case "towerSoak": {
        base.title = "落塔 · 返回最终塔位"; base.skillTag = "记忆④ · 选回塔位置"; base.worldTag = "蓝世界"; base.castName = "八塔高亮 · 即将落塔"; base.castIcon = "♜";
        base.brief = "四轮分摊与大圈结束，八只分身即将落下，所有人必须回到自己的<b>最终塔位</b>。先看高亮的八座属性塔，再选出你的正确塔位。"; base.legend = '<span class="lg"><i class="safe"></i>高亮塔位 = 回塔目标</span>';
        base.showTitle = "高亮观察：四座塔的属性与位置"; base.showDetail = openText("记住八塔布局：上左风、上右土、下左火、下右暗，两座平台相对位置相同。选出自己的最终塔。", "上左风、上右土、下左火、下右暗。根据自己的光易伤与是否换位选择。 "); base.hasTimer = true; base.calloutIcon = "塔"; base.calloutRole = "看塔位"; break;
      }
      case "towerEffect": {
        const t = myInfo.type;
        base.title = `属性塔效果 · ${myInfo.tower.name}`; base.skillTag = "根据塔型选处理"; base.worldTag = "蓝世界"; base.castName = `${myInfo.tower.name} · ${myInfo.tower.gimmick}`; base.castIcon = "✦";
        base.brief = `塔效果正在展开。<b>火 = 热病禁动；土 = 延迟石笋；风 = 击飞并带远雷；暗 = 死宣激光朝场外 + 近雷</b>。先看脚下与你身边的高亮，再选出${t === "fire" || t === "earth" ? "正确处理方法" : "正确落位方式"}。`;
        base.legend = '<span class="lg"><i class="orange"></i>橙色 = 热病 / 石笋</span>　<span class="lg"><i class="safe"></i>青色 = 风</span>　<span class="lg"><i class="icon dark"></i>紫色 = 暗</span>';
        base.showTitle = `塔效果高亮：${myInfo.tower.name} · ${myInfo.tower.gimmick}`; base.showDetail = t === "fire" ? "你身上亮起热病提示。移动会反噬，先判断该停还是该走。" : t === "earth" ? "你的塔位脚下出现橙色延迟石笋预警。先看清范围覆盖哪里。" : t === "wind" ? "青绿色旋风正在聚拢，读条结束会强制把你击飞到对面。" : "紫色死宣激光与近雷提示出现，治疗会按顺序驱散。看清方向再作答。"; base.hasTimer = true; base.calloutIcon = myInfo.tower.name[0]; base.calloutRole = "看塔效果"; break;
      }
      case "rangeGuide": {
        base.title = "远近震雷 · 引导站位"; base.skillTag = "先看颜色，再选引导位"; base.worldTag = "蓝世界"; base.castName = "远近震雷 · 引导位高亮"; base.castIcon = "雷";
        base.brief = "塔效果结算后进入远近震雷引导。<b>风塔远雷 → 对面平台靠 BOSS；暗塔近雷 → 己方内侧靠 BOSS；火 / 土不看塔，看站位者：远程去外侧、近战去内侧</b>。先看高亮，再选自己的正确引导位。";
        base.legend = '<span class="lg"><i class="safe"></i>青色 = 风 · 远雷</span>　<span class="lg"><i class="icon dark"></i>紫色 = 暗 · 近雷</span>　<span class="lg"><i class="orange"></i>橙色 = 火 / 土引导位</span>';
        base.showTitle = `引导高亮：你是 ${role}（${ROLE[role].ranged ? "远程" : "近战"}），踩 ${myInfo.tower.name}`; base.showDetail = "场上的彩色光晕提示即将判定的远近震雷类型。风塔被击飞到对面，暗塔要贴近 BOSS；火 / 土则由你的远程或近战身位决定外侧或内侧。看右侧选项，选出自己的引导位。"; base.hasTimer = true; base.calloutIcon = "雷"; base.calloutRole = "看雷种"; break;
      }
      case "blackhole": {
        base.title = "空间裂断 · 黑洞吸收"; base.skillTag = "记忆④⑤ · 高亮观察"; base.worldTag = "蓝世界"; base.castName = "空间裂断 · 观察吸收与落点"; base.castIcon = "◉";
        base.brief = "暗世界能量涌入，黑洞会从 A / C 中吸走一个扇形分身；剩下那只扇形分身飞去的平台，才是可利用安全区的平台。先看高亮动画与文字，记住吸收的是谁、飞往哪座平台。"; base.legend = '<span class="lg"><i class="orange"></i>扇形平台 = 可利用</span>　<span class="lg"><i class="dark"></i>钢铁平台 = 整块危险</span>';
        base.showTitle = "高亮观察：黑洞吸走了哪只分身？剩下去哪座平台？"; base.showDetail = "注意：上下刀分身被吸走 → 之后两次都「两侧安全」；上下刀没被吸走 → 之后两次都「目标圈安全」。剩余扇形分身飞去的平台才安全，另一座钢铁分身平台整块危险。"; base.hasTimer = true; base.calloutIcon = "◉"; base.calloutRole = "观察黑洞"; break;
      }
      case "reprisal1": case "reprisal2": {
        const round = task === "reprisal1" ? 1 : 2, first = state.phase !== "show" ? true : true;
        base.title = `时空重现 · 第 ${round} 轮回放`; base.skillTag = round === 1 ? "记忆① · 选外侧集合点" : "两轮相反 · 选第二轮集合点"; base.worldTag = "绿世界"; base.castName = `时空重现 · 第 ${round} 轮`; base.castIcon = "影";
        base.brief = `影子复制了之前伪人的技能。先出现的伪人在本轮先判定，<b>大圈会在其外侧放大</b>；先出现正点时 MT 组去 A、ST 组去 B 点外侧，先出现斜点时 MT 组去 4、ST 组去 3 点外侧。第二轮一定与第一轮相反。先看红色影子高亮，再选择你的集合点。`;
        base.legend = '<span class="lg"><i class="orange"></i>红圈变大 = 大圈判定</span>　<span class="lg"><i class="gold"></i>金色虚线 = 你的外侧集合点</span>';
        base.showTitle = `高亮观察：${round === 1 ? "第一轮" : "第二轮"}哪些点位的影子正在变大？`; base.showDetail = openText("红圈由小变大的是大圈判定；对应的外侧点就是集结点（不是往里躲）。选择自己所在组本轮要去的点。", "红圈变大 = 该点外侧放大圈，需要去点外侧集合。根据影子出现的点位与自己的组别选择。");
        base.hasTimer = true; base.calloutIcon = "影"; base.calloutRole = "看影子"; break;
      }
      case "blueDodge": {
        const info = R.fanCloneInfo(s);
        base.title = "蓝世界 · 平台扇形"; base.skillTag = "记忆④⑤ · 选安全区"; base.worldTag = "蓝世界"; base.castName = "剩余分身 · 双平台扇形"; base.castIcon = "◭"; base.castStyle = "danger";
        base.brief = "蓝世界再次切入，剩余两只分身分别落在两座平台施放技能：<b>一只扇形，一只全平台钢铁</b>。先去扇形分身所在的平台，再根据记忆④决定站两侧还是进目标圈。先看橙色高亮，再选出正确安全区。";
        base.legend = '<span class="lg"><i class="orange"></i>橙色 = 扇形范围</span>　<span class="lg"><i class="dark"></i>暗色 = 安全区</span>';
        base.showTitle = "高亮观察：哪只分身是扇形？安全区在它的哪一侧？"; base.showDetail = "橙色锥形是扇形伤害；另一座钢铁分身平台整块淡橙，任何位置都不安全。看清后按记忆选择站位。"; base.hasTimer = true; base.calloutIcon = "◭"; base.calloutRole = "看扇形"; break;
      }
      case "finalDodge": {
        base.title = "最终扇形 · 北侧黑洞分身"; base.skillTag = "记忆④ · 选最终安全区"; base.worldTag = "绿世界"; base.castName = "北侧分身 · 最终扇形"; base.castIcon = "◭"; base.castStyle = "danger";
        base.brief = "最后一个机制：北侧被黑洞放出的分身固定面向正南，释放一次大扇形。先看橙色高亮提示它是上下刀还是左右刀，再根据记忆④选出你的最终安全区。";
        base.legend = '<span class="lg"><i class="orange"></i>橙色 = 最终扇形范围</span>　<span class="lg"><i class="dark"></i>暗色 = 安全区</span>';
        base.showTitle = "高亮观察：北侧分身面向正南，它的扇形覆盖哪里？"; base.showDetail = "上下刀分身被黑洞吸走 → 两侧安全，站到北侧分身的左侧或右侧两翼；没被吸走 → 目标圈安全，躲进中央 BOSS 目标圈。看清提示再作答。"; base.hasTimer = true; base.calloutIcon = "◭"; base.calloutRole = "看最终扇形"; break;
      }
      case "ending": {
        base.title = "境中奇梦 · 破梦"; base.skillTag = "四运完成"; base.worldTag = "境中奇梦"; base.castName = "境中奇梦"; base.castIcon = "✦";
        base.brief = "北侧分身的扇形散去，场上的梦泡与金光汇聚。境中奇梦进入最后演出，准备迎接破梦结算。"; base.legend = ''; base.showTitle = "境中奇梦"; base.showDetail = "所有机制已处理完毕，正在生成你的演武复盘。"; base.hasTimer = false; base.calloutIcon = "梦"; base.calloutRole = "破梦"; break;
      }
    }
    function openText(open, closed) { return state.mode === "open" ? open : closed; }
    if (task === "ending") return { ...base, calloutTitle: "境中奇梦", calloutDetail: "四运落幕。", hasTimer: false };
    if (state.phase === "choose" && q) {
      return { ...base, calloutIcon: "？", calloutRole: "选择", calloutTitle: q.prompt, calloutDetail: optionsHtml(q), hasTimer: false, castStyle: base.castStyle, title: `${base.title}` };
    }
    if (state.phase === "resolve" && q) {
      const right = optionById(q, q.correctId);
      return { ...base, calloutIcon: "✓", calloutRole: "答对", calloutTitle: "答对了！全队自动前往正确站位", calloutDetail: `<div class="quiz-correct-card"><span class="qcc-mark">✓</span><div><b>${right.label}</b><small>${right.sub || ""}</small><p>${q.tip}</p></div></div><p class="quiz-foot">${state.autopilot ? "自动演示正在继续…" : "系统正在自动跑位，稍后进入下一环节。"}</p>`, hasTimer: false };
    }
    return { ...base, calloutTitle: base.showTitle, calloutDetail: `<p class="quiz-show-detail">${base.showDetail}</p><div class="quiz-watch"><span class="qw-dot"></span>先看清高亮特效，选项稍后出现…</div>`, hasTimer: !!base.hasTimer };
  }

  function refreshPanels() {
    if (!state) return;
    renderRoleBanner(); renderMemory();
    const v = buildTaskView();
    el.stepKicker.textContent = state.task === "ending" ? "四运完成 / 共 9 步" : `第 ${TASK_STEP[state.task]} 步 / 共 9 步`;
    el.taskTitle.textContent = v.title; el.taskSkillTag.textContent = v.skillTag; el.taskWorldTag.textContent = v.worldTag; el.taskBrief.innerHTML = v.brief;
    el.callout.style.setProperty("--rc", state.phase === "choose" ? "#ffd166" : state.phase === "resolve" ? "#58e2bf" : (R.ROLE_COLOR[state.role]));
    el.callout.classList.toggle("success", state.phase === "resolve" || state.task === "ending");
    el.callout.classList.toggle("quiz-callout", state.phase === "choose");
    el.calloutIcon.textContent = v.calloutIcon || state.role; el.calloutRole.textContent = v.calloutRole || state.role;
    el.calloutTitle.innerHTML = v.calloutTitle; el.calloutDetail.innerHTML = v.calloutDetail;
    el.stepSeal.textContent = TASK_SEAL[state.task]; el.stepSeal.classList.remove("flash"); void el.stepSeal.offsetWidth; el.stepSeal.classList.add("flash");
    el.arenaModeTag.textContent = state.task === "ending" ? "CLEAR · 9 / 9" : `STEP ${TASK_STEP[state.task]} / 9`;
    el.arenaLegend.innerHTML = v.legend || "";
    el.castOverlay.classList.toggle("hidden", !v.hasTimer); el.castOverlay.classList.remove("danger", "calm", "observation");
    if (v.castStyle) v.castStyle.split(/\s+/).filter(Boolean).forEach((c) => el.castOverlay.classList.add(c));
    el.castIcon.textContent = v.castIcon || "◆"; el.castName.textContent = v.castName || v.title;
    el.timerLabel.textContent = v.timerLabel || "高亮提示剩余"; el.timerWrap.classList.toggle("hidden-timer", !v.hasTimer);
    updatePartyRows(true); applyWorldUI();
  }
  function updatePartyRows(force) {
    if (!state) return;
    ROLE_IDS.forEach((id) => {
      const row = el.partyList.querySelector(`[data-pstate="${id}"]`); if (!row) return;
      const t = state.party[id], isYou = id === state.role;
      let text;
      if (state.finished) text = "过本";
      else if (state.phase === "resolve" && t.tx != null) text = `${isYou ? "你 · " : ""}${t.movingLabel || "跑位"}中`;
      else if (isYou && state.autopilot) text = "自动作答";
      else if (isYou) text = state.phase === "choose" ? "等你选择" : "你 · 观察";
      else text = t.stateLabel || "待命";
      const cls = isYou ? "you" : (text.endsWith("中") ? "moving" : "ready");
      if (force || row.textContent !== text) { row.textContent = text; row.className = `party-state ${cls}`; }
    });
  }
  function updateLiveHUD() {
    if (!state) return;
    const timed = state.phase === "show" && state.timed && state.task !== "ending" && state.duration > 0 && !state.finished;
    if (timed) {
      const rem = Math.max(0, state.duration - state.phaseTime), ratio = Math.max(0, Math.min(1, rem / state.duration));
      el.castTime.textContent = rem.toFixed(1); el.castFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      el.timerValue.textContent = `${rem.toFixed(1)}s`; el.timerFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      el.timerWrap.classList.toggle("urgent", rem < 1.2);
    } else { el.timerWrap.classList.remove("urgent"); }
    const now = performance.now();
    if (now - lastPanelRefresh > 190) { lastPanelRefresh = now; updatePartyRows(false); if (state.mode === "open") renderMemory(); }
  }

  // ── 弹窗：暂停、重开、图鉴、结算操作 ──────────────────────
  function pauseGame() {
    if (!state || state.finished || state.modal) return;
    state.paused = true; state.modal = "pause";
    el.modalCard.className = "modal-card pause";
    el.modalCard.innerHTML = `<div class="pause-glyph">Ⅱ</div><div class="modal-kicker">PAUSED · 演武暂停</div><h2 class="modal-title">先歇一口气</h2>
      <p class="modal-lead">高亮动画、作答与自动跑位都停在这里。可以深呼吸，或者去图鉴里翻一下对应机制。</p>
      <div class="modal-actions"><button class="btn btn-primary" data-action="resume">继续演武</button><button class="btn btn-ghost" data-action="open-guide">查看机制图鉴</button><button class="btn btn-text" data-action="home">放弃并返回选角</button></div>`;
    el.modalRoot.classList.remove("hidden");
  }
  function openPauseConfirm() {
    if (!state) return;
    state.paused = true; state.modal = "pause-restart";
    el.modalCard.className = "modal-card pause";
    el.modalCard.innerHTML = `<div class="pause-glyph">↻</div><div class="modal-kicker">RESTART · 重新开始</div><h2 class="modal-title">要回到选角界面吗？</h2>
      <p class="modal-lead">当前这一局的随机世界线与答题进度会结束；你可以重新选择角色、难度或换一个随机种子。</p>
      <div class="modal-actions"><button class="btn btn-primary" data-action="resume">继续这一局</button><button class="btn btn-ghost" data-action="home">返回选角</button></div>`;
    el.modalRoot.classList.remove("hidden");
  }
  function resumeGame() { hideModal(); if (state) { state.paused = false; state.modal = null; } }
  function hideModal() { el.modalRoot.classList.add("hidden"); el.modalCard.innerHTML = ""; }
  function returnHome() { hideModal(); state = null; el.game.classList.add("hidden"); el.landing.classList.remove("hidden"); renderLanding(); }
  function openGuide(tab) {
    if (state) guideReturn = { html: el.modalCard.innerHTML, cls: el.modalCard.className, modal: state.modal, wasPaused: state.paused };
    else guideReturn = { landing: true };
    if (state) { state.paused = true; state.modal = "guide"; }
    el.modalCard.className = "modal-card guide"; el.modalCard.innerHTML = window.SimGuide.render(tab || "flow"); el.modalRoot.classList.remove("hidden");
  }
  function closeGuide() {
    if (guideReturn && guideReturn.landing) { hideModal(); guideReturn = null; return; }
    if (state && guideReturn) {
      const g = guideReturn; guideReturn = null; state.modal = g.modal; state.paused = g.wasPaused;
      el.modalCard.className = g.cls; el.modalCard.innerHTML = g.html;
      if (!g.modal) { hideModal(); state.paused = g.wasPaused; } else el.modalRoot.classList.remove("hidden");
    } else hideModal();
  }

  el.callout.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-choice]"); if (!btn || !state || state.autopilot) return;
    submitAnswer(btn.dataset.choice, false);
  });
  window.addEventListener("keydown", (e) => {
    if (!state) return;
    const k = e.key.toLowerCase();
    if (k === "escape") { if (state.modal === "guide") closeGuide(); else if (state.modal === "pause") resumeGame(); return; }
    if (k === "p" && !state.finished) { if (state.modal === "pause") resumeGame(); else if (state.modal == null) pauseGame(); return; }
    if (state.paused || state.modal != null || state.phase !== "choose" || state.autopilot || !state.question) return;
    if (/^[1-9]$/.test(k)) { const o = state.question.options[Number(k) - 1]; if (o) submitAnswer(o.id, false); }
  });
  el.btnPause.addEventListener("click", () => { if (state && !state.finished) { if (state.modal === "pause") resumeGame(); else if (state.modal == null) pauseGame(); } });
  el.btnRestart.addEventListener("click", () => { if (state) openPauseConfirm(); });
  el.btnGuide.addEventListener("click", () => { if (state) openGuide(); });
  el.btnAuto.addEventListener("click", () => {
    if (!state || state.finished) return;
    state.autopilot = !state.autopilot;
    el.btnAuto.classList.toggle("on", state.autopilot);
    el.btnAuto.querySelector("span").textContent = state.autopilot ? "自动作答中" : "自动演示";
    el.statMode.textContent = `${state.mode === "open" ? "开卷" : "闭卷"}${state.autopilot ? " · 自动" : " · 选择题"}`;
    state.flash = Math.max(state.flash, .18);
    refreshPanels();
  });
  el.modalBackdrop.addEventListener("click", () => { if (guideReturn || (state && state.modal === "guide")) closeGuide(); });
  el.modalRoot.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-guide-tab]");
    if (tab) { el.modalCard.innerHTML = window.SimGuide.render(tab.dataset.guideTab); el.modalCard.scrollTop = 0; return; }
    if (e.target.closest("[data-action='close-guide']")) { closeGuide(); return; }
    const btn = e.target.closest("[data-action]"); if (!btn) return;
    switch (btn.dataset.action) {
      case "retry": retryCurrentTask(); break;
      case "resume": resumeGame(); break;
      case "home": returnHome(); break;
      case "open-guide": openGuide(); break;
      case "review-guide": openGuide("flow"); break;
      case "new-run": returnHome(); break;
      case "demo-again": { const role = state.role; returnHome(); selectedRole = role; selectedMode = "open"; renderLanding(); startGame({ autopilot: true }); break; }
      case "retry-same": { const { role, mode, autopilot, scenario } = state; hideModal(); startGame({ autopilot, seed: scenario.seed }); break; }
    }
  });

  // ── 主循环 ─────────────────────────────────────────────────
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if (state) {
      if (state.running && !state.paused) update(dt);
      if (window.SimRender) { resizeCanvas(); window.SimRender.draw(ctx, state, { now: now / 1000, dt }); }
      updateLiveHUD();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__fourfold = { get state() { return state; }, startGame, enterTask, submitAnswer };
})();
