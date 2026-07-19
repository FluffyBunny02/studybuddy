"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorId: string | null;
}

/**
 * Production Error Boundary
 * - Logs errors to console (structured) for cloud log ingestion
 * - Shows user-friendly fallback UI
 * - Provides reset and home navigation
 * - Hides stack traces in production
 */
export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorId: null
  };

  public static getDerivedStateFromError(error: Error): State {
    const errorId = `err_${Date.now()}`;
    return { hasError: true, error, errorId };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Structured error log for cloud log ingestion (Datadog, Sentry-compatible shape)
    const errorPayload = {
      timestamp: new Date().toISOString(),
      errorId: this.state.errorId,
      message: error.message,
      name: error.name,
      stack: process.env.NODE_ENV === "development" ? error.stack : "[hidden in production]",
      componentStack: process.env.NODE_ENV === "development" ? errorInfo.componentStack : "[hidden]",
      url: typeof window !== "undefined" ? window.location.href : "unknown"
    };
    console.error("[StudyBuddy Error Boundary]", JSON.stringify(errorPayload, null, 2));
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorId: null });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorId: null });
    if (typeof window !== "undefined") window.location.href = "/";
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-screen flex flex-col items-center justify-center p-6 bg-background"
        >
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-8 shadow-xl flex flex-col items-center text-center gap-6">
            <div className="w-16 h-16 rounded-full bg-error-container flex items-center justify-center">
              <span
                className="material-symbols-outlined text-on-error-container text-3xl"
                aria-hidden="true"
              >
                error
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="text-lg font-bold text-on-surface">Something went wrong</h1>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                An unexpected error occurred. Please try again or return to the dashboard.
              </p>
              {process.env.NODE_ENV === "development" && this.state.error && (
                <div className="mt-3 text-left bg-surface-container p-3 rounded-xl max-h-40 overflow-y-auto border border-error/20">
                  <code className="text-[10px] text-error break-all whitespace-pre-wrap font-mono">
                    {this.state.error.toString()}
                  </code>
                </div>
              )}
              {this.state.errorId && (
                <p className="text-[9px] text-on-surface-variant/60 font-mono">
                  Error ID: {this.state.errorId}
                </p>
              )}
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={this.handleGoHome}
                aria-label="Go back to home page"
                className="flex-1 py-2.5 bg-surface-container-high hover:bg-surface-variant text-on-surface font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">home</span>
                <span>Go Home</span>
              </button>
              <button
                onClick={this.handleReset}
                aria-label="Try to recover from error"
                className="flex-1 py-2.5 bg-primary hover:bg-primary/90 text-on-primary font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
                <span>Try Again</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
