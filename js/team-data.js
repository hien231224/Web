// =========================================================================
// FILE DỮ LIỆU ĐỘI NGŨ — CHỈ CẦN ĐIỀN THÔNG TIN HOẶC COPY THÊM KHỐI MỚI
// Quy ước ảnh: đặt vào thư mục images/ theo thứ tự Team_1.jpg, Team_2.jpg...
// =========================================================================

// 1. FOUNDER
const TEAM_FOUNDERS = [
  {
    photo: "images/Team_1.png",
    name_en: "[Nguyen Van Hien]",
    name_vi: "[Nguyễn Văn Hiển]",
    role_en: "Founder & Team lead",
    role_vi: "Founder & Team lead",
    bio_en: "Biotechnology Engineer from Ho Chi Minh City University of Industry and Trade (HUIT). His research focuses on microbially induced carbonate precipitation (MICP), upcycling waste byproducts into bio-materials, and coral propagation. Following his research internship at the Institute of Oceanography in Nha Trang, he founded BIOPETRA to lead the development and field deployment of AquaCore.",
    bio_vi: "Kỹ sư Công nghệ Sinh học tốt nghiệp Trường Đại học Công Thương TP. Hồ Chí Minh (HUIT). Hướng nghiên cứu tập trung vào khoáng hóa sinh học (MICP), tái chế phế phẩm thành vật liệu sinh học và nuôi cấy phục hồi san hô. Sau quá trình thực tập tại Viện Hải dương học Nha Trang, anh sáng lập BIOPETRA để phát triển và đưa dự án AquaCore vào thử nghiệm thực tế."
  }
];

// 2. THÀNH VIÊN (Muốn thêm thành viên chỉ cần copy 1 khối { ... } dán xuống dưới)
const TEAM_MEMBERS = [
  {
    photo: "images/Team_2.jpg",
    name_en: "[Nguyen Ho Thien Thao]",
    name_vi: "[Nguyễn Hồ Thiên Thảo]",
    role_en: "[Circular Systems Researcher]",
    role_vi: "[Phụ trách Hệ tuần hoàn]",
    dept_en: "[Microalgae & Water Treatment]",
    dept_vi: "[Vi tảo & Xử lý nước thải]"
  },
  {
    photo: "images/Team_3.jpg",
    name_en: "[Tran Thi Nha Phuong]",
    name_vi: "[Trần Thị Nhã Phương]",
    role_en: "[Bio-Materials Researcher]",
    role_vi: "[Nghiên cứu Vật liệu]",
    dept_en: "[Geopolymer & Upcycled Materials]",
    dept_vi: "[Vật liệu Geopolymer & Phế phẩm]"
  },
  {
    photo: "images/Team_4.jpg",
    name_en: "[Tran Nguyen Nam Phuong]",
    name_vi: "[Trần Nguyễn Nam Phương]",
    role_en: "[Microbiology Researcher]",
    role_vi: "[Kỹ thuật viên Vi sinh]",
    dept_en: "[Microbial Culture]",
    dept_vi: "[Nuôi cấy & Thuần hóa vi khuẩn]"
  },
  {
    photo: "images/Team_5.jpg",
    name_en: "[Nguyen Khanh Linh]",
    name_vi: "[Nguyễn Khánh Linh]",
    role_en: "[Business Development]",
    role_vi: "[Phát triển Kinh doanh]",
    dept_en: "[Partnerships & Commercialization]",
    dept_vi: "[Đối tác & Thương mại hóa]"
  },
  {
    photo: "images/Team_6.jpg",
    name_en: "[Hoang Khanh Linh]",
    name_vi: "[Hoàng Khánh Linh]",
    role_en: "[Finance Coordinator]",
    role_vi: "[Phụ trách Tài chính]",
    dept_en: "[Budgeting & Finance]",
    dept_vi: "[Dự trù kinh phí & Quỹ nhóm]"
  }
];

// ===== HÀM TỰ ĐỘNG HIỂN THỊ & CHẠY BĂNG CHUYỀN (KHÔNG CẦN SỬA BÊN DƯỚI) =====
const AVATAR_SVG = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z"/>
  </svg>
