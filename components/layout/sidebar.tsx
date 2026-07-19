"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/utils/cn";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/", icon: "dashboard" },
  { label: "Library", href: "/library", icon: "library_books" },
  { label: "Upload", href: "/upload", icon: "cloud_upload" },
  { label: "AI Workspace", href: "/ai-workspace", icon: "psychology" },
  { label: "Flashcards", href: "/flashcards", icon: "style" },
  { label: "Quiz", href: "/quiz", icon: "quiz" },
  { label: "Analytics", href: "/analytics", icon: "analytics" },
  { label: "Planner", href: "/planner", icon: "calendar_today" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isLinkActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Desktop SideNavBar */}
      <aside className="w-[280px] h-screen fixed left-0 top-0 hidden md:flex flex-col bg-surface-container-lowest border-r border-outline-variant/30 p-4 z-50">
        <div className="mb-8 px-2">
          <h1 className="text-xl font-bold text-primary tracking-tight">StudyBuddy</h1>
          <p className="text-xs text-on-surface-variant font-medium">AI Study Companion</p>
        </div>
        
        <nav className="flex-1 space-y-1 overflow-y-auto custom-scrollbar">
          {NAV_ITEMS.map((item) => {
            const active = isLinkActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  active
                    ? "flex items-center gap-4 px-4 py-2 bg-primary-container text-on-primary-container rounded-xl font-bold transition-transform active:scale-95 duration-150"
                    : "flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:bg-surface-container rounded-xl transition-colors"
                )}
              >
                <span className="material-symbols-outlined" style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}>
                  {item.icon}
                </span>
                <span className="text-sm font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 space-y-2">
          <Link
            href="/upload"
            className="w-full bg-primary text-on-primary py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity active:scale-[0.98] transition-transform"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span>New Study Session</span>
          </Link>
          
          <div className="pt-4 border-t border-outline-variant/30 mt-4">
            <Link
              href="/settings"
              className={cn(
                isLinkActive("/settings")
                  ? "flex items-center gap-4 px-4 py-2 bg-primary-container text-on-primary-container rounded-xl font-bold"
                  : "flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:bg-surface-container rounded-xl transition-colors"
              )}
            >
              <span className="material-symbols-outlined">settings</span>
              <span className="text-sm font-semibold">Settings</span>
            </Link>

            <Link href="/profile" className="flex items-center gap-3 px-4 py-3 mt-2 bg-surface-container-low rounded-xl hover:bg-surface-container transition-colors">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center text-primary font-bold">
                {user?.email ? user.email.charAt(0).toUpperCase() : "A"}
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-xs font-bold text-on-surface truncate">
                  {user?.displayName || user?.email?.split("@")[0] || "Alex Rivera"}
                </span>
                <span className="text-[10px] text-on-surface-variant font-semibold tracking-wider uppercase">
                  Premium Student
                </span>
              </div>
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-surface-container-lowest border-t border-outline-variant/30 z-50 flex items-center justify-around px-4">
        <Link
          href="/"
          className={cn(
            isLinkActive("/") ? "text-primary" : "text-on-surface-variant",
            "flex flex-col items-center gap-1"
          )}
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: isLinkActive("/") ? "'FILL' 1" : "'FILL' 0" }}>dashboard</span>
          <span className="text-[10px] font-bold">Home</span>
        </Link>

        <Link
          href="/library"
          className={cn(
            isLinkActive("/library") ? "text-primary" : "text-on-surface-variant",
            "flex flex-col items-center gap-1"
          )}
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: isLinkActive("/library") ? "'FILL' 1" : "'FILL' 0" }}>library_books</span>
          <span className="text-[10px] font-medium">Library</span>
        </Link>

        <Link
          href="/upload"
          className="w-12 h-12 bg-primary text-on-primary rounded-full flex items-center justify-center -translate-y-4 shadow-lg active:scale-90 transition-transform"
        >
          <span className="material-symbols-outlined">add</span>
        </Link>

        <Link
          href="/ai-workspace"
          className={cn(
            isLinkActive("/ai-workspace") ? "text-primary" : "text-on-surface-variant",
            "flex flex-col items-center gap-1"
          )}
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: isLinkActive("/ai-workspace") ? "'FILL' 1" : "'FILL' 0" }}>psychology</span>
          <span className="text-[10px] font-medium">AI</span>
        </Link>

        <Link
          href="/profile"
          className={cn(
            isLinkActive("/profile") ? "text-primary" : "text-on-surface-variant",
            "flex flex-col items-center gap-1"
          )}
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: isLinkActive("/profile") ? "'FILL' 1" : "'FILL' 0" }}>account_circle</span>
          <span className="text-[10px] font-medium">Profile</span>
        </Link>
      </nav>
    </>
  );
}
