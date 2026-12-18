Status: CLAIMED 2026-12-18T14:05:43Z
Needs: P14
Touches: apps/khi-dong/src/render/hstream.js (thay thế/xoá), apps/khi-dong/src/render/smoke.js (chỉ thêm lớp ngoài, không đổi thuật toán đang chạy), apps/khi-dong/src/ui/controls.js, apps/khi-dong/src/state.js, apps/khi-dong/src/main.js, test/**
Model: Sonnet 5.5 · medium — nhưng bước 1 là điều tra; nếu bế tắc, dừng và báo (đừng tự nâng lên Opus)
Chain: ok
Deploy: yes · Screenshots: ≤4, 1 contact sheet
Read: apps/khi-dong/src/render/smoke.js (đầu file + `layout` + dye layer), apps/khi-dong/src/flow/plane.js (createPlane, sdfAt, windowWeight — LÕI ĐÓNG BĂNG, chỉ đọc), apps/khi-dong/HANDOFF-flow.md

## Why
«Khói ngang» hiện tại (hstream.js) kém: fps thấp, không ổn định, xấu, khác hẳn khói dọc. Thầy muốn **y hệt khói dọc** (cùng vẻ ngoài, cùng màu theo tốc độ, cùng độ mượt) nhưng nhìn từ trên xuống; và chỉ **một loại khói tồn tại cùng lúc**.

## Do
1. **Điều tra (≤ 20 phút, ghi kết quả vào Log):** khói dọc = lớp mực `dye` của solver mặt phẳng x–y (z = 0) vẽ bằng ray-march trong `smoke.js`. Câu hỏi: `createPlane(opts)` có nhận được một mặt cắt khác (SDF/hình chiếu của mô hình) mà KHÔNG phải sửa `src/flow/**` không? Xem cách `plane` nhận `pb`/`sdfAt`/`win`.
   - **Hướng A (ưu tiên):** nếu được → tạo một `plane` thứ hai cho mặt cắt ngang x–z (cao ngang giữa thân, SDF = hình chiếu từ trên của mô hình), dùng lại đúng pipeline `dye → texture → flatSheet/ray-march` của khói dọc, xoay 90° quanh trục x để nằm ngang dưới camera «Từ trên». Cùng shader, cùng thang màu tốc độ, cùng `TIERS`/quality governor. Hai solver KHÔNG chạy cùng lúc (xem mục 2) nên chi phí không tăng.
   - **Hướng B (chỉ khi A cần sửa lõi):** dùng lại chế độ `rake: 'grid'` (vệt khói 3D dạng ribbon, đã chạy 1 draw call) nhưng đặt các đầu phun thành hàng ngang trên một mặt phẳng nằm ngang, bật vẻ ngoài như khói dọc (cùng màu, cùng độ dày, cùng làm mờ) và xoá hstream.js. Ghi rõ trong Log vì sao A không làm được.
   - Cấm: sửa `src/flow/**`, `src/physics/**`, `src/geom/**` (trừ ngoại lệ P15 trong notes.md); nhân bản mã solver.
2. **Một khói duy nhất:** thay hai chip «Dòng khói» + «Khói ngang» bằng **một nhóm chọn** `kit-seg` «Khói: Dọc · Ngang · Tắt» (mặc định Dọc). Chọn Ngang tự đưa camera sang «Từ trên» (người dùng vẫn đổi lại được); chọn Dọc không ép camera. `view.hStream` được thay bằng `view.smoke = 'side'|'top'|'off'` (đọc được giá trị cũ đã lưu: `hStream:true` → `'top'`, `flow:'smoke'` → `'side'`). Đừng bao giờ vẽ cả hai.
3. Phần «Tuỳ chỉnh» (màu khói, độ đậm, số vệt…) áp dụng cho cả Dọc và Ngang như nhau; chú giải màu tốc độ dùng chung.
4. Xoá `hstream.js` và mọi tham chiếu nếu hướng A/B không còn cần; cập nhật `docs/spec/copy.md` (nhãn «Khói», «Dọc», «Ngang», «Tắt»; dòng «Cách đọc» cho khói ngang: nhìn từ trên xuống, thấy dòng khí vòng qua bề rộng vật thể).
## Done when
- [ ] Đo fps (SwiftShader ghi chú trong apps/khi-dong/CLAUDE.md, hoặc so tỉ lệ) khói Ngang ≥ 90 % fps khói Dọc ở cùng mô hình và cùng quality tier; không giật khi đổi mô hình, đổi tốc độ, đổi góc tấn.
- [ ] Chọn Dọc/Ngang/Tắt: chỉ đúng một loại khói hiện (kiểm bằng `visible` của các mesh trong `window.__app`), đổi qua lại 20 lần không rò rỉ bộ nhớ (số mesh/texture không tăng).
- [ ] 1 contact sheet: xe sedan và máy bay chở khách, mỗi cái khói Dọc (camera bên) và khói Ngang (camera trên); khói ngang cùng vẻ ngoài khói dọc, vòng qua thân đúng hình chiếu từ trên, không xuyên thân.
- [ ] `npm test` xanh, vân tay vật lý lõi không đổi.
## Log
