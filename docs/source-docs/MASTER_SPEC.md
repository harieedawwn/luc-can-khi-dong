# MASTER_SPEC.md — LỰC CẢN KHÔNG KHÍ & KHÍ ĐỘNG HỌC

- **Phiên bản đặc tả:** 1.0 — **Ngày cập nhật:** 16/12/2026
- **Đối tượng sử dụng:** Thầy Trần Tấn Quốc — Trường THPT Trần Quốc Toản (Đồng Tháp) · Vật lý 10 (KNTT)
- **Repository:** `https://github.com/harieedawwn/luc-can-khi-dong`
- **Triển khai:** GitHub Actions / GitHub Pages **đã bật và cấu hình sẵn** — **TUYỆT ĐỐI KHÔNG** sửa, xóa, hay tạo lại bất kỳ workflow nào trong `.github/workflows/`.
- **Mục tiêu:** Hợp nhất 2 mô phỏng hiện có (`khi-dong` và `luc-can`) thành một ứng dụng web duy nhất có vỏ ngoài Light Theme hiện đại, tích hợp trọn bộ asset 3D/2D/SVG mới, khắc phục dứt điểm 10 lỗi đã kiểm định, và chạy mượt từ điện thoại đến máy chiếu lớp học.

---

## 1. Nguyên Tắc Bất Khả Xâm Phạm (100% Bảo Toàn)

1. **Giữ nguyên lõi vật lý & dữ liệu đã duyệt:** Không thay đổi công thức vật lý, hằng số, thuật toán giải dòng/rơi, dữ liệu `aerodata.js`, hay cơ chế thử nghiệm đã được thầy Quốc duyệt ở cả hai phân hệ:
   - **`khi-dong`:** Hầm gió 3D (Wind Tunnel + dòng khói/LBM + đo lực/hệ số) và chế độ **Tự lắp ghép** (`catalog.js`).
   - **`luc-can`:** Thí nghiệm 2D **Thả dù** và **So sánh rơi có / không lực cản** (không khí vs chân không).
2. **Không đại tu lõi khi không cần thiết:** Tra cứu `docs/AI_MAP.md` trước khi chạm file. Tách biệt rạch ròi lớp giao diện (`shell/`), dữ liệu cấu hình (`data/`), tài nguyên (`assets/`) với lõi tính toán (`physics/`, `flow/`).

---

## 2. Chuẩn Sư Phạm Thầy Quốc (Bắt Buộc)

- **Thuần giáo dục:** Tuyệt đối không gamification (không điểm số, huy hiệu, cấp độ, nhiệm vụ trò chơi), không nhồi khung lý thuyết/bài học dài dòng che vùng quan sát.
- **Header 1 dòng cố định:**
  - Trái / chính: Tiêu đề viết hoa đúng 1 dòng **`LỰC CẢN KHÔNG KHÍ & KHÍ ĐỘNG HỌC`**.
  - Góc phải trên: Ghi rõ **`TRƯỜNG THPT TRẦN QUỐC TOẢN (ĐỒNG THÁP)`** — **tuyệt đối không** để nút Toàn màn hình hay bất kỳ cụm nút nào đè lên nhãn trường ở mọi kích thước màn hình.
- **Vùng thí nghiệm sạch:** Không vẽ lưới ô vuông, ca-rô, hay chấm bi phía sau vùng mô phỏng.
- **Quy ước Toán–Lý tiếng Việt:**
  - Dùng **dấu phẩy thập phân** (VD: `9,81 m/s²`, `0,29`, `1 200 m`).
  - Mũi tên vectơ lực rõ nét, tương phản cao, đúng ký hiệu SGK Vật lý 10 KNTT, không trùng nhãn hay chồng chữ lên vật thể.

---

## 3. Kiến Trúc Giao Diện Hybrid (Concept 4) & Trải Nghiệm Người Dùng

- **Chủ đề Hybrid tương phản cao (thân thiện máy chiếu lớp học):**
  - **Vỏ ngoài Light Theme kính mờ:** Nền `#EEF4FA`, nhấn cobalt `#0B5ED7`, chữ navy `#0F2233`, điểm nhấn amber `#D97706`.
  - **Buồng hầm gió 3D (`khi-dong`):** Giữ nền buồng tối để luồng khói, đường dòng, vectơ vận tốc và bản đồ áp suất nổi bật rõ ràng.
- **Trực quan, nhìn là biết bấm:** Nút bấm và icon đủ lớn, khoảng chạm thoải mái, chú thích ngắn gọn đúng thuật ngữ vật lý.
- **Phân 2 tầng điều khiển gọn gàng cho `khi-dong`:**
  - *Tầng 1 (luôn hiển thị):* Thao tác cốt lõi dùng thường xuyên trên lớp (chọn mẫu/nhóm, tốc độ gió, góc tấn, phát/tạm dừng, hiển thị dòng/vectơ/cảm biến).
  - *Tầng 2 (mở gọn không che buồng gió):* Thiết lập nâng cao, tùy chỉnh kích thước/lắp ghép và camera — đảm bảo **không bị ẩn mất trên desktop**.

