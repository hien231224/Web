// =========================================================================
// FILE DỮ LIỆU TRANG CHỦ — SAU NÀY THÊM MỚI CHỈ CẦN COPY 1 KHỐI DÁN VÀO ĐÂY
// =========================================================================

// 1. DANH SÁCH THÀNH TỰU (Băng chuyền hiển thị cùng lúc 3 mục)
const HOME_ACHIEVEMENTS_CONFIG = {
  visibleCount: 3, // Số lượng thẻ hiển thị cùng lúc trên màn hình máy tính
  secondsPerItem: 7,
  items: [
    {
      year: "2026",
      title_en: "Second Prize — 7th HUIT Startup Competition",
      title_vi: "Giải Nhì — Cuộc thi HUIT Startup lần VII",
      desc_en: "City-level startup competition organized by Ho Chi Minh City University of Industry and Trade (HUIT).",
      desc_vi: "Cuộc thi khởi nghiệp cấp Thành phố do Trường Đại học Công Thương TP. Hồ Chí Minh tổ chức."
    },
    {
      year: "2025 – 2026",
      title_en: "Third Prize — HUIT Student Scientific Research",
      title_vi: "Giải Ba — Sinh viên Nghiên cứu Khoa học HUIT",
      desc_en: "Annual student scientific research competition at Ho Chi Minh City University of Industry and Trade.",
      desc_vi: "Cuộc thi Sinh viên Nghiên cứu Khoa học năm học 2025 – 2026 tại Trường ĐH Công Thương TP.HCM."
    },
    {
      year: "2026",
      title_en: "Bronze Prize — Design, Manufacturing & Application",
      title_vi: "Giải Đồng — Thiết kế, Chế tạo, Ứng dụng lần 14",
      desc_en: "14th Design, Manufacturing and Application Competition.",
      desc_vi: "Giải thưởng cuộc thi Thiết kế, Chế tạo và Ứng dụng năm 2026."
    }
    // Muốn thêm thành tựu mới: copy từ dấu { đến }, dán ngay bên dưới đây
  ]
};

// 2. DANH SÁCH ĐỐI TÁC (Băng chuyền hiển thị cùng lúc 4 logo, thiếu sẽ tự lặp lại)
const HOME_PARTNERS_CONFIG = {
  visibleCount: 4,
  secondsPerItem: 5,
  items: [
    {
      name_en: "Institute of Oceanography (Nha Trang)",
      name_vi: "Viện Hải dương học Nha Trang",
      logo: "images/Home_4.png"
    },
    {
      name_en: "RE:ACT Program",
      name_vi: "Chương trình RE:ACT",
      logo: "images/Home_5.png"
    }
    // Muốn thêm đối tác mới: thêm { name_en: "...", name_vi: "...", logo: "images/Home_9.png" },
  ]
};

// 3. HOẠT ĐỘNG CỦA BIOPETRA (Băng chuyền ảnh hiển thị cùng lúc 3 ảnh)
const HOME_ACTIVITIES_CONFIG = {
  visibleCount: 3, // Hiện cùng lúc 3 ảnh
  secondsPerItem: 6,
  items: [
    {
      image: "images/Home_6.jpg",
      caption_en: "Laboratory Research",
      caption_vi: "Nghiên cứu tại phòng thí nghiệm"
    },
    {
      image: "images/Home_7.jpg",
      caption_en: "Experimental Coral Tank",
      caption_vi: "Hệ thống bể san hô thực nghiệm"
    },
    {
      image: "images/Home_8.jpg",
      caption_en: "Competitions & Exhibitions",
      caption_vi: "Tham gia cuộc thi & triển lãm"
    }
    // Muốn thêm ảnh mới: thêm { image: "images/Home_9.jpg", caption_en: "...", caption_vi: "..." },
  ]
};