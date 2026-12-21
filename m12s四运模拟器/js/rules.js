/*
 * M12S 四运（盗火改）规则内核
 * ------------------------------------------------------------
 * 所有坐标都以场地中心为原点、向北为 y 轴负方向。
 * 本文件不依赖 DOM，可在浏览器与 Node.js 中直接运行，方便单测。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SimRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TAU = Math.PI * 2;
  const rad = (deg) => (deg * Math.PI) / 180;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // ── 场地与标点 ──────────────────────────────────────────────
  // 4A1 标点：A 北、B 东、C 南、D 西；1=东北、2=东南、3=西南、4=西北。
  const MARK_ANGLE = { A: -90, 1: -45, B: 0, 2: 45, C: 90, 3: 135, D: 180, 4: -135 };
  const CARDINALS = ["A", "B", "C", "D"];
  const DIAGONALS = ["1", "2", "3", "4"];
  const ALL_MARKS = ["A", "1", "B", "2", "C", "3", "D", "4"];
  const MARK_COLOR = {
    A: "#ff5d73", B: "#ffd447", C: "#4ebeff", D: "#a678ff",
    1: "#ff668f", 2: "#e7e04f", 3: "#52c7ff", 4: "#b07cff",
  };
  const ARENA_R = 330;
  const PLAY_R = 312;
  const MARK_R = 205;
  const GHOST_R = 239;
  const CLONE_R = 166;
  const BOSS_RING_R = 112;

  // 蓝世界双平台：西侧（D 方向）与东侧（B 方向）。
  const PLATFORM = {
    W: { key: "W", mark: "D", x: -190, y: 0, r: 142, label: "D 方向平台" },
    E: { key: "E", mark: "B", x: 190, y: 0, r: 142, label: "B 方向平台" },
  };

  function pointAt(r, mark) {
    const a = rad(MARK_ANGLE[mark]);
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  }
  /** 将相对坐标平移到 800×800 的逻辑画布上。 */
  function toDesign(p) { return { x: 400 + p.x, y: 400 + p.y }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function lerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
  function ringOffset(index, count, spread = 13) {
    if (count <= 1) return { x: 0, y: 0 };
    const a = -Math.PI / 2 + (index * TAU) / count;
    return { x: Math.cos(a) * spread, y: Math.sin(a) * spread };
  }

  // ── 八名玩家 ────────────────────────────────────────────────
  // platform：固定前往的初始平台（MT 组西/D，ST 组东/B）。
  // ranged：火/土塔远近引导时，按“远程去外侧、近战去内侧”站位。
  const ROLE_LIST = [
    { id: "MT", cat: "T", platform: "W", ranged: false, job: "暗黑骑士", name: "MT · 暗黑骑士", desc: "坦克 / 近战位" },
    { id: "ST", cat: "T", platform: "E", ranged: false, job: "绝枪战士", name: "ST · 绝枪战士", desc: "坦克 / 近战位" },
    { id: "H1", cat: "H", platform: "W", ranged: true, job: "白魔法师", name: "H1 · 白魔法师", desc: "治疗 / 远程位 · 负责从前往后驱散" },
    { id: "H2", cat: "H", platform: "E", ranged: true, job: "学者", name: "H2 · 学者", desc: "治疗 / 远程位 · 负责从后往前驱散" },
    { id: "D1", cat: "D", platform: "W", ranged: false, job: "武僧", name: "D1 · 武僧", desc: "近战输出" },
    { id: "D2", cat: "D", platform: "E", ranged: false, job: "龙骑士", name: "D2 · 龙骑士", desc: "近战输出" },
    { id: "D3", cat: "D", platform: "W", ranged: true, job: "吟游诗人", name: "D3 · 吟游诗人", desc: "远程物理输出" },
    { id: "D4", cat: "D", platform: "E", ranged: true, job: "召唤师", name: "D4 · 召唤师", desc: "远程魔法输出" },
  ];
  const ROLES = {};
  ROLE_LIST.forEach((r) => { ROLES[r.id] = r; });
  const ROLE_IDS = ROLE_LIST.map((r) => r.id);
  const MT_GROUP = ["MT", "H1", "D1", "D3"];
  const ST_GROUP = ["ST", "H2", "D2", "D4"];
  const LIGHT_TN = ["MT", "ST", "H1", "H2"];
  const LIGHT_DPS = ["D1", "D2", "D3", "D4"];
  const PARTNERS = [["MT", "D1"], ["H1", "D3"], ["ST", "D2"], ["H2", "D4"]];
  const ROLE_COLOR = {
    MT: "#4f8cff", ST: "#38bdf8", H1: "#3ddc97", H2: "#8ee36b",
    D1: "#ff6464", D2: "#ff8a5b", D3: "#ffb84d", D4: "#f472d0",
  };
  const CATEGORY_COLOR = { T: "#4f8cff", H: "#3ddc97", D: "#ff6464" };

  function raidGroupOf(role) { return MT_GROUP.includes(role) ? "MT组" : "ST组"; }
  function raidPlatformOf(role) { return ROLES[role].platform; }

  // ── 绿世界：伪人、接线、影子 ────────────────────────────────
  const GHOST_GROUP_34 = ["A", "B", "3", "4"]; // 这些点位的伪人 → 去接分摊线
  const GHOST_GROUP_12 = ["C", "D", "1", "2"]; // 这些点位的伪人 → 去接大圈线
  const SAME_COLOR_PAIRS = [["A", "1"], ["B", "2"], ["C", "3"], ["D", "4"]];
  const RIGHT_LINES = ["A", "1", "B", "2"];
  const LEFT_LINES = ["C", "3", "D", "4"];
  const parityOf = (mark) => (CARDINALS.includes(mark) ? "card" : "diag");
  const parityName = (p) => (p === "card" ? "正点" : "斜点");
  const marksOfParity = (p) => (p === "card" ? CARDINALS.slice() : DIAGONALS.slice());

  /** 伪人/影子记录的技能类型，只取决于它自己的点位。 */
  function ghostSkillType(ghostMark) {
    return GHOST_GROUP_34.includes(ghostMark) ? "分摊" : "大圈";
  }
  /** 第 3 步：自己的伪人在 ghostMark 时，应该去接哪个点位的分身线。 */
  function interceptTarget(ghostMark, sharingAt) {
    const pair = SAME_COLOR_PAIRS.find((p) => p.includes(ghostMark));
    const want = ghostSkillType(ghostMark);
    const hit = pair.find((m) => cloneSkillType(m, sharingAt) === want);
    return hit || null;
  }
  /** 八分身连线类型：正点分摊则 A/B/C/D 为分摊，斜点分摊则 1/2/3/4 为分摊。 */
  function cloneSkillType(mark, sharingAt) {
    const isCard = CARDINALS.includes(mark);
    return (isCard && sharingAt === "card") || (!isCard && sharingAt === "diag") ? "分摊" : "大圈";
  }
  /** 当前角色在八分身阶段应接的线。 */
  function interceptForRole(scenario, role) {
    return interceptTarget(scenario.ghostAt[role], scenario.sharingAt);
  }
  /** 接线后所属半场：A/1/B/2 在右半场（1 点附近集合），C/3/D/4 在左半场（4 点附近集合）。 */
  function lineIsRight(line) { return RIGHT_LINES.includes(line); }

  /** 绿世界真实八分身四轮：AC → 13 → BD → 24。 */
  const VOLLEY_ORDER = [["A", "C"], ["1", "3"], ["B", "D"], ["2", "4"]];
  function volleyPlan(sharingAt) {
    return VOLLEY_ORDER.map((pair) => {
      const type = cloneSkillType(pair[0], sharingAt);
      return { pair: pair.slice(), type };
    });
  }
  function volleyMacro(sharingAt) {
    return sharingAt === "card"
      ? ["分摊", "1·3 出", "分摊", "2·4 出"]
      : ["A·C 出", "分摊", "B·D 出", "分摊"];
  }
  // 分摊集合点：右半场（A1B2）→ 1 点附近；左半场（C3D4）→ 4 点附近。
  const STACK = { right: pointAt(114, "1"), left: pointAt(114, "4") }; // (80.6,-80.6),(-80.6,-80.6)
  // 大圈放生点：右半场 → 2 点外；左半场 → 3 点外，尽量贴边。
  const EDGE = { right: pointAt(288, "2"), left: pointAt(288, "3") };

  /** 第 5 步某一轮，role 应该站的位置。 */
  function volleyPositionFor(scenario, role, roundIndex) {
    const plan = volleyPlan(scenario.sharingAt)[roundIndex];
    const line = interceptForRole(scenario, role);
    const right = lineIsRight(line);
    const isBigCarrier = plan.type === "大圈" && plan.pair.includes(line);
    return {
      kind: isBigCarrier ? "放圈" : "分摊/待机",
      anchor: isBigCarrier ? (right ? EDGE.right : EDGE.left) : (right ? STACK.right : STACK.left),
      side: right ? "右半场" : "左半场",
      isBigCarrier, type: plan.type, pair: plan.pair, line, plan: volleyPlan(scenario.sharingAt), right,
    };
  }

  // 外圈大圈外的集合点：正点分摊时正点外侧安全；斜点分摊时斜点外侧。
  const OUTER_REPRISAL = {
    A: pointAt(285, "A"), B: pointAt(285, "B"),
    4: pointAt(285, "4"), 3: pointAt(285, "3"),
  };
  /**
   * 影子再现的集合点。
   * 第一轮：先正点 → MT组A、ST组B；先斜点 → MT组4、ST组3。
   * 第二轮：一定是第一轮的正斜互换。
   */
  function reprisalPosition(firstParity, round, role) {
    const group = raidGroupOf(role) === "MT组" ? "MT" : "ST";
    let mark;
    if (round === 1) {
      mark = firstParity === "card" ? (group === "MT" ? "A" : "B") : (group === "MT" ? "4" : "3");
    } else {
      mark = firstParity === "card" ? (group === "MT" ? "4" : "3") : (group === "MT" ? "A" : "B");
    }
    return { mark, anchor: OUTER_REPRISAL[mark], group };
  }
  /** 第 n 批出现的伪人里，会放大的大圈点位（其余两点为分摊，也就是集合点）。 */
  function reprisalBigGhosts(firstParity, round) {
    const parity = round === 1 ? firstParity : (firstParity === "card" ? "diag" : "card");
    return marksOfParity(parity).filter((m) => ghostSkillType(m) === "大圈");
  }
  function reprisalAllGhosts(firstParity, round) {
    const parity = round === 1 ? firstParity : (firstParity === "card" ? "diag" : "card");
    return marksOfParity(parity);
  }

  // ── 蓝世界：剑击组合、八座塔 ──────────────────────────────
  /**
   * 力量喷涌（90° 扇形成对出现）+ 蛇踢（中央大圆形钢铁）。
   * 视频图示中，两份分身的范围由「同一只分身向相反方向各喷一次 90°」组成：
   *   · 上下刀的分身：向上、向下各一个 90° 扇形；
   *   · 左右刀的分身：向左、向右各一个 90° 扇形；
   *   · 中央的蛇踢：覆盖 BOSS 脚下整圆。
   * C 上下刀 → 暗色安全口袋在下方 2、3 点方向；A 上下刀 → 安全口袋在上方 1、4 点方向。
   */
  const COMBO_CLONE_R = 196;
  const COMBO_STEEL_R = 146;
  const COMBO_HALF_ANGLE = 45;
  function comboCones(verticalAt) {
    const horizontalAt = verticalAt === "A" ? "C" : "A";
    return [
      { clone: verticalAt, angle: -90, name: "上" },
      { clone: verticalAt, angle: 90, name: "下" },
      { clone: horizontalAt, angle: 0, name: "右" },
      { clone: horizontalAt, angle: 180, name: "左" },
    ];
  }
  function inComboFan(pos, verticalAt, cone) {
    const apex = pointAt(COMBO_CLONE_R, cone.clone);
    const dx = pos.x - apex.x, dy = pos.y - apex.y;
    if (dx === 0 && dy === 0) return true;
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const diff = ((((deg - cone.angle) % 360) + 540) % 360) - 180;
    return Math.abs(diff) <= COMBO_HALF_ANGLE + 0.001;
  }
  /** 与视频图示同一几何：命中任一分身扇形或中央蛇踢钢铁即为危险。 */
  function isInComboDanger(pos, verticalAt) {
    if (Math.hypot(pos.x, pos.y) <= COMBO_STEEL_R) return true;
    return comboCones(verticalAt).some((cone) => inComboFan(pos, verticalAt, cone));
  }
  /** 力量喷涌 + 蛇踢的安全落点（暗色口袋中心）。 */
  function comboAnchors(verticalAt) {
    return verticalAt === "A" ? [pointAt(215, "1"), pointAt(215, "4")] : [pointAt(215, "2"), pointAt(215, "3")];
  }
  function comboMacro(verticalAt) {
    return verticalAt === "A" ? "【A】上下刀 → 1、4 点上安全" : "【C】上下刀 → 2、3 点外安全";
  }

  // 塔位固定：每座平台相对位置相同。
  // 上左=风塔（光风雷，三属性/远雷）；上右=土塔（单属性）；
  // 下左=火塔（单属性）；下右=暗塔（光暗雷，三属性/近雷）。
  const SLOT_ORDER = ["TL", "TR", "BL", "BR"];
  const SLOT_OFFSET = { TL: { x: -43, y: -55 }, TR: { x: 43, y: -55 }, BL: { x: -43, y: 55 }, BR: { x: 43, y: 55 } };
  const TOWER_INFO = {
    wind: { name: "风塔", gimmick: "光风雷", props: 3, color: "#7ce8d0", glyph: "风", key: "TL", effect: "远雷 buff + 击退到对面平台" },
    earth: { name: "土塔", gimmick: "土", props: 1, color: "#caa06a", glyph: "土", key: "TR", effect: "踩后立刻离开，否则吃延迟石笋" },
    fire: { name: "火塔", gimmick: "火", props: 1, color: "#ff8954", glyph: "火", key: "BL", effect: "热病：数秒内不可移动" },
    dark: { name: "暗塔", gimmick: "光暗雷", props: 3, color: "#c084fc", glyph: "暗", key: "BR", effect: "死宣激光（向场外引导，治疗驱散）+ 近雷 buff" },
  };
  const SLOT_TYPE = { TL: "wind", TR: "earth", BL: "fire", BR: "dark" };
  // 标准预站位（s308）：MT组在西/D，ST组在东/B。
  const PRE_SLOT = {
    H1: { platform: "W", slot: "TL" }, MT: { platform: "W", slot: "TR" }, D3: { platform: "W", slot: "BL" }, D1: { platform: "W", slot: "BR" },
    D2: { platform: "E", slot: "TL" }, D4: { platform: "E", slot: "TR" }, ST: { platform: "E", slot: "BL" }, H2: { platform: "E", slot: "BR" },
  };
  function slotInfo(platformKey, slot) {
    const pf = PLATFORM[platformKey];
    return { x: pf.x + SLOT_OFFSET[slot].x, y: pf.y + SLOT_OFFSET[slot].y, platform: platformKey, slot, type: SLOT_TYPE[slot] };
  }
  function preSlotPos(role) {
    const p = PRE_SLOT[role];
    return slotInfo(p.platform, p.slot);
  }
  /**
   * 境中奇奥：随机点 4TN 或 4DPS，附带光属性易伤。
   * 被点光且预站位在三属性塔（风/暗）上的人，与同列搭档交换左右塔位；
   * 其余人不动。搭档：(MT,D1) (H1,D3) (ST,D2) (H2,D4)。
   */
  function finalAssignments(lightGroup) {
    const hit = lightGroup === "TN" ? LIGHT_TN : LIGHT_DPS;
    const slots = {};
    ROLE_IDS.forEach((r) => { slots[r] = { platform: PRE_SLOT[r].platform, slot: PRE_SLOT[r].slot, swapped: false }; });
    for (const [a, b] of PARTNERS) {
      const typeA = TOWER_INFO[SLOT_TYPE[PRE_SLOT[a].slot]].props;
      const tripleRole = typeA === 3 ? a : b;
      if (hit.includes(tripleRole)) {
        const sa = slots[a], sb = slots[b];
        const tmp = { platform: sa.platform, slot: sa.slot };
        sa.platform = sb.platform; sa.slot = sb.slot; sa.swapped = true;
        sb.platform = tmp.platform; sb.slot = tmp.slot; sb.swapped = true;
      }
    }
    return slots;
  }
  function finalSlotPos(role, lightGroup) {
    const a = finalAssignments(lightGroup)[role];
    return { ...slotInfo(a.platform, a.slot), swapped: a.swapped };
  }

  // 塔结算后的远近扇形引导站位（s455/s459，朝向 BOSS 的示意坐标）。
  // 风塔：远雷，被击飞到对面平台靠目标圈处；暗塔：近雷，靠近 BOSS；
  // 火/土塔：不看塔，看站位者——远程去外侧、近战去内侧。
  const GUIDE = {
    W: {
      rangedOuter: { x: -210, y: -132 },
      meleeInner: { x: -104, y: 0 },
      darkNear: { x: -68, y: 7 },
      windLanding: { x: -72, y: 82 }, // 东侧风塔被击飞后落到西平台内上侧
    },
    E: {
      rangedOuter: { x: 210, y: 132 },
      meleeInner: { x: 104, y: 0 },
      darkNear: { x: 68, y: -7 },
      windLanding: { x: 72, y: -82 }, // 西侧风塔被击飞后落到东平台内上侧
    },
  };
  function guideInfoFor(role, lightGroup) {
    const assigned = finalAssignments(lightGroup)[role];
    const type = SLOT_TYPE[assigned.slot];
    const own = assigned.platform;
    const other = own === "W" ? "E" : "W";
    let anchor, kind, title;
    if (type === "wind") {
      anchor = GUIDE[other].windLanding; kind = "windLanding"; title = "风塔 · 被击飞到对面引导远雷";
    } else if (type === "dark") {
      anchor = GUIDE[own].darkNear; kind = "darkNear"; title = "暗塔 · 靠近 BOSS 引导近雷";
    } else if (ROLES[role].ranged) {
      anchor = GUIDE[own].rangedOuter; kind = "rangedOuter"; title = "火/土塔 · 远程去外侧";
    } else {
      anchor = GUIDE[own].meleeInner; kind = "meleeInner"; title = "火/土塔 · 近战去内侧";
    }
    return { type, tower: TOWER_INFO[type], assigned, anchor, kind, title, platform: own, opposite: other };
  }

  // ── 空间裂断之后：双平台扇形与最终黑洞分身 ────────────────
  function fanCloneInfo(scenario) {
    // 黑洞吸走 A 或 C 中一个；剩下那个仍会施放自己的扇形。
    const absorbedMark = scenario.absorbed;
    const remainingMark = absorbedMark === "A" ? "C" : "A";
    const remainingSkill = absorbedMark === scenario.verticalAt ? "左右刀" : "上下刀";
    const safePlatform = scenario.fanPlatform === "D" ? "W" : "E";
    return {
      absorbedMark, remainingMark, remainingSkill, safePlatform,
      safePlatformLabel: safePlatform === "W" ? "D 方向（西）平台" : "B 方向（东）平台",
      verticalAbsorbed: absorbedMark === scenario.verticalAt,
    };
  }
  const PLATFORM_SIDE_ANCHORS = {
    W: [{ x: -278, y: 0 }, { x: -102, y: 0 }],
    E: [{ x: 102, y: 0 }, { x: 278, y: 0 }],
  };
  const PLATFORM_RING_ANCHORS = { W: { x: -82, y: 0 }, E: { x: 82, y: 0 } };
  function isOnPlatform(pos, key) { return dist(pos, PLATFORM[key]) <= PLATFORM[key].r + 3; }
  /** 第 8 步（第一次影子再现后的蓝世界）：先去扇形分身的平台，再按记忆找位置。 */
  function validateBlueDodge(pos, scenario) {
    const info = fanCloneInfo(scenario);
    const key = info.safePlatform;
    if (!isOnPlatform(pos, key)) {
      return { ok: false, code: "wrong-platform", message: "你站到了钢铁分身的平台。要去「扇形分身飞往的平台」，再利用扇形安全区规避。" };
    }
    if (info.verticalAbsorbed) {
      const anchors = PLATFORM_SIDE_ANCHORS[key];
      const best = Math.min(...anchors.map((a) => dist(pos, a)));
      return best <= 60
        ? { ok: true }
        : { ok: false, code: "side", message: "上下刀已被吸收 → 剩下的分身放左右刀，要站在分身的左右两侧。" };
    }
    if (Math.hypot(pos.x, pos.y) <= BOSS_RING_R + 2) return { ok: true };
    return { ok: false, code: "ring", message: "上下刀没有被吸收 → 剩下的分身会放上下刀，要进入中央 BOSS 目标圈内躲避。" };
  }
  function blueDodgeTargets(scenario) {
    const info = fanCloneInfo(scenario);
    if (info.verticalAbsorbed) return PLATFORM_SIDE_ANCHORS[info.safePlatform].map((p) => ({ ...p }));
    return [{ ...PLATFORM_RING_ANCHORS[info.safePlatform] }];
  }

  const FINAL_CLONE = { x: 0, y: -170 };
  const FINAL_SIDE_ANCHORS = [{ x: -126, y: -164 }, { x: 126, y: -164 }];
  /** 第 9 步末尾：北侧黑洞放出的分身固定面向南。 */
  function validateFinalDodge(pos, scenario) {
    const verticalAbsorbed = scenario.absorbed === scenario.verticalAt;
    if (verticalAbsorbed) {
      const best = Math.min(...FINAL_SIDE_ANCHORS.map((a) => dist(pos, a)));
      return best <= 64
        ? { ok: true }
        : { ok: false, code: "sides", message: "上下刀分身被吸进黑洞 → 最后两只小怪都按「两侧安全」处理。北侧分身朝向正南，站到它的左右两侧。" };
    }
    if (Math.hypot(pos.x, pos.y) <= BOSS_RING_R + 2) return { ok: true };
    return { ok: false, code: "ring", message: "上下刀分身没被吸收 → 记忆点是「目标圈安全」。北侧分身放上下刀，躲进 BOSS 目标圈。" };
  }

  // ── 场景（随机种子）──────────────────────────────────────
  /** 简单可复现的 32 位 PRNG（mulberry32）。 */
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randomSeed() { return (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1; }
  function generateScenario(seed) {
    const rng = typeof seed === "number" ? makeRng(seed) : Math.random;
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];
    const s = {
      seed: typeof seed === "number" ? seed >>> 0 : randomSeed(),
      firstBatch: pick(["card", "diag"]),
      sharingAt: pick(["card", "diag"]),
      verticalAt: pick(["A", "C"]),
      lightGroup: pick(["TN", "DPS"]),
      absorbed: pick(["A", "C"]),
      fanPlatform: pick(["D", "B"]),
      ghostAt: {},
    };
    const marks = ALL_MARKS.slice();
    for (let i = marks.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [marks[i], marks[j]] = [marks[j], marks[i]];
    }
    ROLE_IDS.forEach((r, i) => { s.ghostAt[r] = marks[i]; });
    s.verticalAbsorbed = s.absorbed === s.verticalAt;
    return s;
  }

  return {
    TAU, rad, dist, clamp, lerp, add, ringOffset, pointAt, toDesign,
    MARK_ANGLE, MARK_COLOR, CARDINALS, DIAGONALS, ALL_MARKS,
    ARENA_R, PLAY_R, MARK_R, GHOST_R, CLONE_R, BOSS_RING_R,
    PLATFORM, ROLE_LIST, ROLES, ROLE_IDS, ROLE_COLOR, CATEGORY_COLOR,
    MT_GROUP, ST_GROUP, LIGHT_TN, LIGHT_DPS, PARTNERS, GUIDE,
    GHOST_GROUP_34, GHOST_GROUP_12, SAME_COLOR_PAIRS, RIGHT_LINES, LEFT_LINES,
    raidGroupOf, raidPlatformOf, parityOf, parityName, marksOfParity,
    ghostSkillType, cloneSkillType, interceptTarget, interceptForRole, lineIsRight,
    VOLLEY_ORDER, volleyPlan, volleyMacro, STACK, EDGE, volleyPositionFor,
    OUTER_REPRISAL, reprisalPosition, reprisalBigGhosts, reprisalAllGhosts,
    COMBO_CLONE_R, COMBO_STEEL_R, COMBO_HALF_ANGLE, comboCones, inComboFan, isInComboDanger, comboAnchors, comboMacro,
    SLOT_ORDER, SLOT_OFFSET, TOWER_INFO, SLOT_TYPE, PRE_SLOT, slotInfo, preSlotPos,
    finalAssignments, finalSlotPos, guideInfoFor,
    fanCloneInfo, PLATFORM_SIDE_ANCHORS, PLATFORM_RING_ANCHORS, isOnPlatform,
    validateBlueDodge, blueDodgeTargets, FINAL_CLONE, FINAL_SIDE_ANCHORS, validateFinalDodge,
    makeRng, randomSeed, generateScenario,
  };
});