---

## 4. Hợp Đồng Tích Hợp Bộ Asset Trong Gói Bàn Giao

Tra cứu chỉ mục nhanh tại `manifest-all.json`, `docs/models-registry.json`, `docs/ANIMATION-GUIDE-AI.md` và `refs_3d_stylized_opt/ANTI_FLICKER_AND_CUSTOM_RULES.md`.

### 4.1. Bộ 19 Model 3D `.glb` nén Draco (cho `khi-dong`)
- **Dung lượng & danh sách:** 19 file `.glb` nén Draco (tổng ~378 KB; **đã bỏ giọt nước**, giữ **Hình cầu chuẩn** `sphere` và **Tấm phẳng** `plate`). Cần cấu hình `DRACOLoader` đúng chuẩn Three.js.
- **Quy ước trục:** Gió thổi `+X`, mũi `-X`, đuôi `+X`, trục đứng `+Y`, mặt đối xứng `Z = 0`, mặt sàn `Y = 0`.
- **Chống chớp & vật liệu PBR (bắt buộc):**
  - Kính các mẫu đã làm 100% **Opaque** chống lỗi depth-sort WebGL.
  - Bắt buộc đặt **`camera.near >= 0.05`** để triệt tiêu Z-fighting ở khoảng nhìn xa/gần.
  - Bắt buộc gắn **`RoomEnvironment` (PMREMGenerator)** làm môi trường phản xạ cho vật liệu PBR kim loại/sơn bóng không bị tối đen.
- **Hỗ trợ kéo giãn (Custom) không méo bánh:**
  - Mọi `.glb` đã tách node `Body_Shell` riêng khỏi bộ phận động (`Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`, `Prop_Front`, `Rotor_Main`, `Rotor_Tail`).
  - Khi kéo giãn kích thước, chỉ scale `Body_Shell`; giữ tỷ lệ bánh xe `(1, 1, 1)` và dịch tọa độ tâm bánh tỷ lệ theo `scaleX`, `scaleY`.

### 4.2. Bộ Sprite 2D Gouache & Rigging (cho `luc-can`)
- Thư mục `sprites_2d_gouache/` gồm các sprite tách rời (`crate.png`, `canopy-open.png`, `canopy-pack.png`, `steel-ball.png`, `glass-ball.png`, `paper-ball.png`, `paper-sheet.png`, `paper-flutter-1..3.png`, `cloud-1..4.png`, `ground-horizon.png`), nền dọc (`sky-vertical-1x4.webp` / `bg.jpg`) và mốc neo `rig-anchors.json`.
- Triển khai theo `docs/ANIMATION-GUIDE-AI.md`: vẽ dây dù động bằng `ctx.lineTo()` nối `skirtAnchors` tới `crate.hookAnchor` trước khi vẽ tán dù; cắt cửa sổ nền dọc theo độ cao rơi để mượt 60 FPS không hụt nền; tờ giấy phẳng chao lượn trong không khí và rơi thẳng trong chân không.

### 4.3. Bộ 116 Icon SVG/PNG Trong Suốt
- Gồm `svg_ui/` (64 icon + `sprite.svg` mã `#ic-*`), `svg_models/` (36 icon + `sprite.svg` mã `#mdl-*` + `png128/`), và `png_illustrated/` (16 icon cỡ `64px`/`128px`/`256px`).
- **Thay thế 100%** mọi ký tự Unicode dễ lỗi font trên Windows/Android (`⤢`, `⤡`, `✕`, `↺`, v.v.) bằng SVG sprite hoặc `<img>` tương ứng.

---

## 5. Danh Sách 10 Lỗi Đã Kiểm Định Bắt Buộc Khắc Phục Triệt Để

