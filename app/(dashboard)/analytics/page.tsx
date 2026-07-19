"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useAnalyticsStore } from "@/hooks/use-analytics";
import { toast } from "@/hooks/use-toast";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
  Cell
} from "recharts";

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { metrics, loading, fetchAnalytics } = useAnalyticsStore();
  const [dateRange, setDateRange] = useState("Last 30 Days");

  useEffect(() => {
    if (user) {
      fetchAnalytics(user.uid);
    }
  }, [user, fetchAnalytics]);

  const handleExportPDF = () => {
    toast.info("Preparing PDF print layout...");
    setTimeout(() => {
      window.print();
    }, 500);
  };

  if (loading || !metrics) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-on-surface">
        <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        <p className="text-xs font-bold text-on-surface-variant">Loading learning metrics...</p>
      </div>
    );
  }

  const hasData = metrics.quizHistory.length > 0 || metrics.studyHoursHistory.length > 0 || metrics.aiInsights.length > 0 || metrics.strongTopics.length > 0 || metrics.weakTopics.length > 0;

  if (!hasData) {
    return (
      <div className="max-w-[1440px] mx-auto w-full space-y-6 pb-12 text-on-surface">
        <section className="rounded-3xl border border-dashed border-outline-variant/30 bg-surface-container-lowest p-10 text-center">
          <h1 className="text-xl font-bold text-on-surface">No analytics data yet</h1>
          <p className="mt-2 text-sm text-on-surface-variant">Create a quiz attempt or upload content to start seeing backend-synced analytics here.</p>
        </section>
      </div>
    );
  }

  // Heatmap helper color logic
  const getHeatmapColor = (val: number) => {
    if (val === 0) return "bg-surface-container hover:bg-surface-container-high";
    if (val === 1) return "bg-primary/20 hover:bg-primary/30";
    if (val === 2) return "bg-primary/55 hover:bg-primary/65";
    return "bg-primary hover:bg-primary/90";
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full space-y-6 pb-12 text-on-surface">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Hide navigation, menus, filters, and action buttons */
          aside, 
          header, 
          nav, 
          select, 
          button,
          .no-print {
            display: none !important;
          }
          
          /* Override layout wrapper constraints */
          main {
            padding: 0 !important;
            padding-left: 0 !important;
            margin: 0 !important;
            min-height: auto !important;
          }
          
          body {
            background: white !important;
            color: black !important;
          }

          /* Ensure grids expand appropriately on paper */
          .grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
        }
      `}} />
      
      {/* Header Section */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Study Analytics</h1>
          <p className="text-xs text-on-surface-variant mt-1">Visualizing your path to academic excellence.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="appearance-none bg-surface-container-high border border-outline-variant/20 pl-4 pr-10 py-2.5 rounded-xl text-xs font-bold text-on-surface cursor-pointer hover:bg-surface-variant outline-none"
            >
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
              <option>Last 90 Days</option>
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-[18px]">
              expand_more
            </span>
          </div>
          <button
            onClick={handleExportPDF}
            className="px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer hover:bg-primary/90 active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Export PDF</span>
          </button>
        </div>
      </section>

      {/* Stats Counter Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Study Time", value: `${metrics.totalStudyTime}h`, desc: "Total focused hours", icon: "schedule", color: "text-primary bg-primary/10" },
          { label: "Avg. Score", value: `${metrics.avgQuizScore}%`, desc: "All quizzes average", icon: "verified", color: "text-secondary bg-secondary/10" },
          { label: "Mastery Level", value: `${metrics.flashcardsMastered} / ${metrics.totalFlashcards}`, desc: "Mastered cards", icon: "rocket_launch", color: "text-tertiary bg-tertiary/10" },
          { label: "Task Efficiency", value: `${metrics.taskEfficiency}%`, desc: "Focus checklist rate", icon: "assignment_turned_in", color: "text-primary bg-primary/10" }
        ].map((stat, idx) => (
          <div key={idx} className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/25 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color}`}>
              <span className="material-symbols-outlined">{stat.icon}</span>
            </div>
            <div>
              <p className="text-[9px] font-bold text-on-surface-variant uppercase tracking-wider">{stat.label}</p>
              <h3 className="text-lg font-bold text-on-surface mt-0.5">{stat.value}</h3>
              <p className="text-[9px] text-outline mt-0.5">{stat.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Asymmetric Chart Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Line Chart: Study Hours History */}
        <div className="lg:col-span-8 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/25 min-h-[380px] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs font-bold text-on-surface uppercase tracking-wider">Study Consistency</h2>
              <p className="text-[10px] text-on-surface-variant mt-0.5">Track daily study hour engagement trends</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
              <span className="text-[9px] font-bold text-on-surface-variant uppercase">Study Hours</span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.studyHoursHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--outline-variant)" opacity={0.15} />
                <XAxis dataKey="day" tick={{ fill: "var(--on-surface-variant)", fontSize: 10, fontWeight: "bold" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--on-surface-variant)", fontSize: 10, fontWeight: "bold" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface-container-lowest)",
                    borderColor: "var(--outline-variant)",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: "bold",
                    color: "var(--on-surface)"
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke="var(--primary)"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: "var(--surface-container-lowest)" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap: Monthly Activity Pulse */}
        <div className="lg:col-span-4 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/25 flex flex-col justify-between min-h-[380px]">
          <div>
            <h2 className="text-xs font-bold text-on-surface uppercase tracking-wider">Activity Pulse</h2>
            <p className="text-[10px] text-on-surface-variant mt-0.5">Your monthly visual session heatmap</p>
          </div>

          <div className="grid grid-cols-7 gap-2 my-4">
            {metrics.monthlyActivity.map((day) => (
              <div
                key={day.day}
                className={`aspect-square rounded-md transition-all cursor-pointer border border-outline-variant/10 ${getHeatmapColor(day.value)}`}
                title={`Day ${day.day} : Intensity ${day.value}`}
              />
            ))}
          </div>

          <div className="border-t border-outline-variant/20 pt-4 space-y-3">
            <div className="flex items-center justify-between text-[9px] font-bold text-on-surface-variant">
              <span>Less</span>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((v) => (
                  <div key={v} className={`w-3.5 h-3.5 rounded-sm border border-outline-variant/10 ${getHeatmapColor(v)}`} />
                ))}
              </div>
              <span>More</span>
            </div>
            <p className="text-[10px] text-on-surface-variant leading-relaxed">
              Your peak focus hours are between <strong className="text-primary">7 PM – 10 PM</strong>.
            </p>
          </div>
        </div>

        {/* Bar Chart: Recent Quiz Scores */}
        <div className="lg:col-span-6 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/25 min-h-[340px] flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-bold text-on-surface uppercase tracking-wider">Quiz Performance</h2>
            <p className="text-[10px] text-on-surface-variant mt-0.5">Accuracy scores across recent test attempts</p>
          </div>

          <div className="h-56 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.quizHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--outline-variant)" opacity={0.15} />
                <XAxis dataKey="name" tick={{ fill: "var(--on-surface-variant)", fontSize: 9, fontWeight: "bold" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--on-surface-variant)", fontSize: 10, fontWeight: "bold" }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface-container-lowest)",
                    borderColor: "var(--outline-variant)",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: "bold",
                    color: "var(--on-surface)"
                  }}
                />
                <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                  {metrics.quizHistory.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.score >= 85 ? "var(--secondary)" : entry.score >= 70 ? "var(--primary)" : "var(--error)"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Focus Areas & AI Insights */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {/* AI Insights Card */}
          <div className="bg-primary text-on-primary p-6 rounded-3xl shadow-md relative overflow-hidden flex flex-col justify-between flex-1">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <span className="material-symbols-outlined text-[80px]">auto_awesome</span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider opacity-85">
                <span className="material-symbols-outlined text-[16px]">bolt</span>
                <span>AI Insights</span>
              </div>
              <h4 className="text-sm font-bold leading-snug">Continuous Gaps Optimization</h4>
              <ul className="text-xs opacity-90 space-y-2 leading-relaxed pl-4 list-disc">
                {metrics.aiInsights.map((insight, idx) => (
                  <li key={idx}>{insight}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Topics Strengths / Weaknesses */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/25 space-y-4">
            <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Concept Focus Breakdown</h3>
            <div className="space-y-3">
              
              {/* Strong Topics */}
              <div className="space-y-1.5">
                <p className="text-[9px] font-bold text-secondary uppercase tracking-widest flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">check_circle</span>
                  <span>Strong Areas</span>
                </p>
                {metrics.strongTopics.map((top) => (
                  <div key={top.subject} className="flex items-center justify-between p-2.5 bg-surface-container-low rounded-xl text-xs font-semibold">
                    <span className="truncate">{top.subject}</span>
                    <span className="px-2 py-0.5 bg-secondary/15 text-secondary rounded-lg font-bold shrink-0">{top.accuracy}%</span>
                  </div>
                ))}
              </div>

              {/* Weak Topics */}
              <div className="space-y-1.5">
                <p className="text-[9px] font-bold text-error uppercase tracking-widest flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">warning</span>
                  <span>Weak Areas</span>
                </p>
                {metrics.weakTopics.map((top) => (
                  <div key={top.subject} className="flex items-center justify-between p-2.5 bg-surface-container-low rounded-xl text-xs font-semibold">
                    <span className="truncate">{top.subject}</span>
                    <span className="px-2 py-0.5 bg-error/15 text-error rounded-lg font-bold shrink-0">{top.accuracy}%</span>
                  </div>
                ))}
              </div>

            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
