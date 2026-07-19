"use client";

import { create } from "zustand";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, where, updateDoc, doc, deleteDoc } from "firebase/firestore";
import { toast } from "@/hooks/use-toast";

export type Priority = "HIGH PRIORITY" | "MEDIUM" | "LOW";
export type EventType = "Assignment" | "Exam" | "Study Session" | "Lecture";

export interface PlannerEvent {
  id: string;
  title: string;
  type: EventType;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  priority: Priority;
  code: string;
  isRecurring: boolean;
  recurrence?: "weekly" | "monthly";
  completed: boolean;
  userId: string;
}

interface PlannerStore {
  events: PlannerEvent[];
  loading: boolean;
  notificationPermission: NotificationPermission | "unsupported";
  fetchEvents: (userId: string) => Promise<void>;
  addEvent: (event: Omit<PlannerEvent, "id">) => Promise<void>;
  updateEvent: (id: string, updates: Partial<PlannerEvent>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  requestNotificationPermission: () => Promise<void>;
  sendLocalNotification: (title: string, body: string) => void;
}

export const usePlannerStore = create<PlannerStore>((set, get) => ({
  events: [],
  loading: false,
  notificationPermission: typeof window !== "undefined" ? Notification.permission : "default",

  fetchEvents: async (userId: string) => {
    set({ loading: true });
    try {
      const q = query(collection(db, "planner_events"), where("userId", "==", userId));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlannerEvent));
      set({ events: list, loading: false });
    } catch (err) {
      console.warn("Firestore planner fetch failed; falling back to local storage only.", err);
      const localKey = `studybuddy_planner_${userId}`;
      const local = localStorage.getItem(localKey);
      if (local) {
        set({ events: JSON.parse(local), loading: false });
      } else {
        set({ events: [], loading: false });
      }
    }
  },

  addEvent: async (event) => {
    const tempId = `temp_${Date.now()}`;
    const newEvent: PlannerEvent = { id: tempId, ...event };
    set((state) => ({ events: [...state.events, newEvent] }));

    try {
      const docRef = await addDoc(collection(db, "planner_events"), event);
      set((state) => ({
        events: state.events.map((e) => (e.id === tempId ? { ...newEvent, id: docRef.id } : e))
      }));
      toast.success("Event added successfully!");
    } catch (err) {
      console.warn("Firestore save failed, adding locally.", err);
      const localKey = `studybuddy_planner_${event.userId}`;
      const list = get().events.map((e) => (e.id === tempId ? { ...newEvent, id: `local_${Date.now()}` } : e));
      localStorage.setItem(localKey, JSON.stringify(list));
      set({ events: list });
      toast.success("Event added locally!");
    }
  },

  updateEvent: async (id, updates) => {
    const list = get().events.map((e) => (e.id === id ? { ...e, ...updates } : e));
    set({ events: list });

    try {
      await updateDoc(doc(db, "planner_events", id), updates as Record<string, unknown>);
    } catch (err) {
      console.warn("Firestore update failed, editing locally.", err);
      const firstEvent = list.find((e) => e.id === id);
      if (firstEvent) {
        localStorage.setItem(`studybuddy_planner_${firstEvent.userId}`, JSON.stringify(list));
      }
    }
  },

  deleteEvent: async (id) => {
    const target = get().events.find((e) => e.id === id);
    const list = get().events.filter((e) => e.id !== id);
    set({ events: list });

    try {
      await deleteDoc(doc(db, "planner_events", id));
      toast.success("Event removed.");
    } catch (err) {
      console.warn("Firestore delete failed, removing locally.", err);
      if (target) {
        localStorage.setItem(`studybuddy_planner_${target.userId}`, JSON.stringify(list));
      }
      toast.success("Event removed locally.");
    }
  },

  requestNotificationPermission: async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      set({ notificationPermission: "unsupported" });
      return;
    }
    const permission = await Notification.requestPermission();
    set({ notificationPermission: permission });
    if (permission === "granted") {
      toast.success("Notifications enabled!");
      new Notification("StudyBuddy Planner", { body: "Planner notifications are configured." });
    } else {
      toast.warning("Notifications blocked or dismissed.");
    }
  },

  sendLocalNotification: (title, body) => {
    const permission = get().notificationPermission;
    if (permission === "granted") {
      new Notification(title, { body });
    } else {
      // toast fallback
      toast.info(`Notification: ${title} - ${body}`);
    }
  }
}));