| # | Phân hệ | Lỗi đã kiểm định | Tiêu chí nghiệm thu (Pass) |
|---|---|---|---|
| 1 | `luc-can` | Ký tự Unicode lỗi glyph (`⤢`, `⤡`, `✕`, `↺`...) | 100% thay bằng icon SVG từ `svg_ui/sprite.svg`, hiển thị sắc nét mọi OS. |
| 2 | `luc-can` | `#bigBtn` tràn ra ngoài `.gbar` | Nút nằm gọn trong `.gbar`, không tràn viền hay bị cắt ở mọi tỷ lệ. |
| 3 | `luc-can` | `#gcard.big` khi phóng to đè lên header | Giới hạn chiều cao/vị trí `#gcard.big` dưới header, không bao giờ che tiêu đề hay tên trường. |
| 4 | `luc-can` | Nhãn `600 m` bị rớt dòng thành 2 hàng | Dùng `white-space: nowrap` và đủ độ rộng để luôn hiển thị trên 1 dòng. |
| 5 | `luc-can` | Trùng lặp nhãn vectơ `P = 490 N` | Mỗi vectơ trọng lực chỉ hiển thị 1 nhãn duy nhất, không vẽ chồng. |
| 6 | `luc-can` | `#fsBtn` đè lên `#legend` trên Android ngang | Tách vùng neo vị trí rõ ràng, không chồng lấn ở viewport mobile ngang. |
| 7 | `luc-can` | Thiếu responsive cho màn hình dọc / nhỏ | Bố cục tự co giãn sạch, không vỡ khung, phối hợp tốt với lớp nhắc xoay ngang trên mobile. |
| 8 | `luc-can` | Phím tắt `Space`/`B` chưa chặn `e.repeat` và chưa khóa khi mở `#dlg` | Bỏ qua sự kiện khi `e.repeat === true` hoặc khi hộp thoại `#dlg` đang mở / focus trong input. |
| 9 | `luc-can` | Thanh trượt độ cao `#aSl` bị `max` cứng `1200` | Bỏ giới hạn cứng sai ngữ cảnh, đồng bộ dải giá trị `min`/`max` theo đúng vật lý và cấu hình kịch bản. |
| 10 | `khi-dong` | `.p8-extra.p8-collapsed` ẩn mất điều khiển Flow/Camera trên desktop | Các điều khiển Flow và Camera luôn truy cập được rõ ràng trên desktop (không tự sập ẩn ngoài ý muốn). |

---

## 6. Tối Ưu Đa Thiết Bị, Hiệu Năng & Cập Nhật Thông Minh

### 6.1. Adaptive Quality Tiers (Phân Tầng Hiệu Năng Tự Động)
- Khởi tạo tier dựa trên `navigator.hardwareConcurrency`, `navigator.deviceMemory` và kiểm tra năng lực WebGL, sau đó **tự động tinh chỉnh động theo FPS thực tế** (rolling average, có hysteresis tránh giật qua lại):
  - **Máy yếu (Low):** Giảm `DPR` (tối đa `1.0`–`1.25`), lưới LBM gọn, giảm mật độ hạt khói, hạ tần suất cập nhật phụ trợ.
  - **Trung bình (Medium):** Cân bằng `DPR` (`<= 1.5`), lưới LBM tiêu chuẩn, mật độ khói mượt 45–60 FPS.
  - **Máy mạnh (High):** `DPR` tối đa `2.0`, lưới LBM chi tiết cao, mật độ hạt khói dày và mượt 60 FPS.
- Cho phép người dùng xem/đổi nhanh mức chất lượng trong cài đặt nếu muốn ghi đè.

### 6.2. Mobile Fullscreen & Bắt Buộc Xoay Ngang (Landscape Lock / Overlay)
- Nút **Toàn màn hình** đạt chuẩn cảm ứng tối thiểu **`42×42 px`**, đặt tách biệt hoàn toàn khỏi góc phải chứa tên trường `TRƯỜNG THPT TRẦN QUỐC TOẢN (ĐỒNG THÁP)`.
- Trên thiết bị di động ở tư thế **dọc (portrait)**, hiển thị lớp phủ nhắc **Xoay ngang màn hình** gọn đẹp, lịch sự (hỗ trợ `screen.orientation.lock('landscape')` khi vào fullscreen nếu trình duyệt cho phép).
- Kiểm thử tương thích mượt trên các mốc: **điện thoại xoay ngang** (`~667×375` đến `915×412`), **laptop lớp học `1366×768`**, và **màn hình lớn `1920×1080+`**.

### 6.3. Cơ Chế Kiểm Tra & Tải Lại Bản Mới Thông Minh (`version.json`)
- Đính kèm tệp `version.json` ở thư mục phát hành (chứa mã phiên bản / timestamp build).
- Ứng dụng kiểm tra `version.json` bằng truy vấn chống cache (`?t=Date.now()` + `cache: 'no-store'`) khi khởi động và theo chu kỳ hợp lý.
- Cung cấp nút **Tải lại bản mới** 1 chạm (hiển thị dấu hiệu nổi bật nhẹ khi phát hiện phiên bản mới trên GitHub Pages), thực hiện làm mới sạch cache (bao gồm dọn Cache Storage / Service Worker nếu có và reload với cache-busting) để giáo viên và học sinh luôn nhận bản mới nhất.

---

## 7. Quyền Tự Chủ Lập Kế Hoạch Cho Claude Manager

Bản đặc tả này cố ý **không áp đặt vi mô số lượng hay cách chia phase**. Trước khi viết code, **Claude Manager** tự:
1. Kiểm tra hiện trạng repo `luc-can-khi-dong`, đối chiếu gói asset và `docs/AI_MAP.md`.
2. Đề xuất kế hoạch chia phase tối ưu (ưu tiên rủi ro thấp, kiểm thử trực quan được sau từng mốc, giữ bản chạy ổn định liên tục và không động tới `.github/workflows/`).
3. Báo cáo ngắn gọn các quyết định kiến trúc/tiêu chí kiểm định cho từng phase trước khi triển khai.
