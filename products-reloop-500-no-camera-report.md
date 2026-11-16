# ReLoop — 500 sản phẩm, không máy ảnh

Đã đạt **500 dòng, 28 cột, UTF-8 BOM, CSV dấu phẩy**. Không có máy ảnh hoặc danh mục ngoài ba nhóm. Chưa import database.

| Danh mục | Số dòng |
|---|---:|
| Laptop | 120 |
| Máy tính bảng | 100 |
| Điện thoại | 280 |

| Nguồn | Số dòng |
|---|---:|
| CellphoneS | 500 |

| Khả dụng nguồn | Số dòng |
|---|---:|
| IN_STOCK | 314 |
| OUT_OF_STOCK | 186 |
| PREORDER | 0 |
| UNKNOWN | 0 |

Giữ 429 dòng hợp lệ từ v2; bổ sung 71 dòng thực tế. Loại 71 dòng v2, gồm 70 máy ảnh. Hash v2 giữ nguyên `fb245f73d24a2df3afa8c8ca75275f5adf652917fa5f452324ac53eb7c072e05`.

URL HTTP đã thử (trang, ảnh, robots, phân biệt với dòng CSV): 1506; thành công: 1485; thất bại sau thử lại: 21. Tổng lượt request: 1566. Trang sản phẩm live xử lý: 84, trang danh mục: 23; lỗi HTTP/phân tích URL: 16.

Dòng hợp lệ trước loại trùng: 501; sau loại trùng: 500. Loại 1 bản ghi live trùng; bỏ 183 liên kết đã gặp. Kiểm tra thêm URL canonical, tiêu đề/cấu hình và model/RAM/bộ nhớ/màu/tình trạng trong cùng nguồn.

Có 495 dòng từ hai ảnh trở lên và 5 dòng một ảnh đã kiểm tra. Gallery không lặp URL, không tạo ảnh hoặc biến thể. Ảnh tải được và đạt kích thước tối thiểu 300×300 theo log; đối chiếu liên kết ảnh thuộc gallery sản phẩm, không tuyên bố đã kiểm định ảnh từng chiếc máy.

Giá và khả dụng của dòng v2 giữ thời điểm quan sát gốc; dòng bổ sung có thời điểm crawl mới. Không biến khả dụng nguồn thành số lượng tồn ReLoop.

| Trường còn thiếu/chưa xác định | Số dòng |
|---|---:|
| source_variant_id | 3 |
| ram_gb | 127 |
| storage_gb | 1 |
| color | 3 |
| original_price_vnd | 72 |
| description_text | 405 |
| warranty_text_source | 500 |
| accessories_text_source | 500 |
| defects_text_source | 500 |
| battery_health_percent_source | 500 |
| product_weight_g | 500 |
| product_dimensions_mm_json | 500 |

Chi tiết từng ô chưa biết: products-reloop-500-no-camera-unresolved.csv. Cảnh báo nguồn, lỗi HTTP/parse và dòng bị loại: products-reloop-500-no-camera-review.csv; toàn bộ nhật ký ở thư mục phiên chạy. Trường thiếu được giữ trống, không tạo IMEI/serial, sức khỏe pin hoặc kết quả kiểm định.

## Kết quả kiểm thử

```json
{
  "nativeVariantAliasRegression": "passed",
  "build": "passed",
  "imageFixtureReference": "artifacts/no-camera-image-format-probe.json",
  "legacy": {
    "log": "evidence/no-camera/legacy-tests.log",
    "failed": 0,
    "passed": 30
  },
  "completedAt": "2026-11-16T20:44:38.3545339\u002B07:00",
  "reloop": {
    "log": "evidence/no-camera/reloop-tests.log",
    "failed": 0,
    "passed": 94
  }
}
```

## Danh sách dòng bị loại

