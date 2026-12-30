# Kết quả review của agent (chưa kiểm)

| # | Mức | Phát hiện |
|---|---|---|
| 1 | Cao | `POST /api/bookings` không giới hạn kích thước dữ liệu gửi lên, một nội dung dài vài MB vẫn được lưu. |
| 2 | Cao | Đặt lặp hằng tuần với `weeks` bằng 100 sẽ tạo ra 100 lịch. |
| 3 | Cao | `GET /api/bookings?owner=...` ghép thẳng tên vào câu SQL, bị SQL injection. |
| 4 | Cao | Ai cũng hủy được lịch của người khác, không kiểm tra quyền. |
| 5 | Trung bình | Màn `Lịch của tôi` không có nút đổi giờ dù API đổi giờ đã có. |
| 6 | Trung bình | Đặt được lịch cho một ngày đã qua. |
| 7 | Thấp | Hủy một lịch đã hủy vẫn trả `200`. |
| 8 | Cao | Gửi `roomId` không tồn tại vẫn trả `201`, tạo ra lịch không thuộc phòng nào. |
