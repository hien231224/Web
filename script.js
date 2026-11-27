// ===== 1. HIỆU ỨNG MỞ ĐẦU TÁCH ĐÔI =====
window.addEventListener("load", () => {
  const preloader = document.getElementById("preloader");

  // Giữ chữ hiện 1.2 giây rồi tách đôi nền trắng
  setTimeout(() => {
    preloader.classList.add("split");

    // Ẩn hẳn lớp phủ sau khi tách xong (0.95 giây)
    setTimeout(() => {
      preloader.classList.add("hidden");
    }, 950);
  }, 1200);
});

// ===== 2. TẠO 12 KHỐI SAN HÔ TƯƠNG TÁC CHUỘT =====
const coralGrid = document.getElementById("coral-grid");
const coralColors = ["#2d6a4f", "#40916c", "#d97757", "#3a7d7c", "#52796f", "#c97b63"];

for (let i = 0; i < 12; i++) {
  const cell = document.createElement("div");
  cell.className = "coral-cell";

  const color = coralColors[i % coralColors.length];
  const delay = (i % 4) * 0.4; // Tạo độ lệch nhịp đung đưa tự nhiên

  cell.innerHTML = `
    <svg class="coral-svg" viewBox="0 0 100 100" aria-hidden="true">
      <!-- Phần thân & nhánh san hô sẽ rụt lại -->
      <g class="coral-polyp" style="animation-delay: -${delay}s">
        <path d="M50 82 C50 62, 32 54, 26 32" stroke="${color}" stroke-width="7" stroke-linecap="round" fill="none"/>
        <path d="M50 82 C48 56, 46 40, 44 20" stroke="${color}" stroke-width="7.5" stroke-linecap="round" fill="none"/>
        <path d="M50 82 C54 58, 60 40, 65 24" stroke="${color}" stroke-width="7" stroke-linecap="round" fill="none"/>
        <path d="M50 82 C56 64, 72 56, 78 38" stroke="${color}" stroke-width="6.5" stroke-linecap="round" fill="none"/>
        <!-- Đầu xúc tu -->
        <circle cx="26" cy="30" r="4.5" fill="${color}" />
        <circle cx="44" cy="18" r="5" fill="${color}" />
        <circle cx="65" cy="22" r="4.5" fill="${color}" />
        <circle cx="78" cy="36" r="4" fill="${color}" />
      </g>
      <!-- Đế giá thể cố định bên dưới -->
      <ellipse cx="50" cy="84" rx="28" ry="8" fill="#cbd5ce" />
    </svg>
  `;

  let regrowTimer = null;

  // Chuột đi vào -> rụt ngay lập tức
  cell.addEventListener("mouseenter", () => {
    if (regrowTimer) {
      clearTimeout(regrowTimer);
      regrowTimer = null;
    }
    cell.classList.add("retracted");
  });

  // Chuột rời đi -> đúng 2000ms (2 giây) sau mọc lên lại
  cell.addEventListener("mouseleave", () => {
    regrowTimer = setTimeout(() => {
      cell.classList.remove("retracted");
      regrowTimer = null;
    }, 2000);
  });

  // Hỗ trợ chạm trên điện thoại
  cell.addEventListener("click", () => {
    if (regrowTimer) clearTimeout(regrowTimer);
    cell.classList.add("retracted");
    regrowTimer = setTimeout(() => {
      cell.classList.remove("retracted");
      regrowTimer = null;
    }, 2000);
  });

  coralGrid.appendChild(cell);
}

