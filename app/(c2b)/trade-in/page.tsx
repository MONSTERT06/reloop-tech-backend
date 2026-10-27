"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronRight,
  Clock,
  ShieldCheck,
  Truck,
  Building2,
  PackageCheck,
  Sparkles,
  Smartphone,
  Info,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Banknote,
  MapPin,
  Phone,
  User,
  Mail,
  ShieldAlert,
  Box,
  Copy,
  ExternalLink,
} from "lucide-react";

// ==========================================
// 1. CONSTANTS TƯƠNG THÍCH CHÍNH XÁC BACKEND LARAVEL
// (Tham chiếu: App\Services\ValuationService & TradeInQuestionnaireRequest)
// ==========================================

export const COSMETIC_CONDITIONS = [
  {
    value: "LIKE_NEW_99",
    grade: "99% Like New",
    title: "Đẹp như mới / Zin nguyên bản",
    description: "Thân vỏ không tì vết, không trầy xước viền hoặc mặt kính. Chưa từng rơi rớt.",
    multiplierText: "100% giá thu",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    value: "MINOR_SCRATCH_98",
    grade: "98% Trầy xước nhẹ",
    title: "Trầy dăm nhẹ viền / lưng",
    description: "Có vết xước li ti khó thấy ở cự ly 20cm, không cấn móp, tổng thể rất đẹp.",
    multiplierText: "93% giá thu",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "HEAVY_SCRATCH_95",
    grade: "95% Cấn nhẹ / Xước viền",
    title: "Trầy xước thấy rõ",
    description: "Viền kim loại xước rõ hoặc có 1-2 điểm cấn nhẹ mép, kính không nứt vỡ.",
    multiplierText: "85% giá thu",
    badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    value: "DENTED_88",
    grade: "88% Cấn móp sâu",
    title: "Vỏ xước nhiều / Móp cạnh",
    description: "Ngoại hình hao mòn qua sử dụng, cấn móp góc hoặc xước sơn nhiều nơi.",
    multiplierText: "72% giá thu",
    badgeColor: "bg-rose-50 text-rose-700 border-rose-200",
  },
] as const;

export const SCREEN_CONDITIONS = [
  {
    value: "ORIGINAL_INTACT",
    title: "Màn hình Zin nguyên bản",
    description: "Hiển thị sáng đẹp đều, không trầy xước, không điểm chết, không ám ố hay chảy mực.",
  },
  {
    value: "SCRATCHED",
    title: "Màn hình xước dăm nhẹ",
    description: "Có vết xước lông mèo khi tắt màn hình, cảm ứng nhạy và hiển thị bình thường.",
  },
  {
    value: "REPLACED",
    title: "Màn hình đã từng thay thế",
    description: "Đã thay màn linh kiện hoặc màn chính hãng khác, không còn seal zin xuất xưởng.",
  },
] as const;

export const BATTERY_CONDITIONS = [
  {
    value: "HEALTH_ABOVE_85",
    title: "Pin Zin tốt (Dung lượng trên 85%)",
    description: "Thời lượng pin dài, hỗ trợ hiệu năng cao nhất, không báo bảo trì.",
  },
  {
    value: "HEALTH_BELOW_85",
    title: "Pin chai (Dung lượng dưới 85%)",
    description: "Pin tụt nhanh, hệ thống đề xuất bảo trì hoặc kiểm tra pin.",
  },
  {
    value: "REPLACED",
    title: "Pin đã từng thay mới",
    description: "Đã thay pin linh kiện mới, máy dùng ổn định.",
  },
] as const;

export const ACCESSORY_CONDITIONS = [
  {
    value: "FULL_BOX",
    title: "Full Box đầy đủ phụ kiện",
    description: "Hộp trùng số IMEI / Serial + Cáp sạc zin theo máy lúc mua.",
    bonusText: "+300.000₫",
  },
  {
    value: "CABLE_ONLY",
    title: "Chỉ kèm cáp sạc zin",
    description: "Không còn giữ hộp, chỉ gửi kèm sợi cáp sạc chính hãng.",
    bonusText: "+100.000₫",
  },
  {
    value: "NO_ACCESSORY",
    title: "Máy trần (Không phụ kiện)",
    description: "Chỉ gửi thân máy, giữ lại toàn bộ phụ kiện cá nhân.",
    bonusText: "Tiêu chuẩn",
  },
] as const;

