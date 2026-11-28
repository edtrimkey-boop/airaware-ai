import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AirAware AI — Breathe smarter. Live better.",
  description:
    "Urban air quality intelligence for navigating winter smog with live Open-Meteo CAMS forecasts, outdoor action windows, indoor air coaching, and grounded Gemini AI guidance.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F4F7FA] text-slate-900 antialiased selection:bg-cyan-200 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
