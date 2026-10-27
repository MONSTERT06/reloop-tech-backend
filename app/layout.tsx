import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReLoop Tech - Mua Bán & Thu Cũ Đổi Mới Đồ Công Nghệ",
  description: "Hệ thống định giá và thu cũ đổi mới thiết bị công nghệ chuẩn quốc tế theo benchmark KEH & Adorama.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="antialiased bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