`;

function renderMemberCardHTML(m) {
  return `
    <div class="member-slide">
      <article class="team-card member-compact">
        <div class="portrait-box">
          <img src="${m.photo}" alt="${m.name_en}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div class="portrait-placeholder">${AVATAR_SVG}<span>${m.photo}</span></div>
        </div>
        <div class="card-body">
          <span class="role-pill" data-en="${m.role_en}" data-vi="${m.role_vi}">${m.role_en}</span>
          <h3 class="member-name" data-en="${m.name_en}" data-vi="${m.name_vi}">${m.name_en}</h3>
          <span class="member-dept" data-en="${m.dept_en}" data-vi="${m.dept_vi}">${m.dept_en}</span>
        </div>
      </article>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  const founderGrid = document.getElementById("founder-grid");
  const membersGrid = document.getElementById("members-grid");

  if (founderGrid) {
    founderGrid.innerHTML = TEAM_FOUNDERS.map((f) => `
      <article class="founder-card reveal-up">
        <div class="portrait-box">
          <img src="${f.photo}" alt="${f.name_en}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div class="portrait-placeholder">${AVATAR_SVG}<span>${f.photo}</span></div>
        </div>
        <div class="founder-info">
          <span class="role-pill" data-en="${f.role_en}" data-vi="${f.role_vi}">${f.role_en}</span>
          <h3 class="member-name" data-en="${f.name_en}" data-vi="${f.name_vi}">${f.name_en}</h3>
          <p class="member-bio" data-en="${f.bio_en}" data-vi="${f.bio_vi}">${f.bio_en}</p>
        </div>
      </article>
    `).join("");
  }

  if (membersGrid && TEAM_MEMBERS.length > 0) {
    // Nhân bản nếu số lượng thành viên ít hơn 4 để băng chuyền không bị hở khoảng trống
    const repeatTimes = Math.max(1, Math.ceil(4 / TEAM_MEMBERS.length));
    const expanded = [];
    for (let r = 0; r < repeatTimes; r++) {
      TEAM_MEMBERS.forEach((m) => expanded.push(m));
    }
    const groupHTML = expanded.map(renderMemberCardHTML).join("");

    membersGrid.classList.add("reveal-up");
    membersGrid.innerHTML = `
      <div class="members-carousel" id="members-carousel">
        <button class="carousel-btn prev" id="members-prev" type="button" aria-label="Previous member">
          <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>

        <div class="members-viewport" id="members-viewport">
          <div class="members-track" id="members-track">
            <div class="members-group" id="members-group-1">${groupHTML}</div>
            <div class="members-group" aria-hidden="true">${groupHTML}</div>
          </div>
        </div>

        <button class="carousel-btn next" id="members-next" type="button" aria-label="Next member">
          <svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      </div>
    `;

    // Điều khiển chuyển động băng chuyền mượt + tua nhanh bằng 2 nút
    const carousel = document.getElementById("members-carousel");
    const track = document.getElementById("members-track");
    const group1 = document.getElementById("members-group-1");
    const prevBtn = document.getElementById("members-prev");
    const nextBtn = document.getElementById("members-next");

    let offset = 0;
    let jumpQueue = 0;
    let isPaused = false;
    let groupWidth = 0;
    let stepWidth = 280;
    let lastTime = performance.now();
    const autoSpeed = 38; // Tốc độ chạy tự động (px/giây)

    function measure() {
      groupWidth = group1.getBoundingClientRect().width;
      const firstSlide = group1.querySelector(".member-slide");
      if (firstSlide) {
        stepWidth = firstSlide.getBoundingClientRect().width + 20;
      }
    }

    measure();
    window.addEventListener("resize", measure);

    carousel.addEventListener("mouseenter", () => { isPaused = true; });
    carousel.addEventListener("mouseleave", () => { isPaused = false; });

    prevBtn.addEventListener("click", () => { jumpQueue -= stepWidth; });
    nextBtn.addEventListener("click", () => { jumpQueue += stepWidth; });

    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!groupWidth) {
        measure();
        if (!groupWidth) return;
      }

      if (!isPaused) {
        offset += autoSpeed * dt;
      }

      if (Math.abs(jumpQueue) > 0.5) {
        const delta = jumpQueue * Math.min(1, dt * 11);
        offset += delta;
        jumpQueue -= delta;
      } else {
        jumpQueue = 0;
      }

      // Lặp vô tận mượt cả chiều tiến lẫn chiều lùi
      offset = ((offset % groupWidth) + groupWidth) % groupWidth;
      track.style.transform = `translate3d(${-offset}px, 0, 0)`;
    }

    requestAnimationFrame(tick);
  }

  if (typeof applyLanguage === "function") {
    applyLanguage(localStorage.getItem("biopetra_lang") || "en");
  }
});