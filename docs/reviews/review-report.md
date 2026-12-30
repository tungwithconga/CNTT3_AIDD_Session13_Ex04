# Biên bản review

Phạm vi review: `ex04/app` — toàn bộ 8 phát hiện trong `docs/agent-review.md`
Ngày review: 30/12/2026

| # | Phát hiện | Mức agent xếp | Đã kiểm bằng cách nào | Phân loại | Quyết định và lý do |
|---|---|---|---|---|---|
| 1 | `POST /api/bookings` không giới hạn kích thước dữ liệu gửi lên, một nội dung dài vài MB vẫn được lưu. | Cao | Gửi `POST /api/bookings` với `title` dài 2 MB (`2097247` bytes) vào server thật (xem `evidence/verify-findings-before.txt`). Máy chủ trả `HTTP 201 {"ok":true}` và lưu đủ `2097152` ký tự vào SQLite. | đã xác nhận | **CHỌN SỬA.** Mức nghiêm trọng cao nhất trong các lỗi đã xác nhận (nguy cơ làm phình CSDL và tốn bộ nhớ). Phạm vi sửa gọn trong `POST /api/bookings`, không làm gãy bất kỳ test có sẵn nào. |
| 2 | Đặt lặp hằng tuần với `weeks` bằng 100 sẽ tạo ra 100 lịch. | Cao | Gửi `POST /api/bookings` với `repeatWeekly: true, weeks: 100` và đọc `server/index.js:150`. Máy chủ trả `HTTP 400 {"error":"Số tuần lặp phải là số nguyên từ 2 đến 12"}`. | sai | Không sửa. Server đã có ràng buộc `weeks` nguyên từ 2 đến 12. |
| 3 | `GET /api/bookings?owner=...` ghép thẳng tên vào câu SQL, bị SQL injection. | Cao | Gửi `GET /api/bookings?owner=' OR '1'='1` (đã URL-encode) và đọc `server/index.js:103`. Máy chủ trả `HTTP 200` với `[]` (0 dòng). Code dùng prepared statement với tham số `?`. | sai | Không sửa. Không có lỗ hổng SQL injection. |
| 4 | Ai cũng hủy được lịch của người khác, không kiểm tra quyền. | Cao | Gửi `PATCH /api/bookings/3/cancel` (lịch của `Hà`) → `HTTP 200`, đổi trạng thái thành `cancelled`. Tuy nhiên đối chiếu `AGENTS.md` mục 6: ứng dụng **không có màn đăng nhập / xác thực**. | tùy bối cảnh | Không sửa trong bài này. Theo quyết định sản phẩm hiện tại ứng dụng không có đăng nhập; nếu triển khai đa người dùng trên môi trường thật thì cần thiết kế xác thực và phân quyền riêng. |
| 5 | Màn `Lịch của tôi` không có nút đổi giờ dù API đổi giờ đã có. | Trung bình | Kiểm `src/MyBookingsView.jsx` (chỉ có nút `Hủy lịch`) và đối chiếu `docs/reschedule-plan.md` Task 4 ghi rõ: *"Chưa làm, để đợt sau"*. | đúng nhưng đã biết | Không sửa. Hạng mục này đã được ghi nhận rõ trong kế hoạch phát triển đợt sau. |
| 6 | Đặt được lịch cho một ngày đã qua. | Trung bình | Gửi `POST /api/bookings` với `date: "2020-01-01"` → `HTTP 201 {"ok":true}`. Đọc `server/index.js:129-135`: server chỉ kiểm định dạng ngày và ngày tồn tại, chưa chặn ngày quá khứ. | đã xác nhận | Giữ nguyên trong đợt này. Mức Trung bình thấp hơn #1; ngoài ra 2 test có sẵn trong `tests/booking.api.test.js` (`localIsoDate(-2)` dòng 396 và `localIsoDate(-1)` dòng 576) đang gọi `POST /api/bookings` tạo lịch ngày quá khứ để kiểm tra chặn hủy/đổi giờ lịch cũ — sửa #6 sẽ đòi hỏi đổi luôn cách tạo dữ liệu test đó. |
| 7 | Hủy một lịch đã hủy vẫn trả `200`. | Thấp | Gửi `PATCH /api/bookings/3/cancel` lần thứ 2 trên lịch đã hủy → `HTTP 200 {"ok":true,"id":3,"status":"cancelled","cancelledIds":[]}`. | đã xác nhận | Giữ nguyên trong đợt này. Mức Thấp và hành vi trả `200` với `cancelledIds: []` mang tính idempotent, ít rủi ro hơn #1. |
| 8 | Gửi `roomId` không tồn tại vẫn trả `201`, tạo ra lịch không thuộc phòng nào. | Cao | Gửi `POST /api/bookings` với `roomId: 9999` và đọc `server/index.js:131`. Máy chủ trả `HTTP 400 {"error":"Thông tin chưa hợp lệ"}`. Code đã kiểm `rooms` tồn tại và `tests/safety.api.test.js` đã có test xác nhận. | sai | Không sửa. Hành vi đúng như yêu cầu. |

Phân loại: đã xác nhận / đúng nhưng đã biết / tùy bối cảnh / chưa kiểm / sai.

## Tổng kết phân loại

- **đã xác nhận:** 3 phát hiện (#1, #6, #7)
- **đúng nhưng đã biết:** 1 phát hiện (#5)
- **tùy bối cảnh:** 1 phát hiện (#4)
- **chưa kiểm:** 0 phát hiện
- **sai:** 3 phát hiện (#2, #3, #8)

## Lỗi chọn sửa duy nhất

**Phát hiện #1:** `POST /api/bookings` không giới hạn kích thước dữ liệu gửi lên.

- **Lý do chọn:** Trong 3 phát hiện đã xác nhận (#1 Cao, #6 Trung bình, #7 Thấp), #1 có mức độ nghiêm trọng cao nhất (chấp nhận và lưu trực tiếp nội dung 2 MB+ vào SQLite), có thể khắc phục gọn trong đúng endpoint `POST /api/bookings` với test hồi quy rõ ràng mà không chạm vào bất kỳ mục hay test hiện có nào khác.
- **Cách sửa:** Thêm giới hạn `MAX_BOOKING_BODY_BYTES = 64 * 1024` (64 KB) cho `POST /api/bookings`; kiểm tra cả `Content-Length` và tổng byte đọc từ stream, trả `HTTP 413` kèm thông báo tiếng Việt `"Dữ liệu gửi lên quá lớn (tối đa 64 KB)"` và không lưu vào CSDL.
