// 1. Màn hình mở đầu nền trắng tách trên - dưới
window.addEventListener("load", () => {
  const preloader = document.getElementById("preloader");
  if (!preloader) return;

  setTimeout(() => {
    preloader.classList.add("split");
    setTimeout(() => {
      preloader.classList.add("hidden");
    }, 1000);
  }, 1300);
});

// 2. Hàm tạo băng chuyền vô tận (tự nhân bản lặp lại nếu số mục ít hơn số lượng hiển thị)
function buildMarquee(containerId, config, renderSlideHTML) {
  const container = document.getElementById(containerId);
  if (!container || !config || !config.items || config.items.length === 0) return;

  const visible = config.visibleCount || 3;
  const repeatTimes = Math.max(1, Math.ceil(visible / config.items.length));

  const groupItems = [];
  for (let r = 0; r < repeatTimes; r++) {
    config.items.forEach((item) => groupItems.push(item));
  }

  const groupHTML = groupItems
    .map((item) => `<div class="marquee-slide">${renderSlideHTML(item)}</div>`)
    .join("");

  const duration = groupItems.length * (config.secondsPerItem || 6);
  container.style.setProperty("--visible", visible);
  container.style.setProperty("--speed", `${duration}s`);

  // Tạo 2 nhóm giống hệt nhau nối đuôi để vòng chạy không bao giờ bị khựng
  container.innerHTML = `
    <div class="marquee-track">
      <div class="marquee-group">${groupHTML}</div>
      <div class="marquee-group" aria-hidden="true">${groupHTML}</div>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  // Khởi tạo 3 băng chuyền trên Trang chủ từ home-data.js
  if (typeof HOME_ACHIEVEMENTS_CONFIG !== "undefined") {
    buildMarquee("achievements-marquee", HOME_ACHIEVEMENTS_CONFIG, (item) => `
      <article class="award-card">
        <span class="award-year">${item.year}</span>
        <h3 class="card-title" data-en="${item.title_en}" data-vi="${item.title_vi}">${item.title_en}</h3>
        <p class="body-text" data-en="${item.desc_en}" data-vi="${item.desc_vi}">${item.desc_en}</p>
      </article>
    `);
  }

if (typeof HOME_PARTNERS_CONFIG !== "undefined") {
    buildMarquee("partners-marquee", HOME_PARTNERS_CONFIG, (item) => `
      <div class="partner-logo-card" title="${item.name_en}">
        <img src="${item.logo}" alt="${item.name_en}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        <div class="partner-fallback">
          <strong data-en="${item.name_en}" data-vi="${item.name_vi}">${item.name_en}</strong>
          <small>${item.logo}</small>
        </div>
      </div>
    `);
  }

  if (typeof HOME_ACTIVITIES_CONFIG !== "undefined") {
    buildMarquee("activities-marquee", HOME_ACTIVITIES_CONFIG, (item) => `
      <div class="activity-card">
        <div class="media-frame">
          <img src="${item.image}" alt="${item.caption_en}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div class="img-placeholder">
            <span>${item.image}</span>
            <small data-en="${item.caption_en}" data-vi="${item.caption_vi}">${item.caption_en}</small>
          </div>
        </div>
        <div class="activity-caption" data-en="${item.caption_en}" data-vi="${item.caption_vi}">${item.caption_en}</div>
      </div>
    `);
  }

  // Áp dụng lại ngôn ngữ hiện tại cho các mục vừa render
  if (typeof applyLanguage === "function") {
    applyLanguage(localStorage.getItem("biopetra_lang") || "en");
  }

  // 3. Hiệu ứng bay vào khi lướt chuột xuống (Scroll Fly-in)
  const reveals = document.querySelectorAll(".reveal, .reveal-up, .reveal-left, .reveal-right");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );
  reveals.forEach((el) => observer.observe(el));

  // 4. Mở menu trên điện thoại
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }
});
// 5. Tự động tạo nút tròn mờ lên đầu trang (Back to Top)
document.addEventListener("DOMContentLoaded", () => {
  const topBtn = document.createElement("button");
  topBtn.id = "back-to-top";
  topBtn.className = "back-to-top";
  topBtn.type = "button";
  topBtn.setAttribute("aria-label", "Back to top");
  topBtn.innerHTML = `
    <svg viewBox="0 0 24 24">
      <polyline points="18 15 12 9 6 15"></polyline>
    </svg>
  `;
  document.body.appendChild(topBtn);

  window.addEventListener("scroll", () => {
    if (window.scrollY > 320) {
      topBtn.classList.add("show");
    } else {
      topBtn.classList.remove("show");
    }
  });

  topBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});
// 6. TÌM KIẾM TOÀN TRANG (ICON KÍNH LÚP TRÊN NAVBAR)
// Muốn thêm từ khóa/dự án mới vào tìm kiếm sau này, chỉ cần thêm 1 khối vào mảng SITE_SEARCH_INDEX
const SITE_SEARCH_INDEX = [
  {
    url: "index.html",
    cat_en: "Page", cat_vi: "Trang",
    title_en: "Home — BIOPETRA", title_vi: "Trang chủ — BIOPETRA",
    desc_en: "Shape Today, Save Tomorrow — Biotechnology R&D & Ventures.",
    desc_vi: "Shape Today, Save Tomorrow — Nghiên cứu ứng dụng & Khởi nghiệp Công nghệ Sinh học.",
    keywords: "home trang chu biopetra slogan shape today save tomorrow"
  },
  {
    url: "index.html#story",
    cat_en: "Home", cat_vi: "Trang chủ",
    title_en: "Our Story (BIOPETRA)", title_vi: "Câu chuyện của BIOPETRA",
    desc_en: "Founded 01/01/2026 and pivoted to venture building on 30/05/2026.",
    desc_vi: "Thành lập 01/01/2026 và chuyển hướng thương mại hóa khởi nghiệp ngày 30/05/2026.",
    keywords: "story cau chuyen lich su thanh lap khoi nghiep 2026"
  },
  {
    url: "index.html#achievements-marquee",
    cat_en: "Home", cat_vi: "Trang chủ",
    title_en: "Achievements & Awards", title_vi: "Thành tựu & Giải thưởng",
    desc_en: "HUIT Startup Second Prize, Student Scientific Research, Design & Manufacturing.",
    desc_vi: "Giải Nhì HUIT Startup, Giải Ba NCKH sinh viên, Giải Đồng Thiết kế chế tạo ứng dụng.",
    keywords: "thanh tuu giai thuong award huit startup nckh thiet ke che tao"
  },
  {
    url: "index.html#partners-marquee",
    cat_en: "Home", cat_vi: "Trang chủ",
    title_en: "Partners & Collaborators", title_vi: "Đơn vị đồng hành & Hợp tác",
    desc_en: "Institute of Oceanography (Nha Trang), RE:ACT Program.",
    desc_vi: "Viện Hải dương học Nha Trang, Chương trình RE:ACT.",
    keywords: "doi tac dong hanh hop tac partners vien hai duong hoc nha trang react undp"
  },
  {
    url: "index.html#activities-marquee",
    cat_en: "Home", cat_vi: "Trang chủ",
    title_en: "BIOPETRA Activities", title_vi: "Hoạt động của BIOPETRA",
    desc_en: "Laboratory work, experimental coral tanks, competitions and exhibitions.",
    desc_vi: "Hình ảnh phòng thí nghiệm, bể san hô thực nghiệm, cuộc thi và triển lãm.",
    keywords: "hoat dong hinh anh gallery lab thi dau trien lam"
  },
  {
    url: "index.html#contact",
    cat_en: "Contact", cat_vi: "Liên hệ",
    title_en: "Contact BIOPETRA", title_vi: "Liên hệ BIOPETRA",
    desc_en: "Email biopetra26@gmail.com, Phone, WhatsApp, Zalo, Facebook, TikTok, YouTube.",
    desc_vi: "Email biopetra26@gmail.com, điện thoại, WhatsApp, Zalo, Facebook, TikTok, YouTube.",
    keywords: "lien he contact gmail email sdt phone zalo whatsapp facebook tiktok youtube form"
  },
  {
    url: "aquacore.html",
    cat_en: "Project", cat_vi: "Dự án",
    title_en: "AquaCore — Bio-Substrates for Coral Reefs", title_vi: "AquaCore — Giá thể sinh học kiến tạo rạn san hô",
    desc_en: "Flagship marine biotechnology venture for coral reef restoration.",
    desc_vi: "Dự án trọng điểm ứng dụng công nghệ sinh học phục hồi và kiến tạo rạn san hô.",
    keywords: "aquacore du an project san ho coral gia the substrate bien marine"
  },
  {
    url: "aquacore.html#what-is-aquacore",
    cat_en: "AquaCore", cat_vi: "AquaCore",
    title_en: "What is AquaCore? (Video)", title_vi: "AquaCore là gì? (Video)",
    desc_en: "Overview video introducing the AquaCore project.",
    desc_vi: "Video giới thiệu tổng quan dự án AquaCore.",
    keywords: "video what is aquacore la gi gioi thieu"
  },
  {
    url: "aquacore.html#problem",
    cat_en: "AquaCore", cat_vi: "AquaCore",
    title_en: "The Problem — Reef Loss & Waste", title_vi: "Vấn đề — Suy thoái san hô & Phế phẩm",
    desc_en: "Coral degradation, concrete substrate pH limits, oyster shells & fly ash.",
    desc_vi: "Suy giảm rạn san hô, hạn chế của bê tông truyền thống, phế phẩm vỏ hàu và tro bay.",
    keywords: "van de problem suy thoai be tong ph vo hau tro bay oyster fly ash"
  },
  {
    url: "aquacore.html#technology",
    cat_en: "AquaCore", cat_vi: "AquaCore",
    title_en: "Technology — MICP & Simulation", title_vi: "Công nghệ — Vi khuẩn thích nghi & Khoáng hóa",
    desc_en: "Saltwater-adapted Sporosarcina pasteurii DSM 33, magnesian calcite, 96.67% survival.",
    desc_vi: "Vi khuẩn Sporosarcina pasteurii DSM 33 thích nghi nước mặn, magnesian calcite, 96,67% tỷ lệ sống.",
    keywords: "cong nghe technology micp vi khuan sporosarcina pasteurii dsm 33 khoang hoa magnesian calcite mo phong"
  },
  {
    url: "aquacore.html#solutions",
    cat_en: "AquaCore", cat_vi: "AquaCore",
    title_en: "Products & Services — Geopolymer Modules", title_vi: "Sản phẩm & Dịch vụ — Giá thể Geopolymer",
    desc_en: "Hexagonal geopolymer reef domes and artificial reef creation services.",
    desc_vi: "Mô-đun giá thể geopolymer lục giác và dịch vụ kiến tạo rạn san hô nhân tạo B2B/B2G.",
    keywords: "san pham dich vu product service geopolymer luc giac module ran nhan tao b2b"
  },
  {
    url: "aquacore.html#roadmap",
    cat_en: "AquaCore", cat_vi: "AquaCore",
    title_en: "AquaCore Roadmap", title_vi: "Lộ trình phát triển AquaCore",
    desc_en: "Lab validation, geopolymer integration, sea trials & commercial scaling.",
    desc_vi: "Màng khoáng sinh học, ứng dụng geopolymer, thử nghiệm thực địa & thương mại hóa.",
    keywords: "roadmap lo trinh ke hoach thuc dia thu nghiem ban le 2026 2027"
  },
  {
    url: "team.html",
    cat_en: "Page", cat_vi: "Trang",
    title_en: "Our Team — BIOPETRA", title_vi: "Đội ngũ BIOPETRA",
    desc_en: "Meet the founder and members behind BIOPETRA.",
    desc_vi: "Giới thiệu Founder và các thành viên của BIOPETRA.",
    keywords: "team doi ngu thanh vien nhan su people"
  },
  {
    url: "team.html#founder-grid",
    cat_en: "Team", cat_vi: "Đội ngũ",
    title_en: "Founder", title_vi: "Founder",
    desc_en: "BIOPETRA founder profile.",
    desc_vi: "Thông tin người sáng lập BIOPETRA.",
    keywords: "founder sang lap truong nhom leader nguyen van hien"
  },
  {
    url: "team.html#members-grid",
    cat_en: "Team", cat_vi: "Đội ngũ",
    title_en: "Team Members", title_vi: "Thành viên nhóm",
    desc_en: "Browse BIOPETRA research and operations members.",
    desc_vi: "Danh sách các thành viên nghiên cứu và vận hành của BIOPETRA.",
    keywords: "members thanh vien nghien cuu van hanh"
  }
];

function normalizeSearchText(str) {
  return (str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

document.addEventListener("DOMContentLoaded", () => {
  const navLinks = document.getElementById("nav-links");
  const langBtn = document.getElementById("lang-toggle");
  if (!navLinks || !langBtn) return;

  // 1. Tạo nút kính lúp trên thanh điều hướng (nằm ngay cạnh nút VN | EN)
  const searchBtn = document.createElement("button");
  searchBtn.id = "search-open-btn";
  searchBtn.className = "search-trigger-btn";
  searchBtn.type = "button";
  searchBtn.setAttribute("aria-label", "Search");
  searchBtn.title = "Search / Tìm kiếm";
  searchBtn.innerHTML = `
    <svg viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="7"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
  `;
  navLinks.insertBefore(searchBtn, langBtn);

  // 2. Tạo cửa sổ tìm kiếm (Modal)
  const modal = document.createElement("div");
  modal.id = "search-modal";
  modal.className = "search-modal";
  modal.innerHTML = `
    <div class="search-dialog" role="dialog" aria-modal="true">
      <div class="search-input-row">
        <svg viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input type="text" id="site-search-input" class="search-input" autocomplete="off" />
        <button type="button" id="search-close-btn" class="search-close-btn">ESC</button>
      </div>
      <div id="site-search-results" class="search-results"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const input = document.getElementById("site-search-input");
  const resultsBox = document.getElementById("site-search-results");
  const closeBtn = document.getElementById("search-close-btn");

  // Tự động gộp thêm dữ liệu thành viên (nếu đang ở trang Team)
  function getFullSearchItems() {
    const items = [...SITE_SEARCH_INDEX];
    if (typeof TEAM_FOUNDERS !== "undefined") {
      TEAM_FOUNDERS.forEach((f) => {
        if (!f.name_en.startsWith("[")) {
          items.push({
            url: "team.html#founder-grid",
            cat_en: "Founder", cat_vi: "Founder",
            title_en: f.name_en, title_vi: f.name_vi,
            desc_en: f.role_en, desc_vi: f.role_vi,
            keywords: `${f.name_en} ${f.name_vi} ${f.role_en} ${f.role_vi}`
          });
        }
      });
    }
    if (typeof TEAM_MEMBERS !== "undefined") {
      TEAM_MEMBERS.forEach((m) => {
        if (!m.name_en.startsWith("[")) {
          items.push({
            url: "team.html#members-grid",
            cat_en: "Member", cat_vi: "Thành viên",
            title_en: m.name_en, title_vi: m.name_vi,
            desc_en: `${m.role_en} — ${m.dept_en}`, desc_vi: `${m.role_vi} — ${m.dept_vi}`,
            keywords: `${m.name_en} ${m.name_vi} ${m.role_en} ${m.role_vi} ${m.dept_en} ${m.dept_vi}`
          });
        }
      });
    }
    return items;
  }

  function renderResults(query) {
    const lang = localStorage.getItem("biopetra_lang") || "en";
    const normQuery = normalizeSearchText(query.trim());
    const allItems = getFullSearchItems();

    const matched = !normQuery
      ? allItems.slice(0, 6)
      : allItems.filter((item) => {
          const pool = normalizeSearchText(
            `${item.title_en} ${item.title_vi} ${item.desc_en} ${item.desc_vi} ${item.keywords}`
          );
          return normQuery.split(/\s+/).every((word) => pool.includes(word));
        });

    if (matched.length === 0) {
      resultsBox.innerHTML = `<div class="search-empty">${
        lang === "vi" ? "Không tìm thấy kết quả phù hợp." : "No matching results found."
      }</div>`;
      return;
    }

    resultsBox.innerHTML = matched
      .map((item) => {
        const title = lang === "vi" ? item.title_vi : item.title_en;
        const desc = lang === "vi" ? item.desc_vi : item.desc_en;
        const cat = lang === "vi" ? item.cat_vi : item.cat_en;
        return `
          <a href="${item.url}" class="search-item">
            <div class="search-item-head">
              <span class="search-item-title">${title}</span>
              <span class="search-item-badge">${cat}</span>
            </div>
            <span class="search-item-desc">${desc}</span>
          </a>
        `;
      })
      .join("");
  }

  function openSearch() {
    const lang = localStorage.getItem("biopetra_lang") || "en";
    input.placeholder =
      lang === "vi"
        ? "Tìm kiếm dự án, công nghệ, lộ trình, liên hệ..."
        : "Search projects, technology, roadmap, contact...";
    modal.classList.add("open");
    input.value = "";
    renderResults("");
    setTimeout(() => input.focus(), 60);
  }

  function closeSearch() {
    modal.classList.remove("open");
  }

  searchBtn.addEventListener("click", openSearch);
  closeBtn.addEventListener("click", closeSearch);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeSearch();
  });

  resultsBox.addEventListener("click", (e) => {
    const link = e.target.closest(".search-item");
    if (link) closeSearch();
  });

  input.addEventListener("input", () => renderResults(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = resultsBox.querySelector(".search-item");
      if (first) {
        closeSearch();
        window.location.href = first.getAttribute("href");
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeSearch();
    }
  });
});