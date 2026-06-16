import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Impact Cup 2026 — Live Cricket Scoring Portal",
  description: "Real-time T20 cricket scores, live scorecard, points table, and interactive playoff bracket for the Impact Cup 2026 in Niagara Falls, Canada.",
  keywords: "Impact Cup, Cricket Scoring, Live Scorecard, Niagara Falls, T20 Cricket, Realtime Sports",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[#05070f] text-slate-100 font-sans pb-16 md:pb-0">
        <Navbar />
        <main className="flex-1 flex flex-col">
          {children}
        </main>
      </body>
    </html>
  );
}
