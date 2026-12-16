# Định Hướng Tinh Gọn & Nâng Cấp Trải Nghiệm — Mô Phỏng Lực Cản Không Khí & Khí Động Học

> **Gửi Claude Manager:** Tài liệu này nêu rõ **bối cảnh sư phạm, các điểm hiện tại đang gây rối hoặc chưa ưng ý, và cảm giác trải nghiệm mong muốn** — không áp đặt cách code hay quy tắc cứng nhắc từng pixel. Hãy chủ động khảo sát toàn bộ repo hiện tại, tự đánh giá kiến trúc và tìm giải pháp thiết kế + kỹ thuật gọn gàng, đẹp và thông minh nhất.

---

## 1. Bối cảnh & Tinh thần thiết kế (Chuẩn lớp học của Thầy Trần Tấn Quốc)

Mô phỏng này phục vụ trực tiếp cho **Thầy Trần Tấn Quốc (Trường THPT Trần Quốc Toản, Đồng Tháp)** đứng lớp giảng dạy **Vật lí 10** (chiếu lên bảng/máy chiếu cho cả lớp nhìn từ xa, đồng thời dùng tốt trên điện thoại xoay ngang).

Triết lý cốt lõi cần thấm nhuần trước khi chỉnh sửa bất kỳ thứ gì:

* **Thuần giáo dục, tuyệt đối không game hóa:** Không điểm số, không nhiệm vụ kiểu trò chơi, không nhồi khung lý thuyết dài dòng lên màn hình.
* **Nhìn phát biết dùng ngay (Zero-friction):** Giáo viên chỉ cần 1–2 thao tác là bắt đầu giảng được ngay. Giao diện hiện tại đang **quá tải thông tin và nút bấm** (*overwhelming*) — nhiều thứ giáo viên sẽ không bao giờ đụng tới nhưng lại chiếm chỗ và làm rối mắt.
* **Ưu tiên tối đa không gian quan sát hiện tượng:** Càng ít khung hộp, càng ít chữ thừa càng tốt. Chỉ hiển thị những gì **thật sự phục vụ bài giảng** ở mặt trước; thứ nào thừa hoặc không hiệu quả thì **bỏ hẳn** thay vì giấu thành công tắc phụ.
* **Thẩm mỹ hiện đại, sạch, dịu mắt:** Rõ nét từ cuối lớp, tương phản tốt, không bị cắt chữ hay tràn khung; không để nút bấm che mất tên trường ở góc trên bên phải.
* **Bảo toàn nền tảng vật lý:** Các công thức và kết quả tính toán vật lý hiện có vẫn phải giữ chính xác, đáng tin cậy.

---

## 2. Những điểm cần tinh gọn, sửa lỗi & bổ sung

### A. Không gian 3D & Trực quan hóa dòng khí (Tab Khí động học 3D)

1. **Giữ mặt sàn ống gió đứng yên:**
   * Hiện tại phần nền/sàn bên dưới vật thể đang chạy chuyển động theo gió. Cảm giác khá rối mắt và không hợp gu trình chiếu trên lớp — nên cho mặt sàn đứng yên tự nhiên, gọn gàng.
2. **Bỏ hẳn chế độ hiển thị "Hạt" (Particles):**
   * Chế độ này vừa gây nặng/giật máy vừa hiển thị lấm tấm khó nhìn ra quy luật dòng khí. Hãy loại bỏ hoàn toàn khỏi giao diện (chỉ giữ lại các chế độ quan sát thực sự trực quan và hữu ích).
3. **Bản đồ nhiệt / màu sắc trực quan cho chính dòng khói (không chỉ trên thân xe):**
   * Hiện tại mô phỏng đã có bản đồ nhiệt (áp suất / ma sát) trên bề mặt vật thể, nhưng bản thân luồng khói/dòng khí lại chưa thể hiện được sự thay đổi cường độ/tốc độ dòng chảy bằng màu sắc.
   * Hãy nghiên cứu cách tích hợp cơ chế tô màu / bản đồ nhiệt trực quan ngay trên dòng khí (ví dụ thể hiện vùng gió mạnh–yếu hoặc nhanh–chậm quanh vật thể kèm thang màu dễ hiểu), giúp học sinh nhìn bằng mắt thường là thấy ngay vùng tăng tốc, vùng cản và vùng xoáy phía sau. *(Có thể cân nhắc thêm góc nhìn/lớp dòng chảy ngang khi xoay camera từ trên xuống nếu thấy giúp người học dễ hình dung hơn).*
