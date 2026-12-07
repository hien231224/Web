document.addEventListener("DOMContentLoaded", () => {
  const stage = document.getElementById("reef-3d-stage");
  const fallback = document.getElementById("reef-3d-fallback");
  if (!stage) return;

  if (typeof THREE === "undefined") {
    if (fallback) fallback.textContent = "3D viewer requires WebGL / internet connection.";
    return;
  }

  // Khởi tạo Scene, Camera, Renderer
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    36,
    stage.clientWidth / Math.max(1, stage.clientHeight),
    0.05,
    50
  );

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    if (fallback) fallback.textContent = "WebGL is unavailable on this device.";
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  stage.insertBefore(renderer.domElement, stage.firstChild);
  if (fallback) fallback.style.display = "none";

  // Hệ thống ánh sáng studio 3 chiều (chiếu rõ cả mặt trên, mặt bên lẫn đáy rỗng bên trong)
  scene.add(new THREE.HemisphereLight(0xe4f5fc, 0x203546, 0.92));

  const keyLight = new THREE.DirectionalLight(0xffffff, 0.92);
  keyLight.position.set(4, 6, 5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x48cae4, 0.55);
  rimLight.position.set(-5, 3, -4);
  scene.add(rimLight);

  const bottomFill = new THREE.DirectionalLight(0xffeedd, 0.42);
  bottomFill.position.set(-2, -5, 3);
  scene.add(bottomFill);

  // Xây dựng hình học 1 khối chóp cụt lục giác rỗng (giống hệt bản CAD)
  function createHollowHexFrustumGeometry(rOut, rIn, rHole, depth) {
    const hz = depth * 0.5;
    const oF = [], hF = [], oB = [], hB = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const c = Math.cos(a), s = Math.sin(a);
      oF.push([rOut * c, rOut * s, hz]);
      hF.push([rHole * c, rHole * s, hz]);
      oB.push([rIn * c, rIn * s, -hz]);
      hB.push([rHole * c, rHole * s, -hz]);
    }

    const pos = [];
    const addQuad = (a, b, c, d) => {
      pos.push(
        a[0], a[1], a[2],
        b[0], b[1], b[2],
        c[0], c[1], c[2],
        a[0], a[1], a[2],
        c[0], c[1], c[2],
        d[0], d[1], d[2]
      );
    };

    for (let i = 0; i < 6; i++) {
      const n = (i + 1) % 6;
      addQuad(hF[i], oF[i], oF[n], hF[n]); // Mặt ngoài lớn (+Z)
      addQuad(hB[i], hB[n], oB[n], oB[i]); // Mặt trong nhỏ (-Z)
      addQuad(oF[i], oB[i], oB[n], oF[n]); // 6 mặt vát ngoài
      addQuad(hF[i], hF[n], hB[n], hB[i]); // 6 mặt trong lỗ lục giác
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geom.computeVertexNormals();
    return geom;
  }

  const blockGeom = createHollowHexFrustumGeometry(0.216, 0.154, 0.104, 0.215);
  const blockEdgesGeom = new THREE.EdgesGeometry(blockGeom, 18);
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x101c26,
    transparent: true,
    opacity: 0.34
  });

  const blockShades = [0x999fa2, 0x8f969a, 0x9fa29c, 0x8a9298];
  const blockMats = blockShades.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.78,
        metalness: 0.08,
        flatShading: true
      })
  );

  // 1. Nhóm Cả khối rạn (32 khối lục giác xếp thành bán cầu cụt đỉnh mở)
  const domeGroup = new THREE.Group();
  const domeBlockRecords = [];

  const tiers = [
    { parity: 0, r: 0.95, y: 0.19,  phi: 6  * Math.PI / 180 },
    { parity: 1, r: 0.95, y: 0.375, phi: 16 * Math.PI / 180 },
    { parity: 0, r: 0.88, y: 0.56,  phi: 28 * Math.PI / 180 },
    { parity: 1, r: 0.79, y: 0.73,  phi: 40 * Math.PI / 180 }
  ];

  const cols = 16;
  const colStep = (Math.PI * 2) / cols;
  const worldUp = new THREE.Vector3(0, 1, 0);

  tiers.forEach((tier, tIdx) => {
    for (let c = 0; c < cols; c++) {
      if (c % 2 !== tier.parity) continue;
      const theta = (c + 0.5) * colStep;

      const wrapperObj = new THREE.Group();
      const mesh = new THREE.Mesh(blockGeom, blockMats[(c + tIdx) % blockMats.length]);
      const edges = new THREE.LineSegments(blockEdgesGeom, edgeMat);
      wrapperObj.add(mesh);
      wrapperObj.add(edges);

      // Đặt tâm khối rạn cân đối quanh gốc tọa độ Y (dịch xuống -0.44)
      const basePos = new THREE.Vector3(
        tier.r * Math.cos(theta),
        tier.y - 0.44,
        tier.r * Math.sin(theta)
      );

      const fwd = new THREE.Vector3(
        Math.cos(tier.phi) * Math.cos(theta),
        Math.sin(tier.phi),
        Math.cos(tier.phi) * Math.sin(theta)
      ).normalize();

      const right = new THREE.Vector3().crossVectors(worldUp, fwd).normalize();
      const up = new THREE.Vector3().crossVectors(fwd, right).normalize();

      const rotMat = new THREE.Matrix4().makeBasis(right, up, fwd);
      wrapperObj.quaternion.setFromRotationMatrix(rotMat);
      wrapperObj.position.copy(basePos);

      // Hướng tách khối khi bật chế độ Explode View
      const explodeDir = new THREE.Vector3(
        Math.cos(theta) * 0.42,
        (tIdx - 1.2) * 0.16,
        Math.sin(theta) * 0.42
      );

      domeGroup.add(wrapperObj);
      domeBlockRecords.push({ obj: wrapperObj, basePos, explodeDir });
    }
  });

  // Đế vòng mờ phía dưới giúp người xem dễ định hướng mặt đáy khi xoay
  const baseRingGeom = new THREE.RingGeometry(0.86, 1.12, 48);
  const baseRingMat = new THREE.MeshBasicMaterial({
    color: 0x00b4d8,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide
  });
  const baseRing = new THREE.Mesh(baseRingGeom, baseRingMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -0.45;
  domeGroup.add(baseRing);

  scene.add(domeGroup);

  // 2. Nhóm Xem cận cảnh 1 khối lục giác đơn lẻ
  const singleGroup = new THREE.Group();
  const singleMesh = new THREE.Mesh(blockGeom, blockMats[0]);
  const singleEdges = new THREE.LineSegments(blockEdgesGeom, edgeMat);
  singleGroup.add(singleMesh);
  singleGroup.add(singleEdges);
  singleGroup.scale.set(2.55, 2.55, 2.55);
  singleGroup.visible = false;
  scene.add(singleGroup);

  // Trạng thái xoay góc nhìn & điều khiển tương tác mượt
  let viewMode = "dome"; // "dome" | "single"
  let autoRotate = true;
  let exploded = false;
  let explodeProgress = 0;

  let yaw = 0.45, targetYaw = 0.45;
  let pitch = 0.36, targetPitch = 0.36;
  let dist = 3.55, targetDist = 3.55;

  const MIN_DIST = 1.65;
  const MAX_DIST = 6.0;
  const MAX_PITCH = Math.PI / 2 - 0.04;

  function resetCameraForMode() {
    if (viewMode === "single") {
      targetYaw = 0.55;
      targetPitch = 0.28;
      targetDist = 2.65;
    } else {
      targetYaw = 0.45;
      targetPitch = 0.36;
      targetDist = 3.55;
    }
  }

  // Kéo chuột / vuốt 1 ngón để xoay 360°, chụm 2 ngón để thu phóng
  let isDragging = false;
  let prevX = 0, prevY = 0;
  let pinchStartDist = 0;
  let pinchStartCamDist = 3.55;

  function onPointerDown(x, y) {
    isDragging = true;
    prevX = x;
    prevY = y;
    stage.classList.add("is-dragging");
  }

  function onPointerMove(x, y) {
    if (!isDragging) return;
    const dx = x - prevX;
    const dy = y - prevY;
    prevX = x;
    prevY = y;

    targetYaw -= dx * 0.0085;
    targetPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, targetPitch + dy * 0.0085));
  }

  function onPointerUp() {
    isDragging = false;
    stage.classList.remove("is-dragging");
  }

  stage.addEventListener("mousedown", (e) => {
    if (e.target.closest(".reef-3d-toolbar")) return;
    onPointerDown(e.clientX, e.clientY);
  });
  window.addEventListener("mousemove", (e) => onPointerMove(e.clientX, e.clientY));
  window.addEventListener("mouseup", onPointerUp);

  stage.addEventListener("touchstart", (e) => {
    if (e.target.closest(".reef-3d-toolbar")) return;
    if (e.touches.length === 1) {
      onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
    } else if (e.touches.length === 2) {
      isDragging = false;
      pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pinchStartCamDist = targetDist;
    }
  }, { passive: true });

  stage.addEventListener("touchmove", (e) => {
    if (e.touches.length === 1 && isDragging) {
      onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    } else if (e.touches.length === 2 && pinchStartDist > 0) {
      const curDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = pinchStartDist / Math.max(10, curDist);
      targetDist = Math.max(MIN_DIST, Math.min(MAX_DIST, pinchStartCamDist * ratio));
    }
  }, { passive: true });

  stage.addEventListener("touchend", () => {
    onPointerUp();
    pinchStartDist = 0;
  });

  // Giữ phím Ctrl + cuộn chuột để thu phóng mà không chặn thao tác lướt trang web
  stage.addEventListener("wheel", (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    targetDist = Math.max(MIN_DIST, Math.min(MAX_DIST, targetDist + e.deltaY * 0.003));
  }, { passive: false });

  // Các nút điều khiển trên thanh công cụ 3D
  const btnDome = document.getElementById("r3d-mode-dome");
  const btnSingle = document.getElementById("r3d-mode-single");
  const btnExplode = document.getElementById("r3d-explode");
  const btnZoomIn = document.getElementById("r3d-zoom-in");
  const btnZoomOut = document.getElementById("r3d-zoom-out");
  const btnAuto = document.getElementById("r3d-autorotate");
  const btnReset = document.getElementById("r3d-reset");

  function setViewMode(mode) {
    viewMode = mode;
    domeGroup.visible = mode === "dome";
    singleGroup.visible = mode === "single";
    if (btnDome) btnDome.classList.toggle("active", mode === "dome");
    if (btnSingle) btnSingle.classList.toggle("active", mode === "single");
    if (btnExplode) {
      btnExplode.disabled = mode === "single";
      if (mode === "single") {
        exploded = false;
        btnExplode.classList.remove("active");
      }
    }
    resetCameraForMode();
  }

  if (btnDome) btnDome.addEventListener("click", () => setViewMode("dome"));
  if (btnSingle) btnSingle.addEventListener("click", () => setViewMode("single"));

  if (btnExplode) {
    btnExplode.addEventListener("click", () => {
      if (viewMode !== "dome") return;
      exploded = !exploded;
      btnExplode.classList.toggle("active", exploded);
    });
  }

  if (btnZoomIn) {
    btnZoomIn.addEventListener("click", () => {
      targetDist = Math.max(MIN_DIST, targetDist - 0.55);
    });
  }

  if (btnZoomOut) {
    btnZoomOut.addEventListener("click", () => {
      targetDist = Math.min(MAX_DIST, targetDist + 0.55);
    });
  }

  if (btnAuto) {
    btnAuto.addEventListener("click", () => {
      autoRotate = !autoRotate;
      btnAuto.classList.toggle("active", autoRotate);
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", () => {
      exploded = false;
      if (btnExplode) btnExplode.classList.remove("active");
      resetCameraForMode();
    });
  }

  // Tự động co giãn kích thước khi đổi cỡ cửa sổ
  function onResize() {
    const w = stage.clientWidth;
    const h = Math.max(1, stage.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", onResize);

  // Chỉ render khi khung 3D đang nằm trong màn hình để tối ưu hiệu năng
  let isVisible = true;
  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0].isIntersecting;
    },
    { threshold: 0.05 }
  );
  observer.observe(stage);

  let lastFrame = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (!isVisible) return;

    if (autoRotate && !isDragging) {
      targetYaw += dt * 0.38;
    }

    yaw += (targetYaw - yaw) * 0.10;
    pitch += (targetPitch - pitch) * 0.10;
    dist += (targetDist - dist) * 0.10;

    // Cập nhật vị trí tách khối mượt
    const targetExplode = exploded ? 1 : 0;
    if (Math.abs(targetExplode - explodeProgress) > 0.001) {
      explodeProgress += (targetExplode - explodeProgress) * 0.10;
      domeBlockRecords.forEach((rec) => {
        rec.obj.position.set(
          rec.basePos.x + rec.explodeDir.x * explodeProgress,
          rec.basePos.y + rec.explodeDir.y * explodeProgress,
          rec.basePos.z + rec.explodeDir.z * explodeProgress
        );
      });
    }

    // Đặt camera theo tọa độ cầu quanh tâm (0, 0, 0)
    camera.position.set(
      dist * Math.cos(pitch) * Math.sin(yaw),
      dist * Math.sin(pitch),
      dist * Math.cos(pitch) * Math.cos(yaw)
    );
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
});