import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { AirAwareProvider } from "@/components/AirAwareProvider";
import { AppShell } from "@/components/AppShell";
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
      <body className="min-h-screen bg-[#F6F8FB] text-slate-900 antialiased selection:bg-cyan-200 selection:text-slate-950">
        <AirAwareProvider>
          <AppShell>{children}</AppShell>
        </AirAwareProvider>
      </body>
    </html>
  );
}
