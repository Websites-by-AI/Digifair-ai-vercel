import { Lalezar, Vazirmatn } from "next/font/google";
import type { Metadata } from "next";
import "./globals.css";

const vazir = Vazirmatn({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "700", "800"],
  variable: "--font-vazir",
  display: "swap",
});

const lalezar = Lalezar({
  subsets: ["arabic"],
  weight: ["400"],
  variable: "--font-lalezar",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Exhibition Connector RAG — fixed build",
  description:
    "دستیار RAG نمایشگاه بین‌المللی نفت و گاز تهران با نقشه واقعی، مکان‌یابی شرکت‌ها و اشتراک‌گذاری تلگرام/واتس‌اپ",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body
        className={`${vazir.variable} ${lalezar.variable} min-h-screen bg-slate-950 text-slate-100 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
