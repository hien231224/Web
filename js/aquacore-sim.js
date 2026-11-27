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
  // 2. MÔ PHỎNG BÃI RẠN GEOPOLYMER LỤC GIÁC -> MỌC SAN HÔ -> SINH VẬT BIỂN TỤ VỀ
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

  // Tọa độ các cụm san hô bám trực tiếp trên gờ/đáy khoang của khối rạn chính
  const mainCoralSpecs = [
    // Viền trên của 2 ô vai trái/phải và nắp đỉnh giữa
    { type: "acropora",    rx: -0.66, ry: -0.80, delay: 0.65, cA: "#3c6e8f", cB: "#72b6d4", tip: "#e0fbfc", sz: 0.88 },
    { type: "euphyllia",   rx:  0.00, ry: -0.82, delay: 0.90, cA: "#165c54", cB: "#2ec4b6", tip: "#d9ed92", sz: 0.92 },
    { type: "acropora",    rx:  0.66, ry: -0.80, delay: 1.15, cA: "#9e4736", cB: "#e07a5f", tip: "#ffd6a5", sz: 0.88 },
    // Viền trên của ô trung tâm mặt trước
    { type: "euphyllia",   rx: -0.18, ry: -0.45, delay: 1.45, cA: "#1c6b58", cB: "#43aa8b", tip: "#c7f9cc", sz: 0.66 },
    { type: "goniopora",   rx:  0.20, ry: -0.45, delay: 1.65, cA: "#5a4396", cB: "#b197fc", tip: "#72efdd", sz: 0.66 },
    // Viền trên của 2 ô dưới trái/phải
    { type: "sarcophyton", rx: -1.00, ry: -0.06, delay: 1.85, cA: "#6e4e37", cB: "#ba8b62", tip: "#fff4d9", sz: 0.78 },
    { type: "goniopora",   rx:  1.00, ry: -0.06, delay: 2.00, cA: "#8a4f7d", cB: "#f29cb8", tip: "#ff4d6d", sz: 0.76 },
    // Gờ đáy bên trong 2 khoang dưới trái/phải
    { type: "sarcophyton", rx: -0.92, ry:  0.56, delay: 2.25, cA: "#7a543c", cB: "#c89b6e", tip: "#fff3d6", sz: 0.68 },
    { type: "acropora",    rx:  0.92, ry:  0.56, delay: 2.40, cA: "#2d6a4f", cB: "#52b788", tip: "#d8f3dc", sz: 0.68 }
  ];

  // San hô cho các cụm rạn nhỏ hơn ở hai bên (trung cảnh)
  const sideCoralSpecs = [
    { type: "acropora",    rx: -0.66, ry: -0.80, delay: 1.3, cA: "#2f5d78", cB: "#5695b3", tip: "#bde8f5", sz: 0.85 },
    { type: "euphyllia",   rx:  0.00, ry: -0.82, delay: 1.6, cA: "#134d47", cB: "#25968b", tip: "#b5d982", sz: 0.85 },
    { type: "acropora",    rx:  0.66, ry: -0.80, delay: 1.9, cA: "#7d3d32", cB: "#b56551", tip: "#e3bc94", sz: 0.82 },
    { type: "sarcophyton", rx: -0.98, ry: -0.06, delay: 2.2, cA: "#574030", cB: "#917053", tip: "#d9ccb5", sz: 0.74 },
    { type: "goniopora",   rx:  0.98, ry: -0.06, delay: 2.4, cA: "#694163", cB: "#b57a92", tip: "#d95b74", sz: 0.72 }
  ];

  // Các cụm rạn ở xa (chỉ vẽ bóng tối mờ tạo chiều sâu bãi rạn)
  const farSilhouettes = [
    { xRatio: 0.06, yRatio: 0.73, rRatio: 0.30, alpha: 0.42 },
    { xRatio: 0.25, yRatio: 0.71, rRatio: 0.26, alpha: 0.34 },
    { xRatio: 0.37, yRatio: 0.74, rRatio: 0.22, alpha: 0.28 },
    { xRatio: 0.64, yRatio: 0.74, rRatio: 0.24, alpha: 0.30 },
    { xRatio: 0.76, yRatio: 0.71, rRatio: 0.28, alpha: 0.36 },
    { xRatio: 0.94, yRatio: 0.73, rRatio: 0.31, alpha: 0.42 }
  ];

  let visitors = [];
  let bubbles = [];

  function resetVisitors() {
    const sc = Math.min(1.05, Math.max(0.65, W / 1000));
    bubbles = Array.from({ length: 26 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1 + Math.random() * 2.2,
      vy: 0.24 + Math.random() * 0.45,
      alpha: 0.14 + Math.random() * 0.22
    }));

    visitors = [
      // Rùa biển bơi qua phía trên bãi rạn
      { kind: "turtle", x: -90, y: H * 0.22, vx: 0.75, vy: 0.04, scale: 0.94 * sc, spawnAt: 4.9, phase: 0.2 },
      // Cá đuôi gai xanh & vàng bơi quanh rạn chính
      { kind: "bluetang",   x: W + 60, y: H * 0.44, vx: -1.1, vy: 0, scale: 0.88 * sc, spawnAt: 4.4, phase: 1.0, homeRatio: 0.50, orbitRx: 195 * sc, orbitRy: 56 * sc, orbitSpd: 0.55 },
      { kind: "yellowtang", x: -60,    y: H * 0.54, vx:  1.0, vy: 0, scale: 0.84 * sc, spawnAt: 4.7, phase: 3.1, homeRatio: 0.50, orbitRx: 175 * sc, orbitRy: 48 * sc, orbitSpd: -0.5 },
      // Đôi cá hề tụ lại sát san hô rạn chính
      { kind: "clownfish",  x: -50,    y: H * 0.42, vx:  0.9, vy: 0, scale: 0.76 * sc, spawnAt: 4.3, phase: 0.5, homeRatio: 0.50, orbitRx: 92 * sc,  orbitRy: 26 * sc, orbitSpd: 0.8 },
      { kind: "clownfish",  x: W + 50, y: H * 0.38, vx: -0.9, vy: 0, scale: 0.70 * sc, spawnAt: 4.8, phase: 2.2, homeRatio: 0.50, orbitRx: 108 * sc, orbitRy: 30 * sc, orbitSpd: -0.72 },
      // Đàn cá nhỏ phân bổ quanh cả rạn chính lẫn 2 cụm rạn phụ hai bên
      ...Array.from({ length: 12 }, (_, i) => {
        const group = i % 3; // 0: giữa, 1: trái, 2: phải
        const homeRatio = group === 0 ? 0.50 : group === 1 ? 0.16 : 0.84;
        const distScale = group === 0 ? 1 : 0.75;
        return {
          kind: "chromis",
          x: (i % 2 === 0 ? -40 : W + 40) + (Math.random() - 0.5) * 40,
          y: H * (0.34 + Math.random() * 0.34),
          vx: (i % 2 === 0 ? 1 : -1) * 1.2,
          vy: 0,
          scale: (0.58 + Math.random() * 0.16) * sc * distScale,
          spawnAt: 4.1 + i * 0.18,
          phase: i * 0.95,
          homeRatio,
          orbitRx: (110 + (i % 3) * 35) * sc * distScale,
          orbitRy: (30 + (i % 2) * 20) * sc * distScale,
          orbitSpd: (i % 2 === 0 ? 1 : -1) * (0.62 + (i % 3) * 0.12)
        };
      }),
      // Cua rạn bò dưới chân rạn chính
      { kind: "crab", x: -40, y: H * 0.88, vx: 0.5, vy: 0, scale: 0.82 * sc, spawnAt: 5.2, phase: 0 }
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
    resetVisitors();
  }
  resize();
  window.addEventListener("resize", resize);

  // Vẽ bóng tối mờ cho các cụm rạn nhân tạo đặt ở phía xa
  function drawSilhouetteDome(cx, cy, R, alpha, elapsed) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#020c14";

    // Bóng dáng tổng thể khối vòm lục giác
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.38, cy + R * 0.72);
    ctx.lineTo(cx - R * 1.22, cy - R * 0.12);
    ctx.lineTo(cx - R * 0.90, cy - R * 0.86);
    ctx.lineTo(cx + R * 0.90, cy - R * 0.86);
    ctx.lineTo(cx + R * 1.22, cy - R * 0.12);
    ctx.lineTo(cx + R * 1.38, cy + R * 0.72);
    ctx.closePath();
    ctx.fill();

    // Một vài bóng nhánh san hô mảnh mọc nhẹ trên đỉnh bóng rạn xa
    const g = Math.min(1, Math.max(0, (elapsed - 1.5) / 3.5));
    if (g > 0.05) {
      ctx.strokeStyle = "#020c14";
      ctx.lineWidth = Math.max(2, R * 0.09);
      ctx.lineCap = "round";
      [
        [-0.55, -0.84, -0.78, -1.28],
        [-0.55, -0.84, -0.42, -1.32],
        [ 0.05, -0.84,  0.00, -1.36],
        [ 0.05, -0.84,  0.22, -1.24],
        [ 0.62, -0.84,  0.54, -1.26],
        [ 0.62, -0.84,  0.84, -1.18]
      ].forEach(([x0, y0, x1, y1]) => {
        ctx.beginPath();
        ctx.moveTo(cx + x0 * R, cy + y0 * R);
        ctx.lineTo(cx + (x0 + (x1 - x0) * g) * R, cy + (y0 + (y1 - y0) * g) * R);
        ctx.stroke();
      });
    }

    // Lỗ khoang mờ giữa bóng rạn để nhận diện đúng cụm rạn nhân tạo
    ctx.fillStyle = "rgba(11, 52, 78, 0.35)";
    ctx.beginPath();
    ctx.arc(cx, cy - R * 0.08, R * 0.32, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Vẽ 1 ô lục giác geopolymer rỗng
  function drawHexCell(cx, cy, rx, ry, depthX, depthY, wallRatio, lightTint) {
    const outer = [];
    const inner = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      outer.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
      inner.push([cx + Math.cos(a) * rx * wallRatio, cy + Math.sin(a) * ry * wallRatio]);
    }
    const backInner = inner.map(([x, y]) => [x + depthX, y + depthY]);

    const clamp = (v) => Math.max(12, Math.min(235, Math.round(v)));

    // Khối thành ngoài
    ctx.fillStyle = `rgb(${clamp(92 + lightTint)}, ${clamp(98 + lightTint)}, ${clamp(102 + lightTint)})`;
    ctx.beginPath();
    outer.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + depthX * 0.65, y + depthY * 0.65) : ctx.lineTo(x + depthX * 0.65, y + depthY * 0.65)));
    ctx.closePath();
    ctx.fill();

    // Khoang rỗng bên trong
    ctx.fillStyle = "rgba(3, 14, 24, 0.84)";
    ctx.beginPath();
    backInner.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    // 6 vách trong có vân lớp & lỗ tròn thông thủy
    for (let i = 0; i < 6; i++) {
      const n = (i + 1) % 6;
      const p1 = inner[i], p2 = inner[n], b2 = backInner[n], b1 = backInner[i];
      const base = i < 3 ? 68 : 96;
      ctx.fillStyle = `rgb(${clamp(base + lightTint)}, ${clamp(base + 3 + lightTint)}, ${clamp(base + 1 + lightTint)})`;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(b2[0], b2[1]);
      ctx.lineTo(b1[0], b1[1]);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(16, 24, 30, 0.25)";
      ctx.lineWidth = 0.9;
      for (let t = 0.3; t <= 0.7; t += 0.4) {
        const lx1 = p1[0] + (b1[0] - p1[0]) * t;
        const ly1 = p1[1] + (b1[1] - p1[1]) * t;
        const lx2 = p2[0] + (b2[0] - p2[0]) * t;
        const ly2 = p2[1] + (b2[1] - p2[1]) * t;
        ctx.beginPath();
        ctx.moveTo(lx1, ly1);
        ctx.lineTo(lx2, ly2);
        ctx.stroke();
      }

      const hx = (p1[0] + p2[0] + b1[0] + b2[0]) * 0.25;
      const hy = (p1[1] + p2[1] + b1[1] + b2[1]) * 0.25;
      const hr = Math.min(rx, ry) * 0.085;
      ctx.fillStyle = "rgba(4, 16, 26, 0.82)";
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mặt viền trước dày
    const rimGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    rimGrad.addColorStop(0, `rgb(${clamp(178 + lightTint)}, ${clamp(182 + lightTint)}, ${clamp(176 + lightTint)})`);
    rimGrad.addColorStop(0.55, `rgb(${clamp(140 + lightTint)}, ${clamp(145 + lightTint)}, ${clamp(142 + lightTint)})`);
    rimGrad.addColorStop(1, `rgb(${clamp(98 + lightTint)}, ${clamp(104 + lightTint)}, ${clamp(104 + lightTint)})`);

    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    outer.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    inner.slice().reverse().forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill("evenodd");

    ctx.strokeStyle = "rgba(220, 236, 240, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    outer.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = "rgba(14, 24, 32, 0.55)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    inner.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  }

  // Vẽ 1 khối vòm rạn lục giác hoàn chỉnh (có nắp đỉnh liên kết để san hô bám chắc)
  function drawGeopolymerDome(cx, cy, R, tint) {
    const clamp = (v) => Math.max(12, Math.min(235, Math.round(v)));

    // Bóng đổ trên cát biển
    ctx.fillStyle = "rgba(2, 8, 14, 0.52)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + R * 0.86, R * 1.50, R * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Khoang hậu tạo chiều sâu bên trong vòm
    drawHexCell(cx, cy - R * 0.12, R * 0.46, R * 0.44, 0, 0, 0.68, tint - 44);

    // Nắp đỉnh trung tâm nối giữa 2 vai trên (đúng cấu trúc vòm kín đỉnh)
    drawHexCell(cx, cy - R * 0.68, R * 0.44, R * 0.24, 0, R * 0.08, 0.62, tint - 18);

    // 2 khoang vai trên trái & phải
    drawHexCell(cx - R * 0.66, cy - R * 0.50, R * 0.48, R * 0.42, R * 0.13, R * 0.09, 0.66, tint - 4);
    drawHexCell(cx + R * 0.66, cy - R * 0.50, R * 0.48, R * 0.42, -R * 0.13, R * 0.09, 0.66, tint - 12);

    // 2 khoang dưới trái & phải
    drawHexCell(cx - R * 0.92, cy + R * 0.26, R * 0.50, R * 0.46, R * 0.16, -R * 0.04, 0.66, tint);
    drawHexCell(cx + R * 0.92, cy + R * 0.26, R * 0.50, R * 0.46, -R * 0.16, -R * 0.04, 0.66, tint - 14);

    // Vòm chân đế ở chính giữa đáy
    const archGrad = ctx.createLinearGradient(cx - R * 0.6, cy + R * 0.3, cx + R * 0.6, cy + R * 0.84);
    archGrad.addColorStop(0, `rgb(${clamp(156 + tint)}, ${clamp(162 + tint)}, ${clamp(158 + tint)})`);
    archGrad.addColorStop(1, `rgb(${clamp(96 + tint)}, ${clamp(104 + tint)}, ${clamp(108 + tint)})`);
    ctx.fillStyle = archGrad;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.62, cy + R * 0.82);
    ctx.lineTo(cx - R * 0.34, cy + R * 0.34);
    ctx.lineTo(cx + R * 0.34, cy + R * 0.34);
    ctx.lineTo(cx + R * 0.62, cy + R * 0.82);
    ctx.lineTo(cx + R * 0.36, cy + R * 0.82);
    ctx.lineTo(cx + R * 0.19, cy + R * 0.52);
    ctx.lineTo(cx - R * 0.19, cy + R * 0.52);
    ctx.lineTo(cx - R * 0.36, cy + R * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(18, 28, 34, 0.5)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Khoang lục giác mặt trước trung tâm
    drawHexCell(cx, cy - R * 0.06, R * 0.60, R * 0.54, 0, R * 0.05, 0.67, tint + 8);
  }

  // Vẽ san hô mọc bám chắc tại (x, y) và đung đưa nhẹ khi lớn
  function drawGrowingCoral(spec, cx, cy, R, elapsed, t, opacity) {
    const raw = (elapsed - spec.delay) / 3.2;
    if (raw <= 0) return;
    const g = Math.min(1, 1 - Math.pow(1 - Math.min(1, raw), 3));
    const swayStrength = g > 0.5 ? (g - 0.5) / 0.5 : 0;
    const swayAngle = Math.sin(t * 2.1 + spec.delay * 3) * 0.075 * swayStrength;

    const x = cx + spec.rx * R;
    const y = cy + spec.ry * R;
    const sc = (R / 108) * spec.sz * g;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate(swayAngle);
    ctx.scale(sc, sc);

    if (spec.type === "acropora") {
      // Đĩa chân bám chặt vào mặt geopolymer tại y = 0
      ctx.fillStyle = spec.cA;
      ctx.beginPath();
      ctx.ellipse(0, 1, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      const gr = ctx.createLinearGradient(0, 0, 0, -64);
      gr.addColorStop(0, spec.cA);
      gr.addColorStop(0.7, spec.cB);
      gr.addColorStop(1, spec.tip);
      ctx.strokeStyle = gr;
      ctx.lineCap = "round";
      [
        [0, 0, -13, -24, -28, -48, 6.5],
        [-13, -24, -19, -40, -17, -58, 5.0],
        [0, 0, -1, -34, 2, -64, 7.0],
        [0, 0, 15, -26, 28, -50, 6.2],
        [15, -26, 20, -42, 22, -58, 4.8]
      ].forEach(([x0, y0, qx, qy, x1, y1, lw]) => {
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(qx, qy, x1, y1);
        ctx.stroke();
      });
    } else if (spec.type === "euphyllia") {
      const tent = [[-13, -8, -30, -44], [-6, -10, -17, -58], [0, -11, -2, -64], [7, -10, 14, -58], [14, -8, 28, -42]];
      tent.forEach(([bx, by, tx, ty], idx) => {
        const w = Math.sin(t * 2.8 + idx) * 4.5 * swayStrength;
        ctx.strokeStyle = spec.cB;
        ctx.lineWidth = 4.0;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo((bx + tx) * 0.5, (by + ty) * 0.5 - 4, tx + w, ty);
        ctx.stroke();
        ctx.fillStyle = spec.tip;
        ctx.beginPath();
        ctx.arc(tx + w, ty, 3.4, 0, Math.PI * 2);
        ctx.fill();
      });
      // Chân ống xương gắn sát mặt giá thể tại y = 0 (không còn lơ lửng)
      ctx.fillStyle = "#485c66";
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.lineTo(-16, -11);
      ctx.lineTo(16, -11);
      ctx.lineTo(12, 2);
      ctx.closePath();
      ctx.fill();
    } else if (spec.type === "sarcophyton") {
      const gr = ctx.createLinearGradient(0, 2, 0, -48);
      gr.addColorStop(0, spec.cA);
      gr.addColorStop(0.65, spec.cB);
      gr.addColorStop(1, spec.tip);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.quadraticCurveTo(-9, -18, -17, -28);
      ctx.bezierCurveTo(-34, -33, -32, -48, -13, -48);
      ctx.quadraticCurveTo(0, -54, 15, -48);
      ctx.bezierCurveTo(34, -46, 32, -31, 15, -28);
      ctx.quadraticCurveTo(9, -18, 10, 2);
      ctx.closePath();
      ctx.fill();
    } else if (spec.type === "goniopora") {
      [[-14, -10, -28, -38], [-6, -14, -13, -50], [2, -16, 3, -54], [11, -14, 19, -46], [16, -10, 30, -34]].forEach(([bx, by, tx, ty], idx) => {
        const w = Math.sin(t * 2.5 + idx) * 3.2 * swayStrength;
        ctx.strokeStyle = spec.cA;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(tx + w, ty);
        ctx.stroke();
        ctx.fillStyle = spec.cB;
        ctx.beginPath();
        ctx.arc(tx + w, ty, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = spec.tip;
        ctx.beginPath();
        ctx.arc(tx + w, ty, 2.0, 0, Math.PI * 2);
        ctx.fill();
      });
      // Khối xương bán cầu đặt sát gờ rạn tại y = 2
      ctx.fillStyle = "#505d68";
      ctx.beginPath();
      ctx.arc(0, 2, 20, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Vẽ các sinh vật biển bơi tụ về xung quanh bãi rạn
  function updateAndDrawVisitors(mainCx, mainCy, mainR, elapsed, t) {
    visitors.forEach((v) => {
      if (elapsed < v.spawnAt) return;
      const age = elapsed - v.spawnAt;
      const fade = Math.min(1, age / 1.2);

      if (v.kind === "turtle") {
        v.x += v.vx;
        v.y = H * 0.21 + Math.sin(t * 0.8 + v.phase) * 16;
        if (v.x > W + 90) v.x = -90;
      } else if (v.kind === "crab") {
        const targetX = mainCx - mainR * 0.65 + Math.sin(t * 0.7) * 36;
        v.x += (targetX - v.x) * 0.025;
        v.y = mainCy + mainR * 0.90;
      } else {
        const homeX = W * (v.homeRatio || 0.5);
        const homeY = v.homeRatio === 0.5 ? (mainCy - mainR * 0.16) : H * 0.66;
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
        ctx.fillStyle = "#4d8b55";
        ctx.beginPath(); ctx.ellipse(-20, 8, 9, 4, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#5ea364";
        ctx.beginPath(); ctx.ellipse(25, -2, 9.5, 7, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(29, -4, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#6c4d2d";
        ctx.beginPath(); ctx.ellipse(0, -3, 23, 13, -0.08, Math.PI, Math.PI * 2); ctx.quadraticCurveTo(0, 9, -23, -3); ctx.fill();
        ctx.save(); ctx.translate(6, 4); ctx.rotate(0.4 + fl * 0.4);
        ctx.fillStyle = "#68b06e"; ctx.beginPath(); ctx.ellipse(0, 10, 6, 15, 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (v.kind === "clownfish") {
        ctx.fillStyle = "#ff6b1a";
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-22, -7 + wag); ctx.lineTo(-22, 7 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ff7518";
        ctx.beginPath(); ctx.ellipse(0, 0, 15, 8.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(5, -8, 2.8, 16); ctx.fillRect(-3, -8.5, 3.6, 17);
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(9.5, -2, 1.8, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "bluetang") {
        ctx.fillStyle = "#ffd60a";
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-27, -9 + wag); ctx.lineTo(-27, 9 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#1d63dc";
        ctx.beginPath(); ctx.ellipse(0, 0, 19, 11.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0a1128";
        ctx.beginPath(); ctx.moveTo(8, -3); ctx.quadraticCurveTo(-2, -12, -16, -2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(12, -2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(12.5, -2, 1.1, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "yellowtang") {
        ctx.fillStyle = "#f4c400";
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-23, -7 + wag); ctx.lineTo(-23, 7 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffe02b";
        ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(9, -2.5, 1.8, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "chromis") {
        ctx.fillStyle = "#90e0ef";
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-16, -5 + wag); ctx.lineTo(-16, 5 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#48cae4";
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 5.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#04141e"; ctx.beginPath(); ctx.arc(6.5, -1, 1.4, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === "crab") {
        ctx.strokeStyle = "#d1492f"; ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(i * 5, 3); ctx.lineTo(i * 9 - 5, 9); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(i * 5, 3); ctx.lineTo(i * 9 + 5, 9); ctx.stroke();
        }
        ctx.fillStyle = "#d1492f";
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function updateStageLabel(elapsed) {
    if (!statusLabel || typeof translations === "undefined") return;
    const lang = localStorage.getItem("biopetra_lang") || "en";
    const key = elapsed < 1.2 ? "aq_sim_stage_0" : elapsed < 4.3 ? "aq_sim_stage_1" : "aq_sim_stage_2";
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
      resetVisitors();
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

    // Tia sáng dịu chiếu xuống bãi rạn
    const ray = ctx.createRadialGradient(W * 0.5, -H * 0.1, 10, W * 0.5, H * 0.35, W * 0.6);
    ray.addColorStop(0, "rgba(144, 224, 239, 0.20)");
    ray.addColorStop(1, "rgba(0, 180, 216, 0)");
    ctx.fillStyle = ray;
    ctx.fillRect(0, 0, W, H);

    // Đáy cát xa
    const farFloor = ctx.createLinearGradient(0, H * 0.68, 0, H);
    farFloor.addColorStop(0, "#092538");
    farFloor.addColorStop(0.5, "#0d2e42");
    farFloor.addColorStop(1, "#040a10");
    ctx.fillStyle = farFloor;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.74);
    ctx.quadraticCurveTo(W * 0.5, H * 0.69, W, H * 0.75);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    const mainCx = W * 0.5;
    const mainCy = H * 0.64;
    const mainR = Math.min(W * 0.155, H * 0.255, 114);

    // 1. LỚP XA: Các cụm rạn bóng tối mờ tạo chiều sâu bãi rạn
    farSilhouettes.forEach((f) => {
      drawSilhouetteDome(W * f.xRatio, H * f.yRatio, mainR * f.rRatio, f.alpha, elapsed);
    });

    // Lớp sương nước biển nhẹ tách nền xa khỏi trung cảnh
    ctx.fillStyle = "rgba(6, 30, 48, 0.24)";
    ctx.fillRect(0, H * 0.52, W, H * 0.32);

    // 2. LỚP TRUNG CẢNH: 2 cụm rạn nhỏ hơn ở hai bên trái & phải
    const midReefs = [
      { cx: W * 0.16, cy: H * 0.72, r: mainR * 0.52, tint: -42 },
      { cx: W * 0.84, cy: H * 0.73, r: mainR * 0.48, tint: -46 }
    ];
    midReefs.forEach((mr) => {
      drawGeopolymerDome(mr.cx, mr.cy, mr.r, mr.tint);
      sideCoralSpecs.forEach((sp) => drawGrowingCoral(sp, mr.cx, mr.cy, mr.r, elapsed, t, 0.74));
    });

    // Nền cát cận cảnh cho cụm rạn chính
    const nearFloor = ctx.createLinearGradient(0, H * 0.80, 0, H);
    nearFloor.addColorStop(0, "rgba(15, 48, 68, 0.85)");
    nearFloor.addColorStop(1, "#040a10");
    ctx.fillStyle = nearFloor;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.85);
    ctx.quadraticCurveTo(W * 0.5, H * 0.79, W, H * 0.86);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Bọt khí
    bubbles.forEach((b) => {
      b.y -= b.vy;
      if (b.y < -6) { b.y = H * 0.9; b.x = Math.random() * W; }
      ctx.fillStyle = `rgba(202, 240, 248, ${b.alpha})`;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(t + b.y * 0.02) * 2, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. LỚP CẬN CẢNH: Khối rạn chính ở giữa + 9 cụm san hô bám sát viền rạn
    drawGeopolymerDome(mainCx, mainCy, mainR, 0);
    mainCoralSpecs.forEach((sp) => drawGrowingCoral(sp, mainCx, mainCy, mainR, elapsed, t, 1));

    // 4. Cá, rùa và sinh vật biển bơi tụ về khắp bãi rạn
    updateAndDrawVisitors(mainCx, mainCy, mainR, elapsed, t);

    updateStageLabel(elapsed);
  }

  requestAnimationFrame(renderSim);
});