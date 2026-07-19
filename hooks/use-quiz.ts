"use client";

import { create } from "zustand";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore";
import { toast } from "@/hooks/use-toast";
import type { QuizQuestion } from "@/app/api/generate-quiz/route";

export type { QuizQuestion };

export interface QuizAttempt {
  id: string;
  documentId: string;
  userId: string;
  score: number;
  total: number;
  timeTaken: number; // seconds
  answers: Record<number, string | number>; // questionId -> answer
  questions: QuizQuestion[];
  completedAt: string;
}

interface QuizStore {
  questions: QuizQuestion[];
  currentAttempt: QuizAttempt | null;
  pastAttempts: QuizAttempt[];
  generating: boolean;
  saving: boolean;
  generateQuiz: (documentId: string, name: string, subject: string, concepts: any[], definitions: any[]) => Promise<void>;
  saveAttempt: (attempt: Omit<QuizAttempt, "id">) => Promise<QuizAttempt>;
  fetchAttempts: (documentId: string, userId: string) => Promise<void>;
  setCurrentAttempt: (attempt: QuizAttempt | null) => void;
}

export const useQuizStore = create<QuizStore>((set, get) => ({
  questions: [],
  currentAttempt: null,
  pastAttempts: [],
  generating: false,
  saving: false,

  generateQuiz: async (documentId, name, subject, concepts, definitions) => {
    set({ generating: true, questions: [] });
    try {
      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, subject, concepts, definitions })
      });
      const data = await res.json();
      set({ questions: data.questions ?? [], generating: false });
      toast.success(`Generated ${data.questions?.length ?? 0} quiz questions!`);
    } catch (err) {
      console.error("Quiz generation failed:", err);
      set({ generating: false });
      toast.error("Failed to generate quiz. Please try again.");
    }
  },

  saveAttempt: async (attempt) => {
    set({ saving: true });
    const saved: QuizAttempt = { id: Date.now().toString(), ...attempt };
    try {
      const docRef = await addDoc(collection(db, "quiz_attempts"), attempt);
      saved.id = docRef.id;
    } catch (err) {
      console.warn("Firestore save failed, saving attempt locally.", err);
      const localKey = `studybuddy_quiz_${attempt.userId}_${attempt.documentId}`;
      const existing = JSON.parse(localStorage.getItem(localKey) || "[]");
      localStorage.setItem(localKey, JSON.stringify([saved, ...existing]));
    }
    set((state) => ({
      currentAttempt: saved,
      pastAttempts: [saved, ...state.pastAttempts],
      saving: false
    }));
    return saved;
  },

  fetchAttempts: async (documentId, userId) => {
    try {
      const q = query(
        collection(db, "quiz_attempts"),
        where("documentId", "==", documentId),
        where("userId", "==", userId)
      );
      const snap = await getDocs(q);
      const attempts = snap.docs.map((d) => ({ id: d.id, ...d.data() } as QuizAttempt));
      set({ pastAttempts: attempts });
    } catch {
      const localKey = `studybuddy_quiz_${userId}_${documentId}`;
      const local = localStorage.getItem(localKey);
      if (local) set({ pastAttempts: JSON.parse(local) });
    }
  },

  setCurrentAttempt: (attempt) => set({ currentAttempt: attempt })
}));
