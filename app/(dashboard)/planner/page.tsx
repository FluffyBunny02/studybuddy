"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/providers/auth-provider";
import { usePlannerStore, PlannerEvent, Priority, EventType } from "@/hooks/use-planner";
import { toast } from "@/hooks/use-toast";

export default function PlannerPage() {
  const { user } = useAuth();
  const {
    events,
    loading,
    notificationPermission,
    fetchEvents,
    addEvent,
    updateEvent,
    deleteEvent,
    requestNotificationPermission,
    sendLocalNotification
  } = usePlannerStore();

  const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth());
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  
  // Add Event Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<EventType>("Assignment");
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [newTime, setNewTime] = useState("12:00");
  const [newPriority, setNewPriority] = useState<Priority>("MEDIUM");
  const [newCode, setNewCode] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);

  // Exam Countdown State
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  // Find the next upcoming uncompleted exam
  const nextExam = useMemo(() => {
    const exams = events
      .filter((e) => e.type === "Exam" && !e.completed)
      .map((e) => {
        const dateTimeStr = `${e.date}T${e.time || "00:00"}:00`;
        return { event: e, time: new Date(dateTimeStr).getTime() };
      })
      .filter((e) => e.time > Date.now())
      .sort((a, b) => a.time - b.time);
    return exams[0] || null;
  }, [events]);

  // Load events
  useEffect(() => {
    if (user) {
      fetchEvents(user.uid);
    }
  }, [user, fetchEvents]);

  // Exam Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      if (nextExam) {
        const diff = nextExam.time - Date.now();
        if (diff > 0) {
          const days = Math.floor(diff / (1000 * 60 * 60 * 24));
          const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
          const minutes = Math.floor((diff / (1000 * 60)) % 60);
          const seconds = Math.floor((diff / 1000) % 60);
          setCountdown({ days, hours, minutes, seconds });
        } else {
          setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        }
      } else {
        // Simple default dummy countdown if no exams scheduled
        setCountdown((prev) => {
          if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
          if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
          if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
          if (prev.days > 0) return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
          return { days: 4, hours: 12, minutes: 45, seconds: 18 };
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [nextExam]);

  // Filter events for active month
  const activeMonthEvents = useMemo(() => {
    return events.filter((e) => {
      const parts = e.date.split("-");
      if (parts.length < 2) return false;
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1; // YYYY-MM-DD
      return y === currentYear && m === currentMonth;
    });
  }, [events, currentYear, currentMonth]);

  const handleToggleEvent = async (id: string, completed: boolean) => {
    await updateEvent(id, { completed: !completed });
    toast.success("Assignment updated!");
    if (!completed) {
      sendLocalNotification("Task Completed!", "You completed an assignment.");
    }
  };

  const handleAddNewEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle.trim()) return;

    await addEvent({
      title: newTitle,
      type: newType,
      date: newDate,
      time: newTime,
      priority: newPriority,
      code: newCode || "GEN101",
      isRecurring,
      completed: false,
      userId: user.uid
    });

    // Reset Form
    setNewTitle("");
    setNewCode("");
    setIsRecurring(false);
    setShowAddForm(false);
  };

  // Month navigation helpers
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Generate calendar days dynamically for the selected month and year (covering a 42-cell grid)
  const calendarDays = useMemo(() => {
    const daysArr: { day: number; dateString: string; isCurrent: boolean }[] = [];

    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const totalDaysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    // 1. Fill previous month padding days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = totalDaysInPrevMonth - i;
      const prevMonthIdx = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const formatMonth = String(prevMonthIdx + 1).padStart(2, "0");
      const formatDay = String(dayNum).padStart(2, "0");
      daysArr.push({
        day: dayNum,
        dateString: `${prevYear}-${formatMonth}-${formatDay}`,
        isCurrent: false
      });
    }

    // 2. Fill current month days
    for (let i = 1; i <= totalDaysInMonth; i++) {
      const formatMonth = String(currentMonth + 1).padStart(2, "0");
      const formatDay = String(i).padStart(2, "0");
      daysArr.push({
        day: i,
        dateString: `${currentYear}-${formatMonth}-${formatDay}`,
        isCurrent: true
      });
    }

    // 3. Fill next month padding days to complete a 6-row grid (42 days)
    const remainingCells = 42 - daysArr.length;
    for (let i = 1; i <= remainingCells; i++) {
      const nextMonthIdx = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const formatMonth = String(nextMonthIdx + 1).padStart(2, "0");
      const formatDay = String(i).padStart(2, "0");
      daysArr.push({
        day: i,
        dateString: `${nextYear}-${formatMonth}-${formatDay}`,
        isCurrent: false
      });
    }

    return daysArr;
  }, [currentYear, currentMonth]);

  // Generate week days dynamically centered around today or the first week of the month
  const weekDays = useMemo(() => {
    const today = new Date();
    let targetDate = new Date(currentYear, currentMonth, 1);
    
    if (today.getFullYear() === currentYear && today.getMonth() === currentMonth) {
      targetDate = today;
    }
    
    const dayOfWeek = targetDate.getDay();
    const sunday = new Date(targetDate);
    sunday.setDate(targetDate.getDate() - dayOfWeek);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      const formatMonth = String(d.getMonth() + 1).padStart(2, "0");
      const formatDay = String(d.getDate()).padStart(2, "0");
      days.push({
        day: d.getDate(),
        dateString: `${d.getFullYear()}-${formatMonth}-${formatDay}`,
        monthShort: monthNames[d.getMonth()].substring(0, 3),
        weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i],
        isCurrent: d.getMonth() === currentMonth
      });
    }
    return days;
  }, [currentYear, currentMonth]);

  const typeColorMap: Record<EventType, string> = {
    Assignment: "bg-primary-container/10 text-primary border-primary",
    Exam: "bg-error-container/20 text-error border-error",
    "Study Session": "bg-secondary-container/15 text-secondary border-secondary",
    Lecture: "bg-tertiary-container/15 text-tertiary border-tertiary"
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full pb-12 text-on-surface space-y-6">
      
      {/* Top Banner Row */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Study Planner</h1>
          <p className="text-xs text-on-surface-variant mt-0.5">Manage tasks, exams, and classes</p>
        </div>

        <div className="flex gap-2">
          {notificationPermission !== "granted" && (
            <button
              onClick={requestNotificationPermission}
              className="px-4 py-2 bg-surface-container-high hover:bg-surface-variant text-on-surface rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">notifications</span>
              <span>Enable Alerts</span>
            </button>
          )}

          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm hover:bg-primary/95 cursor-pointer active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add_task</span>
            <span>Add Event</span>
          </button>
        </div>
      </section>

      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Left Side: Calendar Core */}
        <section className="flex-1 min-w-0">
          <div className="bg-surface-container-lowest rounded-3xl shadow-sm overflow-hidden border border-outline-variant/25">
            
            {/* Header controls */}
            <div className="p-4 border-b border-outline-variant/20 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-bold text-on-surface">
                  {monthNames[currentMonth]} {currentYear}
                </h2>
                <div className="flex items-center gap-1">
                  <button onClick={handlePrevMonth} className="p-1 hover:bg-surface-container-high rounded-lg cursor-pointer">
                    <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  </button>
                  <button onClick={handleNextMonth} className="p-1 hover:bg-surface-container-high rounded-lg cursor-pointer">
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                </div>
              </div>
              <div className="flex items-center bg-surface-container-low p-1 rounded-xl border border-outline-variant/20 text-xs">
                <button
                  onClick={() => setViewMode("week")}
                  className={`px-3 py-1 font-bold rounded-lg cursor-pointer ${
                    viewMode === "week" ? "bg-surface-container-lowest text-primary shadow-sm" : "text-on-surface-variant"
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setViewMode("month")}
                  className={`px-3 py-1 font-bold rounded-lg cursor-pointer ${
                    viewMode === "month" ? "bg-surface-container-lowest text-primary shadow-sm" : "text-on-surface-variant"
                  }`}
                >
                  Month
                </button>
              </div>
            </div>

            {/* Weekdays indicator */}
            <div className="grid grid-cols-7 border-b border-outline-variant/15 text-center text-[9px] font-bold text-on-surface-variant uppercase tracking-wider bg-surface-container-low/40 py-2.5">
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            {/* Grid Canvas */}
            {viewMode === "month" ? (
              <div className="grid grid-cols-7 gap-[1px] bg-outline-variant/20 text-xs select-none">
                {calendarDays.map((cell, idx) => {
                  const dayEvents = activeMonthEvents.filter((e) => e.date === cell.dateString);
                  const todayStr = new Date().toISOString().split("T")[0];
                  const isToday = cell.dateString === todayStr;

                  return (
                    <div
                      key={idx}
                      className={`min-h-[105px] p-2 bg-surface-container-lowest flex flex-col justify-between ${
                        isToday ? "ring-2 ring-primary ring-inset" : ""
                      } ${!cell.isCurrent ? "opacity-40" : ""}`}
                    >
                      <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full font-bold ${
                        isToday ? "bg-primary-container text-primary text-[10px]" : "text-on-surface-variant text-[10px]"
                      }`}>
                        {cell.day}
                      </span>
                      <div className="space-y-1 mt-1.5 flex-1 overflow-y-auto max-h-[75px] custom-scrollbar">
                        {dayEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className={`p-1 text-[9px] leading-tight rounded border-l-2 truncate font-bold ${typeColorMap[ev.type]} cursor-pointer hover:scale-[1.01] transition-transform`}
                            onClick={() => {
                              toast.info(`Event details: ${ev.title} [${ev.code}]`);
                            }}
                          >
                            {ev.time ? `${ev.time} • ` : ""}{ev.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Simple Week View portal */
              <div className="divide-y divide-outline-variant/15 bg-surface-container-lowest">
                {weekDays.map((cell, idx) => {
                  const dayEvents = activeMonthEvents.filter((e) => e.date === cell.dateString);
                  const isToday = cell.dateString === new Date().toISOString().split("T")[0];
                  return (
                    <div key={idx} className={`p-4 flex flex-col md:flex-row md:items-center gap-4 hover:bg-surface-container-low/20 transition-all ${isToday ? "bg-primary/5 border-l-4 border-primary" : ""}`}>
                      <div className="w-16 shrink-0">
                        <p className="text-[10px] uppercase font-bold text-primary">{cell.monthShort} {cell.day}</p>
                        <p className="text-[9px] text-on-surface-variant font-medium">{cell.weekday}</p>
                      </div>
                      <div className="flex-1 flex gap-2 flex-wrap">
                        {dayEvents.map((ev) => (
                          <span
                            key={ev.id}
                            className={`px-3 py-1.5 rounded-xl border border-outline-variant/30 text-[10px] font-bold ${typeColorMap[ev.type]}`}
                          >
                            {ev.time ? `${ev.time} | ` : ""}{ev.title} [{ev.code}]
                          </span>
                        ))}
                        {dayEvents.length === 0 && (
                          <span className="text-[10px] text-on-surface-variant font-medium italic">No scheduled activities</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        </section>

        {/* Right Side Panel: Deadlines, Lists & Recurrence */}
        <aside className="w-full lg:w-[350px] shrink-0 space-y-6">
          
          {/* Critical Exam Countdown */}
          <div className="bg-primary text-on-primary rounded-3xl p-6 shadow-md relative overflow-hidden">
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">Next Exam Deadline</span>
                <span className="material-symbols-outlined text-[20px]">alarm</span>
              </div>
              <div>
                <h3 className="text-sm font-bold truncate">
                  {nextExam ? nextExam.event.title : "No upcoming exams"}
                </h3>
                <p className="text-[11px] opacity-85">
                  {nextExam ? `${nextExam.event.code} Preparation` : "Excellent job keeping up!"}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center font-bold">
                {[
                  { val: countdown.days, label: "Days" },
                  { val: countdown.hours, label: "Hrs" },
                  { val: countdown.minutes, label: "Min" },
                  { val: countdown.seconds, label: "Sec" }
                ].map(({ val, label }) => (
                  <div key={label} className="bg-white/10 rounded-xl p-2.5">
                    <p className="text-base leading-none">{String(val).padStart(2, "0")}</p>
                    <p className="text-[8px] opacity-75 uppercase mt-1 leading-none">{label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-10 transform rotate-12 pointer-events-none">
              <span className="material-symbols-outlined text-[100px]">assignment_late</span>
            </div>
          </div>

          {/* Todo Assignments card */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/25 flex flex-col h-[380px]">
            <div className="p-4 border-b border-outline-variant/20 flex items-center justify-between">
              <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Assignments</h3>
              <span className="text-[9px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                {events.filter((e) => e.type === "Assignment" && !e.completed).length} Pending
              </span>
            </div>
            
            <div className="flex-grow overflow-y-auto p-4 space-y-3.5 custom-scrollbar">
              {events
                .filter((e) => e.type === "Assignment")
                .map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 group min-w-0">
                    <button
                      onClick={() => handleToggleEvent(ev.id, ev.completed)}
                      className={`mt-0.5 w-5 h-5 border-2 rounded-lg flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                        ev.completed ? "border-primary bg-primary text-on-primary" : "border-outline-variant hover:border-primary"
                      }`}
                    >
                      <span className={`material-symbols-outlined text-[12px] ${ev.completed ? "opacity-100" : "opacity-0 group-hover:opacity-100 text-primary"}`}>
                        check
                      </span>
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold truncate ${ev.completed ? "line-through opacity-45" : "text-on-surface"}`}>
                        {ev.title}
                      </p>
                      <p className="text-[9px] text-on-surface-variant mt-0.5">Due: {ev.date} {ev.time ? `• ${ev.time}` : ""}</p>
                      {!ev.completed && (
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold ${
                            ev.priority === "HIGH PRIORITY"
                              ? "bg-error-container text-on-error-container"
                              : ev.priority === "MEDIUM"
                                ? "bg-tertiary-container/30 text-tertiary"
                                : "bg-secondary-container/20 text-secondary"
                          }`}>
                            {ev.priority}
                          </span>
                          <span className="px-2 py-0.5 bg-surface-container text-on-surface-variant rounded-full text-[8px] font-bold">
                            {ev.code}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => deleteEvent(ev.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-error-container hover:text-on-error-container text-on-surface-variant rounded-lg transition-all"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* Recurring sessions widget */}
          <div className="bg-surface-container-high p-5 rounded-2xl border border-outline-variant/20 space-y-4">
            <div className="flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined text-[20px]">event_repeat</span>
              <h3 className="text-xs font-bold uppercase tracking-wider">Recurring Study Patterns</h3>
            </div>
            <div className="space-y-2">
              {events
                .filter((e) => e.isRecurring)
                .map((ev) => (
                  <div key={ev.id} className="bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/15 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-1.5 h-6 bg-secondary rounded-full" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{ev.title}</p>
                        <p className="text-[9px] text-on-surface-variant mt-0.5">Recurring: {ev.recurrence ?? "weekly"}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteEvent(ev.id)}
                      className="p-1 hover:bg-error-container hover:text-on-error-container rounded-lg text-on-surface-variant"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>

        </aside>
      </div>

      {/* Add Event Overlay Form Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-3xl shadow-xl overflow-hidden border border-outline-variant/25 flex flex-col">
            <div className="p-4 bg-surface-container border-b border-outline-variant/20 flex justify-between items-center">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">add_task</span>
                <span>Schedule New Event</span>
              </h3>
              <button onClick={() => setShowAddForm(false)} className="p-1 hover:bg-surface-container rounded-full text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddNewEvent} className="p-5 space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-on-surface-variant text-[10px] uppercase">Title</label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-primary"
                  placeholder="e.g. Inorganic Chemistry Midterm Prep"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-on-surface-variant text-[10px] uppercase">Event Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as EventType)}
                    className="w-full bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-xs outline-none"
                  >
                    <option>Assignment</option>
                    <option>Exam</option>
                    <option>Study Session</option>
                    <option>Lecture</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-on-surface-variant text-[10px] uppercase">Priority</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as Priority)}
                    className="w-full bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-xs outline-none"
                  >
                    <option value="HIGH PRIORITY">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-on-surface-variant text-[10px] uppercase">Date</label>
                  <input
                    required
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-xs outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-on-surface-variant text-[10px] uppercase">Time</label>
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-on-surface-variant text-[10px] uppercase">Course Code</label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-xs outline-none"
                    placeholder="e.g. CS201"
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="recurring"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <label htmlFor="recurring" className="text-on-surface-variant font-bold text-[10px] uppercase cursor-pointer">
                    Weekly Repeat
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-outline-variant/20 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 hover:bg-surface-container rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary text-on-primary rounded-xl font-bold shadow-sm hover:bg-primary/95 cursor-pointer"
                >
                  Save Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
