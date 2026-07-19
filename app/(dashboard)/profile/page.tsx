"use client";

import React from "react";
import { useAuth } from "@/providers/auth-provider";
import { toast } from "@/hooks/use-toast";

const WEEKLY_HOURS = [40, 65, 85, 95, 50, 70, 30];
const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const maxH = 95;

const ACHIEVEMENTS = [
  { label: "Night Owl", icon: "emoji_events", bg: "bg-tertiary-fixed text-tertiary", locked: false },
  { label: "10 Day Streak", icon: "local_fire_department", bg: "bg-primary-fixed text-primary", locked: false },
  { label: "Quiz Master", icon: "school", bg: "bg-secondary-container text-secondary", locked: false },
  { label: "AI Expert", icon: "auto_awesome", bg: "bg-surface-variant text-on-surface-variant", locked: true },
  { label: "Librarian", icon: "menu_book", bg: "bg-tertiary-container text-on-tertiary-container", locked: false },
  { label: "Top 1%", icon: "verified_user", bg: "bg-primary text-on-primary", locked: false },
];

const GOALS = [
  { title: "Master React Context", date: "Oct 15", icon: "code", iconBg: "bg-primary-container text-on-primary-container", badge: "High Priority", badgeBg: "bg-primary-fixed text-on-primary-fixed-variant", pct: 85, barColor: "bg-primary" },
  { title: "Neural Networks 101", date: "Nov 01", icon: "psychology", iconBg: "bg-secondary-container text-on-secondary-container", badge: "Personal", badgeBg: "bg-surface-variant text-on-surface-variant", pct: 40, barColor: "bg-secondary" },
  { title: "UI Design Portfolio", date: "Sept 30", icon: "draw", iconBg: "bg-tertiary-fixed text-on-tertiary-fixed-variant", badge: "Due Soon", badgeBg: "bg-error-container text-on-error-container", pct: 92, barColor: "bg-tertiary" },
];