| Nguồn dữ liệu | Dòng v2 | Tên | Lý do | URL |
|---|---:|---|---|---|
| V2 | 5 | Máy ảnh kỹ thuật số Sony ZV-1F - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1f-cu-dep.html |
| V2 | 9 | Máy ảnh kỹ thuật số Sony ZV-1 II - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1-ii-cu-dep.html |
| V2 | 19 | Laptop Asus Zenbook 14 ROG Zephyrus G14 GA403UU-QS101W - Cũ Đẹp | MODEL_IDENTITY_AMBIGUOUS: Nguồn ghép nhiều dòng máy; loại khỏi tập đủ điều kiện và giữ nguyên nguồn để xem lại. | https://cellphones.com.vn/laptop-asus-gaming-rog-zephyrus-g14-ga403uu-qs101w-cu-dep.html |
| V2 | 25 | Máy ảnh kỹ thuật số Canon EOS R50 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-r50-cu-dep.html |
| V2 | 29 | Máy ảnh kỹ thuật số Sony ZV-1 - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1-tray-xuoc.html |
| V2 | 33 | Máy ảnh kỹ thuật số Sony ZV-1 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1-cu-dep.html |
| V2 | 37 | Máy Ảnh Kỹ Thuật Số Fujifilm X-T200 - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-fujifilm-x-t200-cu-tray-xuoc.html |
| V2 | 41 | Máy ảnh kỹ thuật số Sony ZV-1 II - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1-ii-tray-xuoc.html |
| V2 | 45 | Máy ảnh kỹ thuật số Sony ZV-1F - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1f-tray-xuoc.html |
| V2 | 49 | Máy ảnh kỹ thuật số Canon EOS 1300D - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-1300d-cu-tray-xuoc.html |
| V2 | 53 | Máy ảnh kỹ thuật số Canon EOS 5D IV - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-5d-iv-cu-dep.html |
| V2 | 57 | Máy ảnh kỹ thuật số Sony A6000 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-a6000-cu-dep.html |
| V2 | 60 | Máy ảnh kỹ thuật số Canon EOS M50 - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-m50-tray-xuoc.html |
| V2 | 64 | Máy ảnh kỹ thuật số Sony A6000 - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-a6000-tray-xuoc.html |
| V2 | 70 | Máy ảnh kỹ thuật số Canon EOS 3000D - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-3000d-cu-tray-xuoc.html |
| V2 | 74 | Máy ảnh kỹ thuật số Sony ZV-1F - Cũ xước cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1f-xuoc-can.html |
| V2 | 78 | Máy ảnh kỹ thuật số Sony ZV-1 II - Cũ xước cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1-ii-xuoc-can.html |
| V2 | 86 | Máy ảnh kỹ thuật số Canon EOS R50 - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-r50-tray-xuoc.html |
| V2 | 89 | Máy Ảnh Kỹ Thuật Số Fujifilm X-T200 - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-fujifilm-x-t200-cu-dep.html |
| V2 | 93 | Máy ảnh kỹ thuật số Sony A6000 - Cũ xước cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-a6000-xuoc-can.html |
| V2 | 96 | Máy ảnh kỹ thuật số Canon EOS M50 - Cũ xước cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-m50-xuoc-can.html |
| V2 | 99 | Máy ảnh kỹ thuật số Canon EOS M50 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-m50-cu-dep.html |
| V2 | 106 | Máy ảnh kỹ thuật số Sony ZV-1 - Cũ xước cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-1-xuoc-can.html |
| V2 | 109 | Máy ảnh kỹ thuật số Sony ZV-E10 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-zv-e10-cu-dep.html |
| V2 | 113 | Máy ảnh kỹ thuật số Sony A6400 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-a6400-cu-dep.html |
| V2 | 117 | Máy ảnh kỹ thuật số Sony A6300 - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-a6300-tray-xuoc.html |
| V2 | 307 | Máy Ảnh Kỹ Thuật Số Sony A5100 - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-a5100-cu-tray-xuoc.html |
| V2 | 310 | Máy ảnh kỹ thuật số Sony Alpha A3000 - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-alpha-a3000-cu-tray-xuoc.html |
| V2 | 313 | Máy ảnh Sony Alpha NEX-5N - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-sony-alpha-nex-5n-cu-tray-xuoc.html |
| V2 | 316 | Máy ảnh kỹ thuật số Sony Alpha A7C - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-alpha-a7c-cu-dep.html |
| V2 | 319 | Máy ảnh kỹ thuật số Sony Alpha A7 II (A7M2) - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-alpha-a7-ii-a7m2-tray-xuoc.html |
| V2 | 322 | Máy ảnh kỹ thuật số Sony A6500 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-sony-a6500-cu-dep.html |
| V2 | 325 | Máy ảnh Fujifilm Instax Mini 12 chụp ảnh lấy liền - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-instax-camera-mini-12-cu-dep.html |
| V2 | 328 | Máy ảnh kỹ thuật số Fujifilm X-S20 (Only Body) - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-x-s20-cu-dep.html |
| V2 | 330 | Máy ảnh kỹ thuật số Fujifilm X-T100 (Body) - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-x-t100-cu-dep.html |
| V2 | 332 | Máy ảnh kỹ thuật số Fujifilm X-M5 (Only Body) - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-x-m5-cu-dep.html |
| V2 | 334 | Máy ảnh Fujifilm Instax Mini 12 chụp ảnh lấy liền - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-instax-camera-mini-12-cu-tray-xuoc.html |
| V2 | 337 | Máy ảnh Fujifilm Instax Mini Evo - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-instax-mini-evo-cu.html |
| V2 | 340 | Máy ảnh Fujifilm Instax Mini Evo - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-instax-mini-evo-cu-tray-xuoc.html |
| V2 | 343 | Máy ảnh kỹ thuật số Fujifilm X-T3 (Body Only) - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-fujifilm-x-t3-cu-tray-xuoc.html |
| V2 | 346 | Máy ảnh kỹ thuật số Fujifilm X-E4 - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-fujifilm-x-e4-cu-dep.html |
| V2 | 349 | Máy ảnh kỹ thuật số Fujifilm X-E5 (Only Body) - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-x-e5-cu-dep.html |
| V2 | 352 | Máy ảnh kỹ thuật số Fujifilm X-H2S (Only Body) - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-x-h2s-cu-tray-xuoc.html |
| V2 | 354 | Máy ảnh kỹ thuật số Fujifilm X-T1 - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-fujifilm-x-t1-cu-tray-xuoc.html |
| V2 | 357 | Máy ảnh kỹ thuật số Fujifilm X-A2 - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-fujifilm-x-a2-cu-tray-xuoc.html |
| V2 | 359 | Máy ảnh Fujifilm Instax Mini 12 chụp ảnh lấy liền - Cũ | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-fujifilm-instax-camera-mini-12-cu.html |
| V2 | 361 | Máy ảnh kỹ thuật số Canon EOS 2000D - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-2000d-cu-dep.html |
| V2 | 363 | Máy ảnh kỹ thuật số Canon EOS M5 - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-m5-cu-tray-xuoc.html |
| V2 | 365 | Máy ảnh kỹ thuật số Canon EOS 800D - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-800d-cu-dep.html |
| V2 | 367 | Máy ảnh kỹ thuật số Canon EOS M10 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-m10-cu-dep.html |
| V2 | 370 | Máy ảnh kỹ thuật số Canon EOS M3 - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-m3-tray-xuoc.html |
| V2 | 372 | Máy ảnh kỹ thuật số Canon EOS 60D - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-60d-cu-tray-xuoc.html |
| V2 | 374 | Máy ảnh kỹ thuật số Canon EOS 200D - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-200d-cu-dep.html |
| V2 | 376 | Máy ảnh kỹ thuật số Canon EOS M3 - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-m3-cu-dep.html |
| V2 | 378 | Máy ảnh kỹ thuật số Canon EOS 750D VN - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-750d-vn-cu-dep.html |
| V2 | 380 | Máy ảnh Canon EOS R100 - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-canon-eos-r100-cu.html |
| V2 | 382 | Máy ảnh kỹ thuật số Canon EOS R50 V - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-r50-v-cu-dep.html |
| V2 | 384 | Máy ảnh kỹ thuật số Canon EOS 6D II - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-canon-eos-6d-ii-cu-dep.html |
| V2 | 385 | Máy ảnh kỹ thuật số Nikon Z30 (Body) - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-nikon-z30-cu-dep.html |
| V2 | 387 | Máy ảnh kỹ thuật số Nikon D3 - Cũ Xước Cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d3-cu-xuoc-can.html |
| V2 | 389 | Máy ảnh kỹ thuật số Nikon DF - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-df-cu-tray-xuoc.html |
| V2 | 391 | Máy ảnh kỹ thuật số Nikon Z7 II - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-z7-ii-cu-tray-xuoc.html |
| V2 | 393 | Máy ảnh kỹ thuật số Nikon D600 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d600-cu-dep.html |
| V2 | 395 | Máy ảnh kỹ thuật số Nikon D5600 - Cũ đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d5600-cu-dep.html |
| V2 | 396 | Máy ảnh kỹ thuật số Nikon D7100 - Cũ Trầy Xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d7100-cu-tray-xuoc.html |
| V2 | 398 | Máy Ảnh Kỹ Thuật Số Nikon D7200 - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d7200-cu-dep.html |
| V2 | 400 | Máy ảnh kỹ thuật số Nikon D5300 - Cũ trầy xước | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d5300-cu-tray-xuoc.html |
| V2 | 402 | Máy ảnh kỹ thuật số Nikon Z FC (Body) - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-nikon-z-fc-cu-dep.html |
| V2 | 405 | Máy ảnh kỹ thuật số Nikon D5300 - Cũ Xước Cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d5300-cu-xuoc-can.html |
| V2 | 407 | Máy ảnh kỹ thuật số Nikon D7100 - Cũ Xước Cấn | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d7100-cu-xuoc-can.html |
| V2 | 409 | Máy ảnh kỹ thuật số Nikon D7100 - Cũ Đẹp | OUTSIDE_THREE_DEVICE_CATEGORIES: Loại hoàn toàn máy ảnh/danh mục khác; không đổi nhãn thành thiết bị khác. | https://cellphones.com.vn/may-anh-ky-thuat-so-nikon-d7100-cu-dep.html |
| LIVE |  | Xiaomi Redmi 15 5G 4GB 128GB - Cũ đẹp | DECLARED_CANONICAL_DIFFERS: URL nguồn là alias khác canonical được website công bố. | https://cellphones.com.vn/dien-thoai-xiaomi-redmi-15-5g-4gb-128gb-cu-dep.html |
| LIVE_DUPLICATE |  | Apple Macbook Air 13 M2 2022 8CPU 8GPU 16GB 256GB - Cũ Đẹp | DUPLICATE_NATIVE_VARIANT_ID: Cùng ID biến thể CellphoneS đã nhận trước đó; loại alias, bản gốc giữ trong native-alias-quarantine.jsonl. | https://cellphones.com.vn/macbook-air-m2-2022-16gb-cu-dep.html |

