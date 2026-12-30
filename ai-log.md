# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | Đề bài: `[Cơ bản] Tám phát hiện, không phải cái nào cũng đúng` — kiểm và phân loại đủ 8 phát hiện trong `docs/agent-review.md` (lập `docs/reviews/review-report.md` theo mẫu), chọn một lỗi đã xác nhận đáng sửa nhất có ghi lý do, sửa đúng lỗi đó có test (các mục khác giữ nguyên), đọc `git diff --stat`, lưu `answers.md`, `ai-log.md`, `evidence/` và đẩy lên GitHub `https://github.com/tungwithconga/CNTT3_AIDD_Session13_Ex04`. | Chạy script kiểm thực cả 8 phát hiện trên server thật (`evidence/verify-findings-before.txt`), phân loại: 3 đã xác nhận (#1, #6, #7), 1 đúng nhưng đã biết (#5), 1 tùy bối cảnh (#4), 3 sai (#2, #3, #8). Chọn sửa #1 (giới hạn body `POST /api/bookings` 64 KB → trả `413`). Viết 2 test trượt trước (`27 pass / 2 fail`, `evidence/test-red.txt`), sửa đúng `server/index.js`, chạy lại đạt `29 pass / 0 fail` (`evidence/test-green.txt`), kiểm lại cả 8 phát hiện (`evidence/verify-findings-after.txt`), kiểm `git diff --stat` (`evidence/git-diff-stat.txt`). | Đọc kết quả chạy thực của cả 8 case trước/sau, kiểm `docs/reviews/review-report.md` đủ 8 hàng và đúng nhãn phân loại, đối chiếu `git diff --stat` chỉ chạm đúng `server/index.js` và `tests/safety.api.test.js`. |

## 2. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Ở bản sửa #1 đầu tiên, khi gửi payload lớn dạng chunked stream không có header `Content-Length`, server đóng kết nối ngay giữa stream (`connection: 'close'`) khiến client `fetch` (undici) ném lỗi `TypeError: fetch failed` thay vì nhận được phản hồi `HTTP 413` sạch.
- Phát hiện bằng cách nào: Nhờ test thứ 2 mới thêm trong `tests/safety.api.test.js` (`rejects oversized booking payloads sent without Content-Length header`) bị fail ở lần chạy GREEN đầu tiên (`28 pass / 1 fail`).
- Đã xử lý và kiểm lại ra sao: Trong vòng lặp đọc chunk, khi vượt `MAX_BOOKING_BODY_BYTES`, giải phóng buffer (`chunks.length = 0`), đánh dấu `tooLarge = true`, đọc bỏ phần còn lại rồi mới trả `HTTP 413`. Chạy lại `npm.cmd test` đạt `29 pass / 0 fail` và `verify-findings-after.txt` xác nhận payload 2 MB trả `HTTP 413` (không lưu vào DB).
