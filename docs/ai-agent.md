# ReLoop AI Agent

ReLoop dùng mô hình ngôn ngữ để hiểu và diễn đạt, nhưng dữ liệu và hành động luôn đi qua Laravel. Agent không được truy cập trực tiếp database, khóa API, cổng thanh toán hay đơn vị vận chuyển.

## Luồng xử lý

1. Trợ lý xác định ý định và truy xuất nguồn ReLoop đã duyệt.
2. Công cụ chỉ đọc có thể tìm catalog, so sánh thiết bị hoặc đọc đơn thuộc đúng tài khoản.
3. Công cụ thay đổi dữ liệu chỉ tạo một `assistant_agent_actions` ở trạng thái `PENDING_CONFIRMATION`.
4. Giao diện hiển thị tác động và rủi ro. Khách phải đăng nhập và bấm xác nhận riêng.
5. Laravel kiểm tra lại quyền sở hữu, trạng thái mới nhất và thời hạn 10 phút trước khi thực thi.
6. Kết quả, thời gian và công cụ được ghi lại để quản trị viên kiểm tra.

## Công cụ hiện có

| Công cụ | Quyền | Hành vi |
|---|---|---|
| `catalog.search` | Chỉ đọc | Tìm thiết bị đang niêm yết từ database |
| `catalog.compare` | Chỉ đọc | Chuẩn bị dữ liệu so sánh các máy tìm được |
| `orders.get` | Đọc tài khoản | Chỉ đọc đơn thuộc người dùng đăng nhập |
| `orders.request_cancellation` | Cần xác nhận | Gửi yêu cầu hủy hoặc hủy ngay nếu nghiệp vụ hiện tại cho phép |
| `support.handoff` | Ghi tài khoản | Chuyển ngữ cảnh gần nhất sang hộp thư nhân viên |

## Ranh giới an toàn

- LLM không tự xác nhận thanh toán, hoàn tiền, cộng ví, cấp voucher, đổi giá hay tạo vận đơn thật.
- Xác nhận trong câu chat không thay thế nút xác nhận hành động.
- Hành động hết hạn, không đúng chủ đơn hoặc đã đổi trạng thái sẽ bị từ chối.
- Khóa nhà cung cấp AI chỉ nằm ở backend; payload quản trị không trả khóa ra client.
- Các endpoint thực thi có xác thực Sanctum, role BUYER, rate limit và khóa/idempotency ở lớp nghiệp vụ.

## Mở rộng tiếp theo

Mỗi công cụ ghi dữ liệu mới phải có schema đầu vào cố định, bước xem trước, xác nhận riêng, kiểm tra quyền ở server, idempotency, audit log và kiểm thử race condition. Không cho model gọi trực tiếp service tài chính hoặc logistics.
