"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trash2,
  ShieldCheck,
  Truck,
  Ticket,
  ChevronRight,
  ArrowLeft,
  Check,
  AlertCircle,
  HelpCircle,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CartItem {
  id: string;
  listingId: string;
  name: string;
  color: string;
  storage: string;
  grade: "99" | "98" | "95";
  gradeText: string;
  imeiMasked: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  passportCode: string;
  selected: boolean;
}

export default function CartPage() {
  const router = useRouter();

  // Danh sách sản phẩm trong giỏ (đồ cũ mỗi chiếc là độc bản 1 IMEI)
  const [cartItems, setCartItems] = useState<CartItem[]>([
    {
      id: "item-1",
      listingId: "lst-iphone-13-pm",
      name: "iPhone 13 Pro Max",
      storage: "128GB",
      color: "Sierra Blue",
      grade: "99",
      gradeText: "99% Like New",
      imeiMasked: "359142••••••819",
      price: 15990000,
      originalPrice: 24990000,
      imageUrl: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?q=80&w=300&auto=format&fit=crop",
      passportCode: "PASS-88F92A1B",
      selected: true,
    },
    {
      id: "item-2",
      listingId: "lst-macbook-m1",
      name: "MacBook Pro 14 inch M1 Pro",
      storage: "512GB / 16GB RAM",
      color: "Space Gray",
      grade: "98",
      gradeText: "98% Trầy dăm nhẹ",
      imeiMasked: "C02G9••••••Q6L",
      price: 26500000,
      originalPrice: 38990000,
      imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=300&auto=format&fit=crop",
      passportCode: "PASS-44B12C99",
      selected: false,
    },
  ]);

  const [voucherCode, setVoucherCode] = useState<string>("RELOOP500K");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>({
    code: "RELOOP500K",
    discount: 500000,
  });

  // Chọn / bỏ chọn 1 sản phẩm
  const toggleSelect = (id: string) => {
    setCartItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  // Chọn tất cả (Shopee style)
  const isAllSelected = cartItems.length > 0 && cartItems.every((item) => item.selected);
  const toggleSelectAll = () => {
    const nextState = !isAllSelected;
    setCartItems((prev) => prev.map((item) => ({ ...item, selected: nextState })));
  };

  // Xóa sản phẩm
  const removeItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Tính toán số liệu
  const selectedItems = cartItems.filter((item) => item.selected);
  const subtotalPrice = selectedItems.reduce((sum, item) => sum + item.price, 0);
  const totalOriginalPrice = selectedItems.reduce((sum, item) => sum + item.originalPrice, 0);
  const totalSavedComparedToNew = totalOriginalPrice - subtotalPrice;
  const voucherDiscount = appliedVoucher && selectedItems.length > 0 ? appliedVoucher.discount : 0;
  const finalPrice = Math.max(0, subtotalPrice - voucherDiscount);

  const handleCheckout = () => {
    if (selectedItems.length === 0) {
      alert("Vui lòng chọn ít nhất 1 sản phẩm để thanh toán.");
      return;
    }
    router.push("/checkout");
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-36 pt-6 font-sans text-slate-900 antialiased">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Header Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                Giỏ hàng của bạn
              </h1>
              <p className="text-xs text-slate-500">
                {cartItems.length} thiết bị công nghệ đã qua kiểm định trong giỏ
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Độc bản theo IMEI • Bảo hành toàn diện 12 tháng</span>
          </div>
        </div>

        {cartItems.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Giỏ hàng của bạn đang trống</h3>
            <p className="mt-1 text-xs text-slate-500">
              Hãy dạo một vòng khám phá những món đồ công nghệ cũ giá tốt nhất hôm nay.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold text-white hover:bg-emerald-700 transition"
            >
              Tiếp tục mua sắm <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            
            {/* Thanh tiêu đề bảng (Shopee Style Table Header) */}
            <div className="hidden sm:grid grid-cols-12 items-center rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 shadow-sm">
              <div className="col-span-5 flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>Sản phẩm ({cartItems.length})</span>
              </div>
              <div className="col-span-2 text-center">Phân loại & IMEI</div>
              <div className="col-span-2 text-center">Đơn giá</div>
              <div className="col-span-1 text-center">Số lượng</div>
              <div className="col-span-2 text-right">Số tiền / Thao tác</div>
            </div>

            {/* Danh sách từng sản phẩm */}
            <div className="space-y-3">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className={`group relative rounded-2xl border-2 bg-white p-4 sm:p-6 transition-all shadow-sm ${
                    item.selected
                      ? "border-emerald-600/60 bg-emerald-50/10 ring-1 ring-emerald-600/20"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
                    
                    {/* Cột 1: Checkbox & Ảnh & Tên sản phẩm (5 cols) */}
                    <div className="flex items-start gap-3 sm:col-span-5">
                      <div className="pt-2">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleSelect(item.id)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </div>

                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-contain object-center"
                        />
                      </div>

                      <div className="flex flex-col justify-between">
                        <Link
                          href={`/products/${item.listingId}`}
                          className="text-sm font-bold text-slate-900 hover:text-emerald-600 transition line-clamp-2"
                        >
                          {item.name} {item.storage}
                        </Link>
                        <p className="text-xs text-slate-500 mt-0.5">Màu: {item.color}</p>
                        
                        {/* Tag bảo hành */}
                        <div className="mt-2 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            <ShieldCheck className="h-3 w-3 text-emerald-600" />
                            BH 12T ReLoop Care
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Cột 2: Phân loại & IMEI độc bản (2 cols) */}
                    <div className="flex flex-col sm:items-center text-xs sm:col-span-2">
                      {item.grade === "99" && (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 font-bold px-2 py-0.5 text-[11px] hover:bg-emerald-100">
                          {item.gradeText}
                        </Badge>
                      )}
                      {item.grade === "98" && (
                        <Badge className="bg-blue-100 text-blue-800 border-blue-300 font-bold px-2 py-0.5 text-[11px] hover:bg-blue-100">
                          {item.gradeText}
                        </Badge>
                      )}
                      {item.grade === "95" && (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-300 font-bold px-2 py-0.5 text-[11px] hover:bg-amber-100">
                          {item.gradeText}
                        </Badge>
                      )}

                      <span className="mt-1 font-mono text-[11px] text-slate-500">
                        IMEI: {item.imeiMasked}
                      </span>
                      <span className="font-mono text-[10px] text-emerald-600">
                        {item.passportCode}
                      </span>
                    </div>

                    {/* Cột 3: Đơn giá (2 cols) */}
                    <div className="flex sm:flex-col sm:items-center sm:justify-center text-xs sm:col-span-2">
                      <span className="text-sm font-extrabold text-slate-900 sm:text-base">
                        {item.price.toLocaleString("vi-VN")}₫
                      </span>
                      <span className="ml-2 sm:ml-0 text-xs text-slate-400 line-through">
                        {item.originalPrice.toLocaleString("vi-VN")}₫
                      </span>
                    </div>

                    {/* Cột 4: Số lượng (1 col) - Đồ cũ chỉ có 1 chiếc duy nhất */}
                    <div className="flex items-center sm:justify-center text-xs sm:col-span-1">
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700">
                        1
                      </span>
                    </div>

                    {/* Cột 5: Thành tiền & Xóa (2 cols) */}
                    <div className="flex items-center justify-between sm:flex-col sm:items-end sm:col-span-2">
                      <span className="text-base font-black text-emerald-600">
                        {item.price.toLocaleString("vi-VN")}₫
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-700 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>

                  </div>
                </div>
              ))}
            </div>

            {/* Khối Voucher Shopee Benchmark */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Ticket className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 sm:text-sm">ReLoop Voucher Giảm Giá</h4>
                    <p className="text-xs text-slate-500">Áp dụng mã giảm giá cho thành viên mua máy cũ</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                    placeholder="Nhập mã voucher"
                    className="h-10 rounded-xl border border-slate-300 px-3 text-xs font-bold uppercase focus:border-emerald-600 focus:outline-none"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (voucherCode === "RELOOP500K") {
                        setAppliedVoucher({ code: "RELOOP500K", discount: 500000 });
                        alert("Áp dụng mã giảm 500.000₫ thành công!");
                      } else {
                        alert("Mã voucher không hợp lệ hoặc đã hết lượt dùng.");
                      }
                    }}
                    className="h-10 text-xs font-bold"
                  >
                    Áp dụng
                  </Button>
                </div>
              </div>

              {appliedVoucher && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-emerald-600" />
                    Đã áp dụng mã: <strong>{appliedVoucher.code}</strong> (Giảm 500.000₫)
                  </span>
                  <button
                    type="button"
                    onClick={() => setAppliedVoucher(null)}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Hủy bỏ
                  </button>
                </div>
              )}
            </div>

            {/* Khối Cam kết Freeship ReLoop Xtra */}
            <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 text-xs text-blue-900">
              <Truck className="h-5 w-5 text-blue-600 shrink-0" />
              <span>
                <strong>Freeship ReLoop Xtra:</strong> Đơn hàng đã đủ điều kiện miễn phí vận chuyển hỏa tốc 2H tại nội thành Hà Nội & TP.HCM.
              </span>
            </div>

          </div>
        )}

      </div>

      {/* ======================================================== */}
      {/* STICKY BOTTOM BAR (SHOPEE CHECKOUT BAR BENCHMARK) */}
      {/* ======================================================== */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row sm:items-center sm:justify-between px-4 py-3 sm:px-6 lg:px-8 gap-3">
          
          {/* Cụm trái: Checkbox chọn tất cả & Xóa */}
          <div className="flex items-center justify-between sm:justify-start gap-4 text-xs">
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={toggleSelectAll}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Chọn tất cả ({cartItems.length})</span>
            </label>

            <button
              type="button"
              onClick={() => setCartItems((prev) => prev.filter((item) => !item.selected))}
              className="font-semibold text-slate-500 hover:text-rose-600 transition"
            >
              Xóa mục đã chọn
            </button>
          </div>

          {/* Cụm phải: Tổng tiền & Nút Mua Hàng */}
          <div className="flex items-center justify-between sm:justify-end gap-4">
            <div className="text-right">
              <div className="flex items-baseline justify-end gap-1.5">
                <span className="text-xs font-medium text-slate-600">Tổng thanh toán:</span>
                <span className="text-xl font-black text-emerald-600 sm:text-2xl">
                  {finalPrice.toLocaleString("vi-VN")}₫
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Tiết kiệm: <span className="font-bold text-emerald-700">{(totalSavedComparedToNew + voucherDiscount).toLocaleString("vi-VN")}₫</span>
              </div>
            </div>

            <Button
              size="lg"
              disabled={selectedItems.length === 0}
              onClick={handleCheckout}
              className="h-12 rounded-2xl bg-emerald-600 px-8 text-sm font-extrabold text-white shadow-lg hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
            >
              Mua Hàng ({selectedItems.length})
            </Button>
          </div>

        </div>
      </div>

    </div>
  );
}
