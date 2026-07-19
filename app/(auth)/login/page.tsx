"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/providers/auth-provider";
import { toast } from "@/hooks/use-toast";

function humanizeFirebaseError(code: string): string {
  const map: Record<string, string> = {
    "auth/invalid-credential":     "Incorrect email or password.",
    "auth/user-not-found":         "No account found with this email.",
    "auth/wrong-password":         "Incorrect password.",
    "auth/too-many-requests":      "Too many attempts. Please wait and try again.",
    "auth/email-already-in-use":   "An account with this email already exists.",
    "auth/weak-password":          "Password must be at least 6 characters.",
    "auth/popup-closed-by-user":   "Sign-in popup was closed before completing.",
    "auth/operation-not-allowed":  "This sign-in method is not enabled. Please enable it in the Firebase Console.",
    "auth/network-request-failed": "Network error. Please check your connection.",
    "auth/configuration-not-found":"Firebase Auth is not configured correctly for this domain.",
  };
  return map[code] ?? "Sign-in failed. Please try again.";
}

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { loginAsDemo } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, data.email, data.password);
      toast.success("Welcome back to StudyBuddy!");
      router.push("/");
    } catch (error: any) {
      console.error(error);
      toast.error(humanizeFirebaseError(error.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success("Signed in with Google successfully!");
      router.push("/");
    } catch (error: any) {
      console.error(error);
      toast.error(humanizeFirebaseError(error.code));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    try {
      // Try real Firebase login first
      await signInWithEmailAndPassword(auth, "demo@studybuddy.com", "studybuddy123");
      toast.success("Signed in as demo user!");
    } catch {
      // Fallback: activate localStorage demo mode so auth guard allows access
      loginAsDemo();
      toast.success("Entering demo mode — explore all features!");
    } finally {
      setLoading(false);
    }
    router.push("/");
  };

  return (
    <main className="w-full h-screen flex flex-col md:flex-row overflow-hidden bg-background text-on-surface">
      {/* Left Side: Visual Experience */}
      <section className="hidden md:flex md:w-1/2 bg-primary-container relative flex-col items-center justify-center p-8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/30 to-secondary/10 opacity-50 z-10"></div>
        <div className="absolute inset-0 z-0">
          <div className="w-full h-full bg-cover bg-center opacity-40 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-700 via-blue-900 to-slate-900">
            <span className="material-symbols-outlined text-[200px] text-white/5 animate-pulse">
              local_library
            </span>
          </div>
        </div>
        <div className="relative z-20 text-center max-w-lg space-y-6">
          <div className="mb-6 inline-flex p-4 rounded-full bg-white/10 backdrop-blur-md animate-bounce duration-[3000ms]">
            <span className="material-symbols-outlined text-white text-[64px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              psychology
            </span>
          </div>
          <h1 className="text-white font-bold text-4xl tracking-tight">StudyBuddy</h1>
          <p className="text-white/80 text-lg px-4">
            Master your subjects with AI-powered study guides, collaborative workspaces, and personalized learning paths.
          </p>
          <div className="mt-8 bg-white/10 border border-white/20 backdrop-blur rounded-2xl p-6 flex items-center gap-4 text-left shadow-lg">
            <div className="h-12 w-12 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container">
              <span className="material-symbols-outlined">auto_awesome</span>
            </div>
            <div>
              <p className="font-bold text-sm text-white">Smart Flashcards</p>
              <p className="text-white/70 text-xs mt-1">AI generates custom decks from your notes in seconds.</p>
            </div>
          </div>
        </div>
        <div className="absolute bottom-6 left-6 z-20 opacity-60">
          <p className="text-white text-xs">© 2026 StudyBuddy AI Platform</p>
        </div>
      </section>

      {/* Right Side: Login Form */}
      <section className="w-full md:w-1/2 bg-surface-container-lowest flex flex-col items-center justify-center p-6 md:p-12 overflow-y-auto">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Branding */}
          <div className="md:hidden flex flex-col items-center mb-6">
            <span className="material-symbols-outlined text-primary text-[48px] mb-2" style={{ fontVariationSettings: "'FILL' 1" }}>
              psychology
            </span>
            <h2 className="text-2xl font-bold text-primary">StudyBuddy</h2>
          </div>

          <div className="text-center md:text-left space-y-1">
            <h2 className="text-2xl md:text-3xl font-bold text-on-surface">Welcome Back</h2>
            <p className="text-sm text-on-surface-variant">Continue your learning journey today.</p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleGoogleLogin}
              disabled={loading || isSubmitting}
              className="w-full flex items-center justify-center gap-3 h-[48px] bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low transition-all rounded-xl font-bold text-sm text-on-surface shadow-sm cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>

            <button
              onClick={handleDemoLogin}
              disabled={loading || isSubmitting}
              className="w-full flex items-center justify-center gap-3 h-[48px] bg-surface-container-low text-primary hover:bg-surface-variant transition-all rounded-xl font-bold text-sm cursor-pointer border border-outline-variant/20"
            >
              <span className="material-symbols-outlined">verified_user</span>
              <span>Demo Account Auto-Login</span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-outline-variant/30"></div>
            <span className="mx-4 text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">
              Or email
            </span>
            <div className="flex-grow border-t border-outline-variant/30"></div>
          </div>

          {/* Standard Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant block ml-1" htmlFor="email">
                Email Address
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                  mail
                </span>
                <input
                  {...register("email")}
                  className="w-full pl-10 pr-4 py-3 bg-surface border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-sm"
                  id="email"
                  placeholder="name@university.edu"
                  type="email"
                />
              </div>
              {errors.email && (
                <p className="text-xs font-bold text-error ml-1">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center px-1">
                <label className="text-xs font-bold text-on-surface-variant block" htmlFor="password">
                  Password
                </label>
                <Link href="/forgot-password" className="text-xs font-bold text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                  lock
                </span>
                <input
                  {...register("password")}
                  className="w-full pl-10 pr-12 py-3 bg-surface border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-sm"
                  id="password"
                  placeholder="••••••••"
                  type={showPassword ? "text" : "password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface-variant cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-bold text-error ml-1">{errors.password.message}</p>
              )}
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading || isSubmitting}
              className="w-full h-[52px] bg-primary text-on-primary font-bold rounded-xl hover:bg-primary/90 hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? "Signing In..." : "Sign In"}</span>
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          </form>

          {/* Footer Links */}
          <div className="text-center pt-4">
            <p className="text-sm text-on-surface-variant">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="text-primary font-bold hover:underline">
                Create account
              </Link>
            </p>
          </div>

          {/* Terms */}
          <div className="pt-6 border-t border-outline-variant/35 text-center">
            <p className="text-[10px] leading-relaxed text-outline uppercase tracking-wider font-semibold">
              By signing in, you agree to our{" "}
              <a className="underline" href="#">
                Terms of Service
              </a>{" "}
              &amp;{" "}
              <a className="underline" href="#">
                Privacy Policy
              </a>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