4. **Thêm cơ chế "Cách đọc / Hướng dẫn quan sát" gọn nhẹ:**
   * Vì dòng khói và bản đồ màu có nhiều chi tiết vật lý thú vị, nên có một thẻ/cơ chế nhỏ giải thích ngắn gọn cách nhìn dòng khói và màu sắc.
   * Quan trọng: phải **ẩn mặc định** để không che hình hay biến màn hình thành trang lý thuyết; chỉ khi người dùng chủ động bấm vào mới hiện ra gọn gàng.
5. **Xóa mẫu "Tàu lượn":**
   * Mẫu tàu lượn trong nhóm máy bay không liên quan nhiều đến bài giảng — hãy gỡ bỏ khỏi thư viện mẫu cho gọn.

### B. Tinh giản UI, Số liệu & Sửa lỗi hiển thị (Tab Khí động học 3D)

6. **Cắt gọn mạnh tay bảng số liệu và bảng cài đặt đang quá tải:**
   * Hiện tại bảng số liệu bên phải (khi mở rộng) và bảng cài đặt (bánh răng) đang hiển thị quá nhiều thông số chuyên sâu bậc đại học (như độ nhớt, số Strouhal, nhiệt độ hãm, áp suất toàn phần, lực đẩy Archimedes trong không khí...) khiến màn hình bị tràn, cắt chữ ở mép trên/dưới và gây choáng ngợp cho giáo viên lẫn học sinh lớp 10.
   * Hãy rà soát và **chỉ giữ lại những đại lượng cốt lõi, trực tiếp phục vụ việc quan sát và so sánh lực cản – lực nâng ở bậc THPT**; thiết kế lại bố cục sao cho thoáng, không tràn khung, đọc lướt là hiểu ngay.
7. **Sửa triệt để UI phần "Tự lắp ghép":**
   * Khu vực này hiện đang gặp nhiều lỗi trình bày: tên các tab bộ phận bị gãy chữ dở dang (như `Thâ / n`, `Cán / h`), hình minh họa các kiểu bộ phận chìm màu tối trên nền tối gần như không nhìn thấy gì, bố cục chật chội khó thao tác.
   * Hãy chỉnh lại để phần tự lắp ghép trông sáng sủa, rõ hình, chữ gọn không bị ngắt vô lý và dễ dùng như phần thư viện mẫu.
8. **Tổ chức lại luồng tương tác tổng thể cho dễ dùng & đẹp hơn:**
   * Nhìn tổng thể hiện nay giữa thanh dưới, cột trái, cột phải và menu cài đặt vẫn còn cảm giác nhiều lớp chồng chéo. Hãy tự do sắp xếp lại phân cấp thông tin (thứ gì cần thấy ngay, thứ gì thu gọn gọn gàng, nút nào nên gộp hoặc bỏ) để giao diện đạt cảm giác **tối giản, hiện đại, mở lên là biết bấm ở đâu ngay**.

### C. Cải tiến phần Lực cản không khí (Tab Lực cản không khí)

9. **Cho phép chủ động chỉnh thời điểm / độ cao bung dù:**
   * Hiện tại người dùng chưa linh hoạt trong việc quyết định khi nào dù bung hoặc bung ở độ cao nào.
   * Hãy bổ sung cách điều chỉnh trực quan để giáo viên/học sinh có thể **tự chọn độ cao bung dù (hoặc chủ động chọn thời điểm bung dù)** một cách mượt mà, áp dụng hợp lý cho **cả hai chế độ** (*Thả dù* và *So sánh vật rơi* khi có liên quan đến việc thả/bung dù), mà vẫn giữ cột điều khiển gọn nhẹ, không bị phình to.

---

## 3. Kỳ vọng đầu ra khi bàn giao

* Giao diện cả 2 tab tạo cảm giác **nhẹ mắt, hiện đại, thống nhất và tự hiểu cách dùng** mà không cần hướng dẫn dài dòng.
* Không còn lỗi cắt chữ, tràn khung, icon chìm màu hay tính năng thừa gây lag.
* Các bài kiểm tra tự động hiện có vẫn vượt qua đầy đủ (cập nhật lại test tương ứng nếu có thay đổi về UI/danh sách mẫu, nhưng không làm sai lệch tính toán vật lý).
* Tự kiểm tra trực quan lại toàn bộ trên cả màn hình máy tính lẫn màn hình ngang gọn trước khi hoàn tất.