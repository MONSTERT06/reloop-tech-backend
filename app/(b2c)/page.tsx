import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, ShieldCheck, RefreshCw, Zap } from "lucide-react";

export default function B2CHomePage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-8 py-16 text-white shadow-xl sm:px-16">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-400 border border-emerald-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              ReLoop Certified Refurbished
            </div>
            <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
              Mua đồ công nghệ cũ <br />
              <span className="text-emerald-400">An tâm như máy mới.</span>
            </h1>
            <p className="mt-4 text-sm text-slate-300 sm:text-base leading-relaxed">
              Mỗi thiết bị tại ReLoop đều trải qua quy trình kiểm định 45 bước tiêu chuẩn quốc tế. Bảo hành 12 tháng, 1 đổi 1 trong 30 ngày.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/trade-in"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition shadow-lg"
              >
                Định giá & Bán máy cũ (C2B) <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition backdrop-blur"
              >
                Khám phá sản phẩm B2C
              </button>
            </div>
          </div>
        </div>

        {/* Feature Badges */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Kiểm định 45 bước</h3>
              <p className="text-xs text-slate-500">Bảo đảm zin nguyên bản, pin đạt chuẩn</p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <RefreshCw className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Bảo hành 12 tháng</h3>
              <p className="text-xs text-slate-500">Lỗi 1 đổi 1 trong 30 ngày đầu</p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Thu cũ đổi mới</h3>
              <p className="text-xs text-slate-500">Trợ giá lên đời đến 2.000.000₫</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
