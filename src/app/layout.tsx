import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { RegisterSW } from "@/components/register-sw";
import { ReloadButton } from "@/components/reload-button";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Job Hunt",
  description: "Applications tracker",
  robots: { index: false, follow: false, nocache: true },
  appleWebApp: { capable: true, title: "Job Hunt", statusBarStyle: "black-translucent" },
};

// viewportFit "cover" lets the page draw behind the iPhone notch; components pad with env(safe-area-inset-*).
export const viewport: Viewport = { themeColor: "#07070b", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="antialiased">{children}<ReloadButton /><RegisterSW /></body>
    </html>
  );
}
