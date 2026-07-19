"use client";

import { create } from "zustand";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, where, updateDoc, doc, deleteDoc } from "firebase/firestore";
import { toast } from "@/hooks/use-toast";

export type Difficulty = "Easy" | "Medium" | "Hard" | "Unrated";

export interface Flashcard {
  id: string;
  term: string;
  definition: string;
  hint: string;
  extra1Title?: string;
  extra1Content?: string;
  extra2Title?: string;
  extra2Content?: string;
  difficulty: Difficulty;
  isFavorite: boolean;
  isLearned: boolean;
  documentId: string;
  userId: string;
}

interface SessionStats {
  total: number;
  learned: number;
  easy: number;
  medium: number;
  hard: number;
  favorites: number;
}

interface FlashcardStore {
  flashcards: Flashcard[];
  loading: boolean;
  sessionStats: SessionStats;
  fetchFlashcards: (documentId: string, userId: string) => Promise<void>;
  generateFromStudyGuide: (
    documentId: string,
    definitions: { term: string; def: string }[],
    concepts: { name: string; desc: string }[],
    userId: string
  ) => Promise<void>;
  updateCard: (id: string, updates: Partial<Flashcard>) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  computeStats: () => void;
}

function computeStatsFromCards(cards: Flashcard[]): SessionStats {
  return {
    total: cards.length,
    learned: cards.filter((c) => c.isLearned).length,
    easy: cards.filter((c) => c.difficulty === "Easy").length,
    medium: cards.filter((c) => c.difficulty === "Medium").length,
    hard: cards.filter((c) => c.difficulty === "Hard").length,
    favorites: cards.filter((c) => c.isFavorite).length,
  };
}

export const useFlashcardStore = create<FlashcardStore>((set, get) => ({
  flashcards: [],
  loading: false,
  sessionStats: { total: 0, learned: 0, easy: 0, medium: 0, hard: 0, favorites: 0 },

  fetchFlashcards: async (documentId: string, userId: string) => {
    set({ loading: true });
    try {
      const q = query(
        collection(db, "flashcards"),
        where("documentId", "==", documentId),
        where("userId", "==", userId)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const cards = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Flashcard));
        set({ flashcards: cards, loading: false, sessionStats: computeStatsFromCards(cards) });
        return;
      }

      // Try localStorage fallback
      const localKey = `studybuddy_cards_${userId}_${documentId}`;
      const localCards = localStorage.getItem(localKey);
      if (localCards) {
        const parsed = JSON.parse(localCards) as Flashcard[];
        set({ flashcards: parsed, loading: false, sessionStats: computeStatsFromCards(parsed) });
        return;
      }

      // No cards yet — caller should trigger generateFromStudyGuide
      set({ flashcards: [], loading: false });
    } catch (err) {
      console.warn("Firestore flashcard fetch failed, using local fallback.", err);
      const localKey = `studybuddy_cards_${userId}_${documentId}`;
      const localCards = localStorage.getItem(localKey);
      if (localCards) {
        const parsed = JSON.parse(localCards) as Flashcard[];
        set({ flashcards: parsed, loading: false, sessionStats: computeStatsFromCards(parsed) });
      } else {
        set({ flashcards: [], loading: false });
      }
    }
  },

  generateFromStudyGuide: async (documentId, definitions, concepts, userId) => {
    set({ loading: true });

    // Build flashcard list from definitions + concepts
    const builtCards: Omit<Flashcard, "id">[] = [
      ...definitions.map((def) => ({
        term: def.term,
        definition: def.def,
        hint: "Click to reveal the definition",
        difficulty: "Unrated" as Difficulty,
        isFavorite: false,
        isLearned: false,
        documentId,
        userId
      })),
      ...concepts.map((con) => ({
        term: con.name,
        definition: con.desc,
        hint: "Click to explore this key concept",
        difficulty: "Unrated" as Difficulty,
        isFavorite: false,
        isLearned: false,
        documentId,
        userId
      }))
    ];

    const savedCards: Flashcard[] = [];

    try {
      for (const card of builtCards) {
        const docRef = await addDoc(collection(db, "flashcards"), card);
        savedCards.push({ id: docRef.id, ...card });
      }
    } catch (err) {
      console.warn("Firestore save failed, saving to localStorage.", err);
      const localKey = `studybuddy_cards_${userId}_${documentId}`;
      const withIds = builtCards.map((c, i) => ({ id: `local_${Date.now()}_${i}`, ...c }));
      localStorage.setItem(localKey, JSON.stringify(withIds));
      savedCards.push(...withIds);
    }

    set({ flashcards: savedCards, loading: false, sessionStats: computeStatsFromCards(savedCards) });
    toast.success(`Generated ${savedCards.length} flashcards from AI study guide!`);
  },

  updateCard: async (id, updates) => {
    const cards = get().flashcards.map((c) => (c.id === id ? { ...c, ...updates } : c));
    set({ flashcards: cards, sessionStats: computeStatsFromCards(cards) });

    try {
      await updateDoc(doc(db, "flashcards", id), updates as Record<string, unknown>);
    } catch (err) {
      console.warn("Firestore update failed, updated locally only.", err);
      // Persist to local storage for the card's documentId
      const card = cards.find((c) => c.id === id);
      if (card) {
        const localKey = `studybuddy_cards_${card.userId}_${card.documentId}`;
        localStorage.setItem(localKey, JSON.stringify(cards));
      }
    }
  },

  deleteCard: async (id) => {
    const card = get().flashcards.find((c) => c.id === id);
    const cards = get().flashcards.filter((c) => c.id !== id);
    set({ flashcards: cards, sessionStats: computeStatsFromCards(cards) });

    try {
      await deleteDoc(doc(db, "flashcards", id));
    } catch (err) {
      console.warn("Firestore delete failed, removed locally only.", err);
      if (card) {
        const localKey = `studybuddy_cards_${card.userId}_${card.documentId}`;
        localStorage.setItem(localKey, JSON.stringify(cards));
      }
    }
    toast.success("Flashcard removed from set.");
  },

  computeStats: () => {
    set({ sessionStats: computeStatsFromCards(get().flashcards) });
  }
}));
