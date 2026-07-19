"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useFlashcardStore } from "@/hooks/use-flashcards";
import { useQuizStore, QuizAttempt } from "@/hooks/use-quiz";
import { toast } from "@/hooks/use-toast";

export default function QuizResultsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { generateFromStudyGuide } = useFlashcardStore();
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("quiz_attempt");
    if (saved) {
      try {
        setAttempt(JSON.parse(saved));
      } catch (err) {
        console.error("Failed to parse quiz attempt:", err);
      }
    }
  }, []);

  if (!attempt) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-on-surface">
        <span className="material-symbols-outlined text-[48px] text-outline">assignment_late</span>
        <p className="text-xs font-bold text-on-surface-variant">No quiz result history found in session.</p>
        <Link href="/quiz" className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold shadow-sm">
          Go to Quiz
        </Link>
      </div>
    );
  }

  const pct = attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 100;
  const userName = user?.displayName || user?.email?.split("@")[0] || "Student";

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const checkCorrect = (q: any): boolean => {
    if (q.type === "identification") {
      const userAns = String(attempt.answers[q.id] ?? "").trim().toLowerCase();
      const correct = String(q.correct).toLowerCase();
      return userAns === correct;
    }
    if (q.type === "matching") {
      return true; // matching is always correct for list review
    }
    return attempt.answers[q.id] === q.correct;
  };

  const handleGenerateCardsFromMistakes = async () => {
    if (!user) return;
    const mistakes = attempt.questions.filter((q) => !checkCorrect(q));

    if (mistakes.length === 0) {
      toast.info("Excellent! You got 100% correct, no mistakes to generate flashcards from.");
      return;
    }

    const definitions = mistakes
      .filter((q) => q.type === "identification" || q.type === "matching")
      .map((q) => ({
        term: q.type === "identification" ? String(q.correct) : "Matching Gap",
        def: q.explanation
      }));

    const concepts = mistakes
      .filter((q) => q.type === "multiple_choice" || q.type === "true_false")
      .map((q) => ({
        name: q.question.slice(0, 30) + "…",
        desc: q.explanation
      }));

    await generateFromStudyGuide(attempt.documentId, definitions, concepts, user.uid);
    router.push("/flashcards");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 pb-12 text-on-surface">
      {/* Hero Score Bento */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fade-in">
        
        {/* Main Score Display */}
        <div className="md:col-span-8 bg-surface-container-lowest rounded-3xl p-6 md:p-8 flex flex-col items-center justify-center relative overflow-hidden shadow-sm border border-outline-variant/25">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-secondary-container/20 rounded-full blur-3xl"></div>
          
          <div className="text-center z-10 space-y-3">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-secondary-container rounded-full shadow-md animate-bounce">
              <span className="material-symbols-outlined text-on-secondary-container text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                emoji_events
              </span>
            </div>
            <h3 className="text-xl font-bold">Great Effort, {userName}!</h3>
            <p className="text-xs text-on-surface-variant max-w-sm">
              Quiz session completed successfully. Here is your overall performance:
            </p>
            
            <div className="flex items-baseline justify-center gap-1.5 pt-4">
              <span className="text-6xl font-bold text-primary leading-none">{attempt.score}</span>
              <span className="text-lg text-outline">/ {attempt.total}</span>
            </div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-outline">Correct Answers</p>
          </div>

          <div className="w-full mt-8 grid grid-cols-3 gap-4 border-t border-outline-variant/30 pt-6 z-10 text-center">
            <div className="border-r border-outline-variant/20">
              <p className="text-[9px] font-bold text-outline uppercase">Accuracy</p>
              <p className="text-base font-bold text-secondary mt-1">{pct}%</p>
            </div>
            <div className="border-r border-outline-variant/20">
              <p className="text-[9px] font-bold text-outline uppercase">Time Taken</p>
              <p className="text-base font-bold text-on-surface mt-1">{formatTime(attempt.timeTaken)}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold text-outline uppercase">Performance</p>
              <p className="text-base font-bold text-tertiary mt-1">
                {pct >= 85 ? "Excellent" : pct >= 60 ? "Good Study" : "Needs Review"}
              </p>
            </div>
          </div>
        </div>

        {/* AI Action Drawer */}
        <div className="md:col-span-4 flex flex-col gap-4">
          <div className="bg-primary-container text-on-primary-container rounded-3xl p-6 shadow-sm flex-1 flex flex-col justify-between border border-primary/10">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white shadow-sm">
                  <span className="material-symbols-outlined">auto_awesome</span>
                </div>
                <span className="bg-white/20 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide">AI Assistant</span>
              </div>
              <h4 className="text-sm font-bold leading-tight">Review Gaps with Flashcards</h4>
              <p className="text-[11px] opacity-90 leading-relaxed">
                Gemini can extract your weak spots and incorrect questions to create custom study flashcards.
              </p>
            </div>
            
            <button
              onClick={handleGenerateCardsFromMistakes}
              className="mt-6 w-full py-3 bg-white text-primary font-bold rounded-xl hover:shadow-md transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer text-xs"
            >
              <span className="material-symbols-outlined text-[16px]">style</span>
              <span>Generate Flashcards from Gaps</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/quiz"
              className="w-full py-3 bg-surface-container-highest hover:bg-primary hover:text-on-primary font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              <span>Retake Quiz</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Answer Review Section */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Review Answers</h3>
          <div className="flex items-center gap-4 text-[10px] font-bold text-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>
              <span>Correct</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-error"></span>
              <span>Incorrect</span>
            </span>
          </div>
        </div>

        {/* Answer Breakdown list */}
        <div className="space-y-4">
          {attempt.questions.map((q, qIdx) => {
            const isCorrect = checkCorrect(q);
            return (
              <div
                key={q.id}
                className={`bg-surface-container-lowest border rounded-2xl p-6 flex gap-4 shadow-sm transition-all hover:border-primary/20 ${
                  isCorrect ? "border-secondary/20" : "border-error/25"
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isCorrect ? "bg-secondary-container/20 text-secondary" : "bg-error-container/20 text-error"
                }`}>
                  <span className="material-symbols-outlined text-[18px] font-bold">
                    {isCorrect ? "check" : "close"}
                  </span>
                </div>
                <div className="flex-1 space-y-4 min-w-0">
                  <div>
                    <span className="text-[9px] font-bold text-outline uppercase tracking-wider block mb-1">
                      Question {qIdx + 1} • {q.type.replace("_", " ")}
                    </span>
                    <p className="text-xs font-bold leading-relaxed">{q.question}</p>
                  </div>

                  {/* MCQ/TF Options indicator */}
                  {q.options && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {q.options.map((opt: string, oIdx: number) => {
                        const isAnswered = attempt.answers[q.id] === oIdx;
                        const isRightOpt = q.correct === oIdx;
                        return (
                          <div
                            key={oIdx}
                            className={`p-3 rounded-xl border text-[11px] font-medium flex items-center justify-between ${
                              isRightOpt
                                ? "border-secondary bg-secondary-container/10 text-secondary font-bold"
                                : isAnswered
                                  ? "border-error bg-error-container/10 text-error font-bold"
                                  : "border-outline-variant/30 opacity-60"
                            }`}
                          >
                            <span>{opt}</span>
                            {isRightOpt && <span className="material-symbols-outlined text-[16px]">check_circle</span>}
                            {isAnswered && !isRightOpt && <span className="material-symbols-outlined text-[16px]">cancel</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Identification Answer indicator */}
                  {q.type === "identification" && (
                    <div className="flex flex-col gap-2">
                      <div className="p-3 rounded-xl border border-outline-variant text-[11px] font-semibold text-on-surface">
                        Your Answer: <span className={isCorrect ? "text-secondary font-bold" : "text-error font-bold"}>
                          {String(attempt.answers[q.id] || "No answer provided")}
                        </span>
                      </div>
                      {!isCorrect && (
                        <div className="p-3 rounded-xl bg-secondary-container/10 text-secondary border border-secondary/20 text-[11px] font-bold">
                          Correct Answer: {String(q.correct)}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Matching Indicator */}
                  {q.type === "matching" && q.pairs && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] text-on-surface-variant font-bold">Matches:</p>
                      {q.pairs.map((p: any, pIdx: number) => (
                        <div key={pIdx} className="p-2 bg-surface-container rounded-lg text-[10px] font-bold inline-block mr-2 border border-outline-variant/10">
                          {p.left} ➔ {p.right}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Explanation panel */}
                  <div className="p-3 bg-surface-container-low rounded-xl flex items-start gap-2.5 border border-outline-variant/10">
                    <span className="material-symbols-outlined text-primary text-[16px] shrink-0 mt-0.5">info</span>
                    <div className="text-[11px] leading-relaxed">
                      <span className="font-bold text-on-surface">AI Guide: </span>
                      <span className="text-on-surface-variant">{q.explanation}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
