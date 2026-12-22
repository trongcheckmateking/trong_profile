# Trọng · Góc học tập và dự án

[**Tiếng Việt**](https://trongcheckmateking.github.io/trong_profile/) · [**English**](https://trongcheckmateking.github.io/trong_profile/?lang=en) · [Trong-VI.pdf](https://trongcheckmateking.github.io/trong_profile/profiles/Trong-VI.pdf) · [Trong-EN.pdf](https://trongcheckmateking.github.io/trong_profile/profiles/Trong-EN.pdf)

Mình là Trọng, sinh viên CNTT đang tìm cơ hội thực tập về AI Engineering. Đây là nơi mình giới thiệu những dự án đã làm, ghi lại chuyện học lập trình và chia sẻ sở thích chơi cờ, nghe nhạc. Bạn có thể tìm mình trên [GitHub](https://github.com/trongcheckmateking).

## Ba bài toán trong các dự án

| Dự án | Bài toán | Công nghệ |
| --- | --- | --- |
| [MEW Languages](https://github.com/trongcheckmateking/MewLanguages) | Chọn bài ôn khi chỉ có 30 phút và còn một đề thi đang làm dở | JavaScript, Node.js, Supabase |
| [AURA Music](https://github.com/trongcheckmateking/Aura-music) | Hạn chế tiếng lách tách khi người nghe chỉnh âm lúc nhạc đang phát | React, TypeScript, Rust, WebAssembly |
| [Bếp nhà Dì](https://github.com/trongcheckmateking/Website_Food) | Tránh bán cùng một phần ăn cuối cho hai khách đặt đồng thời | Rust, Axum, PostgreSQL |

Trong [Dự án nổi bật](https://trongcheckmateking.github.io/trong_profile/#projects), bấm vào hình để mở repo hoặc chọn **Cách hoạt động** để đọc giải pháp. Mỗi phần có liên kết đến mã nguồn và bài kiểm thử ở đúng phiên bản được mô tả.

## Dùng trang cá nhân

- Chọn **EN** hoặc **VI** để chuyển ngôn ngữ. Trang mặc định dùng tiếng Việt. Chia sẻ liên kết có `?lang=en` để mở thẳng bản tiếng Anh.
- Chọn **Hồ sơ PDF** để tải bản một trang cùng ngôn ngữ. Khi in trang web, trình duyệt dùng bố cục A4 riêng. Tắt đầu trang và chân trang của trình duyệt để in giống bản PDF.
- Trong [Về mình](https://trongcheckmateking.github.io/trong_profile/#about), chọn ô có chấm để đưa quân mã đến ngôi sao trong số nước cho phép. Có bốn thế cờ.
- Bật nhạc **Đêm Sài Gòn** nếu muốn nghe đoạn lo-fi dài 24 giây. Trong thư viện, vuốt hoặc bấm các phím mũi tên để đổi ảnh và nhấn Esc để đóng.
- Khi JavaScript bị tắt, vẫn có thể đọc bài viết, mở chi tiết dự án bằng tiếng Việt và tải cả hai bản PDF.

## Chạy thử

Trang dùng HTML, CSS và JavaScript thuần. Hình minh họa, nhạc và phông chữ đều nằm trong repo. Mở `index.html` trực tiếp hoặc chạy lệnh dưới đây tại thư mục gốc rồi vào [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Không cần cài gói để chạy website. Ngay cả khi mở từ máy tính, nút chia sẻ và sao chép luôn dùng địa chỉ GitHub Pages. Nếu trình duyệt chặn clipboard, trang sẽ hiện đường dẫn để sao chép thủ công.

## Cập nhật nội dung

- **Ngôn ngữ** nằm trong `index.html`. Điền nội dung tiếng Việt trong thẻ và bản tiếng Anh ở `data-en` trên thẻ chỉ chứa chữ. Dùng `data-en-label` cho nhãn trợ năng và `data-en-alt` cho mô tả hình ảnh. Các thông báo tương tác nằm trong `js/script.js`.
- **Dự án** nằm trong `#projects`. Mỗi `article` có hai nhãn chủ đề `data-topic-vi`, `data-topic-en`, một liên kết `.project` và một phần `details.case`. Dùng ảnh bìa tỉ lệ 2:1. Khi sửa phần kỹ thuật, cập nhật cả hai liên kết trong `.source-links` và xuất lại PDF.
- **Bài viết** nằm trong `#blog`. Thêm một `details.post` theo mẫu hiện có, điền ngày, tiêu đề, nội dung và chọn `data-category` là `study`, `life` hoặc `hobby`.
- **Thư viện** dùng các liên kết `.shot` trong `#gallery`. Sửa cả `href`, `src`, `alt`, mô tả tiếng Anh và chú thích khi thay tranh.
- **Giao diện** dùng các biến màu ở đầu `css/style.css`. Trang mặc định ở chế độ tối và ghi nhớ lựa chọn qua khóa `trong-theme`.
- **Địa chỉ trang** nằm trong thẻ `canonical` và các thẻ Open Graph. Nếu đổi tên miền hoặc đường dẫn, cập nhật các liên kết trong repo, hằng `URL` của bộ kiểm thử và hai mã QR `images/qr-vi.svg`, `images/qr-en.svg` trước khi xuất lại PDF.

## Kiểm thử và xuất hồ sơ

Các lệnh dưới đây dành cho môi trường phát triển. Nếu đã có Chromium, có thể đặt biến môi trường `CHROMIUM_PATH` trỏ tới tệp thực thi và bỏ qua lệnh cài trình duyệt.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/test_profile.py
```

Bộ kiểm thử tự khởi động máy chủ cục bộ và kiểm tra cả hai ngôn ngữ ở các độ rộng từ 320 đến 1920 px. Các bài thử bao gồm điều hướng, giao diện sáng và tối, dự án, tải PDF, bàn cờ, nhạc, blog, thư viện và chế độ không có JavaScript. Chia sẻ hệ thống và clipboard được mô phỏng.

Bố cục in do `css/print.css` và `js/print.js` tạo từ nội dung trang. Để tạo lại hai tệp trong `profiles/`, cài thêm các gói xử lý PDF rồi chạy lệnh xuất.

```sh
python3 -m pip install pypdf "pymupdf>=1.26.6"
python3 scripts/export_profiles.py
```

Lệnh xuất kiểm tra mỗi bản có một trang, đủ tên dự án và giữ nguyên các liên kết. Mở cả hai bản để xem lại bố cục và quét thử mã QR trước khi đẩy lên GitHub.

## Triển khai

GitHub Pages phát hành từ nhánh `main`. Dùng đường dẫn tương đối để các tài nguyên hoạt động dưới `/trong_profile/`. Sau khi đẩy thay đổi, kiểm tra [lịch sử triển khai](https://github.com/trongcheckmateking/trong_profile/actions).

Phông [Manrope](fonts/OFL.txt) được đóng gói dạng WOFF2 có hỗ trợ tiếng Việt theo giấy phép SIL Open Font License 1.1.
