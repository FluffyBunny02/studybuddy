"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useTheme } from "next-themes";
import { toast } from "@/hooks/use-toast";
import { useDocumentsStore } from "@/hooks/use-documents";
import { updateProfile, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";

type TabId = "account" | "appearance" | "notifications" | "ai" | "storage";

interface TabConfig {
  id: TabId;
  label: string;
  icon: string;
}

const TABS: TabConfig[] = [
  { id: "account", label: "Account", icon: "person" },
  { id: "appearance", label: "Appearance", icon: "palette" },
  { id: "notifications", label: "Notifications", icon: "notifications_active" },
  { id: "ai", label: "AI Preferences", icon: "smart_toy" },
  { id: "storage", label: "Storage & Data", icon: "database" },
];

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`w-12 h-6 rounded-full relative transition-colors cursor-pointer ${on ? "bg-primary" : "bg-outline-variant"}`}
    >
      <div
        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${on ? "right-1" : "left-1"}`}
      ></div>
    </button>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { documents, fetchDocuments } = useDocumentsStore();

  // Fetch user docs for storage tab
  React.useEffect(() => {
    if (user) fetchDocuments(user.uid);
  }, [user, fetchDocuments]);

  const [activeTab, setActiveTab] = useState<TabId>("account");
  const [fullName, setFullName] = useState(user?.displayName || "");
  const [bio, setBio] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);

  const [aiLevel, setAiLevel] = useState<"Passive" | "Balanced" | "Intense">("Balanced");
  const [autoFlashcards, setAutoFlashcards] = useState(true);
  const [notifStudy, setNotifStudy] = useState(true);
  const [notifQuiz, setNotifQuiz] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  // ── Real profile save ──────────────────────────────────────────────────────
  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await updateProfile(user, { displayName: fullName.trim() || user.displayName });
      toast.success("Profile updated successfully!");
    } catch (err: any) {
      toast.error(`Failed to save: ${err?.message || "Unknown error"}`);
    } finally {
      setIsSaving(false);
    }
  };

  // ── Real password reset email ──────────────────────────────────────────────
  const handlePasswordReset = async () => {
    const email = user?.email;
    if (!email) return;
    setIsSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success(`Password reset email sent to ${email}`);
    } catch (err: any) {
      toast.error(`Failed to send reset email: ${err?.message || "Unknown error"}`);
    } finally {
      setIsSendingReset(false);
    }
  };

  // ── Real sign out ──────────────────────────────────────────────────────────
  const handleSignOut = async () => {
    try {
      await logout();
    } catch {
      toast.error("Sign out failed. Please try again.");
    }
  };

  // ── Storage stats from real documents ─────────────────────────────────────
  const storageStats = useMemo(() => {
    const byType: Record<string, number> = { PDF: 0, DOCX: 0, PPTX: 0, Other: 0 };
    let totalBytes = 0;

    documents.forEach((doc) => {
      // doc.size is a string like "1.2 MB" or "340 KB"
      const parseBytes = (sizeStr: string): number => {
        const match = sizeStr?.match(/([\d.]+)\s*(KB|MB|GB)/i);
        if (!match) return 0;
        const val = parseFloat(match[1]);
        const unit = match[2].toUpperCase();
        if (unit === "KB") return val * 1024;
        if (unit === "MB") return val * 1024 * 1024;
        if (unit === "GB") return val * 1024 * 1024 * 1024;
        return 0;
      };

      const bytes = parseBytes(doc.size);
      totalBytes += bytes;
      if (doc.type === "PDF") byType.PDF += bytes;
      else if (doc.type === "DOCX" || doc.type === "Word") byType.DOCX += bytes;
      else if (doc.type === "PPTX") byType.PPTX += bytes;
      else byType.Other += bytes;
    });

    const toMB = (b: number) => (b / (1024 * 1024)).toFixed(1);
    const toGB = (b: number) => (b / (1024 * 1024 * 1024)).toFixed(2);
    const totalMB = totalBytes / (1024 * 1024);
    const QUOTA_MB = 500;
    const pct = Math.min(100, (totalMB / QUOTA_MB) * 100);

    return {
      pdf: { label: "PDFs", mb: toMB(byType.PDF), pct: totalBytes > 0 ? (byType.PDF / totalBytes) * 100 : 0 },
      docx: { label: "DOCX", mb: toMB(byType.DOCX), pct: totalBytes > 0 ? (byType.DOCX / totalBytes) * 100 : 0 },
      pptx: { label: "PPTX", mb: toMB(byType.PPTX), pct: totalBytes > 0 ? (byType.PPTX / totalBytes) * 100 : 0 },
      other: { label: "Other", mb: toMB(byType.Other), pct: totalBytes > 0 ? (byType.Other / totalBytes) * 100 : 0 },
      total: { mb: toMB(totalBytes), gb: toGB(totalBytes) },
      quotaMB: QUOTA_MB,
      usedPct: pct,
      docCount: documents.length,
    };
  }, [documents]);

  // ── Export all data as JSON download ───────────────────────────────────────
  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: { displayName: user?.displayName, email: user?.email, uid: user?.uid },
      documents: documents.map((d) => ({
        name: d.name, subject: d.subject, type: d.type, size: d.size, status: d.status
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studybuddy-export-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Data exported successfully!");
  };

  return (
    <div className="max-w-[1200px] mx-auto pb-12 text-on-surface">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-on-surface">Settings</h1>
        <p className="text-xs text-on-surface-variant mt-1">Manage your account preferences, appearance, and AI integrations.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Settings Tabs Navigation */}
        <nav className="lg:col-span-3 space-y-1">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-xs font-bold cursor-pointer ${
                  active
                    ? "bg-surface-container-lowest shadow-sm border-l-4 border-primary text-primary"
                    : "text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}

          {/* Sign Out */}
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-xs font-bold cursor-pointer text-error hover:bg-error-container/20 mt-4"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span>Sign Out</span>
          </button>
        </nav>

        {/* Settings Content Area */}
        <div className="lg:col-span-9 space-y-6">

          {/* ── Account Tab ─────────────────────────────────────────────── */}
          {activeTab === "account" && (
            <section className="bg-surface-container-lowest rounded-2xl shadow-sm p-6 border border-outline-variant/25 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wide">Account Information</h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">Update your personal details and security settings.</p>
                </div>
                <button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className="px-5 py-2 bg-primary text-on-primary rounded-full text-xs font-bold hover:shadow-lg transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>

              {/* Avatar + name row */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary text-lg font-bold shrink-0">
                  {(user?.displayName || user?.email || "?")[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold">{user?.displayName || user?.email || "Anonymous"}</p>
                  <p className="text-[10px] text-on-surface-variant mt-0.5">{user?.email}</p>
                  <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full mt-1 ${user?.emailVerified ? "bg-secondary/10 text-secondary" : "bg-outline-variant/30 text-on-surface-variant"}`}>
                    <span className="material-symbols-outlined text-[11px]">{user?.emailVerified ? "verified" : "pending"}</span>
                    {user?.emailVerified ? "Email Verified" : "Email Unverified"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-bold text-on-surface">Display Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={user?.displayName || "Your name"}
                    className="w-full px-3 py-2.5 border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-xs bg-surface"
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-bold text-on-surface">Email Address</label>
                  <input
                    type="email"
                    value={user?.email || ""}
                    readOnly
                    className="w-full px-3 py-2.5 border border-outline-variant rounded-xl outline-none text-xs bg-surface-container opacity-60 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">Bio <span className="text-on-surface-variant font-normal">(optional)</span></label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  placeholder="Tell us about yourself..."
                  className="w-full px-3 py-2.5 border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-xs bg-surface resize-none"
                />
              </div>

              <div className="pt-5 border-t border-outline-variant/25 space-y-3">
                <h3 className="text-xs font-bold">Password & Security</h3>
                <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-[18px]">lock_reset</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold">Change Password</p>
                      <p className="text-[10px] text-on-surface-variant">A reset link will be sent to {user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={handlePasswordReset}
                    disabled={isSendingReset}
                    className="text-primary font-bold text-xs cursor-pointer hover:underline disabled:opacity-60"
                  >
                    {isSendingReset ? "Sending..." : "Send Reset Email"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ── Appearance Tab ──────────────────────────────────────────── */}
          {activeTab === "appearance" && (
            <section className="bg-surface-container-lowest rounded-2xl shadow-sm p-6 border border-outline-variant/25 space-y-6">
              <h2 className="text-sm font-bold uppercase tracking-wide">Appearance</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => { setTheme("light"); toast.success("Switched to Light Mode"); }}
                  className={`cursor-pointer border-2 rounded-2xl p-4 transition-all ${theme === "light" ? "border-primary" : "border-transparent hover:border-outline"}`}
                >
                  <div className="aspect-video bg-surface-container rounded-xl mb-3 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-3xl">light_mode</span>
                  </div>
                  <p className="text-xs font-bold text-center">Light Mode</p>
                </button>
                <button
                  onClick={() => { setTheme("dark"); toast.success("Switched to Dark Mode"); }}
                  className={`cursor-pointer border-2 rounded-2xl p-4 bg-surface-container-highest transition-all ${theme === "dark" ? "border-primary" : "border-transparent hover:border-outline"}`}
                >
                  <div className="aspect-video bg-on-surface-variant/10 rounded-xl mb-3 flex items-center justify-center">
                    <span className="material-symbols-outlined text-3xl">dark_mode</span>
                  </div>
                  <p className="text-xs font-bold text-center">Dark Mode</p>
                </button>
              </div>
              <div className="space-y-4 pt-4 border-t border-outline-variant/25">
                {[
                  { label: "Reduced Motion", desc: "Minimize UI animations during study sessions.", val: reducedMotion, fn: () => setReducedMotion((v) => !v) },
                  { label: "High Contrast", desc: "Enhance visibility for text and UI elements.", val: highContrast, fn: () => setHighContrast((v) => !v) },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold">{item.label}</p>
                      <p className="text-[10px] text-on-surface-variant mt-0.5">{item.desc}</p>
                    </div>
                    <Toggle on={item.val} onToggle={() => { item.fn(); toast.success(`${item.label} ${!item.val ? "enabled" : "disabled"}.`); }} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── Notifications Tab ───────────────────────────────────────── */}
          {activeTab === "notifications" && (
            <section className="bg-surface-container-lowest rounded-2xl shadow-sm p-6 border border-outline-variant/25 space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wide">Notification Preferences</h2>
              <div className="space-y-3">
                {[
                  { label: "Study Reminders", desc: "Daily reminders to stick to your schedule.", val: notifStudy, fn: () => setNotifStudy((v) => !v) },
                  { label: "Quiz Results", desc: "Get notified when AI grading is complete.", val: notifQuiz, fn: () => setNotifQuiz((v) => !v) },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between p-4 bg-surface-container-low rounded-2xl">
                    <div>
                      <p className="text-xs font-bold">{item.label}</p>
                      <p className="text-[10px] text-on-surface-variant mt-0.5">{item.desc}</p>
                    </div>
                    <Toggle on={item.val} onToggle={() => { item.fn(); toast.success(`${item.label} ${!item.val ? "enabled" : "disabled"}.`); }} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── AI Preferences Tab ─────────────────────────────────────── */}
          {activeTab === "ai" && (
            <section className="space-y-5">
              <div className="bg-surface-container-lowest rounded-2xl shadow-sm p-6 border border-outline-variant/25 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-[24px]">psychology</span>
                  </div>
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wide">AI Study Companion</h2>
                    <p className="text-[10px] text-on-surface-variant mt-0.5">Configure how the AI interacts with your materials.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold">AI Assistance Level</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(["Passive", "Balanced", "Intense"] as const).map((level) => (
                      <button
                        key={level}
                        onClick={() => { setAiLevel(level); toast.success(`AI level set to ${level}.`); }}
                        className={`p-3 border-2 rounded-2xl text-center transition-all cursor-pointer ${
                          aiLevel === level
                            ? "border-primary bg-primary-container/10"
                            : "border-outline-variant hover:bg-surface-container"
                        }`}
                      >
                        <p className={`text-xs font-bold ${aiLevel === level ? "text-primary" : ""}`}>{level}</p>
                        <p className={`text-[9px] mt-0.5 ${aiLevel === level ? "text-primary/70" : "text-on-surface-variant"}`}>
                          {level === "Passive" ? "Only on request" : level === "Balanced" ? "Proactive hints" : "Real-time coaching"}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-2xl">
                  <div>
                    <p className="text-xs font-bold">Automated Flashcards</p>
                    <p className="text-[10px] text-on-surface-variant mt-0.5">Generate quiz items while reading PDFs.</p>
                  </div>
                  <Toggle on={autoFlashcards} onToggle={() => { setAutoFlashcards((v) => !v); toast.success(`Auto flashcards ${!autoFlashcards ? "enabled" : "disabled"}.`); }} />
                </div>
              </div>
            </section>
          )}

          {/* ── Storage & Data Tab ─────────────────────────────────────── */}
          {activeTab === "storage" && (
            <section className="bg-surface-container-lowest rounded-2xl shadow-sm p-6 border border-outline-variant/25 space-y-6">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide">Storage Management</h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {storageStats.docCount} document{storageStats.docCount !== 1 ? "s" : ""} uploaded &nbsp;·&nbsp; {storageStats.total.mb} MB used
                </p>
              </div>

              {/* Usage bar */}
              <div>
                <div className="flex justify-between text-[10px] text-on-surface-variant mb-1.5">
                  <span>{storageStats.total.mb} MB used</span>
                  <span>{storageStats.quotaMB} MB quota</span>
                </div>
                <div className="w-full h-4 bg-surface-container-highest rounded-full overflow-hidden flex">
                  <div className="h-full bg-primary transition-all" style={{ width: `${storageStats.pdf.pct}%` }} title="PDFs" />
                  <div className="h-full bg-secondary transition-all" style={{ width: `${storageStats.docx.pct}%` }} title="DOCX" />
                  <div className="h-full bg-tertiary transition-all" style={{ width: `${storageStats.pptx.pct}%` }} title="PPTX" />
                  <div className="h-full bg-outline-variant transition-all" style={{ width: `${storageStats.other.pct}%` }} title="Other" />
                </div>
                <p className="text-[10px] text-on-surface-variant mt-1">{storageStats.usedPct.toFixed(1)}% of {storageStats.quotaMB} MB quota used</p>
              </div>

              {/* Legend */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "PDFs", mb: storageStats.pdf.mb, color: "bg-primary" },
                  { label: "DOCX", mb: storageStats.docx.mb, color: "bg-secondary" },
                  { label: "PPTX", mb: storageStats.pptx.mb, color: "bg-tertiary" },
                  { label: "Other", mb: storageStats.other.mb, color: "bg-outline-variant" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.color}`}></span>
                    <div>
                      <p className="text-[10px] font-bold text-on-surface">{item.label}</p>
                      <p className="text-[9px] text-on-surface-variant">{item.mb} MB</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-outline-variant/25 space-y-2">
                <p className="text-xs font-bold">{storageStats.docCount} document{storageStats.docCount !== 1 ? "s" : ""} in your library</p>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={handleExportData}
                    className="px-4 py-2 bg-primary text-on-primary text-xs font-bold rounded-xl cursor-pointer hover:shadow-md transition-all flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">download</span>
                    Export All Data
                  </button>
                  <button
                    onClick={() => toast.info("Cache is managed automatically by your browser.")}
                    className="px-4 py-2 border border-outline-variant text-on-surface-variant text-xs font-bold rounded-xl cursor-pointer hover:bg-surface-container transition-all flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">cleaning_services</span>
                    Clear Cache
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
