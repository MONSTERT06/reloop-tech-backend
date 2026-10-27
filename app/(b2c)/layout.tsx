import React from "react";
import Link from "next/link";
import { RefreshCw, ShoppingCart, Heart, Search, ShieldCheck } from "lucide-react";

export default function B2CLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* B2C Header: E-Commerce Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <RefreshCw className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-slate-900">ReLoop</span>
              <span className="ml-1 text-xs font-bold uppercase tracking-wider text-emerald-600">Store</span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700">
            <Link href="/" className="hover:text-emerald-600 transition">Điện thoại cũ</Link>
            <Link href="/" className="hover:text-emerald-600 transition">Laptop cũ</Link>
            <Link href="/" className="hover:text-emerald-600 transition">Máy tính bảng</Link>
            <Link
              href="/trade-in"
              className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
            >
              Thu Cũ Đổi Mới (C2B)
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50">
              <Search className="h-4 w-4" />
            </button>
            <button className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50">
              <Heart className="h-4 w-4" />
            </button>
            <button className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-slate-800">
              <ShoppingCart className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white">
                0
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 ReLoop Tech Store. Sàn thương mại điện tử mua bán thiết bị công nghệ cũ đã qua kiểm định.</p>
          <div className="flex items-center gap-4 font-medium text-slate-600">
            <span>Chính sách đổi trả 7 ngày</span>
            <span>•</span>
            <span>Bảo hành 12 tháng</span>
            <span>•</span>
            <span>Giao hàng hỏa tốc</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
