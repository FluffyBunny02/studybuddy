"use client";

import { create } from "zustand";
import { db } from "@/lib/firebase";
import { collection, doc, getDocs, query, where, setDoc } from "firebase/firestore";
import { toast } from "@/hooks/use-toast";

export interface StudyGuide {
  id: string;
  documentId: string;
  summary: string;
  concepts: { name: string; desc: string }[];
  definitions: { term: string; def: string }[];
  notes: string[];
  userId: string;
}

interface StudyGuideStore {
  studyGuides: Record<string, StudyGuide>; // keyed by documentId
  loading: Record<string, boolean>; // keyed by documentId
  processingProgress: Record<string, number>; // keyed by documentId
  fetchStudyGuide: (documentId: string, userId: string, documentUrl?: string, name?: string, subject?: string, fileType?: string) => Promise<void>;
  generateStudyGuide: (documentId: string, name: string, subject: string, userId: string, documentUrl?: string, fileType?: string) => Promise<void>;
}

export const useStudyGuideStore = create<StudyGuideStore>((set, get) => ({
  studyGuides: {},
  loading: {},
  processingProgress: {},

  fetchStudyGuide: async (documentId: string, userId: string, documentUrl?: string, name?: string, subject?: string, fileType?: string) => {
    set((state) => ({ loading: { ...state.loading, [documentId]: true } }));
    try {
      const q = query(
        collection(db, "study_guides"),
        where("documentId", "==", documentId),
        where("userId", "==", userId)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const docSnap = querySnapshot.docs[0];
        const guide = { id: docSnap.id, ...docSnap.data() } as StudyGuide;
        set((state) => ({
          studyGuides: { ...state.studyGuides, [documentId]: guide },
          loading: { ...state.loading, [documentId]: false }
        }));
        return;
      }
      
      // Fallback local storage check
      const localGuides = localStorage.getItem(`studybuddy_guides_${userId}`);
      if (localGuides) {
        const parsed = JSON.parse(localGuides) as Record<string, StudyGuide>;
        if (parsed[documentId]) {
          set((state) => ({
            studyGuides: { ...state.studyGuides, [documentId]: parsed[documentId] },
            loading: { ...state.loading, [documentId]: false }
          }));
          return;
        }
      }
      
      // If none exists, auto generate one with the real document URL
      await get().generateStudyGuide(documentId, name || "Textbook Chapter", subject || "General Studies", userId, documentUrl, fileType);
    } catch (err) {
      console.warn("Failed to fetch study guide from Firestore. Trying local storage.", err);
      const localGuides = localStorage.getItem(`studybuddy_guides_${userId}`);
      if (localGuides) {
        const parsed = JSON.parse(localGuides) as Record<string, StudyGuide>;
        if (parsed[documentId]) {
          set((state) => ({
            studyGuides: { ...state.studyGuides, [documentId]: parsed[documentId] },
            loading: { ...state.loading, [documentId]: false }
          }));
          return;
        }
      }
      await get().generateStudyGuide(documentId, name || "Textbook Chapter", subject || "General Studies", userId, documentUrl, fileType);
    }
  },

  generateStudyGuide: async (documentId: string, name: string, subject: string, userId: string, documentUrl?: string, fileType?: string) => {
    set((state) => ({
      loading: { ...state.loading, [documentId]: true },
      processingProgress: { ...state.processingProgress, [documentId]: 10 }
    }));

    // Update progress slowly to simulate text extraction & AI processing pipeline
    const progressInterval = setInterval(() => {
      set((state) => {
        const current = state.processingProgress[documentId] || 0;
        if (current >= 90) {
          clearInterval(progressInterval);
          return state;
        }
        return {
          processingProgress: { ...state.processingProgress, [documentId]: current + 15 }
        };
      });
    }, 400);

    // Download and base64-encode the document if a URL is available
    let fileContent = "";
    let resolvedFileType = fileType || name.split(".").pop()?.toLowerCase() || "pdf";
    if (documentUrl) {
      try {
        const fileResp = await fetch(documentUrl);
        if (fileResp.ok) {
          const buf = await fileResp.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = "";
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          fileContent = btoa(binary);
        }
      } catch (fetchErr) {
        console.warn("Could not download document for processing.", fetchErr);
      }
    }

    try {
      const response = await fetch("/api/process-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, subject, textContent: "", fileType: resolvedFileType, fileContent })
      });

      clearInterval(progressInterval);
      set((state) => ({
        processingProgress: { ...state.processingProgress, [documentId]: 95 }
      }));

      const aiOutput = await response.json();

      const newGuide: Omit<StudyGuide, "id"> = {
        documentId,
        summary: aiOutput.summary,
        concepts: aiOutput.concepts,
        definitions: aiOutput.definitions,
        notes: aiOutput.notes,
        userId
      };

      try {
        // Save in Firestore
        const guideRef = doc(db, "study_guides", documentId);
        await setDoc(guideRef, newGuide);
        const savedGuide: StudyGuide = { id: documentId, ...newGuide };
        set((state) => ({
          studyGuides: { ...state.studyGuides, [documentId]: savedGuide },
          loading: { ...state.loading, [documentId]: false },
          processingProgress: { ...state.processingProgress, [documentId]: 100 }
        }));
      } catch (firestoreErr) {
        console.warn("Could not save study guide to Firestore, writing to local storage.", firestoreErr);
        const savedGuide: StudyGuide = { id: Date.now().toString(), ...newGuide };
        set((state) => {
          const localGuides = localStorage.getItem(`studybuddy_guides_${userId}`) || "{}";
          const parsed = JSON.parse(localGuides);
          parsed[documentId] = savedGuide;
          localStorage.setItem(`studybuddy_guides_${userId}`, JSON.stringify(parsed));
          return {
            studyGuides: { ...state.studyGuides, [documentId]: savedGuide },
            loading: { ...state.loading, [documentId]: false },
            processingProgress: { ...state.processingProgress, [documentId]: 100 }
          };
        });
      }

      toast.success("Study guide updated successfully!");
    } catch (err) {
      clearInterval(progressInterval);
      console.error("Failed to generate study guide:", err);
      set((state) => ({
        loading: { ...state.loading, [documentId]: false },
        processingProgress: { ...state.processingProgress, [documentId]: 0 }
      }));
      toast.error("Failed to generate study guide.");
    }
  }
}));
