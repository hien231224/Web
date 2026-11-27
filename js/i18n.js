const translations = {
  en: {
    nav_home: "Home",
    nav_projects: "Projects",
    nav_aquacore_sub: "Coral Restoration Bio-Substrates",
    nav_research: "Research",
    nav_team: "Team",
    nav_contact: "Contact",

    home_eyebrow: "APPLIED BIOTECHNOLOGY R&D & VENTURES",
    home_hero_desc: "BIOPETRA bridges laboratory biotechnology with real-world ventures—turning scientific research into practical, scalable solutions for ecosystems and sustainable development.",
    btn_explore_aquacore: "Explore AquaCore",
    btn_partner: "Partner With Us",
    ph_hero: "Hero Visual (Right Fade)",

    story_eyebrow: "OUR STORY",
    story_title: "From Lab Bench to Real-World Impact",
    story_p1: 'Founded on <span class="highlight-date">January 1, 2026</span>, BIOPETRA began as a student-led research group with a clear objective: developing biotechnology solutions for environmental protection and sustainable development. Within our first months of lab work, however, we confronted a practical reality. Research alone faces constant funding limits, and discoveries that stay inside academic papers rarely create measurable change for ecosystems or communities.',
    story_p2: 'On <span class="highlight-date">May 30, 2026</span>, we made a decisive shift—moving from pure research to venture building. By translating our experimental findings into viable products and services, BIOPETRA aims to build self-sustaining solutions that can scale beyond the laboratory and deliver lasting environmental value.',
    ph_lab: "BIOPETRA Story Photo",

    feat_eyebrow: "FEATURED VENTURE",
    feat_desc: "Circular bio-substrates and turnkey artificial reef solutions for coral restoration—combining fly-ash geopolymer cores, oyster-shell MICP bio-mineral coatings, and closed-loop microalgae biofiltration.",
    btn_view_project: "View AquaCore Project →",
    ph_sample: "AquaCore Visual",

    ach_title: "Achievements",
    partners_label: "Partners & Collaborators",
    act_title: "BIOPETRA Activities",

    ct_eyebrow: "CONTACT US",
    ct_title: "Let's Build Sustainable Impact Together",
    ct_desc: "Reach out for research collaborations, field trials, pilot projects, or investment inquiries.",
    ct_direct: "Direct Channels",
    f_name: "Your Name",
    f_email: "Email Address",
    f_msg: "Message",
    f_submit: "Send Message"
  },
  vi: {
    nav_home: "Trang chủ",
    nav_projects: "Dự án",
    nav_aquacore_sub: "Giá thể sinh học phục hồi san hô",
    nav_research: "Nghiên cứu",
    nav_team: "Đội ngũ",
    nav_contact: "Liên hệ",

    home_eyebrow: "NGHIÊN CỨU ỨNG DỤNG & KHỞI NGHIỆP CÔNG NGHỆ SINH HỌC",
    home_hero_desc: "BIOPETRA kết nối nghiên cứu công nghệ sinh học từ phòng thí nghiệm với các dự án khởi nghiệp—chuyển hóa kết quả khoa học thành những giải pháp thực tiễn, có thể mở rộng vì môi trường và phát triển bền vững.",
    btn_explore_aquacore: "Khám phá AquaCore",
    btn_partner: "Hợp tác với chúng tôi",
    ph_hero: "Ảnh mở đầu (Mờ dần sang nền đen)",

    story_eyebrow: "CÂU CHUYỆN CỦA CHÚNG TÔI",
    story_title: "Từ phòng thí nghiệm đến giá trị thực tế",
    story_p1: 'Thành lập ngày <span class="highlight-date">01/01/2026</span>, BIOPETRA khởi đầu là một nhóm nghiên cứu do sinh viên sáng lập với mục tiêu phát triển các giải pháp công nghệ sinh học phục vụ bảo vệ môi trường và phát triển bền vững. Tuy nhiên, quá trình làm thực nghiệm sớm cho chúng tôi thấy một thực tế rõ ràng: nếu chỉ dừng ở nghiên cứu thuần túy, nhóm sẽ luôn gặp rào cản về kinh phí duy trì, và những kết quả chỉ nằm trên báo cáo rất khó tạo ra thay đổi đáng kể cho môi trường lẫn cộng đồng.',
    story_p2: 'Ngày <span class="highlight-date">30/05/2026</span>, BIOPETRA quyết định chuyển hướng sang thương mại hóa nghiên cứu để khởi nghiệp. Đưa kết quả khoa học thành sản phẩm và dịch vụ có thể tự vận hành là cách để chúng tôi mở rộng quy mô ứng dụng, giúp công nghệ thực sự đi vào đời sống.',
    ph_lab: "Ảnh câu chuyện BIOPETRA",

    feat_eyebrow: "DỰ ÁN TIÊU BIỂU",
    feat_desc: "Giá thể sinh học tuần hoàn và giải pháp kiến tạo rạn san hô nhân tạo trọn gói—kết hợp lõi geopolymer tro bay, lớp phủ khoáng sinh học MICP từ vỏ hàu và hệ lọc vi tảo khép kín.",
    btn_view_project: "Xem chi tiết AquaCore →",
    ph_sample: "Ảnh dự án AquaCore",

    ach_title: "Thành tựu",
    partners_label: "Đơn vị đồng hành & Hợp tác",
    act_title: "Hoạt động của BIOPETRA",

    ct_eyebrow: "LIÊN HỆ",
    ct_title: "Cùng tạo ra giá trị bền vững",
    ct_desc: "Kết nối với chúng tôi để hợp tác nghiên cứu, thử nghiệm thực địa, triển khai dự án hoặc đầu tư.",
    ct_direct: "Kênh liên lạc trực tiếp",
    f_name: "Họ và tên",
    f_email: "Địa chỉ Email",
    f_msg: "Nội dung tin nhắn",
    f_submit: "Gửi tin nhắn"
  }
};

function applyLanguage(lang) {
  document.documentElement.lang = lang;
  localStorage.setItem("biopetra_lang", lang);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (translations[lang] && translations[lang][key]) {
      el.textContent = translations[lang][key];
    }
  });

  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const key = el.getAttribute("data-i18n-html");
    if (translations[lang] && translations[lang][key]) {
      el.innerHTML = translations[lang][key];
    }
  });

  document.querySelectorAll("[data-en][data-vi]").forEach((el) => {
    el.textContent = lang === "vi" ? el.getAttribute("data-vi") : el.getAttribute("data-en");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  let currentLang = localStorage.getItem("biopetra_lang") || "en";
  applyLanguage(currentLang);

  const langBtn = document.getElementById("lang-toggle");
  if (langBtn) {
    langBtn.addEventListener("click", () => {
      currentLang = currentLang === "en" ? "vi" : "en";
      applyLanguage(currentLang);
    });
  }
});