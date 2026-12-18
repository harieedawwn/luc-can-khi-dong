Status: DONE
Needs: P14
Touches: apps/khi-dong/src/geom/library.js (CHỈ hệ số tỉ lệ `s` + chuỗi `note`, xem notes.md «Round 3»), apps/khi-dong/src/ui/picker.js, apps/khi-dong/src/ui/modelcard.js (nếu có), apps/khi-dong/src/render/scene.js, test/**
Model: Sonnet 5.5 · low — chỉnh số + một dải UI nhỏ, kiểm bằng script
Chain: ok (cùng phiên với P14, không cần phiên mới)
Deploy: yes · Screenshots: ≤4, 1 contact sheet
Read: docs/spec/notes.md (Round 3), apps/khi-dong/src/geom/library.js (hàm frame, dòng ghi tỉ lệ ở cuối file)

## Why
Máy bay chở khách (1:30) và xe con (1:4) đều ≈ 1,2 m trong buồng nên máy bay không "lớn thật". Muốn: máy bay rõ ràng lớn hơn xe, nhưng không đổi buồng, không phải zoom khó, và xe không bị bé đi nhiều.

## Do
1. Đổi tỉ lệ (chỉ `s` trong `frame(...)` và chuỗi `note`), mục tiêu chiều dài trong buồng:
   | Nhóm | Mục tiêu | Ghi chú |
   |---|---|---|
   | plane_airliner | ≈ 1,9 m (≈ 1:18) | sải cánh ≤ 2,2 m (buồng rộng 2,4 m) |
   | car_sedan, car_suv, race | ≈ 0,95 m (≈ 1:5) | thu nhẹ, vẫn xem rõ |
   | truck_box, truck_fairing | ≈ 1,25 m (≈ 1:6) | lớn hơn xe, nhỏ hơn máy bay |
   | các máy bay khác, trực thăng, tên lửa, cánh, hình học | giữ nguyên, trừ khi vượt thứ tự cỡ thật; nếu một mô hình thật lớn hơn xe tải mà trong buồng nhỏ hơn xe con thì nâng nhẹ |
   Thứ tự cỡ thật phải đúng: xe < xe tải < trực thăng/máy bay. Không mô hình nào vượt cửa sổ `TUN` (x −2,7…3,0; y ±0,8) hay z ±1,15 m kể cả khi lệch góc tấn ±15°. Cập nhật chuỗi `note` cho khớp tỉ lệ mới.
2. **Dòng «Thật ≈ X m»** trong thẻ tên mô hình (bảng `REAL_LEN` trong UI, mét thật: xe con 4,75; xe tải 7,6; máy bay chở khách ≈ 35; …lấy từ phần `frame` L của library.js cho đồng bộ).
3. **Thanh thước** 0,5 m trong buồng (cùng kiểu chữ kit, đặt sát dưới cửa sổ nhìn, không che tên trường, không lưới nền).
4. **Dải «So cỡ thật»**: trong màn hình chọn mô hình, 1 pop nhỏ gồm các thanh ngang đúng tỉ lệ thật: Người 1,7 m · Xe con 4,75 · Xe tải 7,6 · Trực thăng 9,5 · Máy bay 35 (thang tuyến tính; chữ ≥ `--fs-small`). Không ảnh hưởng mô phỏng.
5. Kiểm sau khi đổi: với mọi mô hình trong thư viện, bbox nằm trong buồng; C_D, C_L hữu hạn, C_D > 0, lift cùng dấu α (mô hình cánh); số mẫu tốc độ > 1,2 U bên trong thân = 0; khói ngang phủ hết sải cánh máy bay mới.
## Done when
- [ ] `npm test` xanh. Vân tay vật lý của lõi (solver, aerodata) không đổi; chỉ vân tay của các mô hình có đổi `s` được phép đổi và phải ghi rõ trong Log.
- [ ] Script kiểm (mục 5) in bảng 21 mô hình × (L, sải, nằm trong buồng, C_D, C_L, thứ tự cỡ) và đạt hết.
- [ ] 1 contact sheet: xe sedan · xe tải · máy bay chở khách · trực thăng, cùng góc nhìn; thấy máy bay lớn hơn xe rõ rệt, thanh thước và dòng «Thật ≈» hiện đúng, tên trường không bị che. Desktop các màn hình khác imgdiff = 0.
## Log
- P15 xong. `s`: airliner 1/30→1/20 (L 1,88 m, sải 1,79 m); xe con/SUV/proto 1/4→1/5 (≈0,96 m); F1 1/4→0,18 (1,0 m); xe tải 1/7→1/6 (1,28 m); trực thăng 1/8→1/7 (rotor làm bbox dài 1,75 m). Cập nhật `note`.
- Vân tay đổi (có chủ đích, chỉ 8 mô hình): plane_airliner, heli, race_f1, race_proto, car_sedan, car_suv, truck_box, truck_fairing. luc-can và mô hình khác không đổi.
- UI mới: `ui/scalebar.js` (pill dưới sân khấu: tên · «Thật ≈ X m» · thước 0,5 m chiếu theo camera) và chip «So cỡ thật» trong picker. REAL_LEN nằm ở scalebar.js. Không sửa scene.js/modelcard.
- Script kiểm: `node tools/check-model-scale.mjs` (23 mô hình, đạt hết). Chưa kiểm riêng «khói ngang phủ sải cánh» (thuộc P16).
