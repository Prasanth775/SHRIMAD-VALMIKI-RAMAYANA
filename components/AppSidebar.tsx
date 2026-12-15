"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Home,
  BookOpen,
  Scale,
  Sparkles,
  Sun,
  Settings,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nContext";
import type { TranslationKey } from "@/lib/i18n/translations";
import { Header } from "./Header";

interface NavItem {
  labelKey: TranslationKey;
  href: string;
  matchPrefix?: string;
  mode?: "dharma" | "ask";
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { labelKey: "nav.home", href: "/", icon: Home },
  { labelKey: "nav.kandas", href: "/kandas", matchPrefix: "/kandas", icon: BookOpen },
  { labelKey: "nav.dharma", href: "/ask?mode=dharma", mode: "dharma", icon: Scale },
  { labelKey: "nav.ask", href: "/ask", mode: "ask", icon: Sparkles },
  { labelKey: "nav.daily", href: "/daily", matchPrefix: "/daily", icon: Sun },
  { labelKey: "nav.settings", href: "/library", matchPrefix: "/library", icon: Settings },
];

const SidebarNavLinks: React.FC<{ onNavigate: () => void }> = ({ onNavigate }) => {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const modeParam = searchParams?.get("mode");
  const { t } = useI18n();

  const isActive = (item: NavItem) => {
    if (item.href === "/") return pathname === "/";
    if (item.matchPrefix) return pathname.startsWith(item.matchPrefix);
    if (item.mode) {
      if (pathname !== "/ask") return false;
      return item.mode === "dharma" ? modeParam === "dharma" : modeParam !== "dharma";
    }
    return pathname === item.href;
  };

  return (
    <nav aria-label="Primary Sidebar Navigation" className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
      {SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.labelKey}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-serif transition-all ${
              active
                ? "bg-[#FFFDF7] dark:bg-[#2A1E1A] text-maroon-900 dark:text-[#F5EFE4] font-semibold border border-[#B89550]/50 shadow-sm"
                : "text-maroon-800/85 dark:text-[#D7CBB8] hover:bg-[#FFFDF7]/70 dark:hover:bg-[#261B17] hover:text-maroon-950"
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#B89550]" : "text-maroon-700/70 dark:text-[#B89550]/75"}`} />
            <span className="leading-snug">{t(item.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export const AppSidebar: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useI18n();

  const navContent = (
    <div className="flex flex-col h-full bg-[#FAF5E9]/95 dark:bg-[#191210] border-r border-[#B89550]/30 text-maroon-950 dark:text-[#F5EFE4]">
      {/* Brand Emblem */}
      <div className="px-5 py-6 border-b border-[#B89550]/25">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-full bg-[#FFFDF7] dark:bg-[#261B17] border border-[#B89550]/60 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <span className="text-lg text-[#B89550]">🪷</span>
          </div>
          <div>
            <p className="font-cinzel text-sm font-bold tracking-wider text-maroon-900 dark:text-[#F5EFE4] leading-tight">
              {t("nav.brandTop")}
            </p>
            <p className="font-cinzel text-xs font-semibold tracking-widest text-[#8C6A18] dark:text-[#E5C55D]">
              {t("nav.brandBottom")}
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <Suspense fallback={<div className="flex-1 px-3 py-5" />}>
        <SidebarNavLinks onNavigate={() => setMobileOpen(false)} />
      </Suspense>

      {/* Source Integrity Notice */}
      <div className="px-4 py-4 border-t border-[#B89550]/20 text-[11px] font-serif text-maroon-800/80 dark:text-[#D7CBB8] bg-[#FFFDF7]/60 dark:bg-[#1E1613]">
        <p className="font-semibold text-maroon-900 dark:text-[#F5EFE4]">{t("nav.sourceTitle")}</p>
        <p className="mt-0.5 leading-relaxed">{t("nav.sourceDesc")}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[85vw] h-full shadow-xl">{navContent}</div>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="flex-1 bg-maroon-950/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block lg:w-72 shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Main Content Area with Single Global Header */}
      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          onMenuToggle={() => setMobileOpen((prev) => !prev)}
          mobileOpen={mobileOpen}
        />
        <div className="flex-1 flex flex-col">{children}</div>
      </div>
    </div>
  );
};
