# Trọng · Góc học tập và dự án

[**Mở trang cá nhân**](https://trongcheckmateking.github.io/trong_profile/) · [Dự án](https://trongcheckmateking.github.io/trong_profile/#projects) · [Blog](https://trongcheckmateking.github.io/trong_profile/#blog)

Trang cá nhân tiếng Việt viết bằng HTML, CSS và JavaScript thuần. Trang chạy trên GitHub Pages và có thể mở trực tiếp từ máy tính. Hình minh họa, nhạc và phông chữ đều nằm trong repo.

## Chạy thử

Mở `index.html` trong trình duyệt hoặc chạy lệnh dưới đây tại thư mục gốc rồi vào [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Không cần cài gói để chạy website. Khi mở từ máy tính, nút chia sẻ và sao chép luôn dùng địa chỉ GitHub Pages. Trình duyệt chặn clipboard sẽ hiện đường dẫn để sao chép thủ công.

## Dự án trên trang

| Dự án | Nội dung | Công nghệ |
| --- | --- | --- |
| [MEW Languages](https://github.com/trongcheckmateking/MewLanguages) | Luyện ngoại ngữ và ôn lại câu sai | JavaScript, Node.js, Supabase |
| [AURA Music](https://github.com/trongcheckmateking/Aura-music) | Phát hành, tìm và nghe nhạc | React, TypeScript, Cloudflare R2 |
| [Bếp nhà Dì](https://github.com/trongcheckmateking/Website_Food) | Đặt món và quản lý đơn cho quán gia đình | Rust, Axum, PostgreSQL |

Mục **Về mình** có liên kết tới [Game Hub](https://github.com/trongcheckmateking/game-hub-rust) và bốn thế cờ nhỏ. Chọn ô có chấm để di chuyển quân mã tới ngôi sao trong số nước cho phép.

## Cập nhật nội dung

- **Dự án** nằm trong `#projects` của `index.html`. Mỗi thẻ là một liên kết tới mã nguồn. Ảnh bìa minh họa có tỉ lệ 2:1.
- **Bài viết** nằm trong `#blog`. Thêm một phần tử `details.post` theo mẫu hiện có, điền ngày, tiêu đề, nội dung và `data-category` tương ứng với `study`, `life` hoặc `hobby`. Khi JavaScript bị tắt, bài viết vẫn mở trực tiếp trong trang.
- **Thư viện** dùng các liên kết `.shot` trong `#gallery`. Sửa cả thuộc tính `href`, `src`, `alt` và chú thích khi thay tranh. Có thể vuốt hoặc dùng phím mũi tên để chuyển ảnh và nhấn Esc để đóng.
- **Giao diện** dùng các biến màu ở đầu `css/style.css`. Trang mặc định ở chế độ tối và ghi nhớ lựa chọn bằng khóa `trong-theme`.
- **Tương tác** nằm trong `js/script.js`. Đoạn nhạc “Đêm Sài Gòn” dài 24 giây, chỉ phát theo yêu cầu. Trình duyệt hỗ trợ chia sẻ hệ thống sẽ hiện thêm nút chia sẻ ở cuối trang.
- **Địa chỉ trang** được khai báo trong thẻ `canonical` và các thẻ Open Graph. Cập nhật những địa chỉ này và hằng `URL` trong bài kiểm thử nếu chuyển tên miền.

## Kiểm thử tùy chọn

Dùng Python 3 và Playwright trong môi trường phát triển. Các bài thử tự khởi động máy chủ cục bộ trên cổng trống và đóng máy chủ khi kết thúc.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/test_profile.py
```

Nếu đã có Chromium, có thể đặt biến môi trường `CHROMIUM_PATH` trỏ tới tệp thực thi. Bộ kiểm thử kiểm tra độ rộng màn hình, điều hướng, giao diện sáng và tối, bàn cờ, nhạc, blog, thư viện, chia sẻ và chế độ không có JavaScript. Chia sẻ hệ thống và clipboard được mô phỏng trong kiểm thử.

## Triển khai

GitHub Pages đang phát hành từ nhánh `main`. Giữ các liên kết tài nguyên dạng tương đối để trang hoạt động dưới đường dẫn `/trong_profile/`. Sau khi đẩy thay đổi, kiểm tra [lịch sử triển khai](https://github.com/trongcheckmateking/trong_profile/actions).

Phông [Manrope](fonts/OFL.txt) được đóng gói dạng WOFF2 có hỗ trợ tiếng Việt theo giấy phép SIL Open Font License 1.1.