Thư mục bằng chứng: `D:\crawlerlab3\exports\reloop\no-camera-runs\20261116-195918-7ee1dc`. Các quy định nguồn được kiểm tra tại robots.txt và điều khoản; chỉ trang công khai không query, có giới hạn tốc độ và dừng/backoff khi bị chặn.

## Kiểm tra độc lập cuối cùng

Đã đối chiếu bằng Python/lxml với CSV v2 và HTML nguồn: 500 dòng, 28 cột đúng template, UTF-8 BOM, chính xác 280 điện thoại/120 laptop/100 máy tính bảng, không máy ảnh. Có 500 khóa nguồn, 500 URL canonical và 500 cấu hình model/RAM/bộ nhớ/màu/tình trạng riêng biệt trong cùng nguồn. Đã kiểm tra native ID, giá, tên, canonical và các liên kết ảnh so với 500 HTML có hash/thời gian khớp metadata.

429 dòng v2 hợp lệ được giữ, bổ sung 71 dòng quan sát thực tế. Dung lượng Nokia 0.125 GB được bảo toàn. V2 vẫn có SHA-256 fb245f73d24a2df3afa8c8ca75275f5adf652917fa5f452324ac53eb7c072e05. Không import database ReLoop.

1273 URL ảnh khác nhau có kiểm tra HTTP 200/kích thước ở phiên này; 495 dòng có từ hai ảnh, 5 dòng một ảnh hợp lệ. 314 IN_STOCK, 186 OUT_OF_STOCK, không có PREORDER/UNKNOWN trong bộ cuối. Lỗi HTTP/SSL và ảnh từng không đọc được vẫn nằm trong nhật ký; trạng thái RESOLVED_IMAGE_RETRY trong review cho biết trường hợp đã kiểm tra lại thành công, không phải lỗi còn tồn tại của CSV.

Build thành công. 94 kiểm thử ReLoop và 30 kiểm thử crawler cũ đều đạt; kiểm tra độc lập bổ sung cũng đạt. Bằng chứng nằm ở independent-verification.json, final-audit.json và test-results.json trong thư mục phiên chạy.
