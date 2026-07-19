"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function Header() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [formattedDate, setFormattedDate] = useState("");

  // Prevent hydration mismatch for client theme
  useEffect(() => {
    setMounted(true);
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    setFormattedDate(new Date().toLocaleDateString('en-US', options));
  }, []);

  const handleSignOut = async () => {
    try {
      await logout();
      router.push("/login");
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <header className="h-16 w-full sticky top-0 z-40 bg-surface/80 backdrop-blur-md flex items-center justify-between px-6 md:pl-[304px] transition-colors border-b border-outline-variant/10">
      {/* Search Bar */}
      <div className="flex items-center flex-1 max-w-xl">
        <div className="relative w-full group">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors">
            search
          </span>
          <input
            type="text"
            className="w-full bg-surface-container-low border-none rounded-full pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none transition-all"
            placeholder="Search your library, notes, or AI... (Cmd + K)"
          />
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-2">
        <button className="hover:bg-surface-container-high rounded-full p-2 transition-all text-on-surface-variant">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        
        {mounted && (
          <button
            onClick={toggleTheme}
            className="hover:bg-surface-container-high rounded-full p-2 transition-all text-on-surface-variant"
            title="Toggle theme"
          >
            <span className="material-symbols-outlined">
              {theme === "dark" ? "light_mode" : "dark_mode"}
            </span>
          </button>
        )}

        <button
          onClick={handleSignOut}
          className="hover:bg-surface-container-high rounded-full p-2 transition-all text-on-surface-variant"
          title="Sign Out"
        >
          <span className="material-symbols-outlined">logout</span>
        </button>

        <div className="h-8 w-[1px] bg-outline-variant/40 mx-2 hidden sm:block"></div>
        
        <div className="hidden sm:block text-right mr-2 select-none">
          <p className="text-xs font-bold text-on-surface">Today</p>
          <p className="text-[10px] text-on-surface-variant font-medium">{formattedDate || "Loading..."}</p>
        </div>
      </div>
    </header>
  );
}
