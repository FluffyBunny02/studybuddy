"use client";

import React, { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient as initialQueryClient } from "@/lib/query-client";
import { ThemeProvider } from "./theme-provider";
import { AuthProvider } from "./auth-provider";
import { ToastProvider } from "./toast-provider";
import { LoadingProvider } from "./loading-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  // Ensure queryClient instance is persistent per-request in Next.js Server Components
  const [queryClient] = useState(() => initialQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <LoadingProvider>
              {children}
            </LoadingProvider>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
