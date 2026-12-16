# Quy tắc Khóa Lỗi Chớp Hình (Anti-Flicker), Chống Xuyên Mesh (No-Clip) & Tùy Chỉnh Kéo Giãn

## 1. Diệt tận gốc lỗi "Chớp chớp" (Flickering) khi xoay camera trong Three.js
Lỗi một mảnh hoặc cả model bị chớp khi di chuyển góc nhìn do 3 nguyên nhân chính — **BẮT BUỘC xử lý đủ 3 bước trong mọi script `bpy`**:

1. **Chống Z-Fighting (Trùng mặt phẳng đồng phẳng — nguyên nhân #1):**
   - **CẤM TUYỆT ĐỐI** đặt 2 mặt phẳng nằm sát/trùng tọa độ nhau (ví dụ tạo tấm kính, vạch sơn, đèn pha dày `0 mm` dán đè lên vỏ xe).
   - **Cách làm chuẩn:**
     - Với kính lái, kính bên, vạch sơn thân máy bay/tên lửa: **gán trực tiếp Material Slot lên các mặt (faces) của chính lưới `Body_Shell`** — chung 1 lưới kín nên toán học KHÔNG BAO GIỜ bị Z-fighting!
     - Nếu bắt buộc tách chi tiết lồi (đèn, gương, cánh gió, giá nóc): khối đó phải có **độ dày thực `>= 0.004 m` (4 mm)** và cắm sâu gọn vào thân xe (không để mặt áp sát 0 mm).
2. **Chống Lật Pháp Tuyến (Inverted Normals — nguyên nhân #2 gây chớp mất mặt):**
   - Mọi lưới dựng bằng `bmesh` trước khi xuất **BẮT BUỘC** chạy:
     ```python
     bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
     bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
     ```
   - Và kiểm tra bằng code trước khi export: `non_manifold_edges == 0`, không có 2 mesh trùng vị trí, không có face diện tích `0` (degenerate faces).
3. **Kính tối màu ĐẶC (Opaque Glass — nguyên nhân #3 gây lỗi depth-sort WebGL):**
   - Mọi vật liệu kính (`Glass_Dark`, `Canopy_Glass`) **PHẢI để `Alpha = 1.0`, `Transmission = 0.0` (Opaque)**, dùng màu tối `#141D26`, `Roughness = 0.06`, `Coat Weight = 1.0`. Vừa đẹp chuẩn mô hình hầm gió vừa miễn nhiễm 100% lỗi chớp độ sâu WebGL.

## 2. Chống xuyên Mesh (No-Clip) & Lộ thân qua nan bánh
- Với 6 mẫu xe có bánh (`car_sedan`, `car_suv`, `race_f1`, `race_proto`, `truck_box`, `truck_fairing`):
  - Giữ khoảng hở tối thiểu **`>= 0.006 m` (6 mm)** giữa bề mặt ngoài lốp và vòm hốc bánh — tuyệt đối không để lốp đâm xuyên thân xe.
  - Phía trong mỗi hốc bánh **PHẢI có khối lót/ống trụ đen (`Trim_Black`)** chặn phía sau mâm xe để khi nhìn ngang qua 5 chấu không bị lộ màu sơn thân xe phía sau.

## 3. Cấu trúc Node chuẩn để Kéo Giãn / Custom Xe KHÔNG méo bánh
- Mọi `.glb` phải tách rõ:
  - `Body_Shell`: Toàn bộ thân/vỏ/kính/đèn/hốc bánh (1 mesh kín duy nhất dùng đa material slot, không chồng mặt).
  - Các bộ phận không được biến dạng khi kéo giãn thân xe: `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` (origin tại tâm trục quay, đáy lốp chạm `Z = 0` trong Blender / `Y = 0` trong Three.js), `Prop_Front`, `Rotor_Main`, `Rotor_Tail`.
- Khi người dùng kéo giãn chiều dài (`scaleX`), chiều rộng (`scaleY`) hoặc chiều cao (`scaleZ`) trong chế độ Custom của Three.js:
  - Three.js chỉ scale `Body_Shell`, giữ tỷ lệ bánh xe tròn đều `(1, 1, 1)` và dịch tọa độ `(x, y)` của 4 bánh tỷ lệ theo `scaleX`, `scaleY`.
- Xuất kèm thông số `rig_anchors` (`wheelbase`, `trackHalfY`, `wheelRadius`, `bbox_m`) trong file `qa_<id>.json`.
