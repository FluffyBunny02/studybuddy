"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/providers/auth-provider";
import { useDocumentsStore } from "@/hooks/use-documents";
import { useStudyGuideStore } from "@/hooks/use-study-guide";
import { useFlashcardStore, Difficulty, Flashcard } from "@/hooks/use-flashcards";
import { toast } from "@/hooks/use-toast";

type FilterMode = "all" | "favorites" | "hard" | "unlearned";

export default function FlashcardsPage() {
  const { user } = useAuth();
  const { documents, fetchDocuments } = useDocumentsStore();
  const { studyGuides, fetchStudyGuide } = useStudyGuideStore();
  const { flashcards, loading, sessionStats, fetchFlashcards, generateFromStudyGuide, updateCard } =
    useFlashcardStore();

  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [sessionComplete, setSessionComplete] = useState(false);
  const [cardDirection, setCardDirection] = useState<"left" | "right">("right");

  // Load documents
  useEffect(() => {
    if (user) fetchDocuments(user.uid);
  }, [user, fetchDocuments]);

  // Auto-select first doc
  useEffect(() => {
    if (documents.length > 0 && !selectedDocId) {
      setSelectedDocId(documents[0].id);
    }
  }, [documents, selectedDocId]);

  const selectedDoc = documents.find((d) => d.id === selectedDocId) || documents[0] || null;

  // Load flashcards & study guide for selected doc
  useEffect(() => {
    if (!selectedDocId || !user) return;
    fetchFlashcards(selectedDocId, user.uid);
    if (selectedDoc) {
      const fileType = selectedDoc.name.split(".").pop()?.toLowerCase() || "pdf";
      fetchStudyGuide(selectedDocId, user.uid, selectedDoc.url, selectedDoc.name, selectedDoc.subject, fileType);
    } else {
      fetchStudyGuide(selectedDocId, user.uid);
    }
  }, [selectedDocId, user, selectedDoc?.url, fetchFlashcards, fetchStudyGuide]);

  // Auto-generate cards from study guide when none exist
  useEffect(() => {
    const guide = studyGuides[selectedDocId];
    if (!loading && flashcards.length === 0 && guide && user) {
      generateFromStudyGuide(selectedDocId, guide.definitions, guide.concepts, user.uid);
    }
  }, [loading, flashcards.length, studyGuides, selectedDocId, user, generateFromStudyGuide]);

  // Compute filtered deck
  const filteredDeck = flashcards.filter((c) => {
    if (filterMode === "favorites") return c.isFavorite;
    if (filterMode === "hard") return c.difficulty === "Hard";
    if (filterMode === "unlearned") return !c.isLearned;
    return true;
  });

  const currentCard = filteredDeck[currentIndex] as Flashcard | undefined;

  const navigate = useCallback(
    (dir: "next" | "prev") => {
      setCardDirection(dir === "next" ? "right" : "left");
      setIsFlipped(false);
      setTimeout(() => {
        if (dir === "next") {
          const next = currentIndex + 1;
          if (next >= filteredDeck.length) {
            setSessionComplete(true);
          } else {
            setCurrentIndex(next);
          }
        } else {
          setCurrentIndex((prev) => Math.max(0, prev - 1));
        }
      }, 150);
    },
    [currentIndex, filteredDeck.length]
  );

  const handleShuffle = () => {
    setIsFlipped(false);
    setCurrentIndex(0);
    setSessionComplete(false);
    toast.success("Deck shuffled!");
  };

  const handleDifficulty = async (difficulty: Difficulty) => {
    if (!currentCard) return;
    await updateCard(currentCard.id, { difficulty });
    toast.success(`Marked as ${difficulty}`);
    navigate("next");
  };

  const handleToggleFavorite = async () => {
    if (!currentCard) return;
    await updateCard(currentCard.id, { isFavorite: !currentCard.isFavorite });
    toast.success(currentCard.isFavorite ? "Removed from favorites" : "Added to favorites ❤️");
  };

  const handleMarkLearned = async () => {
    if (!currentCard) return;
    await updateCard(currentCard.id, { isLearned: !currentCard.isLearned });
    toast.success(currentCard.isLearned ? "Marked as unlearned" : "Marked as learned ✓");
    if (!currentCard.isLearned) navigate("next");
  };

  const restartSession = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionComplete(false);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "Space") { e.preventDefault(); setIsFlipped((f) => !f); }
      else if (e.code === "ArrowRight") navigate("next");
      else if (e.code === "ArrowLeft") navigate("prev");
      else if (e.key === "1") handleDifficulty("Easy");
      else if (e.key === "2") handleDifficulty("Medium");
      else if (e.key === "3") handleDifficulty("Hard");
      else if (e.key === "f" || e.key === "F") handleToggleFavorite();
      else if (e.key === "l" || e.key === "L") handleMarkLearned();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [currentCard, navigate]);

  const difficultyColor: Record<Difficulty, string> = {
    Easy: "text-secondary bg-secondary-container/20 border-secondary/20",
    Medium: "text-tertiary bg-tertiary-fixed/10 border-tertiary/20",
    Hard: "text-error bg-error-container/20 border-error/20",
    Unrated: "text-on-surface-variant bg-surface-container border-outline-variant/20"
  };

  const progressPct = filteredDeck.length > 0 ? ((currentIndex + 1) / filteredDeck.length) * 100 : 0;

  return (
    <div className="max-w-4xl mx-auto w-full pb-12 space-y-6 text-on-surface">

      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Flashcards</h1>
          <p className="text-xs text-on-surface-variant mt-0.5">Study session with AI-generated cards</p>
        </div>

        {/* Document selector */}
        <div className="relative">
          <select
            value={selectedDocId}
            onChange={(e) => {
              setSelectedDocId(e.target.value);
              setCurrentIndex(0);
              setIsFlipped(false);
              setSessionComplete(false);
            }}
            className="appearance-none bg-surface border border-outline-variant/40 pl-3 pr-8 py-2 rounded-xl text-xs font-bold text-on-surface cursor-pointer hover:border-primary transition-colors outline-none focus:ring-2 focus:ring-primary/20"
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name.length > 28 ? d.name.slice(0, 26) + "…" : d.name}
              </option>
            ))}
            {documents.length === 0 && <option value="">No documents yet</option>}
          </select>
          <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-[18px]">
            expand_more
          </span>
        </div>
      </div>

      {/* Stats Strip */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-3 md:grid-cols-6 gap-3"
      >
        {[
          { label: "Total", value: sessionStats.total, color: "text-on-surface" },
          { label: "Learned", value: sessionStats.learned, color: "text-secondary" },
          { label: "Easy", value: sessionStats.easy, color: "text-secondary" },
          { label: "Medium", value: sessionStats.medium, color: "text-tertiary" },
          { label: "Hard", value: sessionStats.hard, color: "text-error" },
          { label: "Favorites", value: sessionStats.favorites, color: "text-primary" }
        ].map((stat) => (
          <div key={stat.label} className="bg-surface-container-lowest rounded-xl p-3 text-center border border-outline-variant/20">
            <p className={`text-base font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-[9px] text-on-surface-variant uppercase tracking-wider font-bold mt-0.5">{stat.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Filter Chips */}
      <div className="flex gap-2 flex-wrap">
        {([
          { key: "all", label: "All Cards" },
          { key: "favorites", label: "Favorites ❤️" },
          { key: "hard", label: "Hard Only 🔴" },
          { key: "unlearned", label: "Unlearned" }
        ] as { key: FilterMode; label: string }[]).map((chip) => (
          <button
            key={chip.key}
            onClick={() => { setFilterMode(chip.key); setCurrentIndex(0); setSessionComplete(false); }}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
              filterMode === chip.key
                ? "bg-primary text-on-primary border-primary shadow-sm"
                : "bg-surface-container border-outline-variant/20 text-on-surface-variant hover:border-primary"
            }`}
          >
            {chip.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1.5 text-[9px] text-on-surface-variant font-bold uppercase tracking-wider">
          <span>{filteredDeck.length} cards</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between text-[10px] text-on-surface-variant font-bold mb-1.5">
          <span>{currentIndex + 1} / {filteredDeck.length} cards</span>
          <span>{Math.round(progressPct)}% complete</span>
        </div>
        <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-secondary rounded-full"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      </div>

      {/* Main Flashcard Area */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-4 py-24">
          <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <p className="text-xs font-bold text-on-surface-variant">Generating flashcards from AI study guide...</p>
        </div>
      ) : filteredDeck.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-outline-variant rounded-2xl bg-surface-container-lowest">
          <span className="material-symbols-outlined text-[48px] text-outline">style</span>
          <p className="text-xs font-bold text-on-surface-variant mt-3">No cards match this filter.</p>
          <button
            onClick={() => setFilterMode("all")}
            className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold cursor-pointer"
          >
            Show All Cards
          </button>
        </div>
      ) : sessionComplete ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center gap-6 py-20 bg-surface-container-lowest rounded-3xl border border-outline-variant/20"
        >
          <span className="material-symbols-outlined text-[64px] text-primary">emoji_events</span>
          <div className="text-center">
            <h3 className="text-2xl font-bold text-on-surface">Session Complete! 🎉</h3>
            <p className="text-xs text-on-surface-variant mt-2">
              You reviewed all {filteredDeck.length} cards in this session.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={restartSession}
              className="px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold cursor-pointer hover:bg-primary/90"
            >
              Restart Session
            </button>
            <button
              onClick={handleShuffle}
              className="px-5 py-2.5 bg-surface-container-high text-on-surface rounded-xl text-xs font-bold cursor-pointer hover:bg-primary hover:text-on-primary transition-all"
            >
              Shuffle &amp; Restart
            </button>
          </div>
        </motion.div>
      ) : currentCard ? (
        <div className="flex flex-col items-center gap-6">
          {/* 3D Flip Card */}
          <div className="w-full max-w-2xl aspect-[16/10] min-h-[300px] relative perspective-1000 cursor-pointer">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentCard.id + isFlipped}
                initial={{ rotateY: isFlipped ? -90 : 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: isFlipped ? 90 : -90, opacity: 0 }}
                transition={{ duration: 0.35, ease: "easeInOut" }}
                onClick={() => setIsFlipped((f) => !f)}
                className="w-full h-full absolute inset-0"
                style={{ transformStyle: "preserve-3d" }}
              >
                {!isFlipped ? (
                  /* FRONT */
                  <div className="w-full h-full bg-surface-container-lowest rounded-[28px] border border-outline-variant/25 shadow-lg flex flex-col items-center justify-center p-8 md:p-12 relative">
                    {/* Difficulty badge */}
                    {currentCard.difficulty !== "Unrated" && (
                      <span className={`absolute top-5 left-5 px-2.5 py-1 rounded-full text-[8px] font-bold border ${difficultyColor[currentCard.difficulty]}`}>
                        {currentCard.difficulty}
                      </span>
                    )}

                    {/* Favorite & Learned badges */}
                    <div className="absolute top-4 right-4 flex gap-2">
                      {currentCard.isFavorite && (
                        <span className="material-symbols-outlined text-primary text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
                      )}
                      {currentCard.isLearned && (
                        <span className="material-symbols-outlined text-secondary text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-primary/40 mb-6 select-none">
                      <span className="material-symbols-outlined text-[16px]">terminal</span>
                      <span className="text-[9px] font-bold tracking-widest uppercase">Term</span>
                    </div>

                    <h2 className="text-3xl md:text-4xl font-bold text-on-surface text-center mb-4">
                      {currentCard.term}
                    </h2>
                    <p className="text-xs text-on-surface-variant text-center max-w-sm leading-relaxed">
                      {currentCard.hint}
                    </p>

                    <div className="absolute bottom-5 right-5">
                      <span className="px-3 py-1.5 bg-surface-container-high rounded-full text-[10px] font-bold flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">flip</span>
                        SPACE to flip
                      </span>
                    </div>
                  </div>
                ) : (
                  /* BACK */
                  <div className="w-full h-full bg-primary rounded-[28px] shadow-lg flex flex-col items-center justify-center p-8 md:p-12 relative text-on-primary overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-secondary/60 pointer-events-none" />

                    <div className="relative z-10 w-full max-w-xl space-y-4">
                      <div className="flex items-center gap-1 text-on-primary/50 mb-2 select-none">
                        <span className="material-symbols-outlined text-[16px]">description</span>
                        <span className="text-[9px] font-bold tracking-widest uppercase">Definition</span>
                      </div>
                      <p className="text-sm md:text-base leading-relaxed font-medium">
                        {currentCard.definition}
                      </p>

                      {currentCard.extra1Title && (
                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-on-primary/10">
                          <div className="p-3 bg-white/10 rounded-xl">
                            <p className="text-[8px] font-bold text-on-primary/60 mb-1 uppercase tracking-wider">{currentCard.extra1Title}</p>
                            <p className="text-[11px] opacity-90 leading-snug">{currentCard.extra1Content}</p>
                          </div>
                          <div className="p-3 bg-white/10 rounded-xl">
                            <p className="text-[8px] font-bold text-on-primary/60 mb-1 uppercase tracking-wider">{currentCard.extra2Title}</p>
                            <p className="text-[11px] opacity-90 leading-snug">{currentCard.extra2Content}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="absolute bottom-5 right-5 z-10">
                      <span className="px-3 py-1.5 bg-white/20 backdrop-blur rounded-full text-[10px] font-bold flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">replay</span>
                        SPACE to flip back
                      </span>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Card Action Buttons */}
          <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
            {/* Top action bar */}
            <div className="flex gap-2">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleToggleFavorite}
                title="Favorite (F)"
                className={`w-10 h-10 flex items-center justify-center rounded-full border transition-all cursor-pointer ${
                  currentCard.isFavorite
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary"
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: `'FILL' ${currentCard.isFavorite ? 1 : 0}` }}>
                  favorite
                </span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleMarkLearned}
                title="Mark Learned (L)"
                className={`w-10 h-10 flex items-center justify-center rounded-full border transition-all cursor-pointer ${
                  currentCard.isLearned
                    ? "bg-secondary text-on-secondary border-secondary"
                    : "bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-secondary"
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: `'FILL' ${currentCard.isLearned ? 1 : 0}` }}>
                  check_circle
                </span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleShuffle}
                title="Shuffle"
                className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">shuffle</span>
              </motion.button>
            </div>

            {/* Nav + Difficulty Row */}
            <div className="flex items-center gap-3 w-full justify-center">
              {/* Prev */}
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => navigate("prev")}
                disabled={currentIndex === 0}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-surface-container-high text-on-surface hover:bg-primary hover:text-on-primary transition-all active:scale-90 shadow-sm cursor-pointer disabled:opacity-30"
              >
                <span className="material-symbols-outlined">arrow_back</span>
              </motion.button>

              {/* Difficulty Pills */}
              <div className="flex items-center gap-1.5 px-4 py-2 bg-surface-container-lowest rounded-full shadow-sm border border-outline-variant/20">
                <span className="text-[9px] text-on-surface-variant font-bold uppercase mr-1">Rate:</span>
                {(["Easy", "Medium", "Hard"] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => handleDifficulty(d)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${difficultyColor[d]} hover:opacity-80`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              {/* Next */}
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => navigate("next")}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-surface-container-high text-on-surface hover:bg-primary hover:text-on-primary transition-all active:scale-90 shadow-sm cursor-pointer"
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </motion.button>
            </div>

            {/* Keyboard Hints */}
            <div className="flex flex-wrap justify-center gap-3 opacity-50 text-[9px] select-none text-on-surface-variant font-medium">
              {[
                { key: "SPACE", desc: "Flip" },
                { key: "← →", desc: "Navigate" },
                { key: "1–3", desc: "Rate difficulty" },
                { key: "F", desc: "Favorite" },
                { key: "L", desc: "Learned" }
              ].map(({ key, desc }) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 bg-on-background/10 rounded font-bold">{key}</span>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
