# Hướng Dẫn Animation 60 FPS — Rigging Tách Rời (Bản B Gouache)

Toàn bộ phần **tán dù**, **dây dù**, **túi dù**, và **thùng hàng** đã được tách rời để AI kéo giãn (`scaleX/scaleY`) mượt 60 FPS mà **không bao giờ bị méo dây dù hay vỡ hình**:

1. **Chưa bung dù (`u = 0`):** Vẽ `crate.png` + đặt `canopy-pack.png` lên đỉnh móc (`crate.hookAnchor`).
2. **Đang bung dù (`0 < u <= 1`, theo `u³` của `physics.js`):**
   - Tính `scaleX = 0.22 + 0.78 * u + 0.06 * Math.sin(u * Math.PI)` (có độ phồng nảy nhẹ khi đón gió).
   - Tính `scaleY = 0.58 + 0.42 * u`.
   - Tính tọa độ điểm móc trên thùng hàng `(hx, hy)` từ `crate.hookAnchor`.
   - Với mỗi điểm `[ax, ay]` trong `rig-anchors.json -> parachuteRig.canopy.skirtAnchors`, vẽ dây dù thẳng bằng `ctx.lineTo()` từ `(canX + ax * canW, canY + ay * canH)` tới `(hx, hy)` **TRƯỚC** khi gọi `ctx.drawImage(canopy)`!
3. **Tiếp đất (`landed = true`):**
   - Thùng hàng nhún nhẹ: `crateScaleY = 1 - 0.14 * squash`, `crateScaleX = 1 + 0.10 * squash` giữ cố định đáy `groundAnchor`.
   - Tán dù xẹp mềm: giảm `scaleY` xuống `0.28` và dịch ngang sang phải nhẹ; dây dù tự chùng theo vì vẽ bằng code!
4. **Tờ giấy phẳng (`paper-sheet.png`):** Xoay `ctx.rotate(Math.sin(t * 3.2) * 0.28)` + dịch ngang `Math.sin(t * 3.2) * 14` px.
5. **Nền trời 1.200 m:** Vẽ gradient bầu trời theo `skyGradientByAltitudeM` → lặp 4 `cloud-*.png` theo tốc độ parallax `0.25×` / `0.55×` → chỉ vẽ `ground-horizon.png` khi `h < 120 m` (căn `groundTouchYRatio = 0.72` trùng đúng vạch `h = 0 m`).

6. **Nền dọc siêu dài 1:4 (`sky-vertical-1x4.webp`, 1024×4096 px) cho cả điện thoại dọc & máy tính:**
   - Tính chiều cao cửa sổ cắt theo tỷ lệ khung Canvas: `srcH = Math.min(img.height, img.width * (canvasH / canvasW))`.
   - Ánh xạ độ cao camera `camRatio = clamp(camH / maxH, 0, 1)` (1 = 1200 m ở đỉnh ảnh, 0 = 0 m ở đáy ảnh) sang `srcY = (1 - camRatio) * (img.height - srcH)`.
   - Vẽ `ctx.drawImage(skyImg, 0, srcY, img.width, srcH, 0, 0, canvasW, canvasH)` — đảm bảo rơi từ 1 200 m xuống 0 m trên **điện thoại dọc 9:16** vẫn mượt liền mạch 4 màn hình dọc, cỏ đáy sâu không bao giờ hụt! Vẽ thêm 4 cụm `cloud-1..4.png` trôi parallax phía trước để tạo chiều sâu 60 FPS.
7. **Animation tờ giấy phẳng chao lượn 60 FPS (`paper-flutter-1/2/3.png`):**
   - Trong không khí (`env === 'air'`): dùng pha `phi = t * 2 * Math.PI * 0.85`; dịch ngang `dx = Math.sin(phi) * 22`; nghiêng góc `rot = Math.cos(phi) * 0.34`; chọn dáng ping-pong `[0, 1, 2, 1]` theo `Math.sin(phi)` (lúc đảo chiều chao đổi giữa dáng võng lên `1` → gợn S `2` → vòm xuống `3`, có thể cross-fade alpha 2 frame liền kề để mượt tuyệt đối 60 FPS).
   - Trong chân không (`env === 'vac'`): khóa `dx = 0`, `rot = 0`, dùng cố định `paper-flutter-2.png` rơi thẳng đứng đúng vật lý!
