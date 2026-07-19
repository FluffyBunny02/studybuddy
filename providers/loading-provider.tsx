"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLoadingStore } from "@/hooks/use-loading";
import { Loader2 } from "lucide-react";

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const { isLoading, message } = useLoadingStore();

  return (
    <>
      {children}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/80 dark:bg-black/60 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 20 }}
              className="flex flex-col items-center gap-4 p-6 rounded-2xl border border-border bg-card shadow-2xl w-60 max-w-[90vw]"
            >
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
              {message && (
                <p className="text-sm font-medium text-muted-foreground text-center animate-pulse">
                  {message}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
