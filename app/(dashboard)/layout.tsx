"use client";

import React from "react";
import { useAuth } from "@/providers/auth-provider";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { Spinner } from "@/components/ui/spinner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, isDemoMode } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background">
        <Spinner size="lg" />
        <p className="text-sm font-semibold text-muted-foreground mt-4 animate-pulse">
          Loading your workspace...
        </p>
      </div>
    );
  }

  // If no user session, don't show the layout (AuthProvider will handle the redirect)
  if (!user && !isDemoMode) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Collapsible Sidebar */}
      <Sidebar />

      {/* Main Work Area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Navigation Header */}
        <Header />

        {/* Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto p-6 md:py-8 md:pr-8 md:pl-[304px] pb-24">
          <div className="max-w-[1440px] mx-auto w-full page-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
