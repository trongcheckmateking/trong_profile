# Trọng Personal Space

[Trang của mình](https://trongcheckmateking.github.io/trong_profile/) · [English](https://trongcheckmateking.github.io/trong_profile/?lang=en) · [Blog & tâm sự](https://trongcheckmateking.github.io/trong_profile/#blog) · [GitHub](https://github.com/trongcheckmateking)

Mình là Trọng. Mình thích công nghệ, chơi cờ vua và nghe nhạc. Đây là nơi mình lưu lại những thứ đang học và những câu chuyện nhỏ trong ngày.

## Dạo một vòng

- Chạm vào hành tinh cạnh tên mình để xem nó nảy lên giữa những đốm sao. Bấm hình mặt trăng để xem bầu trời đêm. Nút bên cạnh cho phép tạm dừng hoặc bật lại chuyển động.
- Chọn một mục ở xa trên thanh điều hướng để chuyển cảnh theo chiều lên hoặc xuống. Khi cuộn bằng tay, vệt sáng ở mục **Sở thích** sẽ di chuyển theo bạn.
- Thử rê chuột qua thẻ hoặc chạm nhẹ vào ảnh đại diện. Khi hiện mã QR, thẻ sẽ đứng thẳng để dễ quét.
- Bấm biểu tượng QR cạnh **#TRONG** trên thẻ cá nhân để chia sẻ trang. Chọn **EN** hoặc **VI** để đổi ngôn ngữ.
- Mở [Sở thích](https://trongcheckmateking.github.io/trong_profile/#hobbies) để thử đưa quân mã tới ngôi sao hoặc nghe đoạn nhạc *Đêm Sài Gòn*.
- Trong [Công nghệ](https://trongcheckmateking.github.io/trong_profile/#coding), bấm **Dự án mình làm** để đọc về [MEW Languages](https://github.com/trongcheckmateking/MewLanguages), [AURA Music](https://github.com/trongcheckmateking/Aura-music) và [Bếp nhà Dì](https://github.com/trongcheckmateking/Website_Food). Bấm câu hỏi dưới mỗi dự án để xem cách xử lý và bài kiểm thử.
- Trong [Hình ảnh](https://trongcheckmateking.github.io/trong_profile/#gallery), bấm vào một bức tranh để phóng to. Kéo ngang rồi thả để chuyển ảnh hoặc dùng phím mũi tên. Nếu kéo nhẹ, ảnh sẽ trượt về chỗ cũ. Nhấn Esc để đóng.

## Chạy trên máy

Mở `index.html` trực tiếp hoặc chạy lệnh dưới đây ở thư mục gốc rồi vào [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Trang dùng HTML, CSS và JavaScript thuần. Tám hình SVG của trang gốc nằm trong `images/`. Giao diện mặc định sáng, dùng Times New Roman hoặc phông serif của máy. Trình duyệt lưu lựa chọn sáng hoặc tối bằng khóa `trong-theme`.

Phần kính và chuyển động nằm trong `css/space.css`. Tệp `js/space.js` vẽ hành tinh và tinh vân một lần khi tải trang. Bầu trời cập nhật tối đa 30 lần mỗi giây và tạm dừng khi cuộn qua phần đầu trang hoặc chuyển tab. Trang ghi nhớ lựa chọn tắt hiệu ứng bằng khóa `trong-motion`. Nếu máy bật chế độ giảm chuyển động, mỗi lần mở trang sẽ bắt đầu với bầu trời tĩnh.

`css/scenes.css` điều khiển chuyển cảnh, các lớp chuyển động theo chiều cuộn và cách mở hộp thoại. `js/script.js` dùng View Transitions API để đổi màu từ vị trí nút mặt trời hoặc mặt trăng và chuyển giữa các mục ở xa. Trình duyệt chưa hỗ trợ vẫn có thể đổi màu và đi theo liên kết như bình thường. `js/gallery.js` xử lý ảnh trước, ảnh hiện tại và ảnh kế tiếp trong cùng một khung.

## Chỉnh nội dung

- Sửa nội dung tiếng Việt trong `index.html`. Dùng `data-en` trên thẻ chỉ chứa chữ để thêm bản tiếng Anh. Dùng `data-en-alt` cho mô tả ảnh và `data-en-label` cho nhãn trợ năng.
- Thêm bài trong `#blog` bằng cách sao chép một `details.post`. Sửa ngày, tiêu đề, nội dung và `data-category` theo nhóm `study`, `life` hoặc `hobby`. Bộ lọc tự đếm số bài.
- Dự án nằm trong `#projects`. Nếu cập nhật giải pháp, sửa cả hai đường dẫn GitHub trong `.source-links` rồi xuất lại [Trong-VI.pdf](profiles/Trong-VI.pdf) và [Trong-EN.pdf](profiles/Trong-EN.pdf).
- Khi đổi địa chỉ GitHub Pages, cập nhật `canonical`, `og:url`, liên kết ở cuối bản in, hằng `URL` trong bài kiểm thử và hai mã QR `images/qr-vi.svg`, `images/qr-en.svg`. Mã tiếng Anh dùng thêm `?lang=en` ở cuối đường dẫn.

## Kiểm thử và in hồ sơ dự án

Các lệnh dưới đây chỉ dành cho lúc phát triển. Có thể đặt biến `CHROMIUM_PATH` trỏ tới trình duyệt có sẵn để bỏ qua bước cài Chromium.

```sh
python3 -m pip install playwright pypdf
python3 -m playwright install chromium
python3 tests/test_profile.py
python3 scripts/export_profiles.py
```

Bài kiểm thử tự mở máy chủ cục bộ. Chức năng chia sẻ hệ thống và clipboard được mô phỏng. Lệnh xuất hồ sơ dùng `js/print.js` và `css/print.css`, kiểm tra số trang, tên dự án và các liên kết trong mỗi PDF. Quét lại mã QR khi thay đổi URL.

GitHub Pages phát hành từ nhánh `main`. Có thể xem [lịch sử triển khai](https://github.com/trongcheckmateking/trong_profile/actions).
