"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Truck,
  RotateCcw,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  User,
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  AlertTriangle,
  Copy,
  ExternalLink,
  Smartphone,
  Box,
  Building2,
  Check,
  X,
  CreditCard,
  Banknote,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

// ==========================================
// ĐỒNG BỘ CONSTANTS VỚI App\Services\LogisticsService
// ==========================================

export default function OrderTrackingPage() {
  const params = useParams();
  const rawCode = params?.code || "RLT-TRD-889124";
  const trackingCode = String(rawCode).toUpperCase();

  // Trạng thái quyết định của khách hàng: null (chờ) | 'ACCEPTED' | 'REJECTED'
  const [decision, setDecision] = useState<null | "ACCEPTED" | "REJECTED">(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [showRejectModal, setShowRejectModal] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>("Giá thẩm định thực tế chưa đạt kỳ vọng của tôi.");

  // Dữ liệu mô phỏng đơn thu mua (C2B Trade-in)
  const tradeInData = {
    trackingCode: trackingCode,
    reverseTrackingCode: `RLT-REV-${trackingCode.slice(-6)}`,
    device: {
      name: "iPhone 14 Pro Max",
      storage: "256GB",
      color: "Deep Purple (Tím Đậm)",
      imeiMasked: "354981••••••204",
      preliminaryPrice: 22000000,
      finalPrice: 21500000,
      inspectionNote: "Màn hình OLED zin sáng đẹp, FaceID nhạy, pin 91%. Thân vỏ có vết trầy xước dăm li ti ở cạnh dưới (-500.000₫ so với mức 99% Like New ban đầu).",
    },
    shipper: {
      name: "Trần Văn Bình",
      phone: "0988 123 456",
      vehicle: "29-E1 678.90",
      carrier: "Shopee Xpress / ReLoop Logistics",
    },
    pickupAddress: "Số 88 Đường Láng, Phường Láng Thượng, Quận Đống Đa, Hà Nội",
    bankAccount: {
      bankName: "Techcombank",
      accountNumber: "190368889999",
      holderName: "NGUYEN VAN AN",
    },
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmReject = () => {
    setDecision("REJECTED");
    setShowRejectModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-28 pt-8 font-sans text-slate-900 antialiased">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        
        {/* Header Navigation */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                  Lộ Trình Vận Đơn Thu Cũ
                </h1>
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[11px] font-bold">
                  Shopee Logistics
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Đơn vị vận chuyển: <span className="font-semibold text-slate-700">{tradeInData.shipper.carrier}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyToClipboard(tradeInData.trackingCode)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-700 hover:bg-slate-50"
            >
              <span>{tradeInData.trackingCode}</span>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* BANNER THÔNG BÁO TRẠNG THÁI CHÍNH */}
        {/* ======================================================== */}
        {decision === null && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                  Kỹ thuật viên đã kiểm định xong • Chờ bạn xác nhận báo giá cuối cùng
                </h4>
                <p className="mt-1 text-xs text-amber-800 leading-relaxed">
                  Thiết bị của bạn đã được rà soát 45 bước chuyên sâu tại ReLoop Hub. Vui lòng xem báo giá thẩm định thực tế và lựa chọn Đồng ý bán để nhận tiền ngay, hoặc Từ chối để nhận máy hoàn trả miễn phí.
                </p>
              </div>
            </div>
          </div>
        )}

        {decision === "ACCEPTED" && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-extrabold text-emerald-900">
                  Bạn Đã Đồng Ý Bán Thiết Bị • Đang Giải Ngân Trong 2 Giờ
                </h4>
                <p className="mt-1 text-xs text-emerald-700 leading-relaxed">
                  Hệ thống kế toán ReLoop đang thực hiện lệnh chuyển khoản <span className="font-bold">{tradeInData.device.finalPrice.toLocaleString("vi-VN")}₫</span> tới số tài khoản {tradeInData.bankAccount.bankName} - {tradeInData.bankAccount.accountNumber} ({tradeInData.bankAccount.holderName}).
                </p>
              </div>
            </div>
          </div>
        )}

        {decision === "REJECTED" && (
          <div className="mb-6 rounded-2xl border border-rose-300 bg-rose-50 p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <RotateCcw className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-extrabold text-rose-900">
                    Kích Hoạt Luồng Shopee Reverse Logistics (Hoàn Trả Tận Nhà)
                  </h4>
                  <Badge className="bg-rose-600 text-white font-mono text-[10px] font-bold">
                    MIỄN PHÍ 100%
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-rose-700 leading-relaxed">
                  Bạn đã từ chối báo giá. Thiết bị đã được kỹ thuật viên đóng gói dán tem niêm phong nguyên vẹn và bàn giao cho Shipper Shopee Xpress để gửi trả về tận nhà bạn.
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs font-mono font-bold text-rose-900 bg-white/80 p-2.5 rounded-xl border border-rose-200">
                  <span>Mã vận đơn trả ngược:</span>
                  <span className="text-rose-700">{tradeInData.reverseTrackingCode}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TRỤC TIẾN TRÌNH DỌC (VERTICAL TIMELINE - SHOPEE BENCHMARK) */}
        {/* ======================================================== */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-6 flex items-center gap-2">
            <Truck className="h-4 w-4 text-emerald-600" />
            Trục Tiến Trình Vận Đơn Trực Tuyến
          </h3>

          <div className="relative border-l-2 border-slate-200 ml-4 sm:ml-6 space-y-8 pb-4">
            
            {/* MỐC 1: ĐÃ LÊN LỊCH LẤY HÀNG (PICKUP_SCHEDULED) */}
            <div className="relative pl-6 sm:pl-8">
              <div className="absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-emerald-600 bg-emerald-600 text-white">
                <Check className="h-4 w-4 stroke-[3]" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-bold text-slate-900 sm:text-sm">
                  1. Đã Lên Lịch Lấy Hàng (PICKUP_SCHEDULED)
                </span>
                <span className="text-[11px] text-slate-400">08:30 - 26/10/2026</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Shipper <span className="font-semibold text-slate-700">{tradeInData.shipper.name}</span> ({tradeInData.shipper.phone}) đã tiếp nhận đơn và đến tận nơi lấy máy tại: {tradeInData.pickupAddress}.
              </p>
            </div>

            {/* MỐC 2: ĐANG VẬN CHUYỂN (IN_TRANSIT) */}
            <div className="relative pl-6 sm:pl-8">
              <div className="absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-emerald-600 bg-emerald-600 text-white">
                <Check className="h-4 w-4 stroke-[3]" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-bold text-slate-900 sm:text-sm">
                  2. Đang Vận Chuyển Về Trung Tâm (IN_TRANSIT)
                </span>
                <span className="text-[11px] text-slate-400">11:15 - 26/10/2026</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Kiện hàng đã rời trạm giao nhận và được chuyển hỏa tốc về trung tâm thẩm định ReLoop Hub Hà Nội an toàn.
              </p>
            </div>

            {/* MỐC 3: ĐANG THẨM ĐỊNH KỸ THUẬT (IN_INSPECTION) */}
            <div className="relative pl-6 sm:pl-8">
              <div className="absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-emerald-600 bg-emerald-600 text-white">
                <Check className="h-4 w-4 stroke-[3]" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-bold text-slate-900 sm:text-sm">
                  3. Đang Thẩm Định Kỹ Thuật (IN_INSPECTION)
                </span>
                <span className="text-[11px] text-slate-400">14:00 - 26/10/2026</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Kỹ sư trưởng hoàn tất rà soát 45 bước (màn hình, FaceID, pin zin, bo mạch chủ) và lập biên bản định giá chính xác.
              </p>
            </div>

            {/* MỐC 4: BÁO GIÁ CUỐI CÙNG (FINAL_QUOTE_PENDING) */}
            <div className="relative pl-6 sm:pl-8">
              <div className={`absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 text-white ${
                decision === "ACCEPTED"
                  ? "border-emerald-600 bg-emerald-600"
                  : decision === "REJECTED"
                  ? "border-slate-400 bg-slate-400"
                  : "border-amber-500 bg-amber-500 animate-pulse"
              }`}>
                {decision === "ACCEPTED" ? <Check className="h-4 w-4 stroke-[3]" /> : <Clock className="h-4 w-4" />}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-bold text-slate-900 sm:text-sm">
                  4. Phát Hành Báo Giá Cuối Cùng (FINAL_QUOTE_PENDING)
                </span>
                <span className="text-[11px] text-slate-400">15:30 - Hôm nay</span>
              </div>

              {/* KHỐI CARD BÁO GIÁ CUỐI & 2 NÚT ACTION (SHOPEE REVERSE LOGISTICS TRIGGER) */}
              <div className="mt-4 rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Mức định giá thực tế</span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-3xl font-black text-emerald-600 sm:text-4xl">
                        {tradeInData.device.finalPrice.toLocaleString("vi-VN")}₫
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        Sơ bộ: {tradeInData.device.preliminaryPrice.toLocaleString("vi-VN")}₫
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full border border-amber-300">
                    <Clock className="h-3.5 w-3.5 text-amber-600" /> Còn 47h:58m để phản hồi
                  </span>
                </div>

                {/* Ghi chú thẩm định */}
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  <strong>Đánh giá thực tế:</strong> {tradeInData.device.inspectionNote}
                </p>

                {/* HAI NÚT BẤM ACTION NẾU CHƯA CHỌN */}
                {decision === null && (
                  <div className="mt-5 flex flex-col sm:flex-row gap-3">
                    <Button
                      size="lg"
                      onClick={() => setDecision("ACCEPTED")}
                      className="flex-1 gap-2 bg-emerald-600 text-white hover:bg-emerald-700 font-extrabold rounded-xl shadow-md text-sm"
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                      ĐỒNG Ý BÁN (NHẬN TIỀN NGAY)
                    </Button>

                    <Button
                      size="lg"
                      variant="outline"
                      onClick={() => setShowRejectModal(true)}
                      className="flex-1 gap-2 border-rose-300 text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-extrabold rounded-xl text-sm"
                    >
                      <X className="h-4 w-4 stroke-[3]" />
                      TỪ CHỐI BÁO GIÁ (HOÀN TRẢ MÁY)
                    </Button>
                  </div>
                )}

                {decision === "ACCEPTED" && (
                  <div className="mt-4 rounded-xl bg-emerald-100/70 p-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    Bạn đã chấp nhận bán với giá {tradeInData.device.finalPrice.toLocaleString("vi-VN")}₫.
                  </div>
                )}

                {decision === "REJECTED" && (
                  <div className="mt-4 rounded-xl bg-rose-100/70 p-3 text-xs font-bold text-rose-900 flex items-center gap-2">
                    <RotateCcw className="h-4 w-4 text-rose-700" />
                    Bạn đã từ chối báo giá. Hệ thống đang tiến hành hoàn trả máy.
                  </div>
                )}
              </div>
            </div>

            {/* MỐC 5A: KHI USER CHẤP NHẬN BÁN (ACCEPTED) */}
            {decision === "ACCEPTED" && (
              <div className="relative pl-6 sm:pl-8 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-emerald-600 bg-emerald-600 text-white">
                  <Banknote className="h-4 w-4" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs font-bold text-emerald-900 sm:text-sm">
                    5. Đang Thực Hiện Lệnh Giải Ngân (PAYOUT_PROCESSING)
                  </span>
                  <span className="text-[11px] text-slate-400">Vừa xong</span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Lệnh chuyển khoản 24/7 đang được giải ngân tới tài khoản ngân hàng của bạn. Bạn sẽ nhận được tiền trong vòng 2 giờ kèm SMS thông báo.
                </p>
              </div>
            )}

            {/* MỐC 5B: KHI USER TỪ CHỐI (REJECTED) - SHOPEE REVERSE LOGISTICS MILESTONE */}
            {decision === "REJECTED" && (
              <div className="relative pl-6 sm:pl-8 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-rose-600 bg-rose-600 text-white animate-pulse">
                  <RotateCcw className="h-4 w-4 stroke-[2.5]" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs font-bold text-rose-700 sm:text-sm">
                    5. Đang Hoàn Trả Về Tận Nhà (SHOPEE REVERSE LOGISTICS)
                  </span>
                  <span className="text-[11px] text-rose-500 font-bold">Vừa kích hoạt</span>
                </div>
                
                {/* Chi tiết đơn hoàn trả Shopee Reverse Logistics */}
                <div className="mt-3 rounded-2xl border-2 border-rose-200 bg-rose-50/60 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Mã vận đơn hoàn trả ngược:</span>
                    <span className="font-mono font-bold text-rose-700 bg-white px-2 py-0.5 rounded border border-rose-200">
                      {tradeInData.reverseTrackingCode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Đơn vị vận chuyển hoàn trả:</span>
                    <span className="font-semibold text-slate-900">Shopee Xpress / ReLoop Reverse</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Phí hoàn trả:</span>
                    <span className="font-bold text-emerald-700">0₫ (ReLoop tài trợ 100%)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Địa chỉ giao trả máy:</span>
                    <span className="font-semibold text-slate-900 text-right max-w-xs">{tradeInData.pickupAddress}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-rose-200/60">
                    <span className="text-slate-600">Dự kiến nhận lại máy:</span>
                    <span className="font-bold text-rose-900">Trong 24h - 48h tới</span>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* ======================================================== */}
        {/* KHỐI THÔNG TIN BƯU TÁ & THIẾT BỊ (SHOPEE CARD DETAILS) */}
        {/* ======================================================== */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          
          {/* Thông tin shipper */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-600" />
              Thông Tin Bưu Tá / Shipper Phụ Trách
            </h4>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm">
                B
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-900">{tradeInData.shipper.name}</h5>
                <p className="text-xs text-slate-500">{tradeInData.shipper.carrier}</p>
                <p className="text-xs font-mono text-slate-600 mt-0.5">Biển số xe: {tradeInData.shipper.vehicle}</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
              <a
                href={`tel:${tradeInData.shipper.phone}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                Gọi cho bưu tá ({tradeInData.shipper.phone})
              </a>
              <span className="text-[11px] text-slate-400">Đã xác minh</span>
            </div>
          </div>

          {/* Thông tin thiết bị thẩm định */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-emerald-600" />
              Thông Tin Thiết Bị Thu Mua
            </h4>

            <div>
              <h5 className="text-sm font-bold text-slate-900">{tradeInData.device.name} {tradeInData.device.storage}</h5>
              <p className="text-xs text-slate-500">Màu sắc: {tradeInData.device.color}</p>
              <p className="text-xs font-mono text-slate-600 mt-1">IMEI: {tradeInData.device.imeiMasked}</p>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Báo giá cuối cùng:</span>
              <span className="font-black text-emerald-600 text-sm">
                {tradeInData.device.finalPrice.toLocaleString("vi-VN")}₫
              </span>
            </div>
          </div>

        </div>

      </div>

      {/* ======================================================== */}
      {/* MODAL XÁC NHẬN TỪ CHỐI BÁO GIÁ (SHOPEE RETURN DIALOG) */}
      {/* ======================================================== */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-900">
              Xác Nhận Từ Chối Báo Giá & Hoàn Trả Máy?
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              ReLoop sẽ đóng gói niêm phong lại máy theo nguyên trạng và gửi Shipper hoàn trả về tận nhà bạn hoàn toàn <strong>miễn phí 100%</strong>.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700">Lý do từ chối:</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-rose-600 focus:outline-none"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRejectModal(false)}
                className="rounded-xl text-xs font-bold"
              >
                Suy nghĩ lại
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmReject}
                className="rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-700 shadow-sm"
              >
                Xác nhận hoàn trả máy
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