export default function ProfilePage() {
  const { user } = useAuth();
  const displayName = user?.displayName || "Alex Thompson";
  const email = user?.email || "alex.thompson@stanford.edu";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="max-w-[1440px] mx-auto pb-12 space-y-6 text-on-surface">
      {/* Profile Header Card */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden shadow-sm border border-outline-variant/25">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-20 -mt-20 pointer-events-none"></div>
        
        {/* Avatar */}
        <div className="relative shrink-0">
          <div className="w-32 h-32 md:w-36 md:h-36 rounded-full border-4 border-primary-container shadow-lg overflow-hidden">
            {user?.photoURL ? (
              <img src={user.photoURL} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-primary-container flex items-center justify-center text-on-primary-container text-4xl font-bold">
                {initials}
              </div>
            )}
          </div>
          <div className="absolute bottom-2 right-2 bg-secondary text-on-secondary p-1 rounded-full border-2 border-white shadow-sm">
            <span className="material-symbols-outlined text-[14px]">verified</span>
          </div>
        </div>

        {/* Info */}
        <div className="text-center md:text-left flex-1 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <h2 className="text-2xl font-bold">{displayName}</h2>
            <span className="px-3 py-1 bg-primary-fixed text-on-primary-fixed-variant rounded-full text-[10px] font-bold uppercase tracking-wide w-fit mx-auto md:mx-0">
              Level 42 Architect
            </span>
          </div>
          <p className="text-xs text-on-surface-variant">{email} • Computer Science Major</p>
          <div className="flex flex-wrap justify-center md:justify-start gap-1.5">
            {["#DeepLearning", "#UIUXDesign", "#AcademicWriting"].map((tag) => (
              <span key={tag} className="px-2.5 py-1 bg-surface-container text-on-surface-variant rounded-lg text-[10px] font-bold border border-outline-variant/25">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 shrink-0">
          <button
            onClick={() => toast.success("Profile editing is coming soon!")}
            className="bg-primary text-on-primary px-6 py-2.5 rounded-xl font-bold shadow-md hover:shadow-lg active:scale-[0.98] transition-all cursor-pointer text-xs"
          >
            Edit Profile
          </button>
          <button
            onClick={() => toast.success("Profile link copied to clipboard!")}
            className="bg-surface-container-high text-primary p-2.5 rounded-xl hover:bg-primary-container hover:text-on-primary-container transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">share</span>
          </button>
        </div>
      </section>

      {/* Stats + Achievements */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left: Stats */}
        <section className="md:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/25 flex items-center gap-4">
              <div className="w-12 h-12 bg-primary-container/20 rounded-xl flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[28px]">schedule</span>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wide">Total Study Hours</p>
                <h3 className="text-xl font-bold text-on-surface mt-0.5">1,284.5</h3>
              </div>
            </div>
            <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/25 flex items-center gap-4">
              <div className="w-12 h-12 bg-secondary-container/30 rounded-xl flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[28px]">task_alt</span>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wide">Quizzes Taken</p>
                <h3 className="text-xl font-bold text-on-surface mt-0.5">342</h3>
              </div>
            </div>
          </div>

          {/* Weekly Progress Chart */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/25">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-bold uppercase tracking-wide">Weekly Progress</h3>
              <select className="bg-surface-container-low border border-outline-variant/25 rounded-lg text-xs font-bold py-1.5 px-3 focus:outline-none">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
              </select>
            </div>
            <div className="flex items-end gap-2 h-36 px-2">
              {WEEKLY_HOURS.map((h, idx) => (
                <div key={WEEK_DAYS[idx]} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className={`w-full rounded-t-lg transition-all hover:opacity-90 ${
                      h === maxH ? "bg-primary-container" : "bg-surface-container-high hover:bg-primary/30"
                    }`}
                    style={{ height: `${(h / maxH) * 100}%` }}
                  ></div>
                  <span className="text-[9px] font-bold text-on-surface-variant">{WEEK_DAYS[idx]}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Achievements */}
        <section className="md:col-span-4 bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wide">Achievements</h3>
            <button className="text-primary text-xs font-bold hover:underline">View All</button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {ACHIEVEMENTS.map((badge) => (
              <div key={badge.label} className={`flex flex-col items-center gap-1 ${badge.locked ? "opacity-40 grayscale" : ""}`}>
                <div className={`w-14 h-14 ${badge.bg} rounded-full flex items-center justify-center shadow-sm border-2 border-white`}>
                  <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {badge.icon}
                  </span>
                </div>
                <p className="text-[9px] font-bold text-center leading-tight">{badge.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-auto pt-4 border-t border-outline-variant/25 space-y-2">
            <p className="text-xs text-on-surface-variant">
              Next Reward: <span className="text-primary font-bold">Elite Researcher</span>
            </p>
            <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary to-secondary w-[75%] rounded-full"></div>
            </div>
          </div>
        </section>
      </div>

      {/* Study Goals Tracker */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold uppercase tracking-wide">Study Goals Tracker</h3>
            <span className="px-2.5 py-0.5 bg-secondary-container/30 text-secondary rounded-full text-[10px] font-bold">3 Active Goals</span>
          </div>
          <button
            onClick={() => toast.success("Create new study goal coming soon!")}
            className="flex items-center gap-1 text-primary font-bold text-xs hover:bg-primary-container/10 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>New Goal</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {GOALS.map((goal) => (
            <div key={goal.title} className="flex flex-col gap-3 p-4 bg-surface-container-low rounded-2xl border border-outline-variant/20 hover:shadow-md transition-all">
              <div className="flex justify-between items-start">
                <div className={`w-9 h-9 ${goal.iconBg} rounded-xl flex items-center justify-center`}>
                  <span className="material-symbols-outlined text-[20px]">{goal.icon}</span>
                </div>
                <span className={`text-[9px] font-bold ${goal.badgeBg} px-2 py-0.5 rounded-lg`}>
                  {goal.badge}
                </span>
              </div>
              <div>
                <h4 className="text-xs font-bold">{goal.title}</h4>
                <p className="text-[10px] text-on-surface-variant mt-0.5">Target Date: {goal.date}</p>
              </div>
              <div className="mt-auto space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-on-surface-variant">Progress</span>
                  <span className={goal.barColor === "bg-primary" ? "text-primary" : goal.barColor === "bg-secondary" ? "text-secondary" : "text-tertiary"}>
                    {goal.pct}%
                  </span>
                </div>
                <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                  <div className={`h-full ${goal.barColor} rounded-full`} style={{ width: `${goal.pct}%` }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
