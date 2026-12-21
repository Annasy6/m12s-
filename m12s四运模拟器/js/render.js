/* 四运演武 · Canvas 绘制：双世界、标点、分身、塔、预警范围与八名角色 */
(function () {
  "use strict";
  const R = window.SimRules;
  const CX = 400, CY = 400, TAU = Math.PI * 2;
  const rad = R.rad;
  const px = (p) => ({ x: CX + p.x, y: CY + p.y });
  const rgba = (hex, a) => {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const mod = (n, m) => ((n % m) + m) % m;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const smooth = (a, b, v) => clamp01((v - a) / (b - a));

  function rr(ctx, x, y, w, h, r) {
    const q = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + q, y); ctx.lineTo(x + w - q, y); ctx.quadraticCurveTo(x + w, y, x + w, y + q);
    ctx.lineTo(x + w, y + h - q); ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
    ctx.lineTo(x + q, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - q);
    ctx.lineTo(x, y + q); ctx.quadraticCurveTo(x, y, x + q, y); ctx.closePath();
  }
  function pill(ctx, text, x, y, color, opt = {}) {
    const size = opt.size || 11.5;
    ctx.save();
    ctx.font = `700 ${size}px "Microsoft YaHei UI","Microsoft YaHei",sans-serif`;
    const tw = ctx.measureText(text).width;
    const w = tw + (opt.padX || 16), h = size + 11;
    rr(ctx, x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fillStyle = opt.bg || "rgba(5,12,20,.86)"; ctx.fill();
    ctx.strokeStyle = rgba(color, opt.strokeAlpha == null ? 0.58 : opt.strokeAlpha); ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x, y + 0.6);
    ctx.restore();
  }
  function annulusSector(ctx, cx, cy, r0, r1, angle, half) {
    ctx.beginPath();
    ctx.arc(cx, cy, r1, angle - half, angle + half);
    ctx.arc(cx, cy, r0, angle + half, angle - half, true);
    ctx.closePath();
  }
  function fan(ctx, cx, cy, r, angle, half) {
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, angle - half, angle + half); ctx.closePath();
  }

  // ── 氛围背景 ──────────────────────────────────────────────
  function backdrop(ctx, world, t) {
    let g = ctx.createRadialGradient(CX, CY - 10, 40, CX, CY, 590);
    if (world === "green") {
      g.addColorStop(0, "#1a514a"); g.addColorStop(0.36, "#0f3432"); g.addColorStop(0.72, "#091b20"); g.addColorStop(1, "#050d15");
    } else if (world === "blue") {
      g.addColorStop(0, "#1a3d61"); g.addColorStop(0.36, "#14284a"); g.addColorStop(0.72, "#0b1429"); g.addColorStop(1, "#050812");
    } else {
      g.addColorStop(0, "#74421e"); g.addColorStop(0.32, "#482513"); g.addColorStop(0.7, "#1e1013"); g.addColorStop(1, "#090911");
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 800, 800);
    // 侧边环境光
    let side = ctx.createLinearGradient(0, 0, 800, 0);
    if (world === "green") { side.addColorStop(0, "rgba(46,235,190,.11)"); side.addColorStop(.42, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(132,86,255,.10)"); }
    else if (world === "blue") { side.addColorStop(0, "rgba(75,133,255,.13)"); side.addColorStop(.45, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(204,106,255,.10)"); }
    else { side.addColorStop(0, "rgba(255,139,71,.17)"); side.addColorStop(.5, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(255,190,90,.13)"); }
    ctx.fillStyle = side; ctx.fillRect(0, 0, 800, 800);
    // 漂浮的梦境微尘
    ctx.save();
    for (let i = 0; i < 46; i++) {
      const seed = i * 91.713;
      const speed = world === "ending" ? 22 + (i % 5) * 8 : 5 + (i % 4) * 2.3;
      const x = mod(Math.sin(seed) * 390 + 400 + Math.sin(t * 0.23 + i) * 18, 780) + 10;
      const y = mod(Math.cos(seed * 1.7) * 390 + 400 - t * speed * (world === "ending" ? -1 : 1), 780) + 10;
      const a = 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t * (0.6 + (i % 7) * 0.1) + i));
      const col = world === "green" ? (i % 4 === 0 ? "125,255,226" : "255,224,164") : world === "blue" ? (i % 3 === 0 ? "146,191,255" : "208,162,255") : "255,206,130";
      const radius = world === "ending" ? 1.1 + (i % 4) * 0.45 : 0.7 + (i % 5) * 0.28;
      ctx.fillStyle = `rgba(${col},${a})`;
      ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ── 大竞技场 ──────────────────────────────────────────────
  function arena(ctx, world, t) {
    const R0 = R.ARENA_R;
    // 外缘光晕
    ctx.save();
    let halo = ctx.createRadialGradient(CX, CY, R0 - 4, CX, CY, R0 + 34);
    const hc = world === "green" ? "111,241,216" : world === "blue" ? "120,156,255" : "255,180,105";
    halo.addColorStop(0, `rgba(${hc},.36)`); halo.addColorStop(0.45, `rgba(${hc},.13)`); halo.addColorStop(1, `rgba(${hc},0)`);
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(CX, CY, R0 + 34, 0, TAU); ctx.fill();
    ctx.restore();
    // 地面
    ctx.save();
    ctx.beginPath(); ctx.arc(CX, CY, R0 - 8, 0, TAU); ctx.clip();
    let g = ctx.createRadialGradient(CX - 55, CY - 70, 20, CX, CY, R0);
    if (world === "green") { g.addColorStop(0, "#386b5b"); g.addColorStop(.38, "#214a40"); g.addColorStop(.78, "#16352d"); g.addColorStop(1, "#0d2220"); }
    else if (world === "blue") { g.addColorStop(0, "#2c4263"); g.addColorStop(.38, "#1d2f4b"); g.addColorStop(.78, "#142139"); g.addColorStop(1, "#0b1528"); }
    else { g.addColorStop(0, "#785638"); g.addColorStop(.4, "#483527"); g.addColorStop(.8, "#2c201f"); g.addColorStop(1, "#1a1419"); }
    ctx.fillStyle = g; ctx.fillRect(40, 40, 720, 720);
    // 菱形地砖网纹
    ctx.globalAlpha = world === "ending" ? 0.25 : 0.5;
    ctx.strokeStyle = world === "blue" ? "rgba(159,191,255,.11)" : "rgba(194,255,222,.105)";
    ctx.lineWidth = 1;
    const step = 33;
    for (let i = -30; i <= 30; i++) {
      ctx.beginPath(); ctx.moveTo(CX + i * step, CY - R0); ctx.lineTo(CX + i * step + R0, CY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CX + i * step, CY - R0); ctx.lineTo(CX + i * step - R0, CY); ctx.stroke();
    }
    // 地砖中一些随机提亮的菱形
    const tile = 33;
    for (let i = 0; i < 80; i++) {
      const gx = mod(i * 47, 17) - 8, gy = mod(i * 29, 17) - 8;
      const x = CX + (gx - gy) * tile / 2, y = CY + (gx + gy) * tile / 4;
      if (Math.hypot(x - CX, y - CY) > R0 - 30) continue;
      ctx.fillStyle = i % 3 === 0 ? (world === "blue" ? "rgba(127,170,255,.034)" : "rgba(165,255,220,.028)") : "rgba(0,0,0,.055)";
      ctx.beginPath(); ctx.moveTo(x, y - tile * .34); ctx.lineTo(x + tile * .47, y); ctx.lineTo(x, y + tile * .34); ctx.lineTo(x - tile * .47, y); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 中央仪式纹样
    ctx.strokeStyle = world === "blue" ? "rgba(158,190,255,.075)" : world === "ending" ? "rgba(255,230,180,.09)" : "rgba(159,255,223,.07)";
    ctx.lineWidth = 1.2;
    for (const rr0 of [152, 168, 232, 254]) { ctx.beginPath(); ctx.arc(CX, CY, rr0, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, r1 = i % 2 ? 252 : 232;
      ctx.beginPath(); ctx.moveTo(CX + Math.cos(a) * 168, CY + Math.sin(a) * 168); ctx.lineTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1); ctx.stroke();
    }
    ctx.restore();
    // 梦境石环
    ctx.save();
    ctx.shadowColor = world === "green" ? "rgba(192,113,246,.75)" : world === "blue" ? "rgba(132,139,255,.8)" : "rgba(255,164,88,.85)";
    ctx.shadowBlur = 26;
    let rim = ctx.createLinearGradient(CX - R0, CY - R0, CX + R0, CY + R0);
    if (world === "green") { rim.addColorStop(0, "#75f0d5"); rim.addColorStop(.26, "#78d8df"); rim.addColorStop(.5, "#ae7bea"); rim.addColorStop(.74, "#df7ad9"); rim.addColorStop(1, "#7be8cf"); }
    else if (world === "blue") { rim.addColorStop(0, "#86d9ff"); rim.addColorStop(.3, "#858dff"); rim.addColorStop(.58, "#c488f8"); rim.addColorStop(.82, "#7389ff"); rim.addColorStop(1, "#77c5ff"); }
    else { rim.addColorStop(0, "#fff0b0"); rim.addColorStop(.32, "#ffbd76"); rim.addColorStop(.62, "#ff8e61"); rim.addColorStop(1, "#ffd590"); }
    ctx.strokeStyle = rim; ctx.lineWidth = 17; ctx.beginPath(); ctx.arc(CX, CY, R0 - 1.5, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,250,240,.62)"; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(CX, CY, R0 - 10.5, 0, TAU); ctx.stroke();
    ctx.strokeStyle = "rgba(23,12,38,.38)"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(CX, CY, R0 + 5, 0, TAU); ctx.stroke();
    ctx.strokeStyle = world === "ending" ? "rgba(255,238,192,.2)" : "rgba(232,206,255,.18)"; ctx.lineWidth = 1.2; ctx.setLineDash([2, 11]); ctx.lineDashOffset = -t * 6; ctx.beginPath(); ctx.arc(CX, CY, R0 - 19, 0, TAU); ctx.stroke();
    ctx.restore();
    // 内圈细光边
    ctx.save(); ctx.strokeStyle = "rgba(229,255,249,.15)"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(CX, CY, R0 - 29, 0, TAU); ctx.stroke(); ctx.restore();
  }

  function drawWaymarks(ctx, world, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    const order = ["A", "1", "B", "2", "C", "3", "D", "4"];
    order.forEach((m) => {
      const p = px(R.pointAt(R.MARK_R, m)); const c = R.MARK_COLOR[m];
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = c; ctx.shadowBlur = 11;
      ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, TAU);
      ctx.fillStyle = rgba(c, .16); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, 11.5, 0, TAU); ctx.strokeStyle = rgba(c, .3); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#fff9f2"; ctx.font = '800 15px "Microsoft YaHei UI",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(m, p.x, p.y + 1);
      ctx.restore();
    });
    ctx.restore();
  }

  // ── 林德布鲁姆本体纹章 ────────────────────────────────────
  function drawBoss(ctx, t, opt = {}) {
    const alpha = opt.alpha == null ? 1 : opt.alpha;
    const scale = opt.scale || 1;
    ctx.save();
    ctx.translate(CX, CY); ctx.scale(scale, scale); ctx.globalAlpha = alpha;
    // 目标圈：红色双弧
    if (opt.ring !== false) {
      const pulse = 0.82 + 0.12 * Math.sin(t * 2.4);
      ctx.save();
      ctx.strokeStyle = `rgba(255,96,111,${0.3 * pulse})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, 111, 0, TAU); ctx.stroke();
      ctx.shadowColor = "#ff485f"; ctx.shadowBlur = 12;
      ctx.strokeStyle = `rgba(255,102,118,${0.92 * pulse})`; ctx.lineWidth = 3.3; ctx.lineCap = "round";
      for (const [a0, a1] of [[-168, -12], [12, 168]]) { ctx.beginPath(); ctx.arc(0, 0, 104, rad(a0), rad(a1)); ctx.stroke(); }
      ctx.shadowBlur = 5; ctx.strokeStyle = "rgba(255,185,165,.78)"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(0, 0, 96, rad(-153), rad(-27)); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 96, rad(27), rad(153)); ctx.stroke();
      // 指示小箭头
      ctx.fillStyle = "#ff8f98"; ctx.shadowBlur = 7;
      for (const [ang, dir] of [[-90, -1], [90, 1], [0, 1], [180, -1]]) {
        ctx.save(); ctx.rotate(rad(ang));
        ctx.beginPath(); ctx.moveTo(0 + dir * 1, -89); ctx.lineTo(-5, -82); ctx.lineTo(5, -82); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    // 暗红光晕与躯体
    const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 100);
    aura.addColorStop(0, "rgba(255,62,92,.42)"); aura.addColorStop(.45, "rgba(179,41,86,.2)"); aura.addColorStop(1, "rgba(100,20,60,0)");
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, 100, 0, TAU); ctx.fill();
    // 展开的翼与角
    ctx.save();
    ctx.fillStyle = "#701d3b"; ctx.strokeStyle = "#ff7184"; ctx.lineWidth = 1.6; ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(255,70,98,.6)"; ctx.shadowBlur = 8;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(s, 1);
      // 翼膜
      ctx.beginPath(); ctx.moveTo(18, -8); ctx.quadraticCurveTo(52, -40, 59, -5); ctx.quadraticCurveTo(48, -13, 38, 0); ctx.quadraticCurveTo(54, 4, 50, 22); ctx.quadraticCurveTo(36, 8, 21, 15); ctx.closePath();
      ctx.fillStyle = "rgba(112,24,56,.85)"; ctx.fill(); ctx.stroke();
      // 角
      ctx.beginPath(); ctx.moveTo(-20, -18); ctx.quadraticCurveTo(-42, -34, -32, -54); ctx.quadraticCurveTo(-20, -38, -4, -31); ctx.closePath();
      ctx.fillStyle = "#872747"; ctx.fill(); ctx.strokeStyle = "#ff8290"; ctx.stroke();
      ctx.restore();
    }
    // 主躯干
    let body = ctx.createRadialGradient(-12, -15, 3, 0, 0, 48);
    body.addColorStop(0, "#a43a57"); body.addColorStop(.5, "#641b38"); body.addColorStop(1, "#260d21");
    ctx.fillStyle = body; ctx.strokeStyle = "#ff8492"; ctx.lineWidth = 2; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -37); ctx.bezierCurveTo(23, -36, 36, -17, 36, 7); ctx.bezierCurveTo(35, 27, 19, 36, 0, 36); ctx.bezierCurveTo(-19, 36, -35, 27, -36, 7); ctx.bezierCurveTo(-36, -17, -23, -36, 0, -37); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 额间甲片
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#3e1028"; ctx.strokeStyle = "rgba(255,164,156,.6)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -33); ctx.lineTo(13, -15); ctx.lineTo(7, 7); ctx.lineTo(0, 17); ctx.lineTo(-7, 7); ctx.lineTo(-13, -15); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 12); ctx.moveTo(-13, -15); ctx.lineTo(13, -15); ctx.strokeStyle = "rgba(255,141,145,.35)"; ctx.stroke();
    // 眼
    ctx.fillStyle = "#ffe4a1"; ctx.shadowColor = "#ffbb73"; ctx.shadowBlur = 11;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 15, -4); ctx.rotate(s * 0.24);
      ctx.beginPath(); ctx.ellipse(0, 0, 6.4, 2.7, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;
    // 鼻息
    ctx.strokeStyle = "rgba(255,153,154,.55)"; ctx.lineWidth = 1.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-5, 13); ctx.lineTo(0, 19); ctx.lineTo(5, 13); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // ── 伪人与小怪 ────────────────────────────────────────────
  function drawGhost(ctx, rel, opt = {}) {
    const { alpha = 1, t = 0, highlight = false } = opt;
    if (alpha <= 0.01) return;
    // 更醒目的绯红灵体：增大光晕、提高饱和与明暗对比，仍保留长袍轮廓和白色描边。
    const scale = (opt.scale || 1) * 1.12;
    const x = CX + rel.x, y = CY + rel.y + Math.sin(t * 2.4 + rel.x * .08) * 1.5;
    ctx.save(); ctx.globalAlpha = alpha;
    const breathe = .88 + .12 * Math.sin(t * 5.2 + rel.x * .05);
    const glowR = 48 * scale * breathe;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, glowR);
    glow.addColorStop(0, "rgba(255,42,66,.72)"); glow.addColorStop(.35, "rgba(255,30,58,.42)"); glow.addColorStop(.7, "rgba(255,44,76,.16)"); glow.addColorStop(1, "rgba(255,40,80,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, glowR, 0, TAU); ctx.fill();
    // 向外扩散的红色警示环，让玩家一眼在场地里锁定伪人。
    const rr0 = 26 + ((t * 20 + rel.x * .07 + 100) % 28);
    ctx.strokeStyle = `rgba(255,105,119,${Math.max(0, .38 * (1 - (rr0 - 26) / 28))})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, rr0 * scale, 0, TAU); ctx.stroke();
    ctx.translate(x, y); ctx.scale(scale, scale);
    if (highlight) {
      ctx.strokeStyle = rgba("#ffe28a", .95); ctx.lineWidth = 2.1; ctx.setLineDash([4, 4]); ctx.lineDashOffset = -t * 15;
      ctx.shadowColor = "#ffde77"; ctx.shadowBlur = 7;
      ctx.beginPath(); ctx.arc(0, -2, 29 + Math.sin(t * 4) * 1.5, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
    }
    let bodyG = ctx.createLinearGradient(0, -24, 0, 22);
    bodyG.addColorStop(0, "#ffd7c9"); bodyG.addColorStop(.25, "#ff6977"); bodyG.addColorStop(.62, "#ee2847"); bodyG.addColorStop(1, "#8f0f2b");
    ctx.fillStyle = bodyG; ctx.strokeStyle = "rgba(255,235,225,.95)"; ctx.lineWidth = 1.45; ctx.shadowColor = "rgba(255,34,58,.92)"; ctx.shadowBlur = 14;
    // 长袍小灵体
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.bezierCurveTo(-8, -23, -12, -15, -11, -8);
    ctx.bezierCurveTo(-15, -3, -18, 8, -19, 19);
    ctx.lineTo(-10, 15); ctx.lineTo(-6.5, 22); ctx.lineTo(0, 16.5); ctx.lineTo(6.5, 22); ctx.lineTo(10, 15); ctx.lineTo(19, 19);
    ctx.bezierCurveTo(18, 8, 15, -3, 11, -8);
    ctx.bezierCurveTo(12, -15, 8, -23, 0, -23);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    // 袍带
    ctx.strokeStyle = "rgba(106,10,32,.62)"; ctx.lineWidth = 1.3;
    for (const yy of [-1, 5, 11]) { ctx.beginPath(); ctx.moveTo(-10 + (yy > 0 ? -2 : 0), yy); ctx.quadraticCurveTo(0, yy + 2, 10 + (yy > 0 ? 2 : 0), yy); ctx.stroke(); }
    // 头部与垂饰
    ctx.fillStyle = "#ffe4d8"; ctx.beginPath(); ctx.ellipse(0, -15.5, 6.2, 7.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(150,12,38,.86)"; ctx.beginPath(); ctx.arc(-2.3, -16, 1.05, 0, TAU); ctx.arc(2.3, -16, 1.05, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawMarkerIcon(ctx, relX, relY, type, scale = 1, alpha = 1) {
    const x = CX + relX, y = CY + relY;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.globalAlpha = alpha;
    if (type === "分摊") {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 18); g.addColorStop(0, "rgba(255,214,110,.32)"); g.addColorStop(1, "rgba(255,190,80,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
      ctx.shadowColor = "#ffd45e"; ctx.shadowBlur = 10; ctx.fillStyle = "#ffd45e";
      for (const [dx, dy] of [[-5.7, 0], [5.7, 0], [0, -5.7], [0, 5.7]]) { ctx.beginPath(); ctx.arc(dx, dy, 4.2, 0, TAU); ctx.fill(); }
      ctx.shadowBlur = 0; ctx.fillStyle = "#fff4bb"; ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, TAU); ctx.fill();
    } else {
      ctx.shadowColor = "#9957dc"; ctx.shadowBlur = 13;
      let g = ctx.createRadialGradient(-2.5, -3, 1, 0, 0, 11); g.addColorStop(0, "#543070"); g.addColorStop(.65, "#211027"); g.addColorStop(1, "#09050e");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#ba80ed"; ctx.lineWidth = 1.8; ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(204,156,244,.58)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 5.1, 0, TAU); ctx.stroke();
      ctx.fillStyle = "rgba(231,202,255,.42)"; ctx.beginPath(); ctx.arc(-3, -3, 1.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawImp(ctx, rel, r, t, opt = {}) {
    const alpha = opt.alpha == null ? 1 : opt.alpha;
    if (alpha <= 0.01) return;
    const x = CX + rel.x, y = CY + rel.y + (opt.float == null ? Math.sin(t * 2.1 + rel.x * .07) * 1.4 : opt.float);
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.75);
    aura.addColorStop(0, opt.dark ? "rgba(166,104,255,.3)" : "rgba(255,82,110,.34)"); aura.addColorStop(.6, opt.dark ? "rgba(133,77,225,.1)" : "rgba(255,82,110,.1)"); aura.addColorStop(1, "rgba(255,70,100,0)");
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, r * 1.75, 0, TAU); ctx.fill();
    const k = r / 26;
    ctx.scale(k, k);
    const main = opt.dark ? "#4d327a" : "#8d2849", edge = opt.dark ? "#c7a0ff" : "#ff8195";
    ctx.strokeStyle = edge; ctx.lineWidth = 1.55; ctx.lineJoin = "round"; ctx.shadowColor = edge; ctx.shadowBlur = 7;
    // 角与两侧鬃毛
    ctx.fillStyle = opt.dark ? "#382458" : "#6e1e3b";
    ctx.beginPath(); ctx.moveTo(-13, -13); ctx.quadraticCurveTo(-31, -24, -23, -39); ctx.quadraticCurveTo(-14, -28, -3, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, -13); ctx.quadraticCurveTo(31, -24, 23, -39); ctx.quadraticCurveTo(14, -28, 3, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-17, -3); ctx.quadraticCurveTo(-31, 2, -25, 16); ctx.quadraticCurveTo(-18, 10, -15, 16); ctx.quadraticCurveTo(-8, 10, -8, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(17, -3); ctx.quadraticCurveTo(31, 2, 25, 16); ctx.quadraticCurveTo(18, 10, 15, 16); ctx.quadraticCurveTo(8, 10, 8, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 身体
    let bg = ctx.createRadialGradient(-6, -9, 2, 0, 0, 31);
    bg.addColorStop(0, opt.dark ? "#7e5bbd" : "#b73e61"); bg.addColorStop(.55, main); bg.addColorStop(1, "#1e0b21");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.bezierCurveTo(18, -25, 26, -10, 24, 6); ctx.bezierCurveTo(24, 18, 15, 26, 0, 28); ctx.bezierCurveTo(-15, 26, -24, 18, -24, 6); ctx.bezierCurveTo(-26, -10, -18, -25, 0, -25); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    // 面部骨甲
    ctx.fillStyle = opt.dark ? "rgba(37,24,60,.65)" : "rgba(65,17,42,.68)";
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(11, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 13); ctx.lineTo(-5, 5); ctx.lineTo(-11, -7); ctx.closePath(); ctx.fill();
    // 眼
    ctx.fillStyle = opt.dark ? "#d7bcff" : "#ffe3a1"; ctx.shadowColor = opt.dark ? "#b98aff" : "#ffb36b"; ctx.shadowBlur = 9;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 9.3, -3.5); ctx.rotate(s * .26);
      ctx.beginPath(); ctx.ellipse(0, 0, 4.7, 2.1, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  // ── 玩家角色棋子 ──────────────────────────────────────────
  function tokenPos(state, id) { return state.party[id]; }
  function isHitLight(state, id) {
    if (state.task !== "towerAssign") return false;
    return (state.scenario.lightGroup === "TN" ? R.LIGHT_TN : R.LIGHT_DPS).includes(id);
  }
  function drawToken(ctx, state, id, t) {
    const p = state.party[id], x = CX + p.x, y = CY + p.y, col = R.ROLE_COLOR[id];
    const isPlayer = id === state.role;
    ctx.save();
    if (isPlayer) {
      const pulse = 1 + Math.sin(t * 4.2) * .055;
      ctx.save();
      ctx.strokeStyle = "rgba(255,220,128,.92)"; ctx.lineWidth = 2.2; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 11;
      ctx.beginPath(); ctx.arc(x, y, 21.5 * pulse, 0, TAU); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,224,150,.65)"; ctx.lineWidth = 1.2; ctx.setLineDash([3.5, 4.5]); ctx.lineDashOffset = -t * 16;
      ctx.beginPath(); ctx.arc(x, y, 27.2, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,218,133,.055)"; ctx.beginPath(); ctx.arc(x, y, 27, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 影子
    ctx.fillStyle = "rgba(0,0,0,.36)"; ctx.beginPath(); ctx.ellipse(x, y + 14, 16.5, 7.5, 0, 0, TAU); ctx.fill();
    // 主圆片
    ctx.shadowColor = col; ctx.shadowBlur = state.autopilot && isPlayer ? 18 : 10;
    const g = ctx.createLinearGradient(x - 12, y - 16, x + 11, y + 16);
    g.addColorStop(0, lighten(col, .22)); g.addColorStop(.55, col); g.addColorStop(1, darken(col, .16));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 16.2, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(5,15,23,.9)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 13.4, rad(205), rad(320)); ctx.stroke();
    ctx.fillStyle = "#07131c"; ctx.font = '900 12px "Microsoft YaHei UI","Segoe UI",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(id, x, y + .7);
    // 光易伤标记
    if (isHitLight(state, id)) {
      const sx = x + 12, sy = y - 13;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * .8);
      ctx.shadowColor = "#fff3a8"; ctx.shadowBlur = 10; ctx.fillStyle = "#fff1a6";
      for (let i = 0; i < 6; i++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.ellipse(0, -5.2, 1.8, 3.5, 0, 0, TAU); ctx.fill(); }
      ctx.shadowBlur = 0; ctx.fillStyle = "#fffbdc"; ctx.beginPath(); ctx.arc(0, 0, 3.3, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (isPlayer) {
      // 名字小旗
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
      ctx.fillStyle = "#ffd166"; rr(ctx, x - 13, y - 42, 26, 17, 6); ctx.fill();
      ctx.shadowColor = "transparent"; ctx.fillStyle = "#201608"; ctx.font = '800 10px "Microsoft YaHei UI",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(state.autopilot ? "托管" : "你", x, y - 33);
      ctx.restore();
    }
    ctx.restore();
  }
  function lighten(hex, amt) {
    const h = hex.replace("#", ""), n = parseInt(h, 16);
    return `rgb(${Math.round(((n >> 16) & 255) + (255 - ((n >> 16) & 255)) * amt)},${Math.round(((n >> 8) & 255) + (255 - ((n >> 8) & 255)) * amt)},${Math.round((n & 255) + (255 - (n & 255)) * amt)})`;
  }
  function darken(hex, amt) {
    const h = hex.replace("#", ""), n = parseInt(h, 16);
    return `rgb(${Math.round(((n >> 16) & 255) * (1 - amt))},${Math.round(((n >> 8) & 255) * (1 - amt))},${Math.round((n & 255) * (1 - amt))})`;
  }
  function drawAllTokens(ctx, state, t) {
    // 按角色顺序绘制；玩家最后绘制以始终可见。
    R.ROLE_IDS.forEach((id) => { if (id !== state.role) drawToken(ctx, state, id, t); });
    drawToken(ctx, state, state.role, t);
  }

  // ── 提示圈 ────────────────────────────────────────────────
  function drawHints(ctx, state, t) {
    if (state.mode !== "open" || !state.hints || !state.hints.length) return;
    ctx.save();
    state.hints.forEach((h, i) => {
      const x = CX + h.x, y = CY + h.y, pulse = 0.5 + 0.5 * Math.sin(t * 4.5 + i * .8);
      if (h.kind === "region") {
        ctx.save();
        let g = ctx.createRadialGradient(x, y, h.r * .55, x, y, h.r + 5);
        g.addColorStop(0, "rgba(255,214,125,.035)"); g.addColorStop(.8, "rgba(255,209,102,.09)"); g.addColorStop(1, "rgba(255,209,102,.17)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, h.r + 4, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,220,138,${.7 + pulse * .28})`; ctx.lineWidth = 2.5; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 14 + pulse * 8;
        ctx.beginPath(); ctx.arc(x, y, h.r + 3, 0, TAU); ctx.stroke();
        ctx.shadowBlur = 0; ctx.setLineDash([7, 8]); ctx.lineDashOffset = t * 22; ctx.strokeStyle = "rgba(255,236,170,.88)"; ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.arc(x, y, h.r - 6, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      } else {
        const r = h.r;
        ctx.save();
        let g = ctx.createRadialGradient(x, y, r * .35, x, y, r + 5);
        g.addColorStop(0, "rgba(255,209,102,.035)"); g.addColorStop(.72, "rgba(255,209,102,.09)"); g.addColorStop(1, "rgba(255,215,130,.2)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,224,143,${.78 + pulse * .2})`; ctx.lineWidth = 2.5; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 14 + pulse * 7;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        ctx.shadowBlur = 0; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -t * 18; ctx.strokeStyle = "rgba(255,240,188,.88)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, r + 7, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        // 四向小菱标
        ctx.fillStyle = "#ffe7a3";
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.2, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      if (h.label) {
        let ly = CY + h.y - h.r - 18;
        if (ly < 76) ly = CY + h.y + h.r + 19;
        // 避免落到画布外
        ly = Math.max(66, Math.min(748, ly));
        const lx = Math.max(82, Math.min(718, x));
        pill(ctx, h.label, lx, ly, "#ffe3a0", { size: 11.5 });
      }
    });
    ctx.restore();
  }

  // ── 绿世界组合技预兆（力量喷涌 + 蛇踢）────────────────────
  /**
   * 按视频图示还原【力量喷涌】+【蛇踢】的实际范围：
   *   · 上下刀分身：从自身位置向上、向下各一个 90° 扇形（两片对顶）；
   *   · 左右刀分身：从自身位置向左、向右各一个 90° 扇形；
   *   · 蛇踢：中央一整块圆形钢铁。
   * 命中判定与这里是同一套几何（rules.js 的 isInComboDanger）。
   */
  function drawComboTelegraph(ctx, state, t) {
    const at = state.scenario.verticalAt, pulse = .84 + .13 * Math.sin(t * 4.2);
    const half = rad(R.COMBO_HALF_ANGLE);
    const longR = 1000;
    ctx.save();
    ctx.beginPath(); ctx.arc(CX, CY, R.ARENA_R - 9, 0, TAU); ctx.clip();
    // 四片 90° 扇形：每片的顶点在对应分身处，半径远大于场地，由场地圆裁剪。
    R.comboCones(at).forEach((cone) => {
      const rel = R.pointAt(R.COMBO_CLONE_R, cone.clone);
      const ax = CX + rel.x, ay = CY + rel.y, ang = rad(cone.angle);
      ctx.save();
      fan(ctx, ax, ay, longR, ang, half);
      const g = ctx.createRadialGradient(ax, ay, 10, ax, ay, 520);
      g.addColorStop(0, `rgba(255,177,91,${.5 * pulse})`);
      g.addColorStop(.42, `rgba(255,148,62,${.42 * pulse})`);
      g.addColorStop(1, `rgba(255,131,47,${.34 * pulse})`);
      ctx.fillStyle = g; ctx.fill();
      // 两翼射线与扇面弧边的亮橙描边。填充在前，描边在后，重叠扇区自然更亮。
      ctx.shadowColor = "#ff9d48"; ctx.shadowBlur = 16;
      ctx.strokeStyle = `rgba(255,190,108,${.92 * pulse})`; ctx.lineWidth = 2.8; ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();
    });
    // 中央蛇踢钢铁：实心圆形范围，位于扇形之上。
    const steelR = R.COMBO_STEEL_R;
    let st = ctx.createRadialGradient(CX, CY, 10, CX, CY, steelR);
    st.addColorStop(0, `rgba(255,175,82,${.47 * pulse})`); st.addColorStop(.7, `rgba(255,157,62,${.4 * pulse})`); st.addColorStop(1, `rgba(255,176,85,${.45 * pulse})`);
    ctx.fillStyle = st; ctx.beginPath(); ctx.arc(CX, CY, steelR, 0, TAU); ctx.fill();
    ctx.save(); ctx.shadowColor = "#ff9e45"; ctx.shadowBlur = 19; ctx.strokeStyle = "rgba(255,192,111,.96)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(CX, CY, steelR, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = "rgba(255,229,174,.32)"; ctx.lineWidth = 1.3; ctx.setLineDash([7, 8]); ctx.lineDashOffset = t * 9; ctx.beginPath(); ctx.arc(CX, CY, steelR - 9, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.restore();
  }

  // ── 双平台与八塔 ──────────────────────────────────────────
  function drawPlatform(ctx, key, state, t, opt = {}) {
    const pf = R.PLATFORM[key], x = CX + pf.x, y = CY + pf.y, r = pf.r;
    ctx.save();
    ctx.shadowColor = "rgba(104,177,255,.32)"; ctx.shadowBlur = 22;
    let g = ctx.createRadialGradient(x - 24, y - 35, 8, x, y, r + 4);
    g.addColorStop(0, "#2a4668"); g.addColorStop(.52, "#1b3150"); g.addColorStop(.86, "#14233d"); g.addColorStop(1, "#0c172c");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.save(); ctx.clip();
    ctx.strokeStyle = "rgba(158,202,255,.10)"; ctx.lineWidth = 1;
    for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(x + i * 24, y - r); ctx.lineTo(x + i * 24 + r, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + i * 24, y - r); ctx.lineTo(x + i * 24 - r, y); ctx.stroke(); }
    for (const rr0 of [36, 71, 108]) { ctx.strokeStyle = "rgba(154,207,255,.065)"; ctx.beginPath(); ctx.arc(x, y, rr0, 0, TAU); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = "rgba(219,240,255,.85)"; ctx.lineWidth = 2; ctx.shadowColor = "rgba(156,211,255,.65)"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(130,213,255,.23)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r - 8, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  function drawPlatforms(ctx, state, t) {
    // 让整场暗下来，仅保留两座平台
    ctx.save(); ctx.fillStyle = "rgba(4,7,17,.5)"; ctx.beginPath(); ctx.arc(CX, CY, R.ARENA_R - 9, 0, TAU); ctx.fill(); ctx.restore();
    drawPlatform(ctx, "W", state, t); drawPlatform(ctx, "E", state, t);
    // 平台下的幽蓝光
    for (const k of ["W", "E"]) {
      const pf = R.PLATFORM[k];
      let g = ctx.createRadialGradient(CX + pf.x, CY + pf.y + 15, 60, CX + pf.x, CY + pf.y, pf.r + 28);
      g.addColorStop(0, "rgba(72,148,255,.12)"); g.addColorStop(1, "rgba(72,148,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX + pf.x, CY + pf.y, pf.r + 28, 0, TAU); ctx.fill();
    }
  }
  function drawTowerSlots(ctx, state, t, opt = {}) {
    const alpha = opt.alpha == null ? 1 : opt.alpha;
    for (const pk of ["W", "E"]) {
      R.SLOT_ORDER.forEach((slot) => {
        const pos = R.slotInfo(pk, slot), type = pos.type, info = R.TOWER_INFO[type];
        const x = CX + pos.x, y = CY + pos.y, col = info.color;
        const pulse = .78 + .22 * Math.sin(t * 3.5 + x * .03);
        ctx.save(); ctx.globalAlpha = alpha;
        // 塔底光环
        let g = ctx.createRadialGradient(x, y, 2, x, y, 34);
        g.addColorStop(0, rgba(col, .22)); g.addColorStop(.7, rgba(col, .08)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(col, .9 * pulse); ctx.lineWidth = 2.3; ctx.shadowColor = col; ctx.shadowBlur = 11 + pulse * 4;
        ctx.beginPath(); ctx.arc(x, y, 31, 0, TAU); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = rgba("#9fe8ff", .34); ctx.lineWidth = 1.1; ctx.setLineDash([3, 5]); ctx.lineDashOffset = t * 8;
        ctx.beginPath(); ctx.arc(x, y, 36.5, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        // 属性水印
        ctx.fillStyle = rgba(col, .17); ctx.font = '700 33px "STKaiti","KaiTi","Microsoft YaHei",serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(info.glyph, x, y + 1);
        ctx.restore();
        // 小标签
        pill(ctx, info.name, x, y - 45, col, { size: 10.5, bg: "rgba(5,13,24,.9)", padX: 11, strokeAlpha: .48 });
        if (info.props === 3) {
          ctx.save(); ctx.fillStyle = rgba(col, .82); ctx.beginPath(); ctx.arc(x + 22, y - 48, 2.1, 0, TAU); ctx.fill(); ctx.restore();
        }
      });
    }
  }
  function drawTowerEffects(ctx, state, t) {
    const ef = state.effect; if (!ef) return;
    const s = state.scenario, time = state.taskTime;
    // 选择题模式：高亮阶段持续显示塔效果；答对后的 resolve 阶段逐渐淡出，让自动跑位的角色清晰可见。
    const fade = state.phase === "resolve" ? 1 - clamp01(state.phaseTime / Math.max(.2, state.question ? state.question.resolveDuration : 1.1)) : 1;
    // 石笋圈（土塔）
    R.ROLE_IDS.forEach((id) => {
      const gi = state.effectRoles[id], p = R.finalSlotPos(id, s.lightGroup);
      if (gi.type === "earth") {
        const x = CX + p.x, y = CY + p.y, prog = clamp01(time / state.duration), pulse = .55 + .3 * Math.sin(t * 8);
        ctx.save(); ctx.globalAlpha = fade;
        let g = ctx.createRadialGradient(x, y, 10, x, y, 59); g.addColorStop(0, `rgba(255,149,70,${.24 + prog * .14})`); g.addColorStop(.78, `rgba(255,135,64,${.13 + prog * .1})`); g.addColorStop(1, "rgba(255,160,80,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 60, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,169,92,${.65 + prog * .3})`; ctx.lineWidth = 2.2; ctx.shadowColor = "#ff9859"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(x, y, 56, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255,212,148,.5)"; ctx.lineWidth = 1.2; ctx.setLineDash([4, 5]); ctx.lineDashOffset = t * 13;
        ctx.beginPath(); ctx.arc(x, y, 56 - prog * 14, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        // 地刺预兆
        ctx.globalAlpha = (.3 + prog * .45) * fade;
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; ctx.fillStyle = "#ffc58e"; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 45, y + Math.sin(a) * 45); ctx.lineTo(x + Math.cos(a + .18) * 22, y + Math.sin(a + .18) * 22); ctx.lineTo(x + Math.cos(a - .18) * 22, y + Math.sin(a - .18) * 22); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }
    });
    // 火塔光环、风塔漩涡
    R.ROLE_IDS.forEach((id) => {
      const gi = state.effectRoles[id], token = state.party[id], x = CX + token.x, y = CY + token.y;
      if (gi.type === "fire") {
        ctx.save(); const pulse = .64 + .28 * Math.sin(t * 5 + token.x);
        let g = ctx.createRadialGradient(x, y, 8, x, y, 33); g.addColorStop(0, "rgba(255,110,50,.08)"); g.addColorStop(.7, `rgba(255,115,55,${.22 * pulse})`); g.addColorStop(1, "rgba(255,100,50,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 33, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,147,83,${.8 * pulse})`; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.lineDashOffset = t * 12; ctx.beginPath(); ctx.arc(x, y, 27, 0, TAU); ctx.stroke(); ctx.restore();
      }
      if (gi.type === "wind") {
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.strokeStyle = "rgba(132,245,211,.9)"; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.shadowColor = "#68e7c2"; ctx.shadowBlur = 11;
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 0, 25 + k * 5, t * 4 + k * 2.1, t * 4 + k * 2.1 + 1.55); ctx.stroke(); }
        ctx.restore();
      }
    });
    // 暗塔激光：从塔心穿过踩塔者方向指向场外
    const laserAlpha = fade;
    if (laserAlpha > 0.02) {
      R.ROLE_IDS.forEach((id) => {
        const gi = state.effectRoles[id]; if (gi.type !== "dark") return;
        const slot = ef.finalMap[id], len = Math.hypot(slot.x, slot.y) || 1, dir = { x: slot.x / len, y: slot.y / len };
        const x1 = CX + slot.x, y1 = CY + slot.y, x2 = x1 + dir.x * 246, y2 = y1 + dir.y * 246;
        ctx.save(); ctx.globalAlpha = laserAlpha; ctx.lineCap = "round";
        ctx.shadowColor = "#a755ff"; ctx.shadowBlur = 18; ctx.strokeStyle = "rgba(170,88,255,.55)"; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.shadowBlur = 10; ctx.strokeStyle = "rgba(225,178,255,.95)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,247,255,.95)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        // 落点小符
        ctx.fillStyle = "rgba(191,126,255,.32)"; ctx.beginPath(); ctx.arc(x1, y1, 31 + Math.sin(t * 7) * 2, 0, TAU); ctx.fill();
        ctx.restore();
      });
    }
    // 风塔击飞尾迹
    if (time >= .68 && time < 1.28) {
      const k = 1 - smooth(.68, 1.28, time);
      R.ROLE_IDS.forEach((id) => {
        const gi = state.effectRoles[id]; if (gi.type !== "wind") return;
        const from = R.finalSlotPos(id, s.lightGroup), to = gi.anchor;
        ctx.save(); ctx.globalAlpha = k * .8; ctx.strokeStyle = "#85f5d7"; ctx.lineWidth = 2.2; ctx.shadowColor = "#68efd0"; ctx.shadowBlur = 10; ctx.setLineDash([11, 6]); ctx.lineDashOffset = t * 80;
        ctx.beginPath(); ctx.moveTo(CX + from.x, CY + from.y); ctx.quadraticCurveTo(CX + (from.x + to.x) / 2, CY + (from.y + to.y) / 2 - 45, CX + to.x, CY + to.y); ctx.stroke();
        ctx.restore();
      });
    }
  }
  function drawRangeHalos(ctx, state, t) {
    const s = state.scenario;
    // 目标引导线：暗塔（近）→最近的人，风塔（远）→最远的人。
    if (state.taskTime > 1.5) {
      const a = smooth(1.5, 2.4, state.taskTime);
      R.ROLE_IDS.forEach((id) => {
        const gi = R.guideInfoFor(id, s.lightGroup); if (gi.type !== "dark" && gi.type !== "wind") return;
        const from = state.party[id]; let best = null, bd = gi.type === "dark" ? Infinity : -1;
        R.ROLE_IDS.forEach((other) => { if (other === id) return; const d = R.dist(from, state.party[other]); if (gi.type === "dark" ? d < bd : d > bd) { bd = d; best = other; } });
        if (!best) return;
        const to = state.party[best];
        ctx.save(); ctx.globalAlpha = a * .38; ctx.strokeStyle = gi.type === "dark" ? "#c291ff" : "#8cf2d2"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]); ctx.lineDashOffset = -t * 18;
        ctx.beginPath(); ctx.moveTo(CX + from.x, CY + from.y); ctx.lineTo(CX + to.x, CY + to.y); ctx.stroke(); ctx.restore();
      });
    }
    R.ROLE_IDS.forEach((id) => {
      const gi = R.guideInfoFor(id, s.lightGroup); if (gi.type !== "dark" && gi.type !== "wind") return;
      const tk = state.party[id], x = CX + tk.x, y = CY + tk.y, col = gi.type === "dark" ? "#c18aff" : "#8ef2d1";
      const pulse = .62 + .3 * Math.sin(t * 5 + x * .02);
      ctx.save(); ctx.strokeStyle = rgba(col, pulse); ctx.lineWidth = 2.2; ctx.shadowColor = col; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(x, y, 24 + Math.sin(t * 4 + id.length) * 1.4, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.setLineDash([3, 4]); ctx.lineDashOffset = t * 10; ctx.strokeStyle = rgba(col, .55); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 29, 0, TAU); ctx.stroke(); ctx.restore();
      pill(ctx, gi.type === "dark" ? "近" : "远", x, y - 32, col, { size: 10.5, padX: 12 });
    });
  }

  // ── 第一轮 / 第二轮影子再现 ───────────────────────────────
  function drawShadowReprisal(ctx, state, round, t) {
    const s = state.scenario;
    const active = R.reprisalAllGhosts(s.firstBatch, round);
    const bigs = R.reprisalBigGhosts(s.firstBatch, round);
    R.ALL_MARKS.forEach((m) => {
      const on = active.includes(m), p = R.pointAt(R.GHOST_R, m);
      drawGhost(ctx, p, { alpha: on ? 1 : .12, scale: on ? .94 : .8, color: "#ffe4ac", t, highlight: false });
      if (on) {
        const stored = R.ghostSkillType(m);
        const ip = R.pointAt(R.GHOST_R - 31, m);
        ctx.save(); ctx.globalAlpha = .95; drawMarkerIcon(ctx, ip.x, ip.y, stored, .95, .96); ctx.restore();
      }
    });
    // 活跃的大圈预警
    bigs.forEach((m, i) => {
      const p = px(R.pointAt(R.GHOST_R - 2, m)), pulse = .5 + .5 * Math.sin(t * 7 + i);
      ctx.save(); ctx.strokeStyle = `rgba(255,102,108,${.54 + pulse * .3})`; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 16;
      ctx.shadowColor = "#ff5968"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(p.x, p.y, 47 + pulse * 2, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      let g = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 47); g.addColorStop(0, "rgba(255,80,90,.05)"); g.addColorStop(.7, "rgba(255,65,86,.085)"); g.addColorStop(1, "rgba(255,65,86,.18)"); ctx.fillStyle = g; ctx.fill();
      ctx.restore();
    });
    // 只有答对后的自动跑位阶段才画出玩家通往集合点的金色引导线，作答前不能剧透。
    if (state.phase === "resolve") {
      const rr0 = state.role;
      const rp = R.reprisalPosition(s.firstBatch, round, rr0);
      ctx.save(); ctx.globalAlpha = .42; ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 1.4; ctx.setLineDash([3, 8]); ctx.lineDashOffset = -t * 16;
      ctx.beginPath(); ctx.moveTo(CX + state.party[rr0].x, CY + state.party[rr0].y); ctx.lineTo(CX + rp.anchor.x, CY + rp.anchor.y); ctx.stroke(); ctx.restore();
    }
  }

  // ── 蓝世界平台扇形预警 ────────────────────────────────────
  function drawVortex(ctx, rel, radius, t, alpha = 1) {
    const x = CX + rel.x, y = CY + rel.y;
    ctx.save(); ctx.globalAlpha = alpha;
    let glow = ctx.createRadialGradient(x, y, radius * .2, x, y, radius * 1.8);
    glow.addColorStop(0, "rgba(10,8,22,.95)"); glow.addColorStop(.5, "rgba(107,73,218,.34)"); glow.addColorStop(1, "rgba(110,110,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, radius * 1.8, 0, TAU); ctx.fill();
    ctx.fillStyle = "#070711"; ctx.shadowColor = "#7a62ff"; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2.4); ctx.strokeStyle = "rgba(163,142,255,.76)"; ctx.lineWidth = 2.1; ctx.lineCap = "round";
    for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let j = 0; j < 24; j++) { const a = k * TAU / 3 + j * .095, rr0 = radius * (.26 + j / 24 * .68); const xx = Math.cos(a) * rr0, yy = Math.sin(a) * rr0; if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); } ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = "rgba(105,188,255,.56)"; for (let i = 0; i < 7; i++) { const a = t * 1.6 + i * .9, rr0 = radius * (1.12 + .16 * Math.sin(t * 3 + i)); ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr0, y + Math.sin(a) * rr0, 1.2, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function drawFanPlatformDanger(ctx, state, t, opt = {}) {
    const info = R.fanCloneInfo(state.scenario);
    const fanKey = info.safePlatform, steelKey = fanKey === "W" ? "E" : "W";
    const pulse = opt.alpha == null ? (.8 + .15 * Math.sin(t * 4.5)) : opt.alpha;
    // 钢铁平台：整块危险
    {
      const pf = R.PLATFORM[steelKey], x = CX + pf.x, y = CY + pf.y;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, pf.r - 1, 0, TAU); ctx.clip();
      let g = ctx.createRadialGradient(x, y, 4, x, y, pf.r + 8);
      g.addColorStop(0, `rgba(255,125,63,${.44 * pulse})`); g.addColorStop(.75, `rgba(255,129,54,${.34 * pulse})`); g.addColorStop(1, `rgba(255,155,70,${.24 * pulse})`);
      ctx.fillStyle = g; ctx.fillRect(x - pf.r, y - pf.r, pf.r * 2, pf.r * 2);
      // 旋转钢铁环，提示这是蛇踢
      ctx.strokeStyle = "rgba(255,220,166,.33)"; ctx.lineWidth = 1.5; ctx.setLineDash([9, 7]); ctx.lineDashOffset = t * 18;
      for (const rr0 of [49, 94, 120]) { ctx.beginPath(); ctx.arc(x, y, rr0, 0, TAU); ctx.stroke(); }
      ctx.restore();
    }
    // 扇形平台：按上下/左右刀绘制橙色危险扇面
    {
      const pf = R.PLATFORM[fanKey], x = CX + pf.x, y = CY + pf.y;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, pf.r - 1, 0, TAU); ctx.clip();
      let dirs, half;
      if (info.verticalAbsorbed) { dirs = [-90, 90]; half = rad(49); } else { dirs = [180, 0]; half = rad(48); }
      dirs.forEach((deg) => {
        const fanR = opt.fanRadius || 157;
        fan(ctx, x, y, fanR, rad(deg), half);
        let g = ctx.createRadialGradient(x, y, 8, x, y, fanR); g.addColorStop(0, `rgba(255,174,83,${.55 * pulse})`); g.addColorStop(.75, `rgba(255,132,46,${.43 * pulse})`); g.addColorStop(1, `rgba(255,132,46,${.24 * pulse})`);
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = `rgba(255,190,113,${.78 * pulse})`; ctx.lineWidth = 2.2; ctx.shadowColor = "#ff9f50"; ctx.shadowBlur = 9; ctx.stroke(); ctx.shadowBlur = 0;
      });
      ctx.restore();
      drawImp(ctx, { x: pf.x, y: pf.y }, 23, t, { alpha: .95, float: 0 });
    }
    drawImp(ctx, { x: R.PLATFORM[steelKey].x, y: R.PLATFORM[steelKey].y }, 23, t, { dark: true, alpha: .88, float: 0 });
    if (!opt.noLabels) {
      pill(ctx, "扇形分身 · 在此平台找安全区", CX + R.PLATFORM[fanKey].x, CY - R.PLATFORM[fanKey].r - 18, "#ffd18a", { size: 11 });
      pill(ctx, "钢铁分身 · 整块平台危险", CX + R.PLATFORM[steelKey].x, CY + R.PLATFORM[steelKey].r + 21, "#ffac7e", { size: 11 });
    }
  }

  // ── 最后北侧黑洞分身 ──────────────────────────────────────
  function drawFinalDanger(ctx, state, t) {
    const s = state.scenario, sides = s.absorbed === s.verticalAt, time = state.taskTime;
    const c = { x: R.FINAL_CLONE.x, y: R.FINAL_CLONE.y }, x = CX + c.x, y = CY + c.y;
    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, R.ARENA_R - 9, 0, TAU); ctx.clip();
    const pulse = .8 + .16 * Math.sin(t * 5.4);
    if (sides) {
      // 上下刀分身被吸入 → 两侧安全：正南中央是危险喷吐，东西两翼安全。
      const rOut = 420, half = rad(57);
      fan(ctx, x, y, rOut, rad(90), half);
      let g = ctx.createRadialGradient(x, y, 8, x, y, rOut); g.addColorStop(0, `rgba(255,160,77,${.52 * pulse})`); g.addColorStop(.55, `rgba(255,136,52,${.4 * pulse})`); g.addColorStop(1, `rgba(255,123,46,${.2 * pulse})`);
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = `rgba(255,190,112,${.82 * pulse})`; ctx.lineWidth = 2.5; ctx.shadowColor = "#ff9f50"; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowBlur = 0;
    } else {
      // 上下刀分身没被吸入 → 目标圈安全：左右两束扇形，中间留给目标圈。
      const rOut = 420, half = rad(29);
      [34, 146].forEach((deg) => {
        fan(ctx, x, y, rOut, rad(deg), half);
        let g = ctx.createRadialGradient(x, y, 8, x, y, rOut); g.addColorStop(0, `rgba(255,160,77,${.48 * pulse})`); g.addColorStop(.55, `rgba(255,136,52,${.36 * pulse})`); g.addColorStop(1, `rgba(255,123,46,${.18 * pulse})`);
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = `rgba(255,190,112,${.8 * pulse})`; ctx.lineWidth = 2.3; ctx.shadowColor = "#ff9f50"; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0;
      });
    }
    ctx.restore();
    // 黑洞旋涡渐隐，被放出的分身从北侧现身
    if (time < 1.15) drawVortex(ctx, { x: c.x, y: c.y }, 37, t, 1 - smooth(.72, 1.15, time));
    drawImp(ctx, c, 27, t, { alpha: smooth(.12, .72, time), float: 0 });
    if (time > .45) {
      const tail = smooth(.45, .8, time);
      ctx.save(); ctx.globalAlpha = tail * .52; ctx.strokeStyle = "#ffce8c"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 7]); ctx.lineDashOffset = t * 15;
      ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.lineTo(x, y + 132); ctx.stroke(); ctx.restore();
    }
  }

  // ── 终幕 ──────────────────────────────────────────────────
  function drawEnding(ctx, state, t) {
    ctx.save();
    // 金色放射光
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(CX, CY);
    for (let i = 0; i < 18; i++) {
      const a = i * TAU / 18 + t * .12, w = .052 + .02 * Math.sin(i * 2.3 + t);
      const g = ctx.createLinearGradient(0, 0, Math.cos(a) * 520, Math.sin(a) * 520);
      g.addColorStop(0, "rgba(255,234,172,.25)"); g.addColorStop(.55, "rgba(255,180,105,.075)"); g.addColorStop(1, "rgba(255,150,80,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * 560, Math.sin(a - w) * 560); ctx.lineTo(Math.cos(a + w) * 560, Math.sin(a + w) * 560); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    drawWaymarks(ctx, "ending", .34);
    drawBoss(ctx, t, { alpha: .9 - smooth(1.9, 5.3, state.taskTime) * .24, scale: 1 + .03 * Math.sin(t * 3), ring: false });
    // 升腾的火星
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 36; i++) {
      const a = i * 2.399 + t * (.3 + i % 3 * .12), rr0 = 55 + mod(i * 47 + t * (48 + i % 5 * 12), 285);
      const px0 = CX + Math.cos(a) * rr0, py0 = CY + Math.sin(a) * rr0 * .68 - (rr0 - 55) * .58;
      ctx.fillStyle = `rgba(255,${188 + i % 4 * 10},${108 + i % 3 * 16},${.24 + .3 * Math.sin(t * 3 + i)})`;
      ctx.beginPath(); ctx.arc(px0, py0, .9 + i % 4 * .38, 0, TAU); ctx.fill();
    }
    ctx.restore();
    drawAllTokens(ctx, state, t);
    // 破梦闪光
    const burst = Math.exp(-state.taskTime * 1.05) * (.78 + .22 * Math.sin(t * 13));
    if (burst > .012) {
      let g = ctx.createRadialGradient(CX, CY, 14, CX, CY, 440);
      g.addColorStop(0, `rgba(255,250,221,${burst * .98})`); g.addColorStop(.24, `rgba(255,227,159,${burst * .83})`); g.addColorStop(.58, `rgba(255,173,101,${burst * .38})`); g.addColorStop(1, "rgba(255,140,80,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 800, 800);
    }
    ctx.save(); ctx.globalAlpha = smooth(1.9, 5.2, state.taskTime) * .18; ctx.fillStyle = "#fff3d4"; ctx.fillRect(0, 0, 800, 800); ctx.restore();
  }

  // ── 主渲染入口 ────────────────────────────────────────────
  function draw(ctx, state, env) {
    const t = env.now, w = state.world, task = state.task, s = state.scenario;
    const scale = ctx.canvas.width / 800;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 800, 800);
    ctx.lineJoin = "round";
    backdrop(ctx, w, t);
    arena(ctx, w, t);
    if (task === "ending") { drawEnding(ctx, state, t); return; }
    const platformTask = ["towerAssign", "towerSoak", "towerEffect", "rangeGuide", "blueDodge", "blackhole"].includes(task);
    if (platformTask) drawPlatforms(ctx, state, t);
    // 底层范围提示
    if (task === "bluePreview" || task === "comboDodge") drawComboTelegraph(ctx, state, t);
    if (task === "blueDodge") drawFanPlatformDanger(ctx, state, t);
    if (task === "finalDodge") drawFinalDanger(ctx, state, t);
    // BOSS
    drawBoss(ctx, t, { ring: !platformTask || task === "rangeGuide" || task === "towerAssign" || task === "blackhole" || task === "blueDodge", scale: task === "blueDodge" ? .88 : 1, alpha: platformTask && task !== "blueDodge" ? .94 : 1 });
    // 标点
    drawWaymarks(ctx, w, task === "blueDodge" || task === "finalDodge" ? .5 : platformTask ? .7 : .94);
    // 场景专属层
    if (platformTask && ["towerAssign", "towerSoak", "towerEffect"].includes(task)) {
      drawTowerSlots(ctx, state, t, { alpha: task === "towerEffect" ? .62 : 1 });
    }
    switch (task) {
      case "ghost": {
        const phase = state.ghostPhase || "move";
        const first = R.marksOfParity(s.firstBatch), second = R.marksOfParity(s.firstBatch === "card" ? "diag" : "card");
        const ownMark = s.ghostAt[state.role];
        /** 画一只伪人 + 它连向主人的线；玩家的连线用金色虚线。 */
        const drawMember = (m, alpha) => {
          if (alpha <= .012) return;
          const rel = R.pointAt(R.GHOST_R, m);
          const owner = R.ROLE_IDS.find((id) => s.ghostAt[id] === m);
          const tk = state.party[owner], you = owner === state.role;
          ctx.save();
          ctx.strokeStyle = you ? `rgba(255,220,130,${.94 * alpha})` : rgba(R.ROLE_COLOR[owner], .3 * alpha);
          ctx.lineWidth = you ? 2.1 : 1.25;
          if (you) { ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 9; ctx.setLineDash([7, 5]); }
          ctx.beginPath(); ctx.moveTo(CX + rel.x, CY + rel.y); ctx.lineTo(CX + tk.x, CY + tk.y); ctx.stroke();
          ctx.restore();
          drawGhost(ctx, rel, { alpha, scale: you ? 1.19 : .92, t, highlight: you, color: "#ffe4ac" });
        };
        if (phase === "tutorial") {
          // 开场对照图在弹窗内；场地保持空镜，等待点击「开始观察本局」。
          break;
        } else if (phase === "observe") {
          const tt = state.taskTime;
          // 第一批独自亮起约 2.3 秒 → 淡出 → 空一拍 → 第二批亮起 → 淡出，随后进入作答。
          const aFirst = smooth(.06, .38, tt) * (1 - smooth(2.38, 2.82, tt));
          const aSecond = smooth(3.02, 3.42, tt) * (1 - smooth(5.72, 6.16, tt));
          first.forEach((m) => drawMember(m, aFirst));
          second.forEach((m) => drawMember(m, aSecond));
          if (tt < 2.88) {
            if (aFirst > .05) pill(ctx, "第一批伪人出现 · 先看这四个点", CX, 108, "#ffe4ac", { size: 13, bg: "rgba(23,18,10,.9)", strokeAlpha: .75 });
          } else if (aSecond > .05) {
            pill(ctx, "第二批伪人出现 · 记住另一组四个点", CX, 108, "#b8efff", { size: 13, bg: "rgba(8,21,30,.9)", strokeAlpha: .75 });
          }
          // 顶部节奏点：第一批（金）→ 第二批（青），提示这是「先后」而不是同时出现。
          const dotY = 132;
          ctx.save();
          ctx.strokeStyle = "rgba(210,235,232,.28)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(CX - 31, dotY); ctx.lineTo(CX + 31, dotY); ctx.stroke();
          ctx.fillStyle = tt < 3.0 ? "#ffd166" : "rgba(255,209,102,.33)"; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = tt < 3.0 ? 9 : 0; ctx.beginPath(); ctx.arc(CX - 34, dotY, 4, 0, TAU); ctx.fill();
          ctx.shadowColor = "#8cecff"; ctx.fillStyle = tt >= 2.88 ? "#8cecff" : "rgba(140,236,255,.33)"; ctx.shadowBlur = tt >= 2.88 ? 9 : 0; ctx.beginPath(); ctx.arc(CX + 34, dotY, 4, 0, TAU); ctx.fill();
          ctx.restore();
        } else if (phase === "recall") {
          pill(ctx, "记忆作答 · 刚才哪一组先亮起？", CX, 112, "#ffe4ac", { size: 13.5, bg: "rgba(22,18,12,.92)", strokeAlpha: .8 });
        } else {
          // 作答正确后才让八只伪人与八条连线同时显现，开放预站位。
          R.ROLE_IDS.forEach((id) => drawMember(s.ghostAt[id], id === state.role ? 1 : .95));
        }
        break;
      }
      case "bluePreview": {
        drawImp(ctx, R.pointAt(R.COMBO_CLONE_R, "A"), 25, t, { alpha: .95 });
        drawImp(ctx, R.pointAt(R.COMBO_CLONE_R, "C"), 25, t, { alpha: .95 });
        drawImp(ctx, { x: 0, y: 98 }, 22, t, { alpha: .92 });
        break;
      }
      case "intercept": {
        // 外层伪人淡影，表示接线来源
        R.ALL_MARKS.forEach((m) => drawGhost(ctx, R.pointAt(R.GHOST_R, m), { alpha: .15, scale: .78, t }));
        R.ALL_MARKS.forEach((m) => {
          const cl = R.pointAt(R.CLONE_R, m), type = R.cloneSkillType(m, s.sharingAt), ic = R.pointAt(129, m);
          drawImp(ctx, cl, 27, t, { float: 0 });
          drawMarkerIcon(ctx, ic.x, ic.y, type, 1.06, 1);
        });
        break;
      }
      case "comboDodge": {
        drawImp(ctx, R.pointAt(R.COMBO_CLONE_R, "A"), 25, t, { alpha: .92 });
        drawImp(ctx, R.pointAt(R.COMBO_CLONE_R, "C"), 25, t, { alpha: .92 });
        drawImp(ctx, { x: 0, y: 98 }, 22, t, { alpha: .9 });
        break;
      }
      case "volley": {
        // 背景里隐隐浮现等待判定的八个分身
        R.ALL_MARKS.forEach((m) => drawImp(ctx, R.pointAt(R.CLONE_R, m), 22, t, { alpha: .105, float: 0 }));
        // 大圈预警圈：作答前先高亮在正确落点上，答对后跟随角色移动。
        R.ROLE_IDS.forEach((id) => {
          if (!state.roundPos[id] || !state.roundPos[id].isBigCarrier) return;
          const tk = state.phase === "resolve" ? state.party[id] : ((state.volleyMarkPositions && state.volleyMarkPositions[id]) || state.party[id]);
          const x = CX + tk.x, y = CY + tk.y, pulse = .5 + .5 * Math.sin(t * 7);
          ctx.save(); ctx.strokeStyle = `rgba(255,166,83,${.8 + pulse * .15})`; ctx.lineWidth = 2.4; ctx.shadowColor = "#ff9f50"; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(x, y, 44 + pulse * 2, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
          let g = ctx.createRadialGradient(x, y, 6, x, y, 46); g.addColorStop(0, "rgba(255,130,57,.22)"); g.addColorStop(.75, "rgba(255,130,57,.095)"); g.addColorStop(1, "rgba(255,130,57,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 46, 0, TAU); ctx.fill();
          ctx.strokeStyle = "rgba(255,221,166,.42)"; ctx.lineWidth = 1.1; ctx.setLineDash([4, 5]); ctx.lineDashOffset = t * 14; ctx.beginPath(); ctx.arc(x, y, 50 + pulse * 3, 0, TAU); ctx.stroke(); ctx.restore();
        });
        // 分摊持有者的金色集合高亮：作答前标在集合点，答对后跟随角色。
        R.ROLE_IDS.forEach((id) => {
          const vp = state.roundPos[id]; if (!vp || vp.type !== "分摊" || !vp.pair.includes(vp.line)) return;
          const tk = state.phase === "resolve" ? state.party[id] : ((state.volleyMarkPositions && state.volleyMarkPositions[id]) || state.party[id]);
          const x = CX + tk.x, y = CY + tk.y, gp = .5 + .5 * Math.sin(t * 6 + x * .03);
          ctx.save(); const g = ctx.createRadialGradient(x, y, 2, x, y, 42); g.addColorStop(0, "rgba(255,225,130,.4)"); g.addColorStop(.62, "rgba(255,205,100,.2)"); g.addColorStop(1, "rgba(255,200,90,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 42, 0, TAU); ctx.fill();
          ctx.strokeStyle = `rgba(255,222,135,${.55 + gp * .35})`; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]); ctx.lineDashOffset = t * 10; ctx.beginPath(); ctx.arc(x, y, 32 + gp * 2, 0, TAU); ctx.stroke(); ctx.restore();
        });
        break;
      }
      case "towerEffect": drawTowerEffects(ctx, state, t); break;
      case "rangeGuide": drawRangeHalos(ctx, state, t); break;
      case "blackhole": {
        // 黑洞吸走一只扇形分身（镜头化表现）：先出现漩涡，再落定两只剩余分身。
        if (state.taskTime < 1.45) drawVortex(ctx, { x: 0, y: -8 }, 39, t, 1 - smooth(1.0, 1.45, state.taskTime));
        const appear = smooth(.55, 1.35, state.taskTime);
        if (appear > 0.01) {
          // 预兆在观察阶段呈现，帮助玩家辨认哪一只是扇形分身。
          ctx.save(); ctx.globalAlpha = appear * .95;
          const info = R.fanCloneInfo(s);
          const fanKey = info.safePlatform, steelKey = fanKey === "W" ? "E" : "W";
          const pf = R.PLATFORM[fanKey], x = CX + pf.x, y = CY + pf.y;
          // 只画扇形平台的橙色扇面，钢铁平台整块淡橙。
          ctx.save(); ctx.beginPath(); ctx.arc(x, y, pf.r - 1, 0, TAU); ctx.clip();
          const dirs = info.verticalAbsorbed ? [-90, 90] : [180, 0], half = rad(info.verticalAbsorbed ? 49 : 48);
          dirs.forEach((deg) => { fan(ctx, x, y, 157, rad(deg), half); let gg = ctx.createRadialGradient(x, y, 8, x, y, 157); gg.addColorStop(0, "rgba(255,170,83,.34)"); gg.addColorStop(.8, "rgba(255,132,46,.24)"); gg.addColorStop(1, "rgba(255,132,46,.12)"); ctx.fillStyle = gg; ctx.fill(); ctx.strokeStyle = "rgba(255,190,113,.58)"; ctx.lineWidth = 1.8; ctx.stroke(); });
          ctx.restore();
          const sp = R.PLATFORM[steelKey], sx = CX + sp.x, sy = CY + sp.y;
          ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, sp.r - 1, 0, TAU); ctx.clip(); let sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, sp.r + 8); sg.addColorStop(0, "rgba(255,125,63,.32)"); sg.addColorStop(1, "rgba(255,135,58,.13)"); ctx.fillStyle = sg; ctx.fillRect(sx - sp.r, sy - sp.r, sp.r * 2, sp.r * 2);
          ctx.strokeStyle = "rgba(255,214,155,.25)"; ctx.lineWidth = 1.4; ctx.setLineDash([8, 6]); ctx.lineDashOffset = t * 14; for (const rr0 of [49, 94, 120]) { ctx.beginPath(); ctx.arc(sx, sy, rr0, 0, TAU); ctx.stroke(); } ctx.restore();
          drawImp(ctx, { x: pf.x, y: pf.y }, 23, t, { alpha: appear, float: 0 });
          drawImp(ctx, { x: sp.x, y: sp.y }, 23, t, { dark: true, alpha: appear * .92, float: 0 });
          ctx.restore();
          pill(ctx, "扇形分身", CX + pf.x, CY + pf.y - pf.r - 16, "#ffd18a", { size: 11, bg: "rgba(5,12,22,.82)", strokeAlpha: .45 });
          pill(ctx, "钢铁分身", CX + sp.x, CY + sp.y - sp.r - 16, "#c9a9ff", { size: 11, bg: "rgba(5,12,22,.82)", strokeAlpha: .4 });
        }
        if (state.taskTime > .25) {
          const a = clamp01(smooth(.25, .7, state.taskTime)) * (1 - smooth(5.9, 7.2, state.taskTime));
          if (a > .01) { ctx.save(); ctx.globalAlpha = a; pill(ctx, `黑洞吸入：${s.absorbed} 点分身（${state.scenario.absorbed === s.verticalAt ? "上下刀" : "左右刀"}）`, CX, 112, "#ffb58e", { size: 12, bg: "rgba(12,10,26,.9)" }); ctx.restore(); }
        }
        break;
      }
      case "reprisal1": drawShadowReprisal(ctx, state, 1, t); break;
      case "blueDodge": drawFanPlatformDanger(ctx, state, t); break;
      case "reprisal2": drawShadowReprisal(ctx, state, 2, t); break;
      case "finalDodge": break;
    }
    if (state.autopilot && !["volley", "towerEffect", "rangeGuide", "reprisal1", "reprisal2", "finalDodge"].includes(task)) {
      ctx.save(); ctx.globalAlpha = .9; pill(ctx, "自动演示", 112, 742, "#ffe3a0", { size: 11, bg: "rgba(10,15,22,.82)" }); ctx.restore();
    }
    drawHints(ctx, state, t);
    drawAllTokens(ctx, state, t);
    // 玩家身边的即时塔效果提示
    if (task === "towerEffect" && state.effect) {
      const tp = state.party[state.role], ty = state.effect.type;
      if (state.phase !== "resolve" || tp.tx == null) {
        const text = ty === "fire" ? "热病 · 别动" : ty === "earth" ? "快离开石笋圈" : ty === "wind" ? (state.effect.windDone ? "已击飞 · 远雷" : "即将被击飞") : "死宣 · 治疗驱散";
        pill(ctx, text, Math.max(92, Math.min(708, CX + tp.x)), Math.max(70, CY + tp.y - 53), ty === "dark" ? "#d4acff" : ty === "wind" ? "#94f2d7" : "#ffc38c", { size: 11.5 });
      }
    }
    // 白/金世界切换闪光
    if (state.flash > 0.006) {
      ctx.save();
      const fl = state.flash;
      ctx.fillStyle = w === "ending" ? `rgba(255,231,177,${fl * .8})` : `rgba(224,248,245,${fl * .66})`;
      ctx.fillRect(0, 0, 800, 800);
      ctx.restore();
    }
  }

  window.SimRender = { draw };
})();
