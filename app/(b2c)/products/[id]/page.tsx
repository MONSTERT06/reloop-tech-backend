"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Heart,
  Share2,
  ShoppingCart,
  Zap,
  Truck,
  RotateCcw,
  Sparkles,
  Smartphone,
  BatteryCharging,
  Cpu,
  Camera,
  Maximize2,
  Check,
  ChevronRight,
  Info,
  Clock,
  Eye,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// ==========================================
// THÔNG TIN MẪU SẢN PHẨM & PASSPORT KIỂM ĐỊNH
// (Đồng bộ chuẩn App\Models\Listing & GradingPolicy)
// ==========================================

interface InspectionItem {
  id: string;
  component: string;
  subTitle: string;
  status: "PASS" | "REPLACED";
  statusText: string;
  note: string;
  icon: React.ElementType;
}

const INSPECTION_CHECKLIST: InspectionItem[] = [
  {
    id: "screen",
    component: "Màn hình OLED Super Retina XDR",
    subTitle: "Cảm ứng 120Hz ProMotion, TrueTone, Độ sáng",
    status: "PASS",
    statusText: "Zin All - Đạt Chuẩn Xuất Sắc",
    note: "Màn zin nguyên bản xuất xưởng, kính không trầy, hiển thị sáng đều, không điểm chết hay ám ố.",
    icon: Maximize2,
  },
  {
    id: "battery",
    component: "Pin & Chu kỳ sạc",
    subTitle: "Dung lượng thực tế: 91% • Chu kỳ: 284 lần",
    status: "PASS",
    statusText: "Zin All - Pin Đỉnh",
    note: "Pin Zin theo máy chưa từng qua sửa chữa, hỗ trợ tính năng hiệu năng đỉnh, không báo bảo trì.",
    icon: BatteryCharging,
  },
  {
    id: "camera",
    component: "Cụm Camera Trước & Sau",
    subTitle: "Ống kính Tele 3x, Góc siêu rộng, Cảm biến LiDAR",
    status: "PASS",
    statusText: "Zin All - Đạt Chuẩn Xuất Sắc",
    note: "Lấy nét quang học siêu tốc, chống rung OIS ổn định, thấu kính trong veo không hạt bụi hay trầy xước.",
    icon: Camera,
  },
  {
    id: "security",
    component: "FaceID & Cảm biến nhận diện",
    subTitle: "Camera TrueDepth & Cảm biến tiệm cận",
    status: "PASS",
    statusText: "Zin All - Hoạt Động Hoàn Hảo",
    note: "Nhận diện khuôn mặt 3D cực nhạy ở mọi góc độ, quét mở khóa ngay cả trong điều kiện thiếu sáng.",
    icon: ShieldCheck,
  },
  {
    id: "mainboard",
    component: "Mainboard & Vi xử lý A15 Bionic",
    subTitle: "CPU 6 nhân, GPU 5 nhân, Neural Engine 16 nhân",
    status: "PASS",
    statusText: "Zin All - Nguyên Bản 100%",
    note: "Bo mạch chủ chưa từng qua tác động nhiệt/hàn linh kiện, sóng 5G, Wi-Fi 6 và Bluetooth kết nối ổn định.",
    icon: Cpu,
  },
  {
    id: "cosmetic",
    component: "Vỏ máy & Kính lưng",
    subTitle: "Thép không gỉ y tế & Kính Ceramic Shield",
    status: "REPLACED",
    statusText: "Đã Thay Linh Kiện Chuẩn ReLoop",
    note: "Mặt lưng kính sau được kỹ thuật viên ReLoop thay thế bằng linh kiện cao cấp chuẩn Apple (Không ảnh hưởng khả năng kháng nước).",
    icon: Smartphone,
  },
];

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params?.id || "iphone-13-pro-max-128gb";

  // State quản lý sản phẩm
  const [selectedGrade, setSelectedGrade] = useState<"99" | "98" | "95">("99");
  const [selectedImage, setSelectedImage] = useState<number>(0);
  const [isWishlisted, setIsWishlisted] = useState<boolean>(false);
  const [addedToCart, setAddedToCart] = useState<boolean>(false);

  // Dữ liệu mô phỏng theo phân hạng (Adorama & ReLoop Grading System)
  const productData = {
    name: "iPhone 13 Pro Max 128GB",
    color: "Sierra Blue (Xanh Thiên Thanh)",
    sku: `RL-${String(productId).toUpperCase().slice(0, 8)}`,
    passportCode: "PASS-88F92A1B",
    originalPrice: 24990000,
    currentPrice: selectedGrade === "99" ? 15990000 : selectedGrade === "98" ? 14890000 : 13790000,
    batteryHealth: selectedGrade === "99" ? "91%" : selectedGrade === "98" ? "87%" : "84%",
    imeiMasked: "359142••••••819",
    images: [
      {
        url: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?q=80&w=1000&auto=format&fit=crop",
        label: "Mặt trước",
      },
      {
        url: "https://images.unsplash.com/photo-1632661674596-df8be070a5c5?q=80&w=1000&auto=format&fit=crop",
        label: "Mặt lưng",
      },
      {
        url: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?q=80&w=1000&auto=format&fit=crop",
        label: "Cạnh viền thép",
      },
      {
        url: "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?q=80&w=1000&auto=format&fit=crop",
        label: "Cụm camera",
      },
    ],
  };

  const discountPercent = Math.round(
    ((productData.originalPrice - productData.currentPrice) / productData.originalPrice) * 100
  );

  const handleAddToCart = () => {
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-24 pt-6 font-sans text-slate-900 antialiased">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb Navigation */}
        <nav className="mb-6 flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Link href="/" className="hover:text-emerald-600 transition">Trang chủ</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/" className="hover:text-emerald-600 transition">Điện thoại cũ</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-900 font-bold truncate">{productData.name}</span>
        </nav>

        {/* ======================================================== */}
        {/* NỬA TRÊN: GALLERY ẢNH & KHỐI GIÁ / MUA HÀNG */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          
          {/* CỘT TRÁI (7 COLS): IMAGE GALLERY & ACTUAL SHOTS */}
          <div className="space-y-4 lg:col-span-7">
            {/* Ảnh chính to rõ */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="absolute left-4 top-4 z-10 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 shadow-sm">
                  <Eye className="h-3.5 w-3.5 text-emerald-600" />
                  Ảnh Chụp Thực Tế 100%
                </span>
                <span className="rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-mono font-semibold text-white backdrop-blur">
                  IMEI: {productData.imeiMasked}
                </span>
              </div>

              {/* Tag phân hạng góc phải ảnh */}
              <div className="absolute right-4 top-4 z-10">
                {selectedGrade === "99" && (
                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 font-bold px-3 py-1 text-xs hover:bg-emerald-100">
                    99% Like New
                  </Badge>
                )}
                {selectedGrade === "98" && (
                  <Badge className="bg-blue-100 text-blue-800 border-blue-300 font-bold px-3 py-1 text-xs hover:bg-blue-100">
                    98% Trầy dăm nhẹ
                  </Badge>
                )}
                {selectedGrade === "95" && (
                  <Badge className="bg-amber-100 text-amber-800 border-amber-300 font-bold px-3 py-1 text-xs hover:bg-amber-100">
                    95% Cấn nhẹ
                  </Badge>
                )}
              </div>

              {/* Hiển thị ảnh chụp */}
              <img
                src={productData.images[selectedImage].url}
                alt={productData.images[selectedImage].label}
                className="h-full w-full object-contain object-center transition-all duration-300 hover:scale-105"
              />
            </div>

            {/* Thumbnails danh sách ảnh góc cạnh */}
            <div className="grid grid-cols-4 gap-3">
              {productData.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`group relative aspect-square overflow-hidden rounded-2xl border-2 bg-white p-2 transition-all ${
                    selectedImage === idx
                      ? "border-emerald-600 ring-2 ring-emerald-600/30 shadow-sm"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.label}
                    className="h-full w-full object-contain object-center transition-transform group-hover:scale-105"
                  />
                  <span className="absolute bottom-1 inset-x-1 rounded bg-slate-900/70 py-0.5 text-center text-[10px] font-medium text-white backdrop-blur truncate">
                    {img.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Cam kết minh bạch hình ảnh ReLoop */}
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
              <Sparkles className="h-5 w-5 text-emerald-600 shrink-0" />
              <span>
                <strong>Cam kết ReLoop:</strong> Toàn bộ ảnh sản phẩm được chụp trực tiếp tại Studio kiểm định bằng máy ảnh macro, không chỉnh sửa làm mờ vết trầy xước.
              </span>
            </div>
          </div>

          {/* CỘT PHẢI (5 COLS): THÔNG TIN GIÁ, PHÂN HẠNG & MUA HÀNG */}
          <div className="flex flex-col justify-between space-y-6 lg:col-span-5">
            <div>
              {/* Mã sản phẩm & Passport Code */}
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono font-semibold">SKU: {productData.sku}</span>
                <span className="flex items-center gap-1 font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <Award className="h-3 w-3" /> {productData.passportCode}
                </span>
              </div>

              {/* Tên Thiết Bị & Badge Phân Hạng VN */}
              <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                {productData.name}
              </h1>
              <p className="mt-1 text-sm text-slate-500">{productData.color} • Bản Quốc tế LL/A</p>

              {/* BADGE PHÂN HẠNG THỊ TRƯỜNG VN NỔI BẬT */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {selectedGrade === "99" && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    99% Like New (Máy đẹp keng không vết trầy, Zin nguyên bản)
                  </div>
                )}
                {selectedGrade === "98" && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-100 px-3 py-1.5 text-xs font-extrabold text-blue-900">
                    <CheckCircle2 className="h-4 w-4 text-blue-700" />
                    98% Trầy dăm nhẹ (Xước góc rất nhỏ li ti, tổng thể bóng đẹp)
                  </div>
                )}
                {selectedGrade === "95" && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                    95% Cấn nhẹ (Có vết trầy xước viền thấy rõ, kính không nứt)
                  </div>
                )}
              </div>

              {/* KHỐI GIÁ & TIẾT KIỆM (BENCHMARK ADORAMA & SHOPEE) */}
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-black tracking-tight text-emerald-600 sm:text-4xl">
                    {productData.currentPrice.toLocaleString("vi-VN")}₫
                  </span>
                  <span className="text-sm font-semibold text-slate-400 line-through">
                    {productData.originalPrice.toLocaleString("vi-VN")}₫
                  </span>
                  <Badge variant="destructive" className="bg-rose-500 text-white font-bold text-xs">
                    Tiết kiệm {discountPercent}%
                  </Badge>
                </div>

                <p className="mt-2 text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                  Tiết kiệm {(productData.originalPrice - productData.currentPrice).toLocaleString("vi-VN")}₫ so với mua máy mới nguyên seal
                </p>

                {/* Chọn phân hạng chất lượng máy */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Chọn phân hạng ngoại hình có sẵn:
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedGrade("99")}
                      className={`rounded-xl border-2 p-2.5 text-left transition-all ${
                        selectedGrade === "99"
                          ? "border-emerald-600 bg-emerald-50/50 text-emerald-900 font-bold"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <div className="text-xs font-bold">99% Like New</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">15.990.000₫</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedGrade("98")}
                      className={`rounded-xl border-2 p-2.5 text-left transition-all ${
                        selectedGrade === "98"
                          ? "border-emerald-600 bg-emerald-50/50 text-emerald-900 font-bold"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <div className="text-xs font-bold">98% Trầy nhẹ</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">14.890.000₫</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedGrade("95")}
                      className={`rounded-xl border-2 p-2.5 text-left transition-all ${
                        selectedGrade === "95"
                          ? "border-emerald-600 bg-emerald-50/50 text-emerald-900 font-bold"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <div className="text-xs font-bold">95% Cấn nhẹ</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">13.790.000₫</div>
                    </button>
                  </div>
                </div>

                {/* Tình trạng Pin thực tế */}
                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs">
                  <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                    <BatteryCharging className="h-4 w-4 text-emerald-600" /> Tình trạng pin thực tế:
                  </span>
                  <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    {productData.batteryHealth} Pin Zin
                  </span>
                </div>
              </div>

              {/* NÚT MUA HÀNG VÀ THÊM VÀO GIỎ (RESPONSIVE CHUẨN SHOPEE) */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleAddToCart}
                  className="flex-1 gap-2 border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold"
                >
                  <ShoppingCart className="h-4 w-4" />
                  {addedToCart ? "Đã thêm vào giỏ!" : "Thêm vào giỏ hàng"}
                </Button>

                <Button
                  size="lg"
                  className="flex-1 gap-2 bg-emerald-600 text-white hover:bg-emerald-700 shadow-md font-bold"
                  onClick={() => alert("Chuyển hướng đến màn hình thanh toán Checkout")}
                >
                  <Zap className="h-4 w-4 fill-white" />
                  Mua ngay
                </Button>

                <button
                  type="button"
                  onClick={() => setIsWishlisted(!isWishlisted)}
                  aria-label="Thêm vào danh sách yêu thích"
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-all ${
                    isWishlisted
                      ? "border-rose-300 bg-rose-50 text-rose-600"
                      : "border-slate-200 bg-white text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <Heart className={`h-5 w-5 ${isWishlisted ? "fill-rose-500" : ""}`} />
                </button>
              </div>

              {/* Khối Banner Thu Cũ Đổi Mới (C2B Trade-In Promotion) */}
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50/50 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Thu cũ đổi mới lên đời iPhone 13 Pro Max</h4>
                      <p className="text-[11px] text-slate-600">Trợ giá thêm 500.000₫ khi bù trừ máy cũ</p>
                    </div>
                  </div>
                  <Link
                    href="/trade-in"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    Định giá ngay <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Quyền lợi mua sắm tại ReLoop */}
              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200 pt-5 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-emerald-600" />
                  <span>Giao hỏa tốc 2H tại HN & TP.HCM</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4 text-emerald-600" />
                  <span>Đổi trả miễn phí trong 7 ngày</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Bảo hành toàn diện 12 tháng</span>
                </div>
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-emerald-600" />
                  <span>Kiểm định 45 bước độc quyền</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* NỬA DƯỚI: KHỐI DEVICE PASSPORT TAB (HỒ SƠ KIỂM ĐỊNH PHẦN CỨNG) */}
        {/* ======================================================== */}
        <div className="mt-16">
          <Tabs defaultValue="technical-inspection" className="w-full">
            
            {/* Header Tabs Navigation */}
            <div className="border-b border-slate-200 pb-3">
              <TabsList className="h-12 w-full justify-start gap-2 bg-transparent p-0 overflow-x-auto">
                <TabsTrigger
                  value="technical-inspection"
                  className="rounded-xl px-5 py-2.5 text-xs font-bold data-[state=active]:bg-slate-900 data-[state=active]:text-white sm:text-sm shadow-none border border-slate-200 data-[state=active]:border-slate-900"
                >
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Bảng Kiểm Định Kỹ Thuật (Device Passport)
                </TabsTrigger>
                <TabsTrigger
                  value="macro-photos"
                  className="rounded-xl px-5 py-2.5 text-xs font-bold data-[state=active]:bg-slate-900 data-[state=active]:text-white sm:text-sm shadow-none border border-slate-200 data-[state=active]:border-slate-900"
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Hình Ảnh Macro Góc Cạnh
                </TabsTrigger>
                <TabsTrigger
                  value="warranty-policy"
                  className="rounded-xl px-5 py-2.5 text-xs font-bold data-[state=active]:bg-slate-900 data-[state=active]:text-white sm:text-sm shadow-none border border-slate-200 data-[state=active]:border-slate-900"
                >
                  <Award className="mr-2 h-4 w-4" />
                  Chính Sách Bảo Hành & Đổi Trả
                </TabsTrigger>
              </TabsList>
            </div>

            {/* ==================================================== */}
            {/* TAB 1 (MẶC ĐỊNH): BẢNG KIỂM ĐỊNH KỸ THUẬT DEVICE PASSPORT */}
            {/* ==================================================== */}
            <TabsContent value="technical-inspection" className="mt-6">
              <Card className="border-slate-200 shadow-sm overflow-hidden">
                <div className="border-b border-slate-100 bg-slate-50/60 p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Hồ Sơ Điện Tử Xác Thực 100% Linh Kiện
                      </div>
                      <h3 className="mt-2 text-xl font-extrabold text-slate-900">
                        Bảng Kết Quả Thẩm Định Chi Tiết Từng Bộ Phận
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Biên bản thẩm định mã số <span className="font-mono font-bold text-slate-800">{productData.passportCode}</span> được ký số bởi Kỹ sư Trưởng ReLoop Tech.
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-xs text-slate-500">Điểm tổng quát:</div>
                        <div className="text-2xl font-black text-emerald-600">98 / 100</div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => alert("Tải chứng chỉ PDF Device Passport thành công!")}
                        className="rounded-xl text-xs font-bold"
                      >
                        Tải Passport PDF
                      </Button>
                    </div>
                  </div>
                </div>

                {/* DANH SÁCH CHECKLIST 2 CỘT THEO YÊU CẦU */}
                <CardContent className="p-0">
                  <div className="divide-y divide-slate-100">
                    {INSPECTION_CHECKLIST.map((item) => {
                      const ItemIcon = item.icon;
                      const isPass = item.status === "PASS";

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-4 p-5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                        >
                          {/* CỘT TRÁI: TÊN LINH KIỆN & MÔ TẢ PHẦN CỨNG */}
                          <div className="flex items-start gap-4">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                              isPass ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                            }`}>
                              <ItemIcon className="h-5 w-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-slate-900 sm:text-base">
                                  {item.component}
                                </h4>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">{item.subTitle}</p>
                              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed max-w-xl">
                                {item.note}
                              </p>
                            </div>
                          </div>

                          {/* CỘT PHẢI: TRẠNG THÁI BADGE & ICON (PASS VS REPLACED) */}
                          <div className="flex shrink-0 items-center sm:justify-end">
                            {isPass ? (
                              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50/80 px-3.5 py-2 text-xs font-extrabold text-emerald-800 shadow-sm">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 stroke-[2.5]" />
                                <span>{item.statusText}</span>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2 text-xs font-extrabold text-amber-800 shadow-sm">
                                <AlertTriangle className="h-4 w-4 text-amber-600 stroke-[2.5]" />
                                <span>{item.statusText}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ==================================================== */}
            {/* TAB 2: HÌNH ẢNH THỰC TẾ GÓC CẠNH (COSMETIC GALLERY) */}
            {/* ==================================================== */}
            <TabsContent value="macro-photos" className="mt-6">
              <Card className="border-slate-200 p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Ảnh Chụp Cận Cảnh Độ Phân Giải Cao (Macro Shots)
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Soi rõ từng chi tiết cổng sạc, lỗ loa, viền camera và góc cạnh máy để bạn an tâm tuyệt đối trước khi đặt cọc hoặc mua hàng.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                  {productData.images.map((img, idx) => (
                    <div key={idx} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
                      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-white">
                        <img
                          src={img.url}
                          alt={img.label}
                          className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
                        />
                      </div>
                      <p className="mt-2 text-center text-xs font-bold text-slate-700">{img.label}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>

            {/* ==================================================== */}
            {/* TAB 3: CHÍNH SÁCH BẢO HÀNH & ĐỔI TRẢ */}
            {/* ==================================================== */}
            <TabsContent value="warranty-policy" className="mt-6">
              <Card className="border-slate-200 p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Chính Sách Bảo Hành ReLoop Care 12 Tháng
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Cam kết bảo vệ quyền lợi tối đa cho khách hàng mua thiết bị công nghệ cũ.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <RotateCcw className="h-6 w-6 text-emerald-600" />
                    <h4 className="mt-2 text-sm font-bold text-slate-900">1 Đổi 1 trong 30 ngày</h4>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Đổi ngay máy tương đương hoặc hoàn tiền 100% nếu phát sinh bất kỳ lỗi phần cứng từ nhà sản xuất.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <ShieldCheck className="h-6 w-6 text-emerald-600" />
                    <h4 className="mt-2 text-sm font-bold text-slate-900">Bảo hành cả Nguồn & Màn hình</h4>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Bao gồm toàn bộ linh kiện đắt giá nhất như bo mạch chủ (Mainboard), Màn hình OLED và FaceID trong 12 tháng.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <BatteryCharging className="h-6 w-6 text-emerald-600" />
                    <h4 className="mt-2 text-sm font-bold text-slate-900">Bảo hành Pin trọn đời</h4>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Hỗ trợ thay pin miễn phí lần đầu nếu dung lượng pin giảm xuống dưới 80% trong 6 tháng đầu tiên.
                    </p>
                  </div>
                </div>
              </Card>
            </TabsContent>

          </Tabs>
        </div>

      </div>
    </div>
  );
}
