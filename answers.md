# Báo cáo Bài tập 04 — Tám phát hiện, không phải cái nào cũng đúng

## 1. Biên bản kiểm và phân loại đủ 8 phát hiện

Chi tiết đầy đủ theo mẫu nằm tại [docs/reviews/review-report.md](docs/reviews/review-report.md).

Tóm tắt nhanh:
- **đã xác nhận (3):** #1 (không giới hạn kích thước body ở `POST /api/bookings`), #6 (đặt được lịch ngày đã qua), #7 (hủy lịch đã hủy vẫn trả `200`).
- **đúng nhưng đã biết (1):** #5 (chưa có nút đổi giờ trên màn `Lịch của tôi` — ghi trong `docs/reschedule-plan.md` Task 4: *"Chưa làm, để đợt sau"*).
- **tùy bối cảnh (1):** #4 (ai cũng hủy được lịch người khác — `AGENTS.md` mục 6 quy định ứng dụng không có đăng nhập).
- **chưa kiểm (0).**
- **sai (3):** #2 (`weeks = 100` đã bị chặn `400`), #3 (`GET /api/bookings?owner=...` dùng prepared statement `?`, không bị SQL injection), #8 (`roomId = 9999` đã bị chặn `400`).

Bằng chứng chạy thực trước khi sửa: [evidence/verify-findings-before.txt](evidence/verify-findings-before.txt).

## 2. Lỗi đã xác nhận đáng sửa nhất

- **Chọn:** Phát hiện **#1** (`POST /api/bookings` không giới hạn kích thước dữ liệu gửi lên).
- **Lý do:**
  1. Có mức nghiêm trọng **Cao** nhất trong 3 lỗi đã xác nhận (đã tái hiện gửi `title` dài 2 MB → `HTTP 201`, SQLite lưu nguyên `2097152` ký tự).
  2. Khắc phục gọn trong `POST /api/bookings`, không làm gãy test có sẵn (khác với #6 — hiện 2 test trong `tests/booking.api.test.js` ở dòng 396 và 576 đang dùng `POST /api/bookings` với ngày quá khứ để tạo dữ liệu test; khác với #7 chỉ ở mức Thấp và mang tính idempotent).

## 3. Kết quả sửa theo TDD & kiểm tra phạm vi (`git diff --stat`)

- **Test trượt trước (RED):** thêm 2 test trong `tests/safety.api.test.js` (kiểm payload 100 KB có `Content-Length` và gửi dạng chunked stream không có `Content-Length`) → `27 pass / 2 fail` ([evidence/test-red.txt](evidence/test-red.txt)).
- **Sửa tối thiểu (`server/index.js`):** thêm `MAX_BOOKING_BODY_BYTES = 64 * 1024`, kiểm tra cả `Content-Length` và tổng byte đọc từ stream, trả `HTTP 413` kèm thông báo tiếng Việt `"Dữ liệu gửi lên quá lớn (tối đa 64 KB)"` và không lưu vào CSDL.
- **Test xanh (GREEN):** `29 pass / 0 fail` ([evidence/test-green.txt](evidence/test-green.txt)).
- **Chạy lại đủ 8 phép thử ([evidence/verify-findings-after.txt](evidence/verify-findings-after.txt)):** #1 đã trả `HTTP 413` (lưu `0` ký tự); 7 phát hiện còn lại giữ nguyên hành vi ban đầu.

Kết quả `git diff --stat` (so với commit gốc `7a9771e`):

```text
 server/index.js          | 24 ++++++++++++++++++++++--
 tests/safety.api.test.js | 35 +++++++++++++++++++++++++++++++++++
 2 files changed, 57 insertions(+), 2 deletions(-)
```

**Kết luận phạm vi:** Không có file mã nguồn hay test nào bị đổi ngoài phạm vi phát hiện #1 (chỉ đúng `server/index.js` và `tests/safety.api.test.js`). Toàn bộ log diff nằm tại [evidence/git-diff-stat.txt](evidence/git-diff-stat.txt).
