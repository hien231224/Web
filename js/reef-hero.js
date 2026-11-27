document.addEventListener("DOMContentLoaded", () => {
  const hero = document.getElementById("aq-hero");
  const canvas = document.getElementById("marine-canvas");
  if (!hero || !canvas) return;

  // Đảm bảo dọn trống div cũ nếu có
  const oldReefFloor = document.getElementById("reef-floor");
  if (oldReefFloor) oldReefFloor.innerHTML = "";

  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1;

  // Tọa độ và vận tốc con trỏ chuột (hỗ trợ cả cảm ứng điện thoại)
  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };

  function updatePointer(clientX, clientY) {
    const rect = hero.getBoundingClientRect();
    const nx = clientX - rect.left;
    const ny = clientY - rect.top;
    if (mouse.active) {
      mouse.vx = (nx - mouse.x) * 0.65;
      mouse.vy = (ny - mouse.y) * 0.65;
    }
    mouse.x = nx;
    mouse.y = ny;
    mouse.active = true;
  }

  hero.addEventListener("mousemove", (e) => updatePointer(e.clientX, e.clientY));
  hero.addEventListener("mouseleave", () => {
    mouse.active = false;
    mouse.x = -9999;
    mouse.y = -9999;
    mouse.vx = 0;
    mouse.vy = 0;
  });
  hero.addEventListener("touchstart", (e) => {
    if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  hero.addEventListener("touchmove", (e) => {
    if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  hero.addEventListener("touchend", () => {
    setTimeout(() => { mouse.active = false; mouse.x = -9999; mouse.y = -9999; }, 300);
  });

  // =========================================================================
  // CÁC THỰC THỂ TRONG HỆ SINH THÁI RẠN SAN HÔ
  // =========================================================================
  let corals = [];
  let seaweeds = [];
  let clams = [];
  let snail = null;
  let crab = null;
  let anemone = null;
  let clownfish = [];
  let octopus = null;
  let stingray = null;
  let turtle = null;
  let jellies = [];
  let schools = [];
  let bubbles = [];
  const inkParticles = [];
  const sandParticles = [];

  function initScene() {
    const s = Math.min(1.1, Math.max(0.62, W / 1280));

    // 1. Bọt khí
    bubbles = Array.from({ length: 30 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.2 + Math.random() * 2.8,
      vy: 0.35 + Math.random() * 0.55,
      alpha: 0.16 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2
    }));

    // 2. Các cụm san hô trên 2 sườn đá (xương/thân giữ nguyên, chỉ rút polyp)
    corals = [
      // Sườn trái
      { type: "acropora",    x: W * 0.06, y: H * 0.59, scale: s * 0.95, colorA: "#3c6e8f", colorB: "#72b6d4", tip: "#e0fbfc", polyp: 1, lastHit: -9999, hitR: 62 * s },
      { type: "euphyllia",   x: W * 0.13, y: H * 0.67, scale: s * 0.92, colorA: "#165c54", colorB: "#2ec4b6", tip: "#d9ed92", polyp: 1, lastHit: -9999, hitR: 58 * s },
      { type: "sarcophyton", x: W * 0.08, y: H * 0.80, scale: s * 0.98, colorA: "#6e4e37", colorB: "#ba8b62", tip: "#fff4d9", polyp: 1, lastHit: -9999, hitR: 62 * s },
      { type: "goniopora",   x: W * 0.17, y: H * 0.85, scale: s * 0.92, colorA: "#b55d7c", colorB: "#ff9ebc", tip: "#ff4d6d", polyp: 1, lastHit: -9999, hitR: 56 * s },
      // Sườn phải
      { type: "acropora",    x: W * 0.94, y: H * 0.58, scale: s * 0.95, colorA: "#9e4736", colorB: "#e07a5f", tip: "#ffd6a5", polyp: 1, lastHit: -9999, hitR: 62 * s },
      { type: "goniopora",   x: W * 0.87, y: H * 0.66, scale: s * 0.90, colorA: "#5a4396", colorB: "#b197fc", tip: "#72efdd", polyp: 1, lastHit: -9999, hitR: 56 * s },
      { type: "euphyllia",   x: W * 0.77, y: H * 0.72, scale: s * 0.88, colorA: "#1c6b58", colorB: "#43aa8b", tip: "#c7f9cc", polyp: 1, lastHit: -9999, hitR: 55 * s },
      { type: "sarcophyton", x: W * 0.93, y: H * 0.83, scale: s * 0.92, colorA: "#7a543c", colorB: "#c89b6e", tip: "#fff3d6", polyp: 1, lastHit: -9999, hitR: 58 * s }
    ];

    // 3. Tảo / Rong biển (nhiều đốt đàn hồi theo dòng nước và con trỏ chuột)
    seaweeds = [];
    const weedRoots = [
      { rx: 0.03, ry: 0.92, count: 4, hue: 150 },
      { rx: 0.28, ry: 0.90, count: 5, hue: 142 },
      { rx: 0.66, ry: 0.86, count: 5, hue: 156 },
      { rx: 0.72, ry: 0.78, count: 4, hue: 136 },
      { rx: 0.97, ry: 0.93, count: 4, hue: 148 }
    ];
    weedRoots.forEach((cl) => {
      for (let i = 0; i < cl.count; i++) {
        seaweeds.push({
          x: W * cl.rx + (i - cl.count / 2) * 10 * s,
          y: H * cl.ry + (Math.random() - 0.5) * 12,
          height: (95 + Math.random() * 85) * s,
          width: (5.5 + Math.random() * 3.5) * s,
          bend: 0,
          bendVel: 0,
          phase: Math.random() * Math.PI * 2,
          color: `hsla(${cl.hue + i * 4}, 52%, ${32 + i * 4}%, 0.86)`
        });
      }
    });

    // 4. Hải quỳ (trái) & Đàn cá hề nấp trong hải quỳ khi gặp nguy hiểm
    anemone = {
      x: W * 0.23,
      y: H * 0.79,
      scale: s * 1.05,
      tentacles: Array.from({ length: 17 }, (_, i) => ({
        angle: -Math.PI * 0.86 + (i / 16) * Math.PI * 0.72,
        len: (34 + Math.random() * 20) * s,
        phase: Math.random() * Math.PI * 2,
        front: i % 2 === 0
      }))
    };

    clownfish = [0, 1, 2].map((i) => ({
      x: anemone.x + (i - 1) * 38 * s,
      y: anemone.y - (52 + i * 16) * s,
      vx: (i % 2 === 0 ? 1 : -1) * 0.6,
      vy: 0,
      orbitAngle: i * 2.1,
      orbitRx: (34 + i * 16) * s,
      orbitRy: (18 + i * 8) * s,
      scale: (0.76 + i * 0.08) * s,
      hiding: false,
      lastThreat: -9999,
      hideOffsetX: (i - 1) * 11 * s,
      hideOffsetY: (-10 - (i % 2) * 5) * s,
      phase: Math.random() * Math.PI * 2
    }));

// 5. Bạch tuộc & Hang đá (bên phải) — ngồi trọn trước cửa hang, giật mình phun mực và rút sâu vào tâm hang tối
    const caveX = W * 0.84;
    const caveY = H * 0.85;
    octopus = {
      caveX,
      caveY,
      homeX: caveX - 6 * s,
      homeY: caveY + 6 * s,
      hideX: caveX + 10 * s,
      hideY: caveY - 4 * s,
      x: caveX - 6 * s,
      y: caveY + 6 * s,
      scale: s * 0.86,
      curScale: 1,
      state: "out",
      lastThreat: -9999,
      stress: 0,
      alpha: 1,
      phase: 0
    };

    // 6. Sò / Trai tai tượng (luôn mở miệng, rê chuột đóng vỏ lại)
    clams = [
      { x: W * 0.43, y: H * 0.89, scale: s * 0.85, open: 1, lastHit: -9999, hitR: 54 * s },
      { x: W * 0.61, y: H * 0.88, scale: s * 0.72, open: 1, lastHit: -9999, hitR: 48 * s }
    ];

    // 7. Ốc biển bò trên cát (rê chuột thu mình vào vỏ)
    snail = {
      x: W * 0.52,
      y: H * 0.91,
      minX: W * 0.36,
      maxX: W * 0.66,
      dir: 1,
      scale: s * 0.86,
      extend: 1, // 1 = thò thân bò, 0 = rụt hẳn vào vỏ
      lastHit: -9999,
      hitR: 58 * s
    };

    // 8. Cua rạn bò ngang trên cát
    crab = {
      x: W * 0.35,
      y: H * 0.92,
      vx: 0.45,
      minX: W * 0.24,
      maxX: W * 0.72,
      scale: s * 0.82,
      scared: 0,
      phase: 0
    };

    // 9. Cá đuối đốm xanh (gần đáy cát, giật mình tung bụi cát rồi vọt đi)
    stingray = {
      x: W * 0.54,
      y: H * 0.77,
      vx: 0.75,
      vy: 0.05,
      baseSpeed: 0.75,
      scale: s * 0.95,
      lastPuff: -9999,
      phase: 0
    };

    // 10. Rùa biển xanh (vùng nước trên bên trái)
    turtle = {
      x: W * 0.22,
      y: H * 0.28,
      vx: 0.42,
      vy: 0.04,
      baseSpeed: 0.45,
      scale: s * 0.95,
      phase: 0
    };

    // 11. Sứa mặt trăng (vùng nước trên bên phải)
    jellies = [
      { x: W * 0.79, y: H * 0.24, vx: -0.15, vy: 0.08, scale: s * 0.78, pulseRate: 2.2, phase: 0.4 },
      { x: W * 0.88, y: H * 0.36, vx: -0.12, vy: -0.06, scale: s * 0.62, pulseRate: 2.5, phase: 2.3 }
    ];

    // 12. Hai đàn cá bơi theo thuật toán Boids (né chuột rồi tự gom đàn lại)
    schools = [
      {
        species: "chromis",
        anchorX: W * 0.24,
        anchorY: H * 0.42,
        anchorAngle: 0,
        fish: Array.from({ length: 9 }, () => ({
          x: W * 0.2 + (Math.random() - 0.5) * 90,
          y: H * 0.42 + (Math.random() - 0.5) * 60,
          vx: 1.0 + Math.random() * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          scale: (0.62 + Math.random() * 0.16) * s,
          phase: Math.random() * Math.PI * 2
        }))
      },
      {
        species: "goldfish",
        anchorX: W * 0.74,
        anchorY: H * 0.44,
        anchorAngle: Math.PI,
        fish: Array.from({ length: 7 }, () => ({
          x: W * 0.74 + (Math.random() - 0.5) * 90,
          y: H * 0.44 + (Math.random() - 0.5) * 60,
          vx: -1.0 - Math.random() * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          scale: (0.72 + Math.random() * 0.16) * s,
          phase: Math.random() * Math.PI * 2
        }))
      }
    ];
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initScene();
  }
  resize();
  window.addEventListener("resize", resize);

  // =========================================================================
  // HÀM VẼ ĐỊA HÌNH THUNG LŨNG CÁT & HAI SƯỜN ĐÁ RẠN SAN HÔ
  // =========================================================================
  function drawBackgroundReef() {
    // Rạn đá xa mờ tạo chiều sâu đại dương
    ctx.fillStyle = "rgba(4, 34, 58, 0.42)";
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.62);
    ctx.quadraticCurveTo(W * 0.18, H * 0.55, W * 0.34, H * 0.76);
    ctx.quadraticCurveTo(W * 0.5, H * 0.82, W * 0.68, H * 0.73);
    ctx.quadraticCurveTo(W * 0.85, H * 0.56, W, H * 0.60);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Nền cát thung lũng ở giữa
    const sandGrad = ctx.createLinearGradient(0, H * 0.75, 0, H);
    sandGrad.addColorStop(0, "#1d5c75");
    sandGrad.addColorStop(0.28, "#296b7c");
    sandGrad.addColorStop(0.62, "#123244");
    sandGrad.addColorStop(1, "#04090e");
    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.82);
    ctx.quadraticCurveTo(W * 0.25, H * 0.78, W * 0.5, H * 0.81);
    ctx.quadraticCurveTo(W * 0.75, H * 0.84, W, H * 0.80);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Gợn cát nhẹ dưới ánh nắng nước nông
    ctx.strokeStyle = "rgba(173, 232, 244, 0.12)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const ry = H * (0.83 + i * 0.032);
      ctx.beginPath();
      ctx.moveTo(W * 0.28, ry);
      ctx.quadraticCurveTo(W * 0.48, ry - 6, W * 0.68, ry + 2);
      ctx.stroke();
    }

    // Sườn đá rạn bên TRÁI
    const leftRock = ctx.createLinearGradient(0, H * 0.52, 0, H);
    leftRock.addColorStop(0, "#1c4966");
    leftRock.addColorStop(0.5, "#102d42");
    leftRock.addColorStop(1, "#05101a");
    ctx.fillStyle = leftRock;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.52);
    ctx.quadraticCurveTo(W * 0.12, H * 0.56, W * 0.18, H * 0.69);
    ctx.quadraticCurveTo(W * 0.27, H * 0.74, W * 0.31, H * 0.89);
    ctx.lineTo(W * 0.33, H);
    ctx.closePath();
    ctx.fill();

    // Đường sáng ven đỉnh đá trái
    ctx.strokeStyle = "rgba(144, 224, 239, 0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.52);
    ctx.quadraticCurveTo(W * 0.12, H * 0.56, W * 0.18, H * 0.69);
    ctx.quadraticCurveTo(W * 0.27, H * 0.74, W * 0.31, H * 0.89);
    ctx.stroke();

    // Sườn đá rạn bên PHẢI (phần nền sau hang)
    const rightRock = ctx.createLinearGradient(0, H * 0.50, 0, H);
    rightRock.addColorStop(0, "#1d4c6b");
    rightRock.addColorStop(0.5, "#102d42");
    rightRock.addColorStop(1, "#05101a");
    ctx.fillStyle = rightRock;
    ctx.beginPath();
    ctx.moveTo(W, H);
    ctx.lineTo(W, H * 0.50);
    ctx.quadraticCurveTo(W * 0.87, H * 0.54, W * 0.80, H * 0.67);
    ctx.quadraticCurveTo(W * 0.71, H * 0.73, W * 0.67, H * 0.89);
    ctx.lineTo(W * 0.65, H);
    ctx.closePath();
    ctx.fill();

    // Lòng hang tối của bạch tuộc
    const cx = octopus.caveX;
    const cy = octopus.caveY;
    const cs = octopus.scale;
    const caveGrad = ctx.createRadialGradient(cx + 8 * cs, cy, 4, cx, cy, 52 * cs);
    caveGrad.addColorStop(0, "#010509");
    caveGrad.addColorStop(0.7, "#030c14");
    caveGrad.addColorStop(1, "rgba(6, 20, 32, 0)");
    ctx.fillStyle = caveGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 * cs, 54 * cs, 34 * cs, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + 54 * cs, cy + 16 * cs);
    ctx.lineTo(cx - 54 * cs, cy + 16 * cs);
    ctx.closePath();
    ctx.fill();
  }

  // Vòm đá quanh miệng hang (vẽ trước bạch tuộc để không cắt ngang đầu & xúc tu)
  function drawCaveArchOverlay() {
    const cx = octopus.caveX;
    const cy = octopus.caveY;
    const cs = octopus.scale;

    ctx.save();
    ctx.strokeStyle = "#14354d";
    ctx.lineWidth = 14 * cs;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12 * cs, 56 * cs, 44 * cs, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(144, 224, 239, 0.22)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12 * cs, 63 * cs, 50 * cs, 0, Math.PI * 1.04, Math.PI * 1.96);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // CÁC HÀM VẼ SINH VẬT BIỂN THẬT & PHẢN ỨNG TƯƠNG TÁC
  // =========================================================================

  // 1. Tảo / Rong biển
  function drawSeaweed(sw, t) {
    if (mouse.active) {
      const midY = sw.y - sw.height * 0.55;
      const dx = sw.x + sw.bend - mouse.x;
      const dy = midY - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 115) {
        const proximity = (115 - dist) / 115;
        const flowPush = mouse.vx * 0.45 + (dx >= 0 ? 1 : -1) * 2.2;
        sw.bendVel += flowPush * proximity;
      }
    }

    const current = Math.sin(t * 1.7 + sw.phase) * 14;
    sw.bendVel += (current - sw.bend) * 0.045;
    sw.bendVel *= 0.85;
    sw.bend += sw.bendVel;

    const tipX = sw.x + sw.bend;
    const tipY = sw.y - sw.height;
    const c1x = sw.x + sw.bend * 0.32 + Math.cos(t * 2.1 + sw.phase) * 8;
    const c1y = sw.y - sw.height * 0.35;
    const c2x = sw.x + sw.bend * 0.72 - Math.sin(t * 1.9 + sw.phase) * 9;
    const c2y = sw.y - sw.height * 0.72;

    ctx.strokeStyle = sw.color;
    ctx.lineWidth = sw.width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sw.x, sw.y);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
    ctx.stroke();
  }

  // 2. San hô (chỉ rút polyp, khung xương/mô thịt cố định)
  function drawCoral(c, t, now) {
    if (mouse.active) {
      const dist = Math.hypot(c.x - mouse.x, (c.y - 38 * c.scale) - mouse.y);
      if (dist < c.hitR) c.lastHit = now;
    }
    const target = (now - c.lastHit < 2000) ? 0 : 1;
    c.polyp += (target - c.polyp) * (target === 0 ? 0.24 : 0.045);

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);

    if (c.type === "acropora") {
      // Khung xương cành cố định
      const g = ctx.createLinearGradient(0, 0, 0, -92);
      g.addColorStop(0, c.colorA);
      g.addColorStop(0.7, c.colorB);
      g.addColorStop(1, c.tip);
      ctx.strokeStyle = g;
      ctx.lineCap = "round";
      const branches = [
        [0, 0, -18, -32, -38, -64, 8.5],
        [-18, -32, -26, -56, -24, -80, 6.5],
        [0, 0, -2, -46, 2, -92, 9.5],
        [-1, -46, -14, -64, -10, -78, 6],
        [0, 0, 20, -34, 38, -66, 8],
        [20, -34, 24, -58, 30, -82, 6.2],
        [8, -20, 28, -28, 44, -44, 6]
      ];
      branches.forEach(([x0, y0, cx, cy, x1, y1, lw]) => {
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, x1, y1);
        ctx.stroke();
      });

      // Các polyp mảnh mọc dọc thân cành (RÚT KHI CHẠM)
      if (c.polyp > 0.04) {
        const pts = [
          [-30, -52], [-22, -40], [-25, -66], [-2, -34], [0, -58], [1, -76],
          [-10, -68], [22, -48], [26, -68], [32, -56], [36, -38], [14, -24]
        ];
        ctx.fillStyle = c.tip;
        ctx.globalAlpha = c.polyp * 0.92;
        pts.forEach(([px, py], idx) => {
          const sway = Math.sin(t * 3 + idx) * 1.5 * c.polyp;
          ctx.beginPath();
          ctx.arc(px + sway, py, 2.7 * c.polyp, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }
    } else if (c.type === "euphyllia") {
      // Xúc tu dài mềm rút tụt vào ống xương
      if (c.polyp > 0.04) {
        const tent = [
          [-16, -24, -40, -66], [-10, -28, -26, -84], [-2, -30, -6, -92],
          [6, -30, 12, -90], [14, -28, 28, -80], [20, -24, 42, -60]
        ];
        tent.forEach(([bx, by, tx, ty], idx) => {
          const sway = Math.sin(t * 2.4 + idx * 0.9) * 6 * c.polyp;
          const ex = bx + (tx - bx) * c.polyp + sway;
          const ey = by + (ty - by) * c.polyp;
          const g = ctx.createLinearGradient(bx, by, ex, ey);
          g.addColorStop(0, c.colorA);
          g.addColorStop(0.8, c.colorB);
          g.addColorStop(1, c.tip);
          ctx.strokeStyle = g;
          ctx.lineWidth = 4.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo((bx + ex) * 0.5, (by + ey) * 0.5 - 6 * c.polyp, ex, ey);
          ctx.stroke();

          ctx.fillStyle = c.tip;
          ctx.beginPath();
          ctx.arc(ex, ey, 3.8 * c.polyp, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // Ống xương vôi cứng bên dưới (KHÔNG RÚT)
      ctx.fillStyle = "#3a4f5e";
      ctx.strokeStyle = "#1d2d38";
      ctx.lineWidth = 1.4;
      [[-18, -26, -6, -28], [-6, -30, 8, -30], [8, -28, 20, -25]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1 * 0.5, 4);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2 * 0.5, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (c.type === "sarcophyton") {
      // Thân và mũ thịt san hô nấm da (KHÔNG RÚT)
      const g = ctx.createLinearGradient(0, 4, 0, -68);
      g.addColorStop(0, c.colorA);
      g.addColorStop(0.6, c.colorB);
      g.addColorStop(1, "#e2c097");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.quadraticCurveTo(-12, -26, -24, -40);
      ctx.bezierCurveTo(-48, -46, -46, -66, -18, -66);
      ctx.quadraticCurveTo(0, -74, 20, -66);
      ctx.bezierCurveTo(48, -64, 46, -44, 22, -40);
      ctx.quadraticCurveTo(12, -24, 14, 4);
      ctx.closePath();
      ctx.fill();

      // Lớp polyp hoa nhỏ phủ mặt mũ (RÚT XUỐNG MẶT MŨ KHI CHẠM)
      if (c.polyp > 0.04) {
        const spots = [
          [-32, -55], [-20, -59], [-8, -62], [6, -62], [18, -59], [30, -54],
          [-22, -49], [-6, -52], [10, -52], [24, -48]
        ];
        ctx.strokeStyle = c.tip;
        ctx.fillStyle = c.tip;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = c.polyp;
        spots.forEach(([sx, sy], idx) => {
          const sway = Math.sin(t * 2.6 + idx) * 2 * c.polyp;
          const ny = sy - 7 * c.polyp;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + sway, ny);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sx + sway, ny, 2.2 * c.polyp, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }
    } else if (c.type === "goniopora") {
      // Hoa polyp vươn dài rút sát vào khối xương bán cầu
      if (c.polyp > 0.04) {
        const stalks = [
          [-22, -22, -42, -56], [-12, -28, -22, -72], [0, -30, 0, -78],
          [12, -28, 22, -72], [22, -22, 40, -56]
        ];
        stalks.forEach(([bx, by, tx, ty], idx) => {
          const sway = Math.sin(t * 2.2 + idx) * 4 * c.polyp;
          const ex = bx + (tx - bx) * c.polyp + sway;
          const ey = by + (ty - by) * c.polyp;
          ctx.strokeStyle = c.colorA;
          ctx.lineWidth = 4.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          ctx.fillStyle = c.colorB;
          ctx.beginPath();
          ctx.arc(ex, ey, 6.2 * c.polyp, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = c.tip;
          ctx.beginPath();
          ctx.arc(ex, ey, 2.5 * c.polyp, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // Khối xương bán cầu cố định (KHÔNG RÚT)
      ctx.fillStyle = "#485461";
      ctx.beginPath();
      ctx.arc(0, 4, 34, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#26313b";
      [[-14, -12], [0, -18], [14, -12], [-6, -5], [9, -4]].forEach(([hx, hy]) => {
        ctx.beginPath();
        ctx.arc(hx, hy, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  // 3. Hải quỳ (vẽ 2 lớp sau & trước để cá hề chui lọt vào giữa)
  function drawAnemoneLayer(t, isFront) {
    ctx.save();
    ctx.translate(anemone.x, anemone.y);
    const s = anemone.scale;

    anemone.tentacles.forEach((tn) => {
      if (tn.front !== isFront) return;
      const sway = Math.sin(t * 2.6 + tn.phase) * 0.16;
      const ang = tn.angle + sway;
      const bx = Math.cos(tn.angle) * 16 * s;
      const by = -14 * s;
      const tx = bx + Math.cos(ang) * tn.len;
      const ty = by + Math.sin(ang) * tn.len;

      const grad = ctx.createLinearGradient(bx, by, tx, ty);
      grad.addColorStop(0, "#9d2b6b");
      grad.addColorStop(0.7, "#e05780");
      grad.addColorStop(1, "#ffccd5");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 6 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo((bx + tx) * 0.5 + sway * 16, (by + ty) * 0.5, tx, ty);
      ctx.stroke();

      ctx.fillStyle = "#ffe5ec";
      ctx.beginPath();
      ctx.arc(tx, ty, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
    });

    // Thân đế hải quỳ vẽ cùng lớp trước
    if (isFront) {
      const baseGrad = ctx.createLinearGradient(0, -18 * s, 0, 12 * s);
      baseGrad.addColorStop(0, "#b53375");
      baseGrad.addColorStop(1, "#6b1b47");
      ctx.fillStyle = baseGrad;
      ctx.beginPath();
      ctx.ellipse(0, -4 * s, 26 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Cá hề (nấp vào giữa hải quỳ khi gặp con trỏ chuột)
  function updateAndDrawClownfish(t, now) {
    clownfish.forEach((f) => {
      if (mouse.active) {
        const dFish = Math.hypot(f.x - mouse.x, f.y - mouse.y);
        const dAnem = Math.hypot(anemone.x - mouse.x, (anemone.y - 25) - mouse.y);
        if (dFish < 140 || dAnem < 115) {
          f.lastThreat = now;
        }
      }

      f.hiding = (now - f.lastThreat) < 2200;
      let tx, ty, speed;

      if (f.hiding) {
        tx = anemone.x + f.hideOffsetX;
        ty = anemone.y + f.hideOffsetY - 12 * anemone.scale;
        speed = 0.16; // Phóng nhanh xuống hải quỳ
      } else {
        f.orbitAngle += 0.015;
        tx = anemone.x + Math.cos(f.orbitAngle) * f.orbitRx;
        ty = anemone.y - 54 * anemone.scale + Math.sin(f.orbitAngle * 1.4) * f.orbitRy;
        speed = 0.035;
      }

      f.vx = (tx - f.x) * speed;
      f.vy = (ty - f.y) * speed;
      f.x += f.vx;
      f.y += f.vy;

      // Vẽ cá hề Amphiprion ocellaris
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.scale, f.scale);
      if (f.vx < -0.05) ctx.scale(-1, 1);

      const wag = Math.sin(t * (f.hiding ? 16 : 9) + f.phase) * 3.5;
      ctx.fillStyle = "#ff6b1a";
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-24, -8 + wag);
      ctx.quadraticCurveTo(-21, 0, -24, 8 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#181818";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#ff7518";
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3 sọc trắng viền đen đặc trưng
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#141414";
      ctx.lineWidth = 1.4;
      [7, -1, -10].forEach((sx, idx) => {
        const bw = idx === 1 ? 4 : 2.8;
        ctx.fillRect(sx - bw / 2, -11, bw, 22);
        ctx.strokeRect(sx - bw / 2, -11, bw, 22);
      });
      ctx.restore();

      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(10.5, -2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(11.1, -2.5, 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  // 5. Bạch tuộc phun mực & trốn vào hang
  function spawnInkCloud(x, y, s) {
    for (let i = 0; i < 24; i++) {
      const ang = Math.PI * 0.7 + (Math.random() - 0.5) * 1.5;
      const spd = (0.8 + Math.random() * 2.6) * s;
      inkParticles.push({
        x: x - 8 * s + (Math.random() - 0.5) * 10,
        y: y - 4 * s + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.35,
        r: (7 + Math.random() * 12) * s,
        grow: 0.25 + Math.random() * 0.35,
        alpha: 0.72 + Math.random() * 0.22
      });
    }
  }

  function updateAndDrawOctopus(t, now) {
    const o = octopus;
    if (mouse.active) {
      const d = Math.hypot(o.x - mouse.x, (o.y - 10 * o.scale) - mouse.y);
      if (d < 125 * o.scale) {
        if (o.state === "out") {
          spawnInkCloud(o.x - 10 * o.scale, o.y - 4 * o.scale, o.scale);
        }
        o.state = "hiding";
        o.lastThreat = now;
      }
    }

    if (o.state === "hiding" && (now - o.lastThreat > 2800)) {
      o.state = "emerging";
    }

    if (o.state === "hiding") {
      o.x += (o.hideX - o.x) * 0.14;
      o.y += (o.hideY - o.y) * 0.14;
      o.curScale += (0.45 - o.curScale) * 0.14;
      o.stress += (1 - o.stress) * 0.2;
      o.alpha += (0 - o.alpha) * 0.14;
    } else if (o.state === "emerging") {
      o.x += (o.homeX - o.x) * 0.04;
      o.y += (o.homeY - o.y) * 0.04;
      o.curScale += (1 - o.curScale) * 0.05;
      o.stress += (0 - o.stress) * 0.05;
      o.alpha += (1 - o.alpha) * 0.08;
      if (Math.hypot(o.x - o.homeX, o.y - o.homeY) < 2) {
        o.state = "out";
      }
    } else {
      o.x = o.homeX + Math.sin(t * 1.1) * 2.5;
      o.y = o.homeY + Math.cos(t * 1.4) * 1.8;
      o.curScale += (1 - o.curScale) * 0.1;
      o.stress *= 0.92;
      o.alpha = 1;
    }

    if (o.alpha <= 0.02) return;

    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.scale * o.curScale, o.scale * o.curScale);
    ctx.globalAlpha = o.alpha;

    const bodyColor = o.stress > 0.35 ? "#9c322b" : "#d95b43";
    const darkColor = o.stress > 0.35 ? "#691e1a" : "#a83d2b";

    // 6 xúc tu nằm phía dưới miệng hang
    for (let i = 0; i < 6; i++) {
      const spread = (i - 2.5) * 0.32;
      const wave = Math.sin(t * 3.2 + i * 1.1) * 5.5 * (1 - o.stress * 0.5);
      const tx = -24 - Math.abs(i - 2.5) * 3.5;
      const ty = 10 + spread * 18 + wave;
      ctx.strokeStyle = i % 2 === 0 ? bodyColor : darkColor;
      ctx.lineWidth = 5.6 - Math.abs(i - 2.5) * 0.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(tx * 0.5, ty + 6, tx, ty - 2);
      ctx.stroke();
    }

    // Đầu bạch tuộc
    const headGrad = ctx.createRadialGradient(-4, -14, 3, 2, -8, 24);
    headGrad.addColorStop(0, "#f28466");
    headGrad.addColorStop(1, bodyColor);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(6, -11, 20, 16, 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(120, 28, 22, 0.35)";
    ctx.beginPath();
    ctx.arc(13, -15, 3.2, 0, Math.PI * 2);
    ctx.arc(4, -20, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff5d6";
    ctx.beginPath();
    ctx.ellipse(-6, -6, 4.8, 4.2, 0, 0, Math.PI * 2);
    ctx.ellipse(4, -5, 4.4, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#111";
    ctx.fillRect(-8.5, -6.8, 5.2, 2);
    ctx.fillRect(1.8, -5.8, 4.6, 2);

    ctx.restore();
  }

  // Đám mây mực & bụi cát
  function updateAndDrawParticles() {
    for (let i = inkParticles.length - 1; i >= 0; i--) {
      const p = inkParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.r += p.grow;
      p.alpha -= 0.0045;
      if (p.alpha <= 0.01) {
        inkParticles.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(8, 10, 26, ${p.alpha})`);
      g.addColorStop(0.6, `rgba(18, 16, 42, ${p.alpha * 0.65})`);
      g.addColorStop(1, "rgba(18, 16, 42, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = sandParticles.length - 1; i >= 0; i--) {
      const p = sandParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.95;
      p.vy += 0.025;
      p.r += 0.16;
      p.alpha -= 0.012;
      if (p.alpha <= 0.01) {
        sandParticles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(180, 212, 216, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. Sò / Trai tai tượng (rê chuột đóng vỏ, 2 giây mở ra lại)
  function updateAndDrawClam(cl, now) {
    if (mouse.active && Math.hypot(cl.x - mouse.x, cl.y - mouse.y) < cl.hitR) {
      cl.lastHit = now;
    }
    const target = (now - cl.lastHit < 2000) ? 0 : 1;
    cl.open += (target - cl.open) * (target === 0 ? 0.32 : 0.045);

    ctx.save();
    ctx.translate(cl.x, cl.y);
    ctx.scale(cl.scale, cl.scale);

    // Vỏ sau nâng lên/đóng xuống theo cl.open
    const lift = cl.open * 13;
    ctx.fillStyle = "#5c6d7a";
    ctx.strokeStyle = "#26333d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.quadraticCurveTo(-18, -14 - lift, -8, -8 - lift);
    ctx.quadraticCurveTo(0, -18 - lift, 8, -8 - lift);
    ctx.quadraticCurveTo(18, -14 - lift, 28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lớp áo thịt xanh lam phát sáng khi mở vỏ
    if (cl.open > 0.08) {
      const mg = ctx.createLinearGradient(-24, 0, 24, 0);
      mg.addColorStop(0, "#0077b6");
      mg.addColorStop(0.35, "#00f5d4");
      mg.addColorStop(0.65, "#3a86ff");
      mg.addColorStop(1, "#00b4d8");
      ctx.fillStyle = mg;
      ctx.globalAlpha = cl.open;
      ctx.beginPath();
      ctx.ellipse(0, -2 - lift * 0.35, 25, 6.5 * cl.open, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Vỏ trước cố định
    ctx.fillStyle = "#7a8c99";
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-14, -6, 0, -4);
    ctx.quadraticCurveTo(14, -6, 30, 0);
    ctx.lineTo(20, 15);
    ctx.quadraticCurveTo(0, 20, -20, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // 7. Ốc biển bò trên cát (rê chuột thu mình vào vỏ xoắn)
  function updateAndDrawSnail(t, now) {
    const sn = snail;
    if (mouse.active && Math.hypot(sn.x - mouse.x, sn.y - mouse.y) < sn.hitR) {
      sn.lastHit = now;
    }
    const target = (now - sn.lastHit < 2000) ? 0 : 1;
    sn.extend += (target - sn.extend) * (target === 0 ? 0.25 : 0.045);

    if (sn.extend > 0.75) {
      sn.x += sn.dir * 0.18;
      if (sn.x > sn.maxX) sn.dir = -1;
      if (sn.x < sn.minX) sn.dir = 1;
    }

    ctx.save();
    ctx.translate(sn.x, sn.y);
    ctx.scale(sn.scale * sn.dir, sn.scale);

    // Thân mềm & râu mắt thò ra khi bò
    if (sn.extend > 0.05) {
      const e = sn.extend;
      ctx.fillStyle = "#d9c2a3";
      ctx.beginPath();
      ctx.ellipse(8 * e, 5, 19 * e, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2 cuống mắt nhỏ
      ctx.strokeStyle = "#cbb08c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20 * e, 2);
      ctx.lineTo(26 * e, -6 * e);
      ctx.moveTo(18 * e, 1);
      ctx.lineTo(22 * e, -7 * e);
      ctx.stroke();

      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(26 * e, -6 * e, 1.4, 0, Math.PI * 2);
      ctx.arc(22 * e, -7 * e, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vỏ ốc xoắn
    const shGrad = ctx.createRadialGradient(-4, -5, 2, -2, -2, 16);
    shGrad.addColorStop(0, "#d4a8e8");
    shGrad.addColorStop(0.6, "#8e63a8");
    shGrad.addColorStop(1, "#4e3363");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(-3, -3, 15, 11.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Vòng xoắn ốc
    ctx.strokeStyle = "rgba(255, 240, 255, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-5, -3, 6.5, 0.4, Math.PI * 1.9);
    ctx.stroke();

    ctx.restore();
  }

  // 8. Cua rạn bò ngang né chuột
  function updateAndDrawCrab(t) {
    const c = crab;
    if (mouse.active) {
      const dx = c.x - mouse.x;
      const dy = c.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 115) {
        c.vx += (dx >= 0 ? 1 : -1) * 0.45;
        c.scared = 1;
      }
    }
    c.scared *= 0.95;
    c.vx = Math.max(-3.2, Math.min(3.2, c.vx));
    c.x += c.vx;
    if (Math.abs(c.vx) > 0.5) c.vx *= 0.96;
    else if (Math.abs(c.vx) < 0.25) c.vx = (c.vx >= 0 ? 1 : -1) * 0.35;

    if (c.x < c.minX) { c.x = c.minX; c.vx = Math.abs(c.vx) + 0.3; }
    if (c.x > c.maxX) { c.x = c.maxX; c.vx = -Math.abs(c.vx) - 0.3; }

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);

    const legW = Math.sin(t * (c.scared > 0.2 ? 22 : 10)) * 3;
    ctx.strokeStyle = "#d1492f";
    ctx.lineWidth = 2.2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, 4);
      ctx.lineTo(i * 11 - 7, 11 + (i % 2 === 0 ? legW : -legW));
      ctx.moveTo(i * 6, 4);
      ctx.lineTo(i * 11 + 7, 11 + (i % 2 === 0 ? -legW : legW));
      ctx.stroke();
    }

    // Càng cua giơ cao hơn khi phòng vệ
    const raise = c.scared * 6;
    ctx.strokeStyle = "#ea5b3a";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-18, -9 - raise);
    ctx.moveTo(10, -2);
    ctx.lineTo(18, -9 - raise);
    ctx.stroke();

    ctx.fillStyle = "#d1492f";
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(-4.5, -7, 1.8, 0, Math.PI * 2);
    ctx.arc(4.5, -7, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Cá đuối đốm xanh (giật mình tung bụi cát rồi vọt đi)
  function updateAndDrawStingray(t, now) {
    const r = stingray;
    if (mouse.active) {
      const dx = r.x - mouse.x;
      const dy = r.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 135 && dist > 1) {
        r.vx += (dx / dist) * 0.65;
        r.vy += (dy / dist) * 0.22;
        if (now - r.lastPuff > 350) {
          r.lastPuff = now;
          for (let i = 0; i < 8; i++) {
            sandParticles.push({
              x: r.x + (Math.random() - 0.5) * 26,
              y: r.y + 8,
              vx: (Math.random() - 0.5) * 1.4,
              vy: -0.4 - Math.random() * 0.8,
              r: 3 + Math.random() * 5,
              alpha: 0.45
            });
          }
        }
      }
    }

    const spd = Math.hypot(r.vx, r.vy);
    if (spd > 3.8) { r.vx = (r.vx / spd) * 3.8; r.vy = (r.vy / spd) * 3.8; }
    else if (spd > r.baseSpeed) { r.vx *= 0.975; r.vy *= 0.975; }
    else if (spd < r.baseSpeed * 0.7) { r.vx += (r.vx >= 0 ? 1 : -1) * 0.04; }

    r.x += r.vx;
    r.y += r.vy + Math.sin(t * 1.4) * 0.15;

    if (r.x < -70) r.x = W + 70;
    if (r.x > W + 70) r.x = -70;
    const minY = H * 0.66, maxY = H * 0.84;
    if (r.y < minY) { r.y = minY; r.vy = Math.abs(r.vy); }
    if (r.y > maxY) { r.y = maxY; r.vy = -Math.abs(r.vy); }

    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(r.scale, r.scale);
    if (r.vx < 0) ctx.scale(-1, 1);

    const flap = Math.sin(t * (spd > 1.5 ? 11 : 4.5)) * 7;

    // Đuôi dài có sọc xanh
    ctx.strokeStyle = "#8a8a68";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-44, flap * 0.5, -62, -flap * 0.3);
    ctx.stroke();

    // Thân đĩa cá đuối
    ctx.fillStyle = "#a3a176";
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.quadraticCurveTo(6, -18 + flap, -24, -4);
    ctx.quadraticCurveTo(-18, 0, -24, 5);
    ctx.quadraticCurveTo(6, 17 - flap * 0.6, 26, 0);
    ctx.fill();

    // Đốm xanh dương đặc trưng của Taeniura lymma
    ctx.fillStyle = "#00b4d8";
    [[-6, -4], [4, -5], [10, 2], [-2, 5], [-12, 1]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Mắt lồi
    ctx.fillStyle = "#141414";
    ctx.beginPath();
    ctx.arc(14, -3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 10. Rùa biển xanh
  function updateAndDrawTurtle(t) {
    const tu = turtle;
    if (mouse.active) {
      const dx = tu.x - mouse.x;
      const dy = tu.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 140 && dist > 1) {
        tu.vx += (dx / dist) * 0.25;
        tu.vy += (dy / dist) * 0.18;
      }
    }

    const spd = Math.hypot(tu.vx, tu.vy);
    if (spd > 2.4) { tu.vx = (tu.vx / spd) * 2.4; tu.vy = (tu.vy / spd) * 2.4; }
    else if (spd > tu.baseSpeed) { tu.vx *= 0.985; tu.vy *= 0.985; }

    tu.x += tu.vx;
    tu.y += tu.vy + Math.sin(t * 0.9) * 0.12;

    if (tu.x < -80) tu.x = W + 80;
    if (tu.x > W + 80) tu.x = -80;
    if (tu.y < H * 0.12) { tu.y = H * 0.12; tu.vy = Math.abs(tu.vy); }
    if (tu.y > H * 0.48) { tu.y = H * 0.48; tu.vy = -Math.abs(tu.vy); }

    ctx.save();
    ctx.translate(tu.x, tu.y);
    ctx.scale(tu.scale, tu.scale);
    if (tu.vx < 0) ctx.scale(-1, 1);

    const stroke = Math.sin(t * (spd > 1 ? 6 : 2.2));

    // Vây trước sau
    ctx.fillStyle = "#4d8b55";
    ctx.beginPath();
    ctx.ellipse(-22, 9, 10, 4.5, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Đầu rùa
    ctx.fillStyle = "#5ea364";
    ctx.beginPath();
    ctx.ellipse(27, -2, 10, 7.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(31, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Mai rùa họa tiết vân nâu xanh
    const shellGrad = ctx.createLinearGradient(0, -18, 0, 12);
    shellGrad.addColorStop(0, "#7c5832");
    shellGrad.addColorStop(1, "#3f2e1d");
    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.ellipse(0, -3, 25, 14, -0.08, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(0, 10, -25, -3);
    ctx.fill();

    ctx.strokeStyle = "#b08968";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -6); ctx.lineTo(-4, -14); ctx.lineTo(10, -12); ctx.lineTo(18, -4);
    ctx.stroke();

    // Vây bơi phía trước
    ctx.save();
    ctx.translate(6, 5);
    ctx.rotate(0.45 + stroke * 0.42);
    ctx.fillStyle = "#68b06e";
    ctx.beginPath();
    ctx.ellipse(0, 11, 6.5, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // 11. Sứa mặt trăng
  function updateAndDrawJelly(j, t) {
    if (mouse.active) {
      const dx = j.x - mouse.x;
      const dy = j.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 105 && dist > 1) {
        j.vx += (dx / dist) * 0.18;
        j.vy += (dy / dist) * 0.18;
        j.pulseRate = 6.5;
      }
    }
    j.pulseRate += (2.2 - j.pulseRate) * 0.04;
    j.phase += 0.016 * j.pulseRate;

    const pulse = Math.sin(j.phase);
    j.x += j.vx;
    j.y += j.vy - Math.max(0, pulse) * 0.25;
    j.vx *= 0.985;
    j.vy *= 0.985;

    if (j.x < 40) j.vx += 0.04;
    if (j.x > W - 40) j.vx -= 0.04;
    if (j.y < H * 0.12) j.vy += 0.04;
    if (j.y > H * 0.52) j.vy -= 0.04;

    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.scale(j.scale, j.scale);

    // Xúc tu mỏng trong suốt
    ctx.strokeStyle = "rgba(180, 238, 255, 0.35)";
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 5, 2);
      ctx.quadraticCurveTo(i * 7 + Math.sin(t * 2 + i) * 6, 18, i * 4 - Math.cos(t * 2 + i) * 5, 34);
      ctx.stroke();
    }

    // Dù sứa co bóp
    const rx = 20 - pulse * 2.8;
    const ry = 13 + pulse * 2.2;
    const jGrad = ctx.createRadialGradient(0, -4, 2, 0, 0, 22);
    jGrad.addColorStop(0, "rgba(224, 251, 252, 0.65)");
    jGrad.addColorStop(0.65, "rgba(114, 239, 221, 0.32)");
    jGrad.addColorStop(1, "rgba(0, 180, 216, 0.12)");
    ctx.fillStyle = jGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(0, 5, -rx, 0);
    ctx.fill();

    ctx.restore();
  }

  // 12. Đàn cá Boids (tản ra né chuột rồi tự gom lại thành đàn)
  function updateAndDrawSchools(t) {
    schools.forEach((sc, sIdx) => {
      // Tâm đàn di chuyển lượn vòng chậm giữa vùng nước thoáng
      sc.anchorAngle += 0.0045 * (sIdx === 0 ? 1 : -1);
      sc.anchorX = W * (0.5 + Math.cos(sc.anchorAngle) * 0.34);
      sc.anchorY = H * (0.38 + Math.sin(sc.anchorAngle * 1.6) * 0.16);

      sc.fish.forEach((f, idx) => {
        let sepX = 0, sepY = 0;
        let aliX = 0, aliY = 0, aliN = 0;
        let cohX = 0, cohY = 0, cohN = 0;

        for (let j = 0; j < sc.fish.length; j++) {
          if (j === idx) continue;
          const o = sc.fish[j];
          const dx = f.x - o.x;
          const dy = f.y - o.y;
          const d = Math.hypot(dx, dy);
          if (d < 28 && d > 0.1) {
            sepX += (dx / d) * 0.12;
            sepY += (dy / d) * 0.12;
          }
          if (d < 105) {
            aliX += o.vx;
            aliY += o.vy;
            aliN++;
          }
          if (d < 160) {
            cohX += o.x;
            cohY += o.y;
            cohN++;
          }
        }

        f.vx += sepX;
        f.vy += sepY;
        if (aliN > 0) {
          f.vx += (aliX / aliN - f.vx) * 0.04;
          f.vy += (aliY / aliN - f.vy) * 0.04;
        }
        if (cohN > 0) {
          f.vx += ((cohX / cohN) - f.x) * 0.0028;
          f.vy += ((cohY / cohN) - f.y) * 0.0028;
        }

        // Lực kéo nhẹ về phía tâm đàn để cả đàn luôn gom lại sau khi né chuột
        f.vx += (sc.anchorX - f.x) * 0.0008;
        f.vy += (sc.anchorY - f.y) * 0.0008;

        // Phản ứng né con trỏ chuột
        if (mouse.active) {
          const dx = f.x - mouse.x;
          const dy = f.y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 145 && d > 1) {
            const push = ((145 - d) / 145) * 1.15;
            f.vx += (dx / d) * push;
            f.vy += (dy / d) * push;
          }
        }

        // Giới hạn tốc độ
        const spd = Math.hypot(f.vx, f.vy);
        if (spd > 4.2) { f.vx = (f.vx / spd) * 4.2; f.vy = (f.vy / spd) * 4.2; }
        else if (spd > 1.75) { f.vx *= 0.965; f.vy *= 0.965; }
        else if (spd < 0.7) { f.vx *= 1.05; f.vy *= 1.05; }

        f.x += f.vx;
        f.y += f.vy;

        // Giữ cá trong vùng nước thoáng
        if (f.x < 30) f.vx += 0.25;
        if (f.x > W - 30) f.vx -= 0.25;
        if (f.y < 36) f.vy += 0.25;
        if (f.y > H * 0.72) f.vy -= 0.25;

        // Vẽ từng con cá trong đàn
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.scale(f.scale, f.scale);
        if (f.vx < 0) ctx.scale(-1, 1);
        ctx.rotate(Math.max(-0.35, Math.min(0.35, f.vy * 0.12)));

        const wag = Math.sin(t * 12 + f.phase) * 3;
        if (sc.species === "chromis") {
          ctx.fillStyle = "#90e0ef";
          ctx.beginPath();
          ctx.moveTo(-11, 0); ctx.lineTo(-19, -6 + wag); ctx.lineTo(-15, 0); ctx.lineTo(-19, 6 + wag);
          ctx.closePath(); ctx.fill();

          const g = ctx.createLinearGradient(0, -6, 0, 6);
          g.addColorStop(0, "#a8f9ff"); g.addColorStop(1, "#00b4d8");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(0, 0, 13, 6.2, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#f4a261";
          ctx.beginPath();
          ctx.moveTo(-12, 0); ctx.lineTo(-21, -7 + wag); ctx.lineTo(-17, 0); ctx.lineTo(-21, 7 + wag);
          ctx.closePath(); ctx.fill();

          const g = ctx.createLinearGradient(0, -7, 0, 7);
          g.addColorStop(0, "#ffe169"); g.addColorStop(1, "#f4a261");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(0, 0, 14, 7.8, 0, 0, Math.PI * 2); ctx.fill();
        }

        ctx.fillStyle = "#061520";
        ctx.beginPath(); ctx.arc(8, -1.5, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    });
  }

  // =========================================================================
  // VÒNG LẶP ANIMATION CHÍNH (TỰ TẠM DỪNG KHI LƯỚT XUỐNG DƯỚI ĐỂ TIẾT KIỆM PIN)
  // =========================================================================
  let heroVisible = true;
  const heroObserver = new IntersectionObserver((entries) => {
    heroVisible = entries[0].isIntersecting;
  }, { threshold: 0.04 });
  heroObserver.observe(hero);

  function animate(now) {
    requestAnimationFrame(animate);
    if (!heroVisible) return;

    const t = now * 0.001;
    ctx.clearRect(0, 0, W, H);

    // 1. Bọt khí bay lên
    bubbles.forEach((b) => {
      b.y -= b.vy;
      if (b.y < -8) { b.y = H - 20; b.x = Math.random() * W; }
      ctx.fillStyle = `rgba(224, 251, 252, ${b.alpha})`;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(t * 1.5 + b.phase) * 3, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. Sinh vật vùng nước trên (Rùa biển, Sứa, 2 Đàn cá)
    updateAndDrawTurtle(t);
    jellies.forEach((j) => updateAndDrawJelly(j, t));
    updateAndDrawSchools(t);

    // 3. Địa hình thung lũng cát & 2 sườn đá rạn
    drawBackgroundReef();

    // 4. Tảo / Rong biển
    seaweeds.forEach((sw) => drawSeaweed(sw, t));

    // 5. San hô 2 bên sườn đá (chỉ rút polyp)
    corals.forEach((c) => drawCoral(c, t, now));

  // 6. Vòm đá hang -> Bạch tuộc -> Đám mây mực & bụi cát
    drawCaveArchOverlay();
    updateAndDrawOctopus(t, now);
    updateAndDrawParticles();

    // 7. Hải quỳ lớp sau -> Cá hề (chui lọt vào giữa) -> Hải quỳ lớp trước
    drawAnemoneLayer(t, false);
    updateAndDrawClownfish(t, now);
    drawAnemoneLayer(t, true);

    // 8. Cá đuối đốm xanh, Sò đóng mở, Ốc bò thu vỏ, Cua rạn
    updateAndDrawStingray(t, now);
    clams.forEach((cl) => updateAndDrawClam(cl, now));
    updateAndDrawSnail(t, now);
    updateAndDrawCrab(t);

    // Giảm vận tốc con trỏ dần về 0 khi đứng yên
    mouse.vx *= 0.8;
    mouse.vy *= 0.8;
  }

  requestAnimationFrame(animate);
});