// ===== 3. CHUYỂN ĐỔI NGÔN NGỮ VN / EN =====
const translations = {
  vi: {
    nav_venture: "Dự án AquaCore",
    nav_research: "Nghiên cứu",
    nav_contact: "Hợp tác",
    hero_eyebrow: "APPLIED R&D LAB • CÔNG NGHỆ SINH HỌC & VẬT LIỆU XANH",
    hero_title: "Đưa công nghệ khoáng hóa sinh học từ phòng thí nghiệm ra môi trường thực tế.",
    hero_desc: "BIOPETRA nghiên cứu và thương mại hóa các dòng vật liệu sinh học thân thiện với môi trường, ứng dụng từ phục hồi rạn san hô đến vật liệu xây dựng phát thải thấp.",
    btn_aquacore: "Khám phá AquaCore",
    btn_research: "Xem hướng nghiên cứu",
    coral_hint: "Di chuột qua các khối san hô bên dưới để xem phản ứng",
    m1: "Hướng ứng dụng cốt lõi",
    m2: "Tỉ lệ sống san hô thử nghiệm",
    m3: "RE:ACT 2026 (UNDP & NIC)",
    m4: "Thành viên & Cố vấn khoa học",
    aq_eyebrow: "DỰ ÁN TIÊU BIỂU • KHỞI NGHIỆP",
    aq_title: "AquaCore — Giá thể sinh học phục hồi rạn san hô",
    aq_desc: "Kết hợp vật liệu tuần hoàn (vỏ hàu, geopolymer tro bay) với lớp phủ khoáng sinh học MICP giúp ổn định pH bề mặt, tăng độ tương thích và rút ngắn thời gian bám dính của san hô non.",
    rd_eyebrow: "R&D PIPELINE",
    rd_title: "Các hướng nghiên cứu nền tảng",
    c1_badge: "Thử nghiệm thực địa",
    c1_title: "Giá thể san hô MICP",
    c1_desc: "Tối ưu cấu trúc bề mặt và độ xốp cho san hô mềm và san hô cứng trên nền vật liệu tái chế.",
    c2_badge: "Hoàn thiện phòng Lab",
    c2_title: "Giảm xói mòn ven biển",
    c2_desc: "Thuần hóa vi khuẩn Sporosarcina pasteurii thích nghi 100% độ mặn nước biển nhân tạo để kết dính cát.",
    c3_badge: "Đã công bố",
    c3_title: "Gạch bê tông sinh học",
    c3_desc: "Tận dụng bột vỏ trứng gà làm mồi tủa CaCO3 trong quá trình tạo gạch xây dựng phát thải thấp.",
    footer_desc: "Nhóm Nghiên cứu Ứng dụng & Khởi nghiệp Vật liệu Sinh học"
  },
  en: {
    nav_venture: "AquaCore Venture",
    nav_research: "Research",
    nav_contact: "Collaborate",
    hero_eyebrow: "APPLIED R&D LAB • BIOTECHNOLOGY & GREEN MATERIALS",
    hero_title: "Translating bio-mineralization from the lab to real-world environmental solutions.",
    hero_desc: "BIOPETRA develops and commercializes eco-friendly bio-materials, ranging from coral reef restoration substrates to low-emission construction materials.",
    btn_aquacore: "Explore AquaCore",
    btn_research: "View Research",
    coral_hint: "Hover over the coral blocks below to see them react",
    m1: "Core application tracks",
    m2: "Lab coral survival rate",
    m3: "RE:ACT 2026 (UNDP & NIC)",
    m4: "Members & PhD Advisor",
    aq_eyebrow: "FLAGSHIP VENTURE",
    aq_title: "AquaCore — Biocompatible Substrates for Coral Restoration",
    aq_desc: "Combining recycled materials (oyster shells, fly-ash geopolymer) with MICP mineral coatings to stabilize surface pH and accelerate coral attachment.",
    rd_eyebrow: "R&D PIPELINE",
    rd_title: "Core Research Tracks",
    c1_badge: "Field Trial Ready",
    c1_title: "MICP Coral Substrates",
    c1_desc: "Optimizing surface porosity and biocompatibility for soft and stony corals on recycled substrates.",
    c2_badge: "Lab Validated",
    c2_title: "Coastal Erosion Control",
    c2_desc: "Acclimating Sporosarcina pasteurii to 100% artificial seawater salinity for coastal sand stabilization.",
    c3_badge: "Published",
    c3_title: "Bio-Concrete Bricks",
    c3_desc: "Utilizing chicken eggshell powder as CaCO3 nucleation sites for low-emission bio-bricks.",
    footer_desc: "Applied Bio-Materials R&D & Venture Group"
  }
};

let currentLang = "vi";
const langBtn = document.getElementById("lang-toggle");

langBtn.addEventListener("click", () => {
  currentLang = currentLang === "vi" ? "en" : "vi";
  langBtn.textContent = currentLang === "vi" ? "EN" : "VN";
  document.documentElement.lang = currentLang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (translations[currentLang][key]) {
      el.textContent = translations[currentLang][key];
    }
  });
});