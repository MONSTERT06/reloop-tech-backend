import React from "react";
import Link from "next/link";
import { RefreshCw, ShieldCheck, PhoneCall, ArrowLeft } from "lucide-react";

export default function TradeInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* C2B Header tối giản - Tối ưu conversion rate theo benchmark KEH & Adorama */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo & Slogan */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm transition group-hover:scale-105">
                <RefreshCw className="h-5 w-5 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xl font-black tracking-tight text-slate-900">ReLoop</span>
                <span className="ml-1 text-xs font-bold uppercase tracking-wider text-emerald-600">Trade-in</span>
              </div>
            </Link>

            <span className="hidden h-5 w-[1px] bg-slate-200 md:block" />
            <span className="hidden text-xs font-medium text-slate-500 md:block">
              Hệ thống định giá & thu mua thiết bị công nghệ cũ chuẩn quốc tế
            </span>
          </div>

          {/* Hotline & Security Badge */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-600">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Bảo mật 100% dữ liệu</span>
            </div>
            <a
              href="tel:19008899"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
            >
              <PhoneCall className="h-3.5 w-3.5 text-emerald-600" />
              <span>1900 8899</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* C2B Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-5xl px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 ReLoop Tech. Chuẩn định giá thiết bị tham chiếu KEH.com & Adorama Trade-in.</p>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span>Chính sách giữ giá 48h</span>
            <span>•</span>
            <span>Bảo mật thông tin</span>
            <span>•</span>
            <span>Quy trình thu cũ</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
