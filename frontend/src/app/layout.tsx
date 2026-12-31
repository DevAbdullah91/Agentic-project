import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Romer Career — 2030 AI Outlook & Skill Command",
  description:
    "Evidence-driven 3–4 year career scope, AI automation risk breakdown, pivot paths, and live-searched course roadmaps.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="bg-[#070708] text-[#F0F1F2] font-sans antialiased selection:bg-[#5E6BFF]/30 selection:text-[#F0F1F2]">
        {children}
      </body>
    </html>
  );
}
