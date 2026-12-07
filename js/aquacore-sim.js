document.addEventListener("DOMContentLoaded", () => {
  // =========================================================================
  // 1. VIDEO "AQUACORE LÀ GÌ?" TỰ ĐỘNG PHÁT KHI LƯỚT TỚI & DỪNG KHI LƯỚT QUA
  // =========================================================================
  const introVideo = document.getElementById("aq-intro-video");
  const videoFallback = document.getElementById("aq-video-fallback");

  if (introVideo) {
    const sourceEl = introVideo.querySelector("source");
    const showFallback = () => {
      if (videoFallback) videoFallback.classList.add("show");
    };
    introVideo.addEventListener("error", showFallback);
    if (sourceEl) sourceEl.addEventListener("error", showFallback);

    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            introVideo.play().catch(() => {});
          } else {
            introVideo.pause();
          }
        });
      },
      { threshold: 0.45 }
    );
    videoObserver.observe(introVideo);
  }

  // =========================================================================
  // 2. MÔ PHỎNG KHỐI LỤC GIÁC RƠI GHÉP KHÍT BÁN CẦU -> SAN HÔ -> SINH VẬT BIỂN
  // =========================================================================
  const wrapper = document.getElementById("reef-sim-wrapper");
  const canvas = document.getElementById("reef-growth-canvas");
  const statusLabel = document.getElementById("sim-status-label");
  const replayBtn = document.getElementById("sim-replay-btn");
  if (!wrapper || !canvas) return;

  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  let simStart = null;
  let simActive = false;

  // Thông số hình học tính khớp khít cho 16 cột × 4 tầng so le (32 khối, không hở khe)
  const BLOCK_R_OUT = 0.240;
  const BLOCK_R_IN = 0.168;
  const BLOCK_R_HOLE = 0.118;
  const BLOCK_DEPTH = 0.230;

  function createUnitBlockMesh() {
    const outerF = [], holeF = [], outerB = [], holeB = [];
    const hz = BLOCK_DEPTH * 0.5;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const c = Math.cos(a), s = Math.sin(a);
      outerF.push([BLOCK_R_OUT * c, BLOCK_R_OUT * s, hz]);
      holeF.push([BLOCK_R_HOLE * c, BLOCK_R_HOLE * s, hz]);
      outerB.push([BLOCK_R_IN * c, BLOCK_R_IN * s, -hz]);
      holeB.push([BLOCK_R_HOLE * c, BLOCK_R_HOLE * s, -hz]);
    }
    const quads = [];
    for (let i = 0; i < 6; i++) {
      const n = (i + 1) % 6;
      quads.push({ pts: [holeF[i], outerF[i], outerF[n], holeF[n]], role: "front" });
      quads.push({ pts: [holeB[i], holeB[n], outerB[n], outerB[i]], role: "back" });
      quads.push({ pts: [outerF[i], outerB[i], outerB[n], outerF[n]], role: "side" });
      quads.push({ pts: [holeF[i], holeF[n], holeB[n], holeB[i]], role: "hole" });
    }
    return quads;
  }

  const UNIT_QUADS = createUnitBlockMesh();

  // Bố cục 32 khối neo theo đúng mặt ngoài từng tầng để cạnh lục giác chạm khít nhau
  function createDomeBlocks(timeOffset, dropSpeedScale) {
    const tiers = [
      { parity: 0, rOut: 0.968, yOut: 0.208, phi: 0  * Math.PI / 180, baseDelay: 0.15 },
      { parity: 1, rOut: 0.966, yOut: 0.415, phi: 4  * Math.PI / 180, baseDelay: 1.05 },
      { parity: 0, rOut: 0.932, yOut: 0.621, phi: 10 * Math.PI / 180, baseDelay: 1.90 },
      { parity: 1, rOut: 0.894, yOut: 0.822, phi: 16 * Math.PI / 180, baseDelay: 2.75 }
    ];
    const blocks = [];
    const cols = 16;
    const step = (Math.PI * 2) / cols;

    tiers.forEach((tier, tierIdx) => {
      let idxInTier = 0;
      for (let c = 0; c < cols; c++) {
        if (c % 2 !== tier.parity) continue;
        const theta = (c + 0.5) * step;
        const fx = Math.cos(tier.phi) * Math.cos(theta);
        const fy = Math.sin(tier.phi);
        const fz = Math.cos(tier.phi) * Math.sin(theta);

        const rx = Math.sin(theta);
        const ry = 0;
        const rz = -Math.cos(theta);

        const ux = fy * rz - fz * ry;
        const uy = fz * rx - fx * rz;
        const uz = fx * ry - fy * rx;

        // Tọa độ mặt ngoài & tâm khối (lùi vào trong theo -fwd một đoạn depth/2)
        const outerX = tier.rOut * Math.cos(theta);
        const outerY = tier.yOut;
        const outerZ = tier.rOut * Math.sin(theta);

        const x = outerX - fx * (BLOCK_DEPTH * 0.5);
        const y = outerY - fy * (BLOCK_DEPTH * 0.5);
        const z = outerZ - fz * (BLOCK_DEPTH * 0.5);

        const orderJitter = ((idxInTier * 5 + tierIdx * 3) % 8) * 0.085;
        const dropStart = timeOffset + (tier.baseDelay + orderJitter) * dropSpeedScale;
        const dropDur = 1.05 * dropSpeedScale;

        blocks.push({
          tier: tierIdx,
          col: c,
          theta,
          outerX, outerY, outerZ,
          x, y, z,
          right: [rx, ry, rz],
          up: [ux, uy, uz],
          fwd: [fx, fy, fz],
          dropStart,
          dropDur,
          wobblePhase: c * 1.7 + tierIdx * 2.3,
          tintOffset: ((c * 13 + tierIdx * 7) % 13) - 6,
          landedDust: false
        });
        idxInTier++;
      }
    });
    return blocks;
  }

  let mainBlocks = [];
  let leftBlocks = [];
  let rightBlocks = [];

  // San hô bám trực tiếp trên mép mặt ngoài của các khối lục giác
  const mainCoralBindings = [
    { tier: 3, col: 5,  type: "acropora",    delay: 4.55, cA: "#1b7a9e", cB: "#48cae4", tip: "#e0fbfc", sz: 0.92 },
    { tier: 3, col: 3,  type: "euphyllia",   delay: 4.80, cA: "#147a6b", cB: "#2ec4b6", tip: "#e9ff70", sz: 0.94 },
    { tier: 3, col: 1,  type: "acropora",    delay: 5.05, cA: "#c44536", cB: "#ff7b54", tip: "#ffe5b4", sz: 0.90 },
    { tier: 3, col: 7,  type: "goniopora",   delay: 5.20, cA: "#9b4d8e", cB: "#ff8fab", tip: "#ff2a6d", sz: 0.82 },
    { tier: 3, col: 11, type: "acropora",    delay: 5.35, cA: "#2d8a61", cB: "#52d699", tip: "#e3fce9", sz: 0.76 },
    { tier: 3, col: 13, type: "euphyllia",   delay: 5.45, cA: "#1c856b", cB: "#4cc9a0", tip: "#d8ffda", sz: 0.74 },
    { tier: 2, col: 6,  type: "sarcophyton", delay: 5.60, cA: "#8a5c3c", cB: "#d49a6a", tip: "#fff7e0", sz: 0.80 },
    { tier: 2, col: 4,  type: "goniopora",   delay: 5.80, cA: "#6b4cb5", cB: "#c4a7ff", tip: "#72efdd", sz: 0.76 },
    { tier: 2, col: 2,  type: "sarcophyton", delay: 5.95, cA: "#946442", cB: "#dfa874", tip: "#fff5da", sz: 0.76 },
    { tier: 1, col: 5,  type: "euphyllia",   delay: 6.15, cA: "#1c856b", cB: "#4cc9a0", tip: "#d8ffda", sz: 0.66 },
    { tier: 1, col: 1,  type: "acropora",    delay: 6.30, cA: "#2d8a61", cB: "#52d699", tip: "#e3fce9", sz: 0.68 }
  ];

  const sideCoralBindings = [
    { tier: 3, col: 5, type: "acropora",    delay: 5.1, cA: "#1d7a9c", cB: "#4eb8d4", tip: "#d4f5fc", sz: 0.86 },
    { tier: 3, col: 3, type: "euphyllia",   delay: 5.4, cA: "#167568", cB: "#36b8aa", tip: "#daf589", sz: 0.86 },
    { tier: 3, col: 1, type: "acropora",    delay: 5.7, cA: "#b84b3d", cB: "#eb7c5e", tip: "#ffe0b5", sz: 0.82 },
    { tier: 2, col: 6, type: "sarcophyton", delay: 6.0, cA: "#7d583e", cB: "#bd8d66", tip: "#f5e8cf", sz: 0.74 },
    { tier: 2, col: 2, type: "goniopora",   delay: 6.2, cA: "#854a7d", cB: "#e68aa3", tip: "#ff477e", sz: 0.72 }
  ];

  // Các cụm rạn ở xa (màu xanh biển trầm hòa vào vùng nước nông trong)
  const farSilhouettes = [
    { xRatio: 0.06, yRatio: 0.73, rRatio: 0.30, alpha: 0.42 },
    { xRatio: 0.25, yRatio: 0.71, rRatio: 0.25, alpha: 0.34 },
    { xRatio: 0.37, yRatio: 0.74, rRatio: 0.22, alpha: 0.28 },
    { xRatio: 0.64, yRatio: 0.74, rRatio: 0.23, alpha: 0.30 },
    { xRatio: 0.76, yRatio: 0.71, rRatio: 0.27, alpha: 0.36 },
    { xRatio: 0.94, yRatio: 0.73, rRatio: 0.30, alpha: 0.42 }
  ];

  let visitors = [];
  let bubbles = [];
  let sandPuffs = [];

  function resetSimulationState() {
    mainBlocks = createDomeBlocks(0.0, 1.0);
    leftBlocks = createDomeBlocks(0.35, 0.95);
    rightBlocks = createDomeBlocks(0.55, 0.95);
    sandPuffs = [];

    const sc = Math.min(1.05, Math.max(0.65, W / 1000));
    bubbles = Array.from({ length: 30 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.1 + Math.random() * 2.4,
      vy: 0.28 + Math.random() * 0.50,
      alpha: 0.22 + Math.random() * 0.28
    }));

    visitors = [
      { kind: "turtle", x: -90, y: H * 0.20, vx: 0.78, vy: 0.04, scale: 0.95 * sc, spawnAt: 8.2, phase: 0.2 },
      { kind: "bluetang",   x: W + 60, y: H * 0.44, vx: -1.1, vy: 0, scale: 0.88 * sc, spawnAt: 7.9, phase: 1.0, homeRatio: 0.50, orbitRx: 195 * sc, orbitRy: 56 * sc, orbitSpd: 0.55 },
      { kind: "yellowtang", x: -60,    y: H * 0.54, vx:  1.0, vy: 0, scale: 0.84 * sc, spawnAt: 8.1, phase: 3.1, homeRatio: 0.50, orbitRx: 175 * sc, orbitRy: 48 * sc, orbitSpd: -0.50 },
      { kind: "clownfish",  x: -50,    y: H * 0.42, vx:  0.9, vy: 0, scale: 0.76 * sc, spawnAt: 7.7, phase: 0.5, homeRatio: 0.50, orbitRx: 94 * sc,  orbitRy: 26 * sc, orbitSpd: 0.80 },
      { kind: "clownfish",  x: W + 50, y: H * 0.38, vx: -0.9, vy: 0, scale: 0.70 * sc, spawnAt: 8.3, phase: 2.2, homeRatio: 0.50, orbitRx: 112 * sc, orbitRy: 30 * sc, orbitSpd: -0.72 },
      ...Array.from({ length: 12 }, (_, i) => {
        const group = i % 3;
        const homeRatio = group === 0 ? 0.50 : group === 1 ? 0.16 : 0.84;
        const distScale = group === 0 ? 1 : 0.74;
        return {
          kind: "chromis",
          x: (i % 2 === 0 ? -40 : W + 40) + (Math.random() - 0.5) * 40,
          y: H * (0.34 + Math.random() * 0.34),
          vx: (i % 2 === 0 ? 1 : -1) * 1.2,
          vy: 0,
          scale: (0.58 + Math.random() * 0.16) * sc * distScale,
          spawnAt: 7.6 + i * 0.18,
          phase: i * 0.95,
          homeRatio,
          orbitRx: (115 + (i % 3) * 35) * sc * distScale,
          orbitRy: (30 + (i % 2) * 20) * sc * distScale,
          orbitSpd: (i % 2 === 0 ? 1 : -1) * (0.62 + (i % 3) * 0.12)
        };
      }),
      { kind: "crab", x: -40, y: H * 0.88, vx: 0.5, vy: 0, scale: 0.82 * sc, spawnAt: 8.6, phase: 0 }
    ];
  }

  function resize() {
    const rect = wrapper.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resetSimulationState();
  }
  resize();
  window.addEventListener("resize", resize);

  const CAM_PITCH = 16 * Math.PI / 180;
  const COS_P = Math.cos(CAM_PITCH);
  const SIN_P = Math.sin(CAM_PITCH);
  const CAM_DIST = 5.4;

  function toViewSpace(wx, wy, wz) {
    const yc = wy - 0.45;
    const vx = wx;
    const vy = yc * COS_P - wz * SIN_P;
    const vz = yc * SIN_P + wz * COS_P;
    return [vx, vy, vz];
  }

  function projectViewPoint(v, screenCx, screenBaseY, scalePx) {
    const persp = CAM_DIST / (CAM_DIST - v[2]);
    return [
      screenCx + v[0] * scalePx * persp,
      screenBaseY - (v[1] + 0.45) * scalePx * persp,
      v[2],
      persp
    ];
  }

  const LIGHT_DIR = (() => {
    const lx = -0.30, ly = 0.85, lz = 0.43;
    const len = Math.hypot(lx, ly, lz);
    return [lx / len, ly / len, lz / len];
  })();

  function spawnSandDust(sx, sy, scalePx) {
    for (let i = 0; i < 4; i++) {
      sandPuffs.push({
        x: sx + (Math.random() - 0.5) * 14,
        y: sy + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -0.15 - Math.random() * 0.25,
        r: (4 + Math.random() * 6) * (scalePx / 120),
        alpha: 0.42
      });
    }
    bubbles.push({
      x: sx + (Math.random() - 0.5) * 8,
      y: sy - 4,
      r: 1.6 + Math.random() * 2.0,
      vy: 0.60 + Math.random() * 0.35,
      alpha: 0.45
    });
  }

  // Vẽ tia nắng chiếu từ mặt biển nông xuống bãi rạn
  function drawShallowSunbeams(t) {
    ctx.save();
    const beams = [
      { xTop: W * 0.18, wTop: W * 0.10, xBot: W * 0.08, wBot: W * 0.22, a: 0.13, spd: 0.45 },
      { xTop: W * 0.44, wTop: W * 0.14, xBot: W * 0.36, wBot: W * 0.30, a: 0.18, spd: 0.35 },
      { xTop: W * 0.66, wTop: W * 0.11, xBot: W * 0.62, wBot: W * 0.24, a: 0.14, spd: 0.52 },
      { xTop: W * 0.86, wTop: W * 0.08, xBot: W * 0.84, wBot: W * 0.18, a: 0.10, spd: 0.40 }
    ];
    beams.forEach((bm, idx) => {
      const shift = Math.sin(t * bm.spd + idx * 1.7) * 16;
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.86);
      g.addColorStop(0, `rgba(224, 251, 255, ${bm.a})`);
      g.addColorStop(0.65, `rgba(144, 224, 239, ${(bm.a * 0.45).toFixed(3)})`);
      g.addColorStop(1, "rgba(144, 224, 239, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(bm.xTop + shift, 0);
      ctx.lineTo(bm.xTop + bm.wTop + shift, 0);
      ctx.lineTo(bm.xBot + bm.wBot + shift * 1.3, H * 0.86);
      ctx.lineTo(bm.xBot + shift * 1.3, H * 0.86);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  // Bóng các cụm rạn ở xa trong nước nông (tông xanh lam trầm tự nhiên)
  function drawSilhouetteDome(cx, cy, R, alpha, elapsed) {
    const appear = Math.min(1, Math.max(0, (elapsed - 1.2) / 2.2));
    if (appear <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha * appear;
    ctx.fillStyle = "#08486b";

    ctx.beginPath();
    ctx.moveTo(cx - R * 1.08, cy + R * 0.10);
    ctx.quadraticCurveTo(cx - R * 1.04, cy - R * 0.56, cx - R * 0.74, cy - R * 0.90);
    ctx.lineTo(cx + R * 0.74, cy - R * 0.90);
    ctx.quadraticCurveTo(cx + R * 1.04, cy - R * 0.56, cx + R * 1.08, cy + R * 0.10);
    ctx.closePath();
    ctx.fill();

    const g = Math.min(1, Math.max(0, (elapsed - 5.2) / 3.0));
    if (g > 0.05) {
      ctx.strokeStyle = "#08486b";
      ctx.lineWidth = Math.max(1.8, R * 0.08);
      ctx.lineCap = "round";
      [
        [-0.48, -0.88, -0.68, -1.28],
        [-0.48, -0.88, -0.34, -1.32],
        [ 0.04, -0.88,  0.00, -1.36],
        [ 0.04, -0.88,  0.22, -1.24],
        [ 0.54, -0.88,  0.46, -1.26],
        [ 0.54, -0.88,  0.74, -1.18]
      ].forEach(([x0, y0, x1, y1]) => {
        ctx.beginPath();
        ctx.moveTo(cx + x0 * R, cy + y0 * R);
        ctx.lineTo(cx + (x0 + (x1 - x0) * g) * R, cy + (y0 + (y1 - y0) * g) * R);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  // Vẽ 1 cụm rạn 3D gồm 32 khối lục giác khít sát + san hô mọc bám trên mép khối
  function drawDomeAndCorals(blocks, coralBindings, screenCx, screenBaseY, scalePx, elapsed, t, waterBlend, coralOpacity) {
    let shadowStrength = 0;
    blocks.forEach((b) => {
      const p = Math.min(1, Math.max(0, (elapsed - b.dropStart) / b.dropDur));
      shadowStrength += p;
    });
    shadowStrength = Math.min(1, shadowStrength / (blocks.length * 0.45));

    if (shadowStrength > 0.02) {
      ctx.fillStyle = `rgba(3, 42, 68, ${(0.38 * shadowStrength).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(screenCx, screenBaseY + scalePx * 0.04, scalePx * 1.15, scalePx * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const renderList = [];

    blocks.forEach((b) => {
      const rawP = (elapsed - b.dropStart) / b.dropDur;
      if (rawP <= 0) return;

      const p = Math.min(1, rawP);
      const ease = 1 - Math.pow(1 - p, 3);
      const remain = 1 - ease;

      const curY = b.y + remain * 2.95;
      const curX = b.x + Math.sin(elapsed * 2.6 + b.wobblePhase) * 0.055 * remain;
      const curZ = b.z + Math.cos(elapsed * 2.2 + b.wobblePhase) * 0.055 * remain;

      if (b.tier === 0 && p >= 0.96 && !b.landedDust) {
        b.landedDust = true;
        const vLand = toViewSpace(b.outerX, 0.03, b.outerZ);
        const sLand = projectViewPoint(vLand, screenCx, screenBaseY, scalePx);
        spawnSandDust(sLand[0], sLand[1], scalePx);
      }

      const wobbleAng = Math.sin(elapsed * 3.1 + b.wobblePhase) * 0.40 * remain;
      const cw = Math.cos(wobbleAng), sw = Math.sin(wobbleAng);

      const rVec = [
        b.right[0] * cw + b.up[0] * sw,
        b.right[1] * cw + b.up[1] * sw,
        b.right[2] * cw + b.up[2] * sw
      ];
      const uVec = [
        -b.right[0] * sw + b.up[0] * cw,
        -b.right[1] * sw + b.up[1] * cw,
        -b.right[2] * sw + b.up[2] * cw
      ];
      const fVec = b.fwd;

      const alpha = Math.min(1, rawP / 0.16);

      UNIT_QUADS.forEach((q) => {
        const vPts = new Array(4);
        for (let k = 0; k < 4; k++) {
          const lp = q.pts[k];
          const wx = curX + rVec[0] * lp[0] + uVec[0] * lp[1] + fVec[0] * lp[2];
          const wy = curY + rVec[1] * lp[0] + uVec[1] * lp[1] + fVec[1] * lp[2];
          const wz = curZ + rVec[2] * lp[0] + uVec[2] * lp[1] + fVec[2] * lp[2];
          vPts[k] = toViewSpace(wx, wy, wz);
        }

        const e1x = vPts[1][0] - vPts[0][0], e1y = vPts[1][1] - vPts[0][1], e1z = vPts[1][2] - vPts[0][2];
        const e2x = vPts[2][0] - vPts[0][0], e2y = vPts[2][1] - vPts[0][1], e2z = vPts[2][2] - vPts[0][2];
        const nx = e1y * e2z - e1z * e2y;
        const ny = e1z * e2x - e1x * e2z;
        const nz = e1x * e2y - e1y * e2x;

        const cx = (vPts[0][0] + vPts[1][0] + vPts[2][0] + vPts[3][0]) * 0.25;
        const cy = (vPts[0][1] + vPts[1][1] + vPts[2][1] + vPts[3][1]) * 0.25;
        const cz = (vPts[0][2] + vPts[1][2] + vPts[2][2] + vPts[3][2]) * 0.25;

        const dotCam = nx * (-cx) + ny * (-cy) + nz * (CAM_DIST - cz);
        if (dotCam <= 0) return;

        const nLen = Math.hypot(nx, ny, nz) || 1;
        const light = Math.max(0, (nx * LIGHT_DIR[0] + ny * LIGHT_DIR[1] + nz * LIGHT_DIR[2]) / nLen);

        // Tông đá geopolymer sáng dưới nắng nước nông (pha nhẹ sắc xanh dương nếu ở trung cảnh)
        let tone = 132 + light * 86 + b.tintOffset;
        if (q.role === "hole") tone -= 36;
        if (q.role === "back") tone -= 26;
        if (q.role === "front") tone += 12;

        const depthFade = (cz + 1.1) * 0.45;
        tone *= 0.76 + Math.max(0, Math.min(1, depthFade)) * 0.28;

        // Pha nhẹ màu xanh nước biển cho cụm rạn ở xa (trung cảnh)
        const baseR = tone * 0.96;
        const baseG = tone * 1.00;
        const baseB = tone * 1.01;

        const rCol = Math.max(20, Math.min(238, Math.round(baseR * (1 - waterBlend) + 24 * waterBlend)));
        const gCol = Math.max(36, Math.min(242, Math.round(baseG * (1 - waterBlend) + 122 * waterBlend)));
        const bCol = Math.max(48, Math.min(245, Math.round(baseB * (1 - waterBlend) + 162 * waterBlend)));

        const proj = vPts.map((vp) => projectViewPoint(vp, screenCx, screenBaseY, scalePx));

        // Ưu tiên mặt trước vẽ sắc nét hơn mép bên khi các khối ghép khít
        const zBias = q.role === "front" ? 0.014 : q.role === "back" ? -0.014 : 0;

        renderList.push({
          kind: "quad",
          z: cz + zBias,
          proj,
          fill: `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`,
          stroke: q.role === "front"
            ? `rgba(${Math.min(248, rCol + 18)}, ${Math.min(252, gCol + 20)}, ${Math.min(255, bCol + 20)}, ${(0.34 * alpha).toFixed(3)})`
            : `rgba(${Math.max(12, rCol - 32)}, ${Math.max(24, gCol - 30)}, ${Math.max(32, bCol - 26)}, ${(0.32 * alpha).toFixed(3)})`
        });
      });
    });

    // Neo san hô trực tiếp lên mép trên mặt ngoài của khối lục giác
    coralBindings.forEach((cb) => {
      const raw = (elapsed - cb.delay) / 3.0;
      if (raw <= 0) return;
      const block = blocks.find((bl) => bl.tier === cb.tier && bl.col === cb.col);
      if (!block) return;

      const anchorX = block.outerX + block.up[0] * (BLOCK_R_OUT * 0.72);
      const anchorY = block.outerY + block.up[1] * (BLOCK_R_OUT * 0.72);
      const anchorZ = block.outerZ + block.up[2] * (BLOCK_R_OUT * 0.72);

      const vPos = toViewSpace(anchorX, anchorY, anchorZ);
      const sPos = projectViewPoint(vPos, screenCx, screenBaseY, scalePx);

      renderList.push({
        kind: "coral",
        z: vPos[2] + 0.08,
        sx: sPos[0],
        sy: sPos[1],
        persp: sPos[3],
        spec: cb,
        raw
      });
    });

    renderList.sort((a, b) => a.z - b.z);

    renderList.forEach((item) => {
      if (item.kind === "quad") {
        const p = item.proj;
        ctx.fillStyle = item.fill;
        ctx.beginPath();
        ctx.moveTo(p[0][0], p[0][1]);
        ctx.lineTo(p[1][0], p[1][1]);
        ctx.lineTo(p[2][0], p[2][1]);
        ctx.lineTo(p[3][0], p[3][1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = item.stroke;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      } else if (item.kind === "coral") {
        drawGrowingCoralAt(item.spec, item.sx, item.sy, scalePx * item.persp, item.raw, t, coralOpacity);
      }
    });
  }

  function drawGrowingCoralAt(spec, x, y, scalePx, raw, t, opacity) {
    const g = Math.min(1, 1 - Math.pow(1 - Math.min(1, raw), 3));
    const swayStrength = g > 0.5 ? (g - 0.5) / 0.5 : 0;
    const swayAngle = Math.sin(t * 2.1 + spec.delay * 3) * 0.075 * swayStrength;
    const sc = (scalePx / 128) * spec.sz * g;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate(swayAngle);
    ctx.scale(sc, sc);

    if (spec.type === "acropora") {
      ctx.fillStyle = spec.cA;
      ctx.beginPath();
      ctx.ellipse(0, 1, 10, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      const gr = ctx.createLinearGradient(0, 0, 0, -60);
      gr.addColorStop(0, spec.cA);
      gr.addColorStop(0.7, spec.cB);
      gr.addColorStop(1, spec.tip);
      ctx.strokeStyle = gr;
      ctx.lineCap = "round";
      [
        [0, 0, -12, -22, -26, -46, 6.0],
        [-12, -22, -18, -38, -16, -54, 4.6],
        [0, 0, -1, -32, 2, -60, 6.5],
        [0, 0, 14, -24, 26, -48, 5.8],
        [14, -24, 19, -40, 21, -54, 4.4]
      ].forEach(([x0, y0, qx, qy, x1, y1, lw]) => {
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(qx, qy, x1, y1);
        ctx.stroke();
      });
    } else if (spec.type === "euphyllia") {
      const tent = [[-12, -8, -28, -42], [-6, -10, -16, -54], [0, -11, -2, -60], [7, -10, 13, -54], [13, -8, 26, -40]];
      tent.forEach(([bx, by, tx, ty], idx) => {
        const w = Math.sin(t * 2.8 + idx) * 4.2 * swayStrength;
        ctx.strokeStyle = spec.cB;
        ctx.lineWidth = 3.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo((bx + tx) * 0.5, (by + ty) * 0.5 - 4, tx + w, ty);
        ctx.stroke();
        ctx.fillStyle = spec.tip;
        ctx.beginPath();
        ctx.arc(tx + w, ty, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#5a727d";
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.lineTo(-14, -10);
      ctx.lineTo(14, -10);
      ctx.lineTo(11, 2);
      ctx.closePath();
      ctx.fill();
    } else if (spec.type === "sarcophyton") {
      const gr = ctx.createLinearGradient(0, 2, 0, -44);
      gr.addColorStop(0, spec.cA);
      gr.addColorStop(0.65, spec.cB);
      gr.addColorStop(1, spec.tip);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(-9, 2);
      ctx.quadraticCurveTo(-8, -16, -16, -26);
      ctx.bezierCurveTo(-32, -31, -30, -45, -12, -45);
      ctx.quadraticCurveTo(0, -50, 14, -45);
      ctx.bezierCurveTo(32, -43, 30, -29, 14, -26);
      ctx.quadraticCurveTo(8, -16, 9, 2);
      ctx.closePath();
      ctx.fill();
    } else if (spec.type === "goniopora") {
      [[-13, -9, -26, -36], [-6, -13, -12, -48], [2, -15, 3, -52], [10, -13, 18, -44], [15, -9, 28, -32]].forEach(([bx, by, tx, ty], idx) => {
        const w = Math.sin(t * 2.5 + idx) * 3.0 * swayStrength;
        ctx.strokeStyle = spec.cA;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(tx + w, ty);
        ctx.stroke();
        ctx.fillStyle = spec.cB;
        ctx.beginPath();
        ctx.arc(tx + w, ty, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = spec.tip;
        ctx.beginPath();
        ctx.arc(tx + w, ty, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#5f727d";
      ctx.beginPath();
      ctx.arc(0, 2, 18, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function updateAndDrawVisitors(mainCx, mainBaseY, mainScale, elapsed, t) {
    visitors.forEach((v) => {
      if (elapsed < v.spawnAt) return;
      const age = elapsed - v.spawnAt;
      const fade = Math.min(1, age / 1.2);

      if (v.kind === "turtle") {
        v.x += v.vx;
        v.y = H * 0.20 + Math.sin(t * 0.8 + v.phase) * 16;
        if (v.x > W + 90) v.x = -90;
      } else if (v.kind === "crab") {
        const targetX = mainCx - mainScale * 0.65 + Math.sin(t * 0.7) * 38;
        v.x += (targetX - v.x) * 0.025;
        v.y = mainBaseY + mainScale * 0.14;
      } else {
        const homeX = W * (v.homeRatio || 0.5);
        const homeY = v.homeRatio === 0.5 ? (mainBaseY - mainScale * 0.78) : H * 0.68;
        const ang = t * v.orbitSpd + v.phase;
        const tx = homeX + Math.cos(ang) * v.orbitRx;
        const ty = homeY + Math.sin(ang * 1.3) * v.orbitRy;
        v.vx = (tx - v.x) * 0.032;
        v.vy = (ty - v.y) * 0.032;
        v.x += v.vx;
        v.y += v.vy;
      }

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(v.x, v.y);
      ctx.scale(v.scale, v.scale);
      if (v.kind !== "crab" && v.vx < -0.02) ctx.scale(-1, 1);

      const wag = Math.sin(t * 10 + v.phase) * 3.2;

      if (v.kind === "turtle") {
        const fl = Math.sin(t * 2.4);
        ctx.fillStyle = "#4d9e59";
        ctx.beginPath(); ctx.ellipse(-20, 8, 9, 4, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#62b56a";
        ctx.beginPath(); ctx.ellipse(25, -2, 9.5, 7, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(29, -4, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#7d5a34";
        ctx.beginPath(); ctx.ellipse(0, -3, 23, 13, -0.08, Math.PI, Math.PI * 2); ctx.quadraticCurveTo(0, 9, -23, -3); ctx.fill();
        ctx.save(); ctx.translate(6, 4); ctx.rotate(0.4 + fl * 0.4);
        ctx.fillStyle = "#70c278"; ctx.beginPath(); ctx.ellipse(0, 10, 6, 15, 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (v.kind === "clownfish") {
        ctx.fillStyle = "#ff6b1a";
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-22, -7 + wag); ctx.lineTo(-22, 7 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ff7b1c";
        ctx.beginPath(); ctx.ellipse(0, 0, 15, 8.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(5, -8, 2.8, 16); ctx.fillRect(-3, -8.5, 3.6, 17);
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(9.5, -2, 1.8, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "bluetang") {
        ctx.fillStyle = "#ffd60a";
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-27, -9 + wag); ctx.lineTo(-27, 9 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#1e6ef0";
        ctx.beginPath(); ctx.ellipse(0, 0, 19, 11.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0a1128";
        ctx.beginPath(); ctx.moveTo(8, -3); ctx.quadraticCurveTo(-2, -12, -16, -2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(12, -2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(12.5, -2, 1.1, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "yellowtang") {
        ctx.fillStyle = "#f4c400";
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-23, -7 + wag); ctx.lineTo(-23, 7 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffe53b";
        ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(9, -2.5, 1.8, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "chromis") {
        ctx.fillStyle = "#caf0f8";
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-16, -5 + wag); ctx.lineTo(-16, 5 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#72e4f7";
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 5.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#04141e"; ctx.beginPath(); ctx.arc(6.5, -1, 1.4, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "crab") {
        ctx.strokeStyle = "#e05234"; ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(i * 5, 3); ctx.lineTo(i * 9 - 5, 9); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(i * 5, 3); ctx.lineTo(i * 9 + 5, 9); ctx.stroke();
        }
        ctx.fillStyle = "#e05234";
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function updateStageLabel(elapsed) {
    if (!statusLabel || typeof translations === "undefined") return;
    const lang = localStorage.getItem("biopetra_lang") || "en";
    const key =
      elapsed < 4.35
        ? "aq_sim_stage_drop"
        : elapsed < 4.95
        ? "aq_sim_stage_0"
        : elapsed < 7.7
        ? "aq_sim_stage_1"
        : "aq_sim_stage_2";

    if (statusLabel.getAttribute("data-i18n") !== key) {
      statusLabel.setAttribute("data-i18n", key);
      if (translations[lang] && translations[lang][key]) {
        statusLabel.textContent = translations[lang][key];
      }
    }
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      simStart = performance.now();
      resetSimulationState();
    });
  }

  const simObserver = new IntersectionObserver(
    (entries) => {
      simActive = entries[0].isIntersecting;
      if (simActive && simStart === null) {
        simStart = performance.now();
      }
    },
    { threshold: 0.25 }
  );
  simObserver.observe(wrapper);

  function renderSim(now) {
    requestAnimationFrame(renderSim);
    if (!simActive) return;

    if (simStart === null) simStart = now;
    const elapsed = (now - simStart) * 0.001;
    const t = now * 0.001;

    ctx.clearRect(0, 0, W, H);

    // Ánh sáng mặt trời vùng nước nông chiếu từ trên xuống
    drawShallowSunbeams(t);

    // Đáy cát xa sáng màu xanh cát vùng nước nông
    const farFloor = ctx.createLinearGradient(0, H * 0.68, 0, H);
    farFloor.addColorStop(0, "#1c7ea1");
    farFloor.addColorStop(0.5, "#2b8fa8");
    farFloor.addColorStop(1, "#185d78");
    ctx.fillStyle = farFloor;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.74);
    ctx.quadraticCurveTo(W * 0.5, H * 0.69, W, H * 0.75);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    const mainCx = W * 0.5;
    const mainBaseY = H * 0.855;
    const mainScale = Math.min(W * 0.158, H * 0.28, 128);

    // 1. LỚP XA: Các cụm rạn bóng xanh trầm tạo cảm giác bãi rạn rộng
    farSilhouettes.forEach((f) => {
      drawSilhouetteDome(W * f.xRatio, H * f.yRatio, mainScale * f.rRatio, f.alpha, elapsed);
    });

    // Sương nước trong nhẹ tách hậu cảnh khỏi trung cảnh
    ctx.fillStyle = "rgba(36, 178, 214, 0.14)";
    ctx.fillRect(0, H * 0.52, W, H * 0.30);

    // 2. LỚP TRUNG CẢNH: 2 cụm rạn nhỏ hơn ở hai bên trái & phải
    drawDomeAndCorals(leftBlocks,  sideCoralBindings, W * 0.16, H * 0.81, mainScale * 0.52, elapsed, t, 0.28, 0.84);
    drawDomeAndCorals(rightBlocks, sideCoralBindings, W * 0.84, H * 0.82, mainScale * 0.48, elapsed, t, 0.32, 0.84);

    // Nền cát san hô sáng đón nắng ở cận cảnh
    const nearFloor = ctx.createLinearGradient(0, H * 0.79, 0, H);
    nearFloor.addColorStop(0, "#74bcc6");
    nearFloor.addColorStop(0.45, "#4fa1b3");
    nearFloor.addColorStop(1, "#256782");
    ctx.fillStyle = nearFloor;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.85);
    ctx.quadraticCurveTo(W * 0.5, H * 0.79, W, H * 0.86);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Vệt nắng lấp lánh nhẹ trên nền cát
    ctx.save();
    ctx.fillStyle = "rgba(220, 250, 255, 0.14)";
    for (let i = 0; i < 5; i++) {
      const rx = W * (0.12 + i * 0.19) + Math.sin(t * 0.9 + i) * 14;
      const ry = H * (0.87 + (i % 2) * 0.045);
      ctx.beginPath();
      ctx.ellipse(rx, ry, 58, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Bụi cát sáng khi khối lục giác chạm đáy
    for (let i = sandPuffs.length - 1; i >= 0; i--) {
      const p = sandPuffs[i];
      p.x += p.vx;
      p.y += p.vy;
      p.r += 0.25;
      p.alpha -= 0.009;
      if (p.alpha <= 0) {
        sandPuffs.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(218, 242, 245, ${p.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bọt khí lấp lánh
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y -= b.vy;
      if (b.y < -6) {
        if (bubbles.length > 30) {
          bubbles.splice(i, 1);
          continue;
        }
        b.y = H * 0.90;
        b.x = Math.random() * W;
      }
      ctx.fillStyle = `rgba(235, 252, 255, ${b.alpha})`;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(t + b.y * 0.02) * 2, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. LỚP CẬN CẢNH: Khối rạn chính ở giữa (32 khối ghép khít -> mọc san hô)
    drawDomeAndCorals(mainBlocks, mainCoralBindings, mainCx, mainBaseY, mainScale, elapsed, t, 0, 1);

    // 4. Cá, rùa và cua bơi tụ về quanh rạn
    updateAndDrawVisitors(mainCx, mainBaseY, mainScale, elapsed, t);

    updateStageLabel(elapsed);
  }

  requestAnimationFrame(renderSim);
// =========================================================================
  // 3. TỰ ĐỘNG VẼ ĐƯỜNG CONG ROADMAP ĐI QUA ĐÚNG TÂM 4 CHẤM TRÒN
  // =========================================================================
  function alignRoadmapCurve() {
    const timeline = document.querySelector(".road-timeline");
    const svg = document.querySelector(".road-svg");
    if (!timeline || !svg || window.innerWidth <= 920) return;

    const pins = Array.from(timeline.querySelectorAll(".road-stop .road-pin"));
    if (pins.length < 4) return;

    const tRect = timeline.getBoundingClientRect();
    const w = tRect.width;
    const h = tRect.height;
    if (w <= 0 || h <= 0) return;

    const pts = pins.map((pin) => {
      const r = pin.getBoundingClientRect();
      return {
        x: r.left - tRect.left + r.width / 2,
        y: r.top - tRect.top + r.height / 2
      };
    });

    svg.setAttribute("viewBox", `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);

    const startX = Math.max(12, pts[0].x - 28);
    const endX = Math.min(w - 12, pts[3].x + 170);

    let d = `M ${startX.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const midX = (p1.x + p2.x) * 0.5;
      d += ` C ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${midX.toFixed(1)} ${p2.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    d += ` C ${(pts[3].x + 70).toFixed(1)} ${pts[3].y.toFixed(1)}, ${(endX - 40).toFixed(1)} ${(pts[3].y + 8).toFixed(1)}, ${endX.toFixed(1)} ${(pts[3].y + 10).toFixed(1)}`;

    svg.querySelectorAll(".road-base, .road-lit, .road-dash").forEach((path) => {
      path.setAttribute("d", d);
    });

    const grad = svg.querySelector("#roadProgress");
    if (grad) {
      grad.setAttribute("gradientUnits", "userSpaceOnUse");
      grad.setAttribute("x1", "0");
      grad.setAttribute("y1", "0");
      grad.setAttribute("x2", w.toFixed(1));
      grad.setAttribute("y2", "0");

      const currentIdx = Math.max(0, pins.findIndex((p) => p.closest(".road-stop.is-current")));
      const pct = Math.min(94, Math.max(8, (pts[currentIdx].x / w) * 100));
      const stops = grad.querySelectorAll("stop");
      if (stops.length >= 4) {
        stops[1].setAttribute("offset", `${pct.toFixed(1)}%`);
        stops[2].setAttribute("offset", `${Math.min(100, pct + 4.5).toFixed(1)}%`);
      }
    }
  }

  alignRoadmapCurve();
  window.addEventListener("load", alignRoadmapCurve);
  window.addEventListener("resize", alignRoadmapCurve);
  setTimeout(alignRoadmapCurve, 200);
  const langBtn = document.getElementById("lang-toggle");
  if (langBtn) langBtn.addEventListener("click", () => setTimeout(alignRoadmapCurve, 50));
});