import type { Metadata } from "next";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import CookieBanner from "@/components/CookieBanner";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import "./globals.css";

const siteTitle =
  "Крепеж и метизы оптом DIN, ГОСТ, ISO — ELAR.GROUP | СПб, Москва, РФ (с НДС 22%)";
const siteDescription =
  "Федеральная B2B-платформа крепежа и метизов ELAR.GROUP (ООО «Система ресурсов»). Поставки по СПб, ЛО, Москве, МО, СЗФО, ЦФО и промышленным регионам РФ. Только ЮЛ и ИП, заказ от 30 000 ₽ с НДС 22%.";

const yandexVerification = process.env.NEXT_PUBLIC_YANDEX_VERIFICATION;
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL("https://elar.group"),
  title: siteTitle,
  description: siteDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: "/",
    type: "website",
    siteName: "ELAR.GROUP",
    locale: "ru_RU",
    images: [
      {
        url: "/images/og-elar.png",
        width: 1200,
        height: 630,
        alt: "ELAR.GROUP — Крепёж и метизы оптом DIN, ГОСТ, ISO с НДС 22%",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/images/og-elar.png"],
  },
  ...(yandexVerification || googleVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(yandexVerification ? { yandex: yandexVerification } : {}),
        },
      }
    : {}),
};

const HARDWARE_STORE_LD = {
  "@context": "https://schema.org",
  "@type": "HardwareStore",
  name: `${COMPANY_REQUISITES.brand} (${COMPANY_REQUISITES.shortName})`,
  alternateName: ["ЭЛАР", "ЭЛАР Групп", "ELAR GROUP", "Крепеж ЭЛАР"],
  legalName: COMPANY_REQUISITES.fullName,
  taxID: COMPANY_REQUISITES.inn,
  url: "https://elar.group",
  telephone: COMPANY_REQUISITES.phoneDisplay,
  email: COMPANY_REQUISITES.email,
  sameAs: [COMPANY_REQUISITES.telegramBotUrl],
  address: {
    "@type": "PostalAddress",
    postalCode: "188501",
    addressCountry: "RU",
    addressRegion: "Ленинградская область",
    addressLocality: "Ломоносовский район, тер. Владимировка",
    streetAddress: "тер. производственно-административная зона Владимировка, зд. 1/1",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "19:00",
    },
  ],
  areaServed: [
    "Санкт-Петербург",
    "Ленинградская область",
    "Москва",
    "Московская область",
    "СЗФО",
    "ЦФО",
    "Россия",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ymId = process.env.NEXT_PUBLIC_YM_ID;

  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f8fafc] text-[#0f172a]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(HARDWARE_STORE_LD),
          }}
        />
        {ymId ? (
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(ymId)},"init",{ssr:true,clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true,ecommerce:"dataLayer",referrer:document.referrer,url:location.href});`,
            }}
          />
        ) : null}
        <AnalyticsTracker />
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
