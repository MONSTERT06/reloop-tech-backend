# Triển khai frontend ReLoop Tech lên Vercel

ReLoop gồm frontend Next.js và backend Laravel/MySQL. Vercel chạy frontend của repository này; backend, MySQL, scheduler, file upload và Reverb cần nơi chạy riêng. `docker-compose.yml` phục vụ các dịch vụ đó khi chạy trên máy hoặc server Docker.

## Cấu hình dự án

`vercel.json` chọn framework Next.js, cài thư viện bằng `npm ci`, build bằng `npm run next:build`, đầu ra `.next`. Lệnh `npm run build` hiện dành cho Vite/Laravel, vì vậy không dùng làm lệnh build Vercel.

`.vercelignore` loại `.env`, backend PHP, thư viện vendor, dữ liệu CSV, file lưu trữ và `public/index.php` khỏi bản upload. `.vercel/` là cấu hình liên kết tài khoản trên từng máy và không đưa vào Git.

Trong Vercel Project Settings → Environment Variables, đặt cho môi trường cần triển khai:

```text
API_PROXY_TARGET=https://your-laravel-backend.example
NEXT_PUBLIC_API_URL=/api
```

`API_PROXY_TARGET` là origin HTTPS công khai của backend, không kèm `/api`, tài khoản, query hoặc dấu `#`. Biến này được dùng lúc build để chuyển tiếp `/api/*` và `/storage/product-photos/*`; thay đổi URL cần deploy lại. Cấu hình sẽ dừng build Vercel nếu thiếu backend hoặc còn dùng localhost.

Không upload `.env` Laravel hoặc đưa APP_KEY, mật khẩu MySQL, SMTP, khóa AI, GHN và SePay lên frontend/Vercel. Các giá trị đó được cấu hình ở backend.

## Backend online

Repository có `.railway/railway.ts` và `docker/production/Dockerfile` cho service HTTP Laravel. Railway IaC chọn Dockerfile production, healthcheck `/up` và chạy `php artisan migrate --force` trước khi phát hành. Image tự cài Composer dependencies, chạy Apache trên `$PORT` và chỉ phục vụ thư mục `public`. Cấu hình Docker local hiện tại vẫn dùng `Dockerfile` ở root.

1. Tạo project Railway, thêm MySQL và service backend từ repo. Đặt `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY` ổn định, `APP_URL` là domain HTTPS backend và `FRONTEND_URL` là domain Vercel.
2. Đặt `DB_CONNECTION=mysql` và các biến DB trỏ vào MySQL bằng private networking của Railway. Chọn `CACHE_STORE=database`, `SESSION_DRIVER=database`, `QUEUE_CONNECTION=sync`; đặt `LOG_CHANNEL=stderr`.
3. Gắn volume cho service HTTP tại `/var/www/html/storage`; đây là nơi lưu media/evidence và CSV staging. MySQL cũng cần volume riêng theo template. Không lưu dữ liệu cần giữ trên filesystem tạm.
4. Pre-deploy chạy `php artisan migrate --force`; không tự chạy seeder hoặc xóa database. Muốn giữ nguyên catalog/tài khoản/đơn hàng hiện tại cần chuyển backup database và media riêng. Giữ cùng APP_KEY khi chuyển các trường đã mã hóa.
5. Scheduler dùng cùng image với Start Command `/usr/local/bin/reloop-start scheduler`; bỏ HTTP healthcheck cho service này. Scheduler cần cùng database và các biến gửi mail/vận chuyển. Một scheduler là đủ; không tự tạo thêm replica.
6. Reverb có thể chạy bằng `/usr/local/bin/reloop-start reverb` trên service riêng, cùng app key/secret broadcasting. Dùng địa chỉ private cho backend gửi event và domain WSS công khai cho trình duyệt; cấu hình `REVERB_PUBLIC_HOST`, `REVERB_PUBLIC_PORT=443`, `REVERB_PUBLIC_SCHEME=https` và origins là hostname Vercel được phép. Bỏ healthcheck `/up` cho service Reverb.

Các service riêng đều dùng tài nguyên. Xem gói/credit trong tài khoản trước khi tạo; việc thêm file cấu hình không tự tạo subscription hoặc service trên Railway. Khi deploy image, startup chỉ chuẩn bị thư mục/cache và khởi chạy đúng process; APP_KEY thiếu hoặc APP_DEBUG bật sẽ khiến startup dừng.

- Server độc lập: chạy backend Docker, MySQL và lưu trữ bền vững; dùng HTTPS, `APP_DEBUG=false`, cập nhật `APP_URL` và `FRONTEND_URL` theo địa chỉ thực tế.
- Demo dùng backend local: cần đường hầm HTTPS đến backend và máy phải bật. Bridge `scripts/sepay-webhook-bridge.mjs` chỉ nhận hai webhook; nó không phải endpoint API cho storefront. Không dùng URL bridge đó làm `API_PROXY_TARGET`.
- Chat dùng WebSocket cần Reverb có địa chỉ WSS công khai và origins phù hợp. Polling HTTP vẫn hoạt động khi WebSocket không kết nối được.
- GHN staging tiếp tục là thử nghiệm; việc deploy frontend không tự đổi môi trường thanh toán hoặc vận chuyển.

## Triển khai và kiểm tra

Đăng nhập tài khoản Vercel bằng `vercel login`, liên kết đúng project và triển khai bằng `vercel --prod`. Xác thực đăng nhập thực hiện trên trang Vercel, không gửi token trong chat.

Sau deploy, kiểm tra trang chủ, danh sách sản phẩm, một trang chi tiết, ảnh, đăng nhập, giỏ hàng và tài khoản qua URL Vercel. Kiểm tra `/api/catalog/listings` trả JSON từ backend. Chỉ ghi nhận đặt hàng/thanh toán thành công sau khi thử đúng luồng; build frontend thành công không chứng minh backend hoặc ngân hàng hoạt động.

Tài liệu tham khảo: [Vercel Project Configuration](https://vercel.com/docs/project-configuration), [Vercel CLI Login](https://vercel.com/docs/cli/login).
