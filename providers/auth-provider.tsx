"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { initializeFirestoreCollections } from "@/lib/firestore-bootstrap";
import { useRouter, usePathname } from "next/navigation";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isDemoMode: boolean;
  loginAsDemo: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PUBLIC_ROUTES = ["/login", "/register", "/forgot-password"];
const DEMO_MODE_KEY = "studybuddy_demo_mode";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check for demo mode flag persisted in localStorage
    const demoFlag = typeof window !== "undefined"
      ? localStorage.getItem(DEMO_MODE_KEY) === "true"
      : false;
    if (demoFlag) {
      setIsDemoMode(true);
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          await initializeFirestoreCollections(currentUser.uid);
        } catch (err) {
          console.warn("Firestore bootstrap failed:", err);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // ─── Route guard — only runs once auth state is resolved ─────────────────
  useEffect(() => {
    if (loading) return;

    const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
    const isAuthenticated = !!user || isDemoMode;

    if (!isAuthenticated && !isPublicRoute) {
      router.push("/login");
    } else if (isAuthenticated && isPublicRoute) {
      router.push("/");
    }
  }, [loading, user, isDemoMode, pathname, router]);

  const loginAsDemo = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(DEMO_MODE_KEY, "true");
    }
    setIsDemoMode(true);
    setLoading(false);
  };

  const logout = async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(DEMO_MODE_KEY);
    }
    setIsDemoMode(false);
    setUser(null);
    try {
      await auth.signOut();
    } catch (err) {
      console.error("Sign out error:", err);
    }
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, loading, isDemoMode, loginAsDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
