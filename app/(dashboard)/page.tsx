"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import Link from "next/link";
import { motion } from "framer-motion";
import { useDocumentsStore } from "@/hooks/use-documents";
import { usePlannerStore } from "@/hooks/use-planner";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 100 } }
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { documents, fetchDocuments, loading: documentsLoading } = useDocumentsStore();
  const { events, fetchEvents, loading: plannerLoading } = usePlannerStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user) {
      void fetchDocuments(user.uid);
      void fetchEvents(user.uid);
    }
  }, [user, fetchDocuments, fetchEvents]);

  const userName = user?.displayName || user?.email?.split("@")[0] || "Student";
  const processedDocs = documents.filter((doc) => doc.status === "Processed").length;
  const upcomingEvents = [...events]
    .filter((event) => !event.completed)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  const recentDocuments = documents.slice(0, 3);

  if (!mounted) {
    return (
      <div className="space-y-6">
        {/* Static Skeleton state for SSR fallback */}
        <div className="h-44 bg-surface-container-low rounded-2xl animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-48 bg-surface-container-low rounded-2xl animate-pulse"></div>
          <div className="h-48 bg-surface-container-low rounded-2xl animate-pulse"></div>
          <div className="h-48 bg-surface-container-low rounded-2xl animate-pulse"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6 pb-12 text-on-surface"
    >
      {/* Welcome Banner */}
      <motion.section
        variants={itemVariants}
        className="relative overflow-hidden rounded-3xl bg-surface-container-lowest border border-outline-variant/20 p-6 md:p-8 flex flex-col md:flex-row justify-between items-center shadow-sm"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/5 to-transparent -z-10"></div>
        <div className="space-y-3 z-10 w-full md:max-w-xl">
          <motion.h2 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="text-2xl md:text-3xl font-bold text-primary"
          >
            Welcome Back, {userName}!
          </motion.h2>
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">
            Ready to master Macroeconomics today? You&apos;ve already completed 40% of your weekly goals. Focus on Active Recall for optimal retention.
          </p>
          <div className="flex gap-2 pt-1.5 flex-wrap">
            <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
              Level 42 Architect
            </span>
            <span className="px-3 py-1 bg-secondary-container/30 text-secondary border border-secondary/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
              Pro Member
            </span>
          </div>
        </div>
        <div className="hidden lg:block z-10 select-none">
          <span className="material-symbols-outlined text-[100px] text-primary/10 animate-pulse">
            school
          </span>
        </div>
      </motion.section>

      {/* Stats Cards Bento Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -4 }}
          className="md:col-span-4 bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Connected Documents</h3>
            <span className="material-symbols-outlined text-tertiary">description</span>
          </div>
          <div className="py-4 flex items-center gap-4">
            <div className="w-14 h-14 bg-tertiary/10 text-tertiary rounded-full flex items-center justify-center shadow-inner">
              <span className="material-symbols-outlined text-3xl font-bold">description</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-on-surface">{documentsLoading ? "…" : documents.length}</p>
              <p className="text-[10px] text-on-surface-variant font-semibold">Uploaded from the backend feed</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          whileHover={{ y: -4 }}
          className="md:col-span-4 bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Planner Items</h3>
            <span className="material-symbols-outlined text-primary">event</span>
          </div>
          <div className="py-4 flex items-center gap-4">
            <div className="w-14 h-14 bg-primary/10 text-primary rounded-full flex items-center justify-center shadow-inner">
              <span className="material-symbols-outlined text-3xl font-bold">event</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-on-surface">{plannerLoading ? "…" : upcomingEvents.length}</p>
              <p className="text-[10px] text-on-surface-variant font-semibold">Upcoming tasks from Firestore</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          whileHover={{ y: -4 }}
          className="md:col-span-4 bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Processed Materials</h3>
            <span className="material-symbols-outlined text-secondary">auto_awesome</span>
          </div>
          <div className="py-4 flex items-center gap-4">
            <div className="w-14 h-14 bg-secondary/10 text-secondary rounded-full flex items-center justify-center shadow-inner">
              <span className="material-symbols-outlined text-3xl font-bold">auto_awesome</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-on-surface">{processedDocs}</p>
              <p className="text-[10px] text-on-surface-variant font-semibold">Ready for AI study tools</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side (8 cols): Exams, Analytics, AI Summaries */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Upcoming Planner Items */}
          <motion.div
            variants={itemVariants}
            className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Upcoming Planner Items</h3>
              <Link href="/planner" className="text-primary text-xs font-bold hover:underline">View Planner</Link>
            </div>
            {upcomingEvents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {upcomingEvents.map((event) => (
                  <div key={event.id} className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/15 flex flex-col justify-between gap-3 hover:border-primary transition-all">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-[22px]">event</span>
                      <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold ${event.priority === "HIGH PRIORITY" ? "bg-error-container text-on-error-container" : "bg-primary-container text-on-primary-container"}`}>
                        {event.priority}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold truncate text-on-surface">{event.title}</h4>
                      <p className="text-[9px] text-on-surface-variant mt-0.5">{event.date} • {event.time || "No time set"}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-outline-variant/30 p-6 text-center text-xs text-on-surface-variant">
                No planner events have been synced yet. Add one from the planner page to see it here.
              </div>
            )}
          </motion.div>

          {/* Weekly Study Hours */}
          <motion.div
            variants={itemVariants}
            className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wide">Weekly Study Hours</h3>
                <p className="text-[10px] text-on-surface-variant">Active focus engagement hours per day</p>
              </div>
              <select className="bg-surface-container-low border border-outline-variant/10 rounded-xl text-xs py-1.5 px-3 focus:outline-none font-bold">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
              </select>
            </div>
            
            <div className="h-44 flex items-end justify-between gap-2.5 pt-4 relative">
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                <div className="border-t border-dashed border-outline-variant w-full h-px"></div>
                <div className="border-t border-dashed border-outline-variant w-full h-px"></div>
                <div className="border-t border-dashed border-outline-variant w-full h-px"></div>
                <div className="border-t border-dashed border-outline-variant w-full h-px"></div>
              </div>
              {[
                { label: "Mon", height: "40%", val: "2.4h" },
                { label: "Tue", height: "65%", val: "4.1h" },
                { label: "Wed", height: "85%", val: "5.8h" },
                { label: "Thu", height: "95%", val: "6.2h", highlight: true },
                { label: "Fri", height: "55%", val: "3.5h" },
                { label: "Sat", height: "30%", val: "1.8h" },
                { label: "Sun", height: "45%", val: "2.9h" },
              ].map((bar, index) => (
                <div key={index} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="relative w-full group cursor-pointer h-full flex items-end">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: bar.height }}
                      transition={{ duration: 1, delay: index * 0.05, ease: "easeOut" }}
                      className={`w-full ${
                        bar.highlight ? "bg-primary" : "bg-primary/20 hover:bg-primary/30"
                      } rounded-t-lg transition-all`}
                    >
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-on-surface text-surface text-[8px] px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap font-bold shadow-sm">
                        {bar.val}
                      </div>
                    </motion.div>
                  </div>
                  <span className={`text-[10px] font-bold ${bar.highlight ? "text-primary" : "text-on-surface-variant"}`}>
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Recent Uploads */}
          <motion.div
            variants={itemVariants}
            className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Recent Uploads</h3>
              <Link href="/library" className="text-primary text-xs font-bold hover:underline">Open Library</Link>
            </div>
            {recentDocuments.length > 0 ? (
              <div className="space-y-3">
                {recentDocuments.map((doc) => (
                  <div key={doc.id} className="flex items-start gap-4 p-3 bg-surface-container-low rounded-xl border border-outline-variant/15 hover:border-primary transition-all cursor-pointer">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <span className="material-symbols-outlined">description</span>
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-xs font-bold text-on-surface truncate">{doc.name}</h4>
                        <span className="text-[9px] text-on-surface-variant font-medium shrink-0">{doc.status}</span>
                      </div>
                      <p className="text-[10px] text-on-surface-variant mt-0.5">{doc.subject} • {doc.type}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-outline-variant/30 p-6 text-center text-xs text-on-surface-variant">
                No documents have been uploaded yet. Upload one to populate this dashboard.
              </div>
            )}
          </motion.div>

        </div>

        {/* Right Side (4 cols): Quick Actions, Insights & Focus Areas */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Quick Actions */}
          <motion.div
            variants={itemVariants}
            className="bg-primary text-on-primary p-6 rounded-3xl shadow-md space-y-4"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider opacity-85">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/upload"
                className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl flex flex-col items-center gap-1.5 transition-colors border border-white/5 text-center text-on-primary cursor-pointer active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[20px]">upload_file</span>
                <span className="text-[10px] font-bold">Upload Doc</span>
              </Link>
              <Link
                href="/quiz"
                className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl flex flex-col items-center gap-1.5 transition-colors border border-white/5 text-center text-on-primary cursor-pointer active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[20px]">add_circle</span>
                <span className="text-[10px] font-bold">New Quiz</span>
              </Link>
            </div>
          </motion.div>

          {/* Learning Insights */}
          <motion.div
            variants={itemVariants}
            className="bg-surface-container-high p-6 rounded-3xl shadow-sm border border-outline-variant/20 relative overflow-hidden flex-1"
          >
            <div className="relative z-10 space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                <h3 className="text-xs font-bold uppercase tracking-wider">Learning Insight</h3>
              </div>
              <p className="text-xs font-medium text-on-surface italic leading-relaxed">
                Insights will appear here as soon as your uploaded documents and quiz activity are synced from the backend.
              </p>
              <Link
                href="/flashcards"
                className="text-primary text-xs font-bold flex items-center gap-1 hover:translate-x-1 transition-transform mt-3 inline-flex"
              >
                <span>Open flashcards</span>
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </Link>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-5 pointer-events-none">
              <span className="material-symbols-outlined text-[100px]">psychology</span>
            </div>
          </motion.div>

          {/* Recent Uploads */}
          <motion.div
            variants={itemVariants}
            className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/25"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Recent Uploads</h3>
              <Link href="/library" className="text-primary text-xs font-bold hover:underline">View All</Link>
            </div>
            <div className="space-y-3">
              {[
                { title: "Intro to Macroeconomics - Ch 4", time: "2 hours ago", type: "PDF" },
                { title: "Political Theory Essay - Draft", time: "Yesterday", type: "DOC" }
              ].map((file, idx) => (
                <div key={idx} className="flex items-center gap-3 hover:bg-surface-container rounded-xl p-2 transition-colors cursor-pointer">
                  <div className="w-9 h-9 rounded-lg bg-surface-container-highest flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">description</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold truncate text-on-surface">{file.title}</h4>
                    <p className="text-[9px] text-on-surface-variant mt-0.5">{file.time} • {file.type}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

        </div>
      </div>
    </motion.div>
  );
}
