import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://marketplace-margin-checker.vercel.app";
const SITE_NAME = "Marketplace Margin Checker";
const TITLE = "Marketplace Margin Checker — Kalkulator Profit Shopee, Tokopedia & TikTok";
const DESCRIPTION =
  "Free marketplace profit calculator for Shopee, Tokopedia, and TikTok sellers. Hitung biaya admin, margin, dan harga jual ideal dalam Rupiah.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "kalkulator profit shopee",
    "biaya admin shopee 2026",
    "marketplace margin calculator",
    "kalkulator margin tokopedia",
    "biaya admin tiktok shop",
    "hitung profit jualan online",
    "tokopedia",
    "tiktok shop",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
