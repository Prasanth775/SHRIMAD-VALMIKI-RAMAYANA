import type { Metadata } from "next";
import "./globals.css";
import { AppSidebar } from "@/components/AppSidebar";
import { AppProviders } from "@/components/AppProviders";

export const metadata: Metadata = {
  title: "Shrimad Valmiki Ramayana — A Journey Through Eternal Dharma",
  description:
    "Explore all seven Kandas, Sargas, and verified Shlokas of Shrimad Valmiki Ramayana, and seek source-grounded Dharma guidance.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen relative flex flex-col justify-between selection:bg-gold-500/30 selection:text-maroon-900 bg-[#FFFDF7] dark:bg-[#140F0D] text-maroon-950 dark:text-[#F5EFE4] transition-colors">
        {/* Full-Screen Warm Parchment / Dark Devotional Background */}
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-gradient-to-b from-[#FFFDF7] via-[#FFFDF7] to-[#FAF5E9] dark:from-[#140F0D] dark:via-[#140F0D] dark:to-[#1C1411]" />

        {/* Foreground App Shell with Global Header & Devotional Sidebar */}
        <div className="relative z-10 flex-1 flex flex-col">
          <AppProviders>
            <AppSidebar>{children}</AppSidebar>
          </AppProviders>
        </div>
      </body>
    </html>
  );
}
