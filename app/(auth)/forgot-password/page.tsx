"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";

const forgotPasswordSchema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, data.email);
      setSubmittedEmail(data.email);
      setSuccess(true);
      toast.success("Password reset instructions sent!");
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to send reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen flex items-center justify-center p-6 overflow-hidden relative">
      <main className="relative z-10 w-full max-w-[440px] space-y-6">
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center shadow-lg mb-4">
            <span className="material-symbols-outlined text-white text-[32px]">psychology</span>
          </div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">StudyBuddy</h1>
          <p className="text-on-surface-variant text-sm mt-1">AI Study Companion</p>
        </div>

        {/* Form Card */}
        <div className="glass-card rounded-2xl p-6 md:p-8 shadow-xl border border-outline-variant/30">
          {!success ? (
            <div className="flex flex-col space-y-4">
              <div className="text-center mb-2">
                <h2 className="text-xl font-bold text-on-surface">Forgot password?</h2>
                <p className="text-on-surface-variant text-xs mt-1">No worries, we&apos;ll send you reset instructions.</p>
              </div>
              
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface-variant ml-1" htmlFor="email">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">
                      mail
                    </span>
                    <input
                      {...register("email")}
                      className="w-full pl-10 pr-4 py-3 bg-surface border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-sm"
                      id="email"
                      placeholder="name@university.edu"
                      type="email"
                      required
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs font-bold text-error ml-1">{errors.email.message}</p>
                  )}
                </div>

                <button
                  disabled={loading}
                  className="w-full py-3 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary/95 transition-all active:scale-[0.99] shadow-md flex items-center justify-center gap-2 cursor-pointer text-sm disabled:opacity-50"
                  type="submit"
                >
                  <span>{loading ? "Sending Reset Link..." : "Send Reset Link"}</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-secondary-container/20 text-secondary rounded-full flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[40px]">mark_email_read</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-on-surface">Check your email</h2>
                <p className="text-on-surface-variant text-xs mt-1">
                  We&apos;ve sent a password reset link to{" "}
                  <span className="font-semibold text-primary">{submittedEmail}</span>
                </p>
              </div>
              <div className="w-full p-4 bg-surface-container-low rounded-xl border border-outline-variant/30">
                <p className="text-[10px] text-on-surface-variant leading-relaxed">
                  Didn&apos;t receive the email? Check your spam folder or try resending.
                </p>
              </div>
              <a
                href="mailto:"
                className="w-full py-3 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md text-center block text-sm"
              >
                Open Email App
              </a>
            </div>
          )}

          {/* Shared Footer */}
          <div className="mt-6 pt-4 border-t border-outline-variant/20 flex justify-center">
            <Link
              href="/login"
              className="flex items-center gap-1 text-on-surface-variant hover:text-primary transition-colors text-xs font-bold group"
            >
              <span className="material-symbols-outlined text-[16px] group-hover:-translate-x-1 transition-transform">
                keyboard_backspace
              </span>
              <span>Back to Login</span>
            </Link>
          </div>
        </div>

        {/* Decorative Info Chips */}
        <div className="flex flex-wrap justify-center gap-2 opacity-70">
          <span className="px-3 py-1 bg-surface-container-high rounded-full text-[10px] text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">verified_user</span>
            <span>256-bit Encryption</span>
          </span>
          <span className="px-3 py-1 bg-surface-container-high rounded-full text-[10px] text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">support_agent</span>
            <span>24/7 Support</span>
          </span>
        </div>
      </main>

      {/* Decorative book image placeholder */}
      <div className="fixed top-6 right-6 hidden lg:block w-32 h-32 opacity-15 pointer-events-none">
        <span className="material-symbols-outlined text-[100px] text-primary">local_library</span>
      </div>
    </div>
  );
}
