import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ЭЛАР (ELAR.GROUP) — Федеральная B2B-платформа крепежа и метизов",
  description:
    "Оптовые поставки крепежа и метизов DIN, ГОСТ, ISO для юридических лиц и ИП с НДС. Минимальный заказ от 30 000 ₽. Самые низкие цены на рынке РФ.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f8fafc] text-[#0f172a]">
        {children}
      </body>
    </html>
  );
}