// 5 Bước theo chuẩn KEH / Adorama Trade-in
const STEPS = [
  { id: 1, name: "1. Your Item(s)", desc: "Tình trạng máy" },
  { id: 2, name: "2. Customer Details", desc: "Thông tin liên hệ" },
  { id: 3, name: "3. Get Quote", desc: "Báo giá tức thì" },
  { id: 4, name: "4. Your Shipping Info", desc: "Phương thức giao" },
  { id: 5, name: "5. Pack & Ship", desc: "Đóng gói & Gửi hàng" },
];

export default function TradeInPage() {
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State phù hợp với TradeInQuestionnaireRequest
  const [selectedModel, setSelectedModel] = useState({
    id: 1,
    name: "iPhone 15 Pro Max",
    storage: "256GB",
    color: "Titan Tự Nhiên",
    basePrice: 24500000,
  });

  const [cosmeticCondition, setCosmeticCondition] = useState<string>("LIKE_NEW_99");
  const [screenStatus, setScreenStatus] = useState<string>("ORIGINAL_INTACT");
  const [batteryStatus, setBatteryStatus] = useState<string>("HEALTH_ABOVE_85");
  const [accessories, setAccessories] = useState<string>("FULL_BOX");

  // Step 2: Customer Details
  const [customer, setCustomer] = useState({
    fullName: "Nguyễn Văn An",
    phone: "0912345678",
    email: "an.nguyen@example.com",
    bankName: "Techcombank",
    bankAccount: "190368889999",
    accountHolder: "NGUYEN VAN AN",
  });

  // Step 4: Shipping Info
  const [deliveryMethod, setDeliveryMethod] = useState<"DOOR_TO_DOOR_PICKUP" | "DROP_OFF">("DOOR_TO_DOOR_PICKUP");
  const [pickupAddress, setPickupAddress] = useState("Số 88 Đường Láng, Phường Láng Thượng, Quận Đống Đa, Hà Nội");
  const [pickupNote, setPickupNote] = useState("Gọi trước 15 phút khi tài xế bưu tá tới nhận.");

  // Tính toán định giá sơ bộ giả lập theo công thức ValuationService
  const calculatePreliminaryQuote = () => {
    let price = selectedModel.basePrice;
    if (cosmeticCondition === "LIKE_NEW_99") price *= 1.0;
    else if (cosmeticCondition === "MINOR_SCRATCH_98") price *= 0.93;
    else if (cosmeticCondition === "HEAVY_SCRATCH_95") price *= 0.85;
    else if (cosmeticCondition === "DENTED_88") price *= 0.72;

    if (screenStatus === "SCRATCHED") price -= 800000;
    if (screenStatus === "REPLACED") price -= 2200000;

    if (batteryStatus === "HEALTH_BELOW_85") price -= 600000;
    if (batteryStatus === "REPLACED") price -= 400000;

    if (accessories === "FULL_BOX") price += 300000;
    else if (accessories === "CABLE_ONLY") price += 100000;

    return Math.round(price / 10000) * 10000;
  };

  const estimatedPrice = calculatePreliminaryQuote();

  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, 5));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  return (
    <div className="min-h-screen bg-slate-50/70 pb-28 pt-8 font-sans text-slate-900 antialiased">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        
        {/* ================= HEADER SECTION (KEH / Adorama Benchmark) ================= */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-800">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            RELOOP INSTANT VALUATION • BENCHMARK KEH & ADORAMA
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Thu Cũ Đổi Mới – Định Giá Tức Thì
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Nhận báo giá minh bạch chỉ sau 60 giây. Cam kết giữ giá trong 48 giờ, miễn phí vận chuyển 2 chiều nếu không ưng ý.
          </p>
        </div>

        {/* ================= 5-STEP HORIZONTAL STEPPER ================= */}
        <div className="mb-10 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <ol className="flex items-center justify-between">
            {STEPS.map((step, index) => {
              const isCompleted = currentStep > step.id;
              const isCurrent = currentStep === step.id;

              return (
                <li key={step.id} className="relative flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => step.id < currentStep && setCurrentStep(step.id)}
                      disabled={step.id > currentStep}
                      aria-current={isCurrent ? "step" : undefined}
                      className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-200 ${
                        isCompleted
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                          : isCurrent
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700 ring-4 ring-emerald-100"
                          : "border-slate-300 bg-white text-slate-400"
                      }`}
                    >
                      {isCompleted ? <Check className="h-5 w-5 stroke-[3]" /> : step.id}
                    </button>
                    <div className="mt-2 text-center">
                      <p className={`text-xs font-bold sm:text-sm ${isCurrent ? "text-slate-900" : isCompleted ? "text-emerald-700" : "text-slate-400"}`}>
                        {step.name}
                      </p>
                      <p className="hidden text-[11px] text-slate-500 md:block">{step.desc}</p>
                    </div>
                  </div>

                  {index !== STEPS.length - 1 && (
                    <div
                      className={`h-0.5 w-full mx-2 -mt-7 transition-colors duration-300 ${
                        currentStep > step.id ? "bg-emerald-600" : "bg-slate-200"
                      }`}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* ================= NỘI DUNG TỪNG BƯỚC ================= */}
        <div className="space-y-6">

          {/* ======================================================== */}
          {/* STEP 1: YOUR ITEM(S) - BỘ CÂU HỎI TRẮC NGHIỆM ĐÁNH GIÁ MÁY */}
          {/* ======================================================== */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Box tóm tắt thiết bị đang chọn */}
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Smartphone className="h-7 w-7" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Thiết bị thẩm định</span>
                    <h3 className="text-lg font-bold text-slate-900">{selectedModel.name} {selectedModel.storage}</h3>
                    <p className="text-xs text-slate-500">Màu sắc: {selectedModel.color} • Mã model: Apple A3106</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  onClick={() => alert("Chức năng đổi Model máy (Modal chọn hãng/dòng)")}
                >
                  Đổi thiết bị khác
                </button>
              </div>

              {/* 1.1 Ngoại hình máy (Cosmetic Condition) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">1</span>
                      <h3 className="text-base font-bold text-slate-900 sm:text-lg">Tình trạng ngoại hình thân vỏ (Cosmetic Grade)</h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">Tiêu chuẩn phân loại theo benchmark KEH Camera & ReLoop</p>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Bắt buộc</span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {COSMETIC_CONDITIONS.map((cond) => {
                    const isSelected = cosmeticCondition === cond.value;
                    return (
                      <div
                        key={cond.value}
                        onClick={() => setCosmeticCondition(cond.value)}
                        className={`group relative cursor-pointer rounded-xl border-2 p-4 transition-all ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/30 ring-2 ring-emerald-600/20 shadow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className={`inline-block rounded-md border px-2 py-0.5 text-xs font-bold ${cond.badgeColor}`}>
                              {cond.grade}
                            </span>
                            <h4 className="mt-1.5 text-sm font-bold text-slate-900">{cond.title}</h4>
                            <p className="mt-1 text-xs text-slate-500 leading-relaxed">{cond.description}</p>
                          </div>
                          <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"
                          }`}>
                            {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 1.2 Màn hình & Pin (Screen & Battery) */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Màn hình */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">2</span>
                      <h3 className="text-base font-bold text-slate-900">Tình trạng màn hình & cảm ứng</h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Kiểm tra kính trước, hiển thị và cảm ứng</p>
                  </div>

                  <div className="space-y-2.5">
                    {SCREEN_CONDITIONS.map((item) => {
                      const isSelected = screenStatus === item.value;
                      return (
                        <div
                          key={item.value}
                          onClick={() => setScreenStatus(item.value)}
                          className={`cursor-pointer rounded-xl border-2 p-3.5 transition-all ${
                            isSelected
                              ? "border-emerald-600 bg-emerald-50/30 ring-1 ring-emerald-600"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 sm:text-sm">{item.title}</span>
                            <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              isSelected ? "border-emerald-600 bg-emerald-600" : "border-slate-300"
                            }`}>
                              {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </div>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">{item.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tình trạng Pin */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">3</span>
                      <h3 className="text-base font-bold text-slate-900">Tình trạng Pin & Hiệu năng</h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Kiểm tra trong Cài đặt &gt; Pin &gt; Tình trạng pin</p>
                  </div>

                  <div className="space-y-2.5">
                    {BATTERY_CONDITIONS.map((item) => {
                      const isSelected = batteryStatus === item.value;
                      return (
                        <div
                          key={item.value}
                          onClick={() => setBatteryStatus(item.value)}
                          className={`cursor-pointer rounded-xl border-2 p-3.5 transition-all ${
                            isSelected
                              ? "border-emerald-600 bg-emerald-50/30 ring-1 ring-emerald-600"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 sm:text-sm">{item.title}</span>
                            <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              isSelected ? "border-emerald-600 bg-emerald-600" : "border-slate-300"
                            }`}>
                              {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </div>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">{item.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 1.3 Phụ kiện đi kèm (Accessories) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">4</span>
                    <h3 className="text-base font-bold text-slate-900">Phụ kiện kèm theo thiết bị</h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Phụ kiện đầy đủ và chính hãng sẽ được cộng thêm tiền vào giá thu mua</p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {ACCESSORY_CONDITIONS.map((acc) => {
                    const isSelected = accessories === acc.value;
                    return (
                      <div
                        key={acc.value}
                        onClick={() => setAccessories(acc.value)}
                        className={`cursor-pointer rounded-xl border-2 p-4 transition-all ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/30 ring-1 ring-emerald-600 shadow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                            {acc.bonusText}
                          </span>
                          <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            isSelected ? "border-emerald-600 bg-emerald-600" : "border-slate-300"
                          }`}>
                            {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                          </div>
                        </div>
                        <h4 className="mt-2 text-sm font-bold text-slate-900">{acc.title}</h4>
                        <p className="mt-1 text-xs text-slate-500">{acc.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Thanh điều hướng chân trang */}
              <div className="flex items-center justify-between pt-4">
                <div className="text-xs text-slate-500">
                  Bước 1 trên 5 • Định giá ước lượng dựa trên tiêu chuẩn KEH
                </div>
                <button
                  type="button"
                  onClick={nextStep}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-800 transition"
                >
                  Tiếp tục: Nhập thông tin <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 2: CUSTOMER DETAILS - THÔNG TIN KHÁCH HÀNG & TÀI KHOẢN NHẬN TIỀN */}
          {/* ======================================================== */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">Thông tin liên hệ & Nhận giải ngân</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Khoản tiền bán máy sẽ được chuyển khoản nhanh 24/7 ngay sau khi kỹ thuật viên hoàn tất kiểm định thực tế.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Họ và tên</label>
                    <div className="mt-1.5 relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={customer.fullName}
                        onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        placeholder="Nguyễn Văn A"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Số điện thoại Zalo / SMS</label>
                    <div className="mt-1.5 relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="tel"
                        value={customer.phone}
                        onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        placeholder="0912345678"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Email nhận biên bản thẩm định</label>
                    <div className="mt-1.5 relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        value={customer.email}
                        onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        placeholder="email@example.com"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 border-t border-slate-200 pt-6">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-emerald-600" />
                    Tài khoản ngân hàng nhận thanh toán (Tùy chọn nhập trước)
                  </h4>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Ngân hàng</label>
                      <input
                        type="text"
                        value={customer.bankName}
                        onChange={(e) => setCustomer({ ...customer, bankName: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        placeholder="Vietcombank / Techcombank"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Số tài khoản</label>
                      <input
                        type="text"
                        value={customer.bankAccount}
                        onChange={(e) => setCustomer({ ...customer, bankAccount: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        placeholder="0123456789"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Tên chủ tài khoản</label>
                      <input
                        type="text"
                        value={customer.accountHolder}
                        onChange={(e) => setCustomer({ ...customer, accountHolder: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                        placeholder="NGUYEN VAN A"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4">
                <button
                  type="button"
                  onClick={prevStep}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <ArrowLeft className="h-4 w-4" /> Quay lại Bước 1
                </button>
                <button
                  type="button"
                  onClick={nextStep}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-800 transition"
                >
                  Xem Báo Giá Tức Thì <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 3: GET QUOTE - BÁO GIÁ TỨC THÌ (SỐ TIỀN CỰC LỚN + HIỆU LỰC 48 GIỜ) */}
          {/* ======================================================== */}
          {currentStep === 3 && (
            <div className="space-y-6">
              {/* Card Báo giá cực đại theo phong cách KEH & Adorama */}
              <div className="relative overflow-hidden rounded-3xl border-2 border-emerald-500/40 bg-gradient-to-b from-white to-emerald-50/40 p-8 text-center shadow-lg">
                
                {/* Badge Hiệu lực 48 giờ */}
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 shadow-sm">
                  <Clock className="h-4 w-4 text-amber-600 animate-pulse" />
                  Báo giá có hiệu lực trong 48 giờ
                </div>

                <h3 className="mt-4 text-sm font-semibold uppercase tracking-wider text-slate-600">
                  Báo giá thu mua ước lượng tức thì
                </h3>

                {/* SỐ TIỀN CỰC LỚN NỔI BẬT */}
                <div className="my-4 flex items-center justify-center gap-2">
                  <span className="text-5xl font-black tracking-tight text-emerald-600 sm:text-6xl md:text-7xl">
                    {estimatedPrice.toLocaleString("vi-VN")}
                  </span>
                  <span className="text-2xl font-bold text-emerald-700 sm:text-3xl">₫</span>
                </div>

                <p className="mx-auto max-w-xl text-xs text-slate-500 sm:text-sm">
                  Dành cho: <span className="font-semibold text-slate-800">{selectedModel.name} {selectedModel.storage}</span> ({cosmeticCondition}, {screenStatus}, {batteryStatus})
                </p>

                {/* Cam kết tiêu chuẩn KEH */}
                <div className="mt-8 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur">
                    <ShieldCheck className="h-6 w-6 text-emerald-600" />
                    <h5 className="mt-2 text-xs font-bold text-slate-900">Cam kết giữ giá 48h</h5>
                    <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                      ReLoop khóa giá báo này trong 48 giờ kể từ lúc bạn nhấn Đồng ý gửi máy.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur">
                    <Truck className="h-6 w-6 text-emerald-600" />
                    <h5 className="mt-2 text-xs font-bold text-slate-900">Miễn phí ship 2 chiều</h5>
                    <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                      Nếu kết quả test thực tế không đúng mong muốn, ReLoop hoàn trả máy miễn phí 100%.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur">
                    <Sparkles className="h-6 w-6 text-emerald-600" />
                    <h5 className="mt-2 text-xs font-bold text-slate-900">Giải ngân trong 2h</h5>
                    <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                      Chuyển khoản ngay trong vòng 2 tiếng sau khi chuyên viên nghiệm thu thành công.
                    </p>
                  </div>
                </div>

                {/* Nút hành động Bước 3 */}
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={nextStep}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-8 py-4 text-base font-extrabold text-white shadow-md hover:bg-emerald-700 transition"
                  >
                    Chấp Nhận Báo Giá Này & Chọn Vận Chuyển <ArrowRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-4 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Định giá lại tình trạng khác
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 4: YOUR SHIPPING INFO - PHƯƠNG THỨC GIAO HÀNG */}
          {/* ======================================================== */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">Chọn phương thức bàn giao thiết bị</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Lựa chọn lấy tận nhà hoặc chủ động gửi tại bưu cục Viettel Post / VNPost gần bạn nhất.
                </p>

                {/* Chọn 1 trong 2 phương thức theo backend enum: DOOR_TO_DOOR_PICKUP hoặc DROP_OFF */}
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div
                    onClick={() => setDeliveryMethod("DOOR_TO_DOOR_PICKUP")}
                    className={`cursor-pointer rounded-2xl border-2 p-5 transition-all ${
                      deliveryMethod === "DOOR_TO_DOOR_PICKUP"
                        ? "border-emerald-600 bg-emerald-50/30 ring-2 ring-emerald-600/20 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                        <Truck className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        Khuyên dùng
                      </span>
                    </div>
                    <h4 className="mt-3 text-base font-bold text-slate-900">Lấy tận nhà (Door-to-door Pickup)</h4>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      Bưu tá Viettel Post/GHTK đến tận nơi nhận kiện hàng và niêm phong trước mặt bạn. Miễn phí hoàn toàn.
                    </p>
                  </div>

                  <div
                    onClick={() => setDeliveryMethod("DROP_OFF")}
                    className={`cursor-pointer rounded-2xl border-2 p-5 transition-all ${
                      deliveryMethod === "DROP_OFF"
                        ? "border-emerald-600 bg-emerald-50/30 ring-2 ring-emerald-600/20 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                        Linh hoạt
                      </span>
                    </div>
                    <h4 className="mt-3 text-base font-bold text-slate-900">Gửi tại Bưu cục (Drop-off Point)</h4>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      Nhận mã vận đơn điện tử và mang máy đến bất kỳ điểm bưu cục Viettel Post hoặc Hub ReLoop thuận tiện cho bạn.
                    </p>
                  </div>
                </div>

                {/* Form chi tiết địa chỉ nếu chọn DOOR_TO_DOOR_PICKUP */}
                {deliveryMethod === "DOOR_TO_DOOR_PICKUP" ? (
                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                      Địa chỉ bưu tá tới lấy hàng
                    </label>
                    <div className="mt-1.5 relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                        placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành"
                      />
                    </div>

                    <div className="mt-3">
                      <label className="block text-xs font-semibold text-slate-600">Ghi chú cho tài xế</label>
                      <input
                        type="text"
                        value={pickupNote}
                        onChange={(e) => setPickupNote(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                        placeholder="Ví dụ: Gọi trước 15p, lấy hàng sau 14h..."
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                    <div className="flex items-start gap-3">
                      <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="text-xs font-bold text-blue-900">Mã vận đơn điện tử sẽ được cấp tức thì</h5>
                        <p className="mt-1 text-xs text-blue-700 leading-relaxed">
                          Sau khi xác nhận bước này, hệ thống sẽ gửi mã vận đơn qua SMS và Email. Bạn chỉ cần đưa mã này cho nhân viên bưu cục Viettel Post gần nhất mà không cần trả bất kỳ khoản phí nào.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4">
                <button
                  type="button"
                  onClick={prevStep}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <ArrowLeft className="h-4 w-4" /> Xem lại báo giá
                </button>
                <button
                  type="button"
                  onClick={nextStep}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-800 transition"
                >
                  Xác Nhận & Hướng Dẫn Đóng Gói <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 5: PACK & SHIP - HƯỚNG DẪN ĐÓNG GÓI & GỬI HÀNG */}
          {/* ======================================================== */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50/50 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h3 className="mt-3 text-xl font-extrabold text-slate-900">
                  Yêu Cầu Thu Mua Đã Được Khởi Tạo Thành Công!
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Mã yêu cầu thu cũ: <span className="font-mono font-bold text-slate-900">#RL-TRD-998234</span>
                </p>
              </div>

              {/* Checklist đóng gói theo chuẩn KEH Pack & Ship */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Box className="h-5 w-5 text-emerald-600" />
                  Hướng dẫn đóng gói an toàn (Pack & Ship Checklist)
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  Vui lòng thực hiện các bước dưới đây để quá trình thẩm định và giải ngân diễn ra nhanh chóng nhất:
                </p>

                <div className="mt-6 space-y-4">
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">1</span>
                    <div>
                      <h5 className="text-sm font-bold text-slate-900">Sao lưu dữ liệu & Thoát tài khoản cá nhân</h5>
                      <p className="mt-1 text-xs text-slate-600">
                        Sao lưu dữ liệu quan trọng lên iCloud / Google Drive. Bắt buộc đăng xuất hoàn toàn tài khoản iCloud (Find My iPhone) hoặc Google Account / Samsung Cloud để máy không bị khóa activation lock.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">2</span>
                    <div>
                      <h5 className="text-sm font-bold text-slate-900">Khôi phục cài đặt gốc (Factory Reset)</h5>
                      <p className="mt-1 text-xs text-slate-600">
                        Vào Cài đặt &gt; Cài đặt chung &gt; Đặt lại &gt; Xóa tất cả nội dung và cài đặt để bảo mật tuyệt đối thông tin cá nhân của bạn.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">3</span>
                    <div>
                      <h5 className="text-sm font-bold text-slate-900">Bọc xốp chống sốc (Bubble Wrap)</h5>
                      <p className="mt-1 text-xs text-slate-600">
                        Bọc tối thiểu 3 lớp xốp chống sốc quanh thân máy và hộp phụ kiện. Dán kín băng keo trước khi bàn giao cho bưu tá. Bưu tá sẽ dán tem niêm phong có chữ ký của bạn.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
                  <div className="text-xs text-slate-500">
                    Cần hỗ trợ đóng gói? Liên hệ hotline: <span className="font-bold text-slate-900">1900 8899</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => alert("Tải nhãn dán bưu kiện (Shipping Label PDF) thành công")}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      In nhãn dán bưu kiện
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      Tạo đơn thu máy khác
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
