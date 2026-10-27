"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  MapPin,
  ShieldCheck,
  Truck,
  CreditCard,
  QrCode,
  Banknote,
  AlertTriangle,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  Lock,
  Sparkles,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function CheckoutPage() {
  const router = useRouter();

  // ==========================================
  // COUNTDOWN TIMER (SHOPEE RESERVATION BENCHMARK)
  // Thời gian giữ chỗ chống tranh mua: 10 phút (600 giây)
  // ==========================================
  const INITIAL_HOLD_SECONDS = 10 * 60; // 10:00 (600s)
  const [timeLeft, setTimeLeft] = useState<number>(INITIAL_HOLD_SECONDS);
  const [isExpired, setIsExpired] = useState<boolean>(false);

  useEffect(() => {
    if (timeLeft <= 0) {
      setIsExpired(true);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  // Format sang mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleResetTimer = () => {
    setTimeLeft(INITIAL_HOLD_SECONDS);
    setIsExpired(false);
  };

  // Form State
  const [shippingAddress, setShippingAddress] = useState({
    fullName: "Nguyễn Văn An",
    phone: "0912 345 678",
    detailAddress: "Tầng 5, Tòa nhà Landmark 81, 720A Điện Biên Phủ, Phường 22, Quận Bình Thạnh, TP. Hồ Chí Minh",
    note: "Giao giờ hành chính, gọi trước 15 phút.",
  });

  const [paymentMethod, setPaymentMethod] = useState<"VIETQR" | "VNPAY" | "MOMO" | "COD">("VIETQR");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [orderSuccess, setOrderSuccess] = useState<boolean>(false);

  // Đơn hàng thanh toán
  const orderItems = [
    {
      id: "item-1",
      name: "iPhone 13 Pro Max 128GB",
      color: "Sierra Blue",
      grade: "99% Like New",
      imeiMasked: "359142••••••819",
      passportCode: "PASS-88F92A1B",
      price: 15990000,
      originalPrice: 24990000,
      imageUrl: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?q=80&w=300&auto=format&fit=crop",
    },
  ];

  const subtotal = orderItems.reduce((acc, item) => acc + item.price, 0);
  const discountVoucher = 500000;
  const shippingFee = 0; // Freeship ReLoop Xtra
  const finalTotal = subtotal - discountVoucher + shippingFee;

  const handlePlaceOrder = () => {
    if (isExpired) return;
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setOrderSuccess(true);
    }, 1500);
  };

  if (orderSuccess) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h2 className="mt-4 text-2xl font-black text-slate-900">Đặt Hàng Thành Công!</h2>
          <p className="mt-2 text-xs text-slate-500">
            Mã đơn hàng: <span className="font-mono font-bold text-slate-900">#RL-B2C-889912</span>
          </p>
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-600 text-left space-y-1">
            <p><strong>Thiết bị:</strong> {orderItems[0].name}</p>
            <p><strong>IMEI độc bản:</strong> {orderItems[0].imeiMasked}</p>
            <p><strong>Phương thức:</strong> {paymentMethod}</p>
            <p><strong>Tổng thanh toán:</strong> {finalTotal.toLocaleString("vi-VN")}₫</p>
          </div>
          <Link
            href="/"
            className="mt-6 block w-full rounded-2xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 transition"
          >
            Quay về trang chủ ReLoop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 pb-36 pt-6 font-sans text-slate-900 antialiased">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        
        {/* Header Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/cart"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                Thanh Toán Đơn Hàng
              </h1>
              <p className="text-xs text-slate-500">
                Xác nhận thông tin giao nhận & khóa độc quyền thiết bị
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
            <Lock className="h-3.5 w-3.5 text-emerald-600" />
            <span>Thanh toán an toàn 100% bảo mật</span>
          </div>
        </div>

        {/* ======================================================== */}
        {/* BANNER ĐẾM NGƯỢC GIỮ CHỖ CHỐNG TRANH MUA (SHOPEE BENCHMARK) */}
        {/* ======================================================== */}
        <div className={`mb-6 rounded-2xl border p-4 transition-all ${
          isExpired
            ? "border-rose-300 bg-rose-50 text-rose-900"
            : "border-amber-300 bg-amber-50 text-amber-900"
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isExpired ? "bg-rose-200 text-rose-700" : "bg-amber-200 text-amber-800"
              }`}>
                <Clock className="h-5 w-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-extrabold uppercase tracking-wide">
                    {isExpired ? "ĐÃ HẾT THỜI GIAN GIỮ CHỖ THIẾT BỊ!" : "THỜI GIAN GIỮ MÁY CHỐNG TRANH MUA:"}
                  </h4>
                  <span className={`font-mono text-base font-black px-2 py-0.5 rounded-lg ${
                    isExpired
                      ? "bg-rose-600 text-white"
                      : "bg-red-600 text-white animate-pulse"
                  }`}>
                    {formatTime(timeLeft)}
                  </span>
                </div>
                <p className="text-xs mt-0.5 text-slate-600">
                  {isExpired
                    ? "Đơn hàng đã tự động hủy giữ máy trong kho để nhường cơ hội cho khách hàng khác."
                    : "Thiết bị công nghệ cũ là sản phẩm duy nhất theo IMEI. ReLoop khóa độc quyền máy này cho bạn trong thời gian trên."}
                </p>
              </div>
            </div>

            {isExpired && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleResetTimer}
                className="shrink-0 gap-1.5 border-rose-300 bg-white text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Gia hạn lại 10 phút
              </Button>
            )}
          </div>
        </div>

        {/* CONTAINER NỘI DUNG THANH TOÁN */}
        <div className="space-y-6">

          {/* 1. KHỐI ĐỊA CHỈ NHẬN HÀNG (SHOPEE STYLE CARD) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-800 uppercase tracking-wide">
                <MapPin className="h-4 w-4 text-emerald-600" />
                Địa Chỉ Nhận Hàng
              </div>
              <button
                type="button"
                onClick={() => alert("Chức năng thay đổi địa chỉ nhận hàng")}
                className="text-xs font-bold text-emerald-600 hover:underline"
              >
                Thay đổi
              </button>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-start gap-4 justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 text-sm">
                    {shippingAddress.fullName}
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    ({shippingAddress.phone})
                  </span>
                  <Badge variant="secondary" className="bg-slate-100 text-slate-700 text-[10px] font-bold">
                    Mặc định
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed max-w-2xl">
                  {shippingAddress.detailAddress}
                </p>
                <p className="mt-1 text-xs text-slate-400 italic">
                  Ghi chú: {shippingAddress.note}
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-2 text-xs text-slate-600 border border-slate-200">
                <Truck className="h-4 w-4 text-emerald-600" />
                <span>Giao hàng Hỏa Tốc (2H)</span>
              </div>
            </div>
          </div>

          {/* 2. KHỐI THIẾT BỊ ĐẶT MUA (CERTIFIED DEVICE SUMMARY) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-700 mb-4">
              Sản Phẩm Độc Bản Theo IMEI
            </h3>

            {orderItems.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 bg-white p-1">
                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                    <p className="text-xs text-slate-500">Màu: {item.color}</p>
                    <div className="mt-1 flex items-center gap-2 text-[11px]">
                      <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                        {item.grade}
                      </span>
                      <span className="font-mono text-slate-500">IMEI: {item.imeiMasked}</span>
                      <span className="font-mono text-emerald-600">{item.passportCode}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-black text-slate-900">
                    {item.price.toLocaleString("vi-VN")}₫
                  </div>
                  <div className="text-xs text-slate-400 line-through">
                    {item.originalPrice.toLocaleString("vi-VN")}₫
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600">Số lượng: 1</span>
                </div>
              </div>
            ))}
          </div>

          {/* 3. KHỐI PHƯƠNG THỨC THANH TOÁN (PAYMENT METHODS) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-700 mb-4">
              Chọn Phương Thức Thanh Toán
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              
              {/* Option 1: VietQR */}
              <div
                onClick={() => setPaymentMethod("VIETQR")}
                className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                  paymentMethod === "VIETQR"
                    ? "border-emerald-600 bg-emerald-50/20 ring-1 ring-emerald-600"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <QrCode className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 sm:text-sm">Chuyển Khoản QR (VietQR 24/7)</span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          Khuyên dùng
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">Tự động kích hoạt đơn hàng trong 30 giây</p>
                    </div>
                  </div>
                  <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                    paymentMethod === "VIETQR" ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300"
                  }`}>
                    {paymentMethod === "VIETQR" && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                </div>
              </div>

              {/* Option 2: VNPAY */}
              <div
                onClick={() => setPaymentMethod("VNPAY")}
                className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                  paymentMethod === "VNPAY"
                    ? "border-emerald-600 bg-emerald-50/20 ring-1 ring-emerald-600"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 sm:text-sm">Cổng VNPAY (ATM / Thẻ Quốc Tế)</span>
                      <p className="text-[11px] text-slate-500">Hỗ trợ Visa, Mastercard, JCB, thẻ ATM nội địa</p>
                    </div>
                  </div>
                  <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                    paymentMethod === "VNPAY" ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300"
                  }`}>
                    {paymentMethod === "VNPAY" && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                </div>
              </div>

              {/* Option 3: MoMo */}
              <div
                onClick={() => setPaymentMethod("MOMO")}
                className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                  paymentMethod === "MOMO"
                    ? "border-emerald-600 bg-emerald-50/20 ring-1 ring-emerald-600"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-100 text-pink-700">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 sm:text-sm">Ví Điện Tử MoMo</span>
                      <p className="text-[11px] text-slate-500">Quét mã tiện lợi trên ứng dụng MoMo</p>
                    </div>
                  </div>
                  <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                    paymentMethod === "MOMO" ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300"
                  }`}>
                    {paymentMethod === "MOMO" && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                </div>
              </div>

              {/* Option 4: COD */}
              <div
                onClick={() => setPaymentMethod("COD")}
                className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                  paymentMethod === "COD"
                    ? "border-emerald-600 bg-emerald-50/20 ring-1 ring-emerald-600"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Banknote className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 sm:text-sm">Thanh Toán Tiền Mặt Khi Nhận (COD)</span>
                      <p className="text-[11px] text-slate-500">Được đồng kiểm tra ngoại quan máy trước khi trả tiền</p>
                    </div>
                  </div>
                  <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                    paymentMethod === "COD" ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300"
                  }`}>
                    {paymentMethod === "COD" && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* 4. KHỐI TÓM TẮT CHI TIẾT ĐƠN HÀNG */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-700 mb-4">
              Chi Tiết Thanh Toán
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tổng tiền hàng:</span>
                <span className="font-bold text-slate-900">{subtotal.toLocaleString("vi-VN")}₫</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển (Hỏa tốc 2H):</span>
                <span className="font-bold text-emerald-600">Miễn phí (Freeship ReLoop Xtra)</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Giảm giá ReLoop Voucher:</span>
                <span className="font-bold text-emerald-600">-{discountVoucher.toLocaleString("vi-VN")}₫</span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between text-sm">
                <span className="font-extrabold text-slate-900">Tổng thanh toán:</span>
                <span className="text-xl font-black text-emerald-600">
                  {finalTotal.toLocaleString("vi-VN")}₫
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ======================================================== */}
      {/* STICKY BOTTOM BAR (SHOPEE CHECKOUT BAR BENCHMARK) */}
      {/* ======================================================== */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 shadow-2xl backdrop-blur-md">
        
        {/* Dòng đếm ngược mini sát mép trên bar */}
        <div className={`py-1 text-center text-[11px] font-bold ${
          isExpired ? "bg-rose-600 text-white" : "bg-red-50 text-red-700 border-b border-red-100"
        }`}>
          {isExpired
            ? "Đã hết thời gian giữ chỗ! Vui lòng gia hạn để tiếp tục đặt hàng."
            : `Đang giữ máy độc quyền trong ${formatTime(timeLeft)} để chống tranh mua`}
        </div>

        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row sm:items-center sm:justify-between px-4 py-3 sm:px-6 lg:px-8 gap-3">
          
          <div className="flex items-center justify-between sm:justify-start gap-4 text-xs">
            <div className="text-slate-600">
              Nhấn &quot;Đặt Hàng&quot; đồng nghĩa với việc bạn đồng ý tuân theo{" "}
              <Link href="/" className="text-emerald-700 underline font-semibold">
                Điều khoản ReLoop Care
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-5">
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Tổng thanh toán:</span>
              <span className="text-2xl font-black text-emerald-600 sm:text-3xl">
                {finalTotal.toLocaleString("vi-VN")}₫
              </span>
            </div>

            <Button
              size="lg"
              disabled={isExpired || isSubmitting}
              onClick={handlePlaceOrder}
              className={`h-12 rounded-2xl px-8 text-sm font-black shadow-lg transition ${
                isExpired
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed hover:bg-slate-300"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {isSubmitting
                ? "Đang xử lý..."
                : isExpired
                ? "Đã Hết Thời Gian Giữ Máy"
                : "Đặt Hàng & Thanh Toán"}
            </Button>
          </div>

        </div>
      </div>

    </div>
  );
}
