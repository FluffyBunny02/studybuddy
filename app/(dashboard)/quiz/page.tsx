"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/providers/auth-provider";
import { useDocumentsStore } from "@/hooks/use-documents";
import { useStudyGuideStore } from "@/hooks/use-study-guide";
import { useQuizStore } from "@/hooks/use-quiz";
import { useLoadingStore } from "@/hooks/use-loading";
import { toast } from "@/hooks/use-toast";
import type { QuizQuestion } from "@/app/api/generate-quiz/route";

const SECONDS_PER_QUESTION = 90;

export default function QuizPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { documents, fetchDocuments } = useDocumentsStore();
  const { studyGuides, fetchStudyGuide } = useStudyGuideStore();
  const { questions, generating, saving, generateQuiz, saveAttempt } = useQuizStore();
  const { startLoading, stopLoading } = useLoadingStore();

  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [quizStarted, setQuizStarted] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string | number>>({});
  const [matchAnswers, setMatchAnswers] = useState<Record<number, Record<string, string>>>({});
  const [identAnswers, setIdentAnswers] = useState<Record<number, string>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const [totalTimeSpent, setTotalTimeSpent] = useState(0);
  const [answerStreak, setAnswerStreak] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const totalTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load documents
  useEffect(() => {
    if (user) fetchDocuments(user.uid);
  }, [user, fetchDocuments]);

  // Auto-select first doc
  useEffect(() => {
    if (documents.length > 0 && !selectedDocId) setSelectedDocId(documents[0].id);
  }, [documents, selectedDocId]);

  const selectedDoc = documents.find((d) => d.id === selectedDocId) || documents[0] || null;

  // Load study guide for selected doc
  useEffect(() => {
    if (!selectedDocId || !user) return;
    if (selectedDoc) {
      const fileType = selectedDoc.name.split(".").pop()?.toLowerCase() || "pdf";
      fetchStudyGuide(selectedDocId, user.uid, selectedDoc.url, selectedDoc.name, selectedDoc.subject, fileType);
    } else {
      fetchStudyGuide(selectedDocId, user.uid);
    }
  }, [selectedDocId, user, selectedDoc?.url, fetchStudyGuide]);

  // Per-question countdown
  useEffect(() => {
    if (!quizStarted || showExplanation) return;
    setTimeLeft(SECONDS_PER_QUESTION);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          toast.warning("Time's up for this question!");
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [qIndex, quizStarted, showExplanation]);

  // Total elapsed timer
  useEffect(() => {
    if (!quizStarted) return;
    totalTimerRef.current = setInterval(() => setTotalTimeSpent((t) => t + 1), 1000);
    return () => clearInterval(totalTimerRef.current!);
  }, [quizStarted]);

  const activeDoc = documents.find((d) => d.id === selectedDocId);
  const activeGuide = studyGuides[selectedDocId];
  const question = questions[qIndex] as QuizQuestion | undefined;

  const handleStartQuiz = async () => {
    if (!activeDoc || !activeGuide) {
      toast.error("Please select a document that has been processed by AI first.");
      return;
    }
    await generateQuiz(selectedDocId, activeDoc.name, activeDoc.subject, activeGuide.concepts, activeGuide.definitions);
    setQuizStarted(true);
    setQIndex(0);
    setAnswers({});
    setMatchAnswers({});
    setIdentAnswers({});
    setShowExplanation(false);
    setTotalTimeSpent(0);
    setAnswerStreak(0);
  };

  const handleAutoSubmit = () => {
    if (!question) return;
    setShowExplanation(true);
  };

  const getCurrentAnswer = () => {
    if (!question) return undefined;
    if (question.type === "identification") return identAnswers[question.id];
    if (question.type === "matching") return matchAnswers[question.id];
    return answers[question.id];
  };

  const checkCorrect = (q: QuizQuestion): boolean => {
    if (q.type === "identification") {
      const userAns = identAnswers[q.id]?.trim().toLowerCase();
      const correct = String(q.correct).toLowerCase();
      return userAns === correct;
    }
    if (q.type === "matching") {
      return q.correct === "matched"; // always "correct" for matching if submitted
    }
    return answers[q.id] === q.correct;
  };

  const handleSubmitAnswer = () => {
    if (!question) return;
    const ans = question.type === "identification" ? identAnswers[question.id] : answers[question.id];
    if (question.type !== "matching" && ans === undefined) {
      toast.warning("Please answer before submitting.");
      return;
    }
    clearInterval(timerRef.current!);
    setShowExplanation(true);
    const correct = checkCorrect(question);
    if (correct) {
      toast.success("Correct! ✓");
      setAnswerStreak((s) => s + 1);
    } else {
      toast.error("Incorrect.");
      setAnswerStreak(0);
    }
  };

  const handleNext = () => {
    setShowExplanation(false);
    if (qIndex < questions.length - 1) {
      setQIndex((i) => i + 1);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    if (!user) return;
    clearInterval(totalTimerRef.current!);
    startLoading("Calculating your score...");

    const score = questions.filter((q) => checkCorrect(q)).length;
    const allAnswers: Record<number, string | number> = { ...answers };
    questions.forEach((q) => {
      if (q.type === "identification" && identAnswers[q.id]) allAnswers[q.id] = identAnswers[q.id];
    });

    const attempt = {
      documentId: selectedDocId,
      userId: user.uid,
      score,
      total: questions.length,
      timeTaken: totalTimeSpent,
      answers: allAnswers,
      questions,
      completedAt: new Date().toISOString()
    };

    const saved = await saveAttempt(attempt);
    stopLoading();

    // Store in sessionStorage for results page
    sessionStorage.setItem("quiz_attempt", JSON.stringify(saved));
    toast.success(`Quiz complete! You scored ${score}/${questions.length}`);
    router.push("/quiz/results");
  };

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const liveAccuracy = questions.slice(0, qIndex + 1).length > 0
    ? Math.round((questions.slice(0, qIndex).filter((q) => checkCorrect(q)).length / Math.max(qIndex, 1)) * 100)
    : 0;

  // ── RENDER: Setup Screen ────────────────────────────────────────────────────
  if (!quizStarted || generating) {
    return (
      <div className="max-w-2xl mx-auto w-full py-12 px-4 text-on-surface space-y-8 flex flex-col items-center">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto shadow-lg">
            <span className="material-symbols-outlined text-on-primary text-3xl">quiz</span>
          </div>
          <h1 className="text-2xl font-bold">Start a Quiz</h1>
          <p className="text-xs text-on-surface-variant max-w-sm">
            Gemini will generate 8 personalized questions based on your uploaded study material.
          </p>
        </div>

        <div className="w-full bg-surface-container-lowest rounded-2xl border border-outline-variant/25 p-6 space-y-4 shadow-sm">
          <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
            Select Study Material
          </label>
          <div className="relative">
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full appearance-none bg-surface border border-outline-variant pl-4 pr-10 py-3 rounded-xl text-sm font-bold text-on-surface cursor-pointer hover:border-primary outline-none focus:ring-2 focus:ring-primary/20"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
              {documents.length === 0 && <option value="">No documents uploaded yet</option>}
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center text-xs">
            {[
              { icon: "format_list_numbered", label: "8 Questions" },
              { icon: "timer", label: "90s / Question" },
              { icon: "style", label: "4 Question Types" },
              { icon: "auto_awesome", label: "AI Generated" }
            ].map(({ icon, label }) => (
              <div key={label} className="p-3 bg-surface-container rounded-xl border border-outline-variant/15 flex items-center gap-2 text-on-surface-variant font-bold">
                <span className="material-symbols-outlined text-primary text-[18px]">{icon}</span>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <button
            onClick={handleStartQuiz}
            disabled={generating || !selectedDocId || !activeGuide}
            className="w-full py-3.5 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary/90 active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-sm"
          >
            {generating ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-on-primary/30 border-t-on-primary animate-spin" />
                <span>Gemini is generating your quiz...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]">play_arrow</span>
                <span>Start Quiz</span>
              </>
            )}
          </button>

          {!activeGuide && selectedDocId && (
            <p className="text-[10px] text-center text-error font-bold">
              ⚠ This document hasn&apos;t been AI-processed yet. Visit the AI Workspace first.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!question) return null;

  // ── RENDER: Active Quiz ─────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6 max-w-[1200px] mx-auto w-full pb-12 text-on-surface">

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/10">
        <div className="space-y-0.5">
          <p className="text-xs text-on-surface-variant font-bold">Session:</p>
          <p className="text-xs font-bold text-primary truncate max-w-xs">{activeDoc?.name}</p>
        </div>
        <div className="flex items-center gap-3">
          {answerStreak > 1 && (
            <span className="text-[10px] font-bold text-tertiary flex items-center gap-1">
              <span>{answerStreak} 🔥 Streak</span>
            </span>
          )}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full shadow-sm ${timeLeft <= 20 ? "bg-error-container" : "bg-surface-container-high"}`}>
            <span className={`material-symbols-outlined text-[18px] ${timeLeft <= 20 ? "text-on-error-container animate-pulse" : "text-tertiary"}`}>timer</span>
            <span className={`text-xs font-bold tabular-nums ${timeLeft <= 20 ? "text-on-error-container" : ""}`}>{formatTime(timeLeft)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Question Area */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={qIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="bg-surface-container-lowest rounded-2xl shadow-sm p-6 border border-outline-variant/20 space-y-5"
            >
              {/* Question Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-surface-container-high text-primary rounded-full text-[10px] uppercase tracking-wider font-bold">
                    Question {qIndex + 1} of {questions.length}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider ${
                    question.type === "multiple_choice" ? "bg-primary/10 text-primary" :
                    question.type === "true_false" ? "bg-secondary/10 text-secondary" :
                    question.type === "identification" ? "bg-tertiary/10 text-tertiary" :
                    "bg-error/10 text-error"
                  }`}>
                    {question.type.replace("_", " ")}
                  </span>
                </div>
              </div>

              <h2 className="text-base font-bold text-on-surface leading-relaxed">{question.question}</h2>

              {/* ── Multiple Choice ── */}
              {(question.type === "multiple_choice" || question.type === "true_false") && question.options && (
                <div className="space-y-2.5">
                  {question.options.map((opt, idx) => {
                    const selected = answers[question.id] === idx;
                    const isCorrect = idx === question.correct;
                    const revealed = showExplanation;
                    return (
                      <button
                        key={idx}
                        onClick={() => !showExplanation && setAnswers((prev) => ({ ...prev, [question.id]: idx }))}
                        className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left cursor-pointer text-xs ${
                          revealed
                            ? isCorrect
                              ? "border-secondary bg-secondary-container/20"
                              : selected
                                ? "border-error bg-error-container/15"
                                : "border-outline-variant/20 opacity-50"
                            : selected
                              ? "border-primary bg-primary/5"
                              : "border-outline-variant hover:border-primary"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                          revealed ? (isCorrect ? "border-secondary" : selected ? "border-error" : "border-outline-variant") : selected ? "border-primary" : "border-outline-variant"
                        }`}>
                          {revealed && isCorrect && <span className="material-symbols-outlined text-secondary text-[14px]">check</span>}
                          {revealed && selected && !isCorrect && <span className="material-symbols-outlined text-error text-[14px]">close</span>}
                          {!revealed && selected && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                        </div>
                        <span className={`font-medium ${revealed && isCorrect ? "text-secondary font-bold" : revealed && selected && !isCorrect ? "text-error" : "text-on-surface"}`}>
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* ── Identification ── */}
              {question.type === "identification" && (
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Your Answer:</label>
                  <input
                    type="text"
                    disabled={showExplanation}
                    value={identAnswers[question.id] ?? ""}
                    onChange={(e) => setIdentAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && !showExplanation && handleSubmitAnswer()}
                    className="w-full bg-surface border-2 border-outline-variant rounded-xl px-4 py-3 text-sm font-bold focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    placeholder="Type your answer and press Enter..."
                  />
                  {showExplanation && (
                    <div className={`text-xs font-bold px-3 py-1.5 rounded-lg ${checkCorrect(question) ? "bg-secondary-container/20 text-secondary" : "bg-error-container/20 text-error"}`}>
                      Correct answer: {String(question.correct)}
                    </div>
                  )}
                </div>
              )}

              {/* ── Matching ── */}
              {question.type === "matching" && question.pairs && (
                <div className="space-y-3">
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Match each term to its definition:</p>
                  {question.pairs.map((pair, pIdx) => (
                    <div key={pIdx} className="grid grid-cols-2 gap-3 items-center">
                      <div className="p-3 bg-surface-container border border-outline-variant/20 rounded-xl text-xs font-bold text-on-surface">
                        {pair.left}
                      </div>
                      <select
                        disabled={showExplanation}
                        value={matchAnswers[question.id]?.[pair.left] ?? ""}
                        onChange={(e) =>
                          setMatchAnswers((prev) => ({
                            ...prev,
                            [question.id]: { ...(prev[question.id] ?? {}), [pair.left]: e.target.value }
                          }))
                        }
                        className="p-3 bg-surface border border-outline-variant rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                      >
                        <option value="">-- Select match --</option>
                        {question.pairs?.map((p, i) => (
                          <option key={i} value={p.right}>{p.right}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                  {showExplanation && (
                    <div className="space-y-1 pt-2 border-t border-outline-variant/20">
                      <p className="text-[10px] text-on-surface-variant font-bold">Correct Matches:</p>
                      {question.pairs.map((p, i) => (
                        <p key={i} className="text-[11px] text-secondary font-bold">{p.left} → {p.right}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AI Explanation */}
              <AnimatePresence>
                {showExplanation && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-xl bg-primary/5 border border-primary/20"
                  >
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary shrink-0">
                        <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-primary mb-1">AI Explanation</p>
                        <p className="text-xs text-on-surface-variant leading-relaxed">{question.explanation}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-outline-variant/10">
                <button
                  disabled={qIndex === 0}
                  onClick={() => { setShowExplanation(false); setQIndex((i) => i - 1); }}
                  className="flex items-center gap-1 text-on-surface-variant hover:text-primary transition-colors text-xs font-bold disabled:opacity-30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                  <span>Previous</span>
                </button>

                {!showExplanation ? (
                  <button
                    onClick={handleSubmitAnswer}
                    className="bg-primary hover:bg-primary/90 text-on-primary px-6 py-2.5 rounded-xl font-bold shadow-md active:scale-95 transition-all text-xs cursor-pointer"
                  >
                    Submit Answer
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    className="bg-secondary hover:bg-secondary/90 text-on-secondary px-6 py-2.5 rounded-xl font-bold shadow-md active:scale-95 transition-all text-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <span>{qIndex === questions.length - 1 ? "Finish Quiz" : "Next Question"}</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right: Nav + Stats */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Question Navigator Grid */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm p-5 border border-outline-variant/20">
            <h3 className="text-[10px] font-bold mb-4 text-on-surface uppercase tracking-wider">Question Navigator</h3>
            <div className="grid grid-cols-4 gap-2">
              {questions.map((q, idx) => {
                const active = qIndex === idx;
                const answered = answers[q.id] !== undefined || identAnswers[q.id] !== undefined;
                const correct = answered && checkCorrect(q);
                return (
                  <button
                    key={q.id}
                    onClick={() => { setShowExplanation(false); setQIndex(idx); }}
                    className={`aspect-square rounded-xl flex items-center justify-center font-bold text-xs transition-all cursor-pointer ${
                      active
                        ? "bg-primary text-on-primary ring-2 ring-primary ring-offset-2"
                        : answered
                          ? "bg-secondary/15 text-secondary border border-secondary/20"
                          : "border border-outline-variant text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 pt-3 border-t border-outline-variant/20 flex flex-wrap gap-3 text-[9px] text-on-surface-variant font-bold">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary inline-block" />Active</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-secondary inline-block" />Answered</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full border border-outline-variant inline-block" />Pending</span>
            </div>
          </div>

          {/* Live Stats */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm p-5 border border-outline-variant/20 space-y-4">
            <h3 className="text-[10px] font-bold text-on-surface uppercase tracking-wider">Live Performance</h3>
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-on-surface-variant">Accuracy</span>
                <span className="text-secondary">{liveAccuracy}%</span>
              </div>
              <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-secondary rounded-full"
                  animate={{ width: `${liveAccuracy}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="bg-surface-container p-3 rounded-xl text-center border border-outline-variant/15">
                <span className="text-[9px] font-bold text-on-surface-variant uppercase block">Time Elapsed</span>
                <p className="text-sm font-bold text-primary mt-1">{formatTime(totalTimeSpent)}</p>
              </div>
              <div className="bg-surface-container p-3 rounded-xl text-center border border-outline-variant/15">
                <span className="text-[9px] font-bold text-on-surface-variant uppercase block">Streak</span>
                <p className="text-sm font-bold text-tertiary mt-1">{answerStreak} 🔥</p>
              </div>
            </div>
            <button
              onClick={finishQuiz}
              className="w-full py-2.5 bg-surface-container-high hover:bg-primary hover:text-on-primary text-on-surface font-bold rounded-xl transition-all text-xs cursor-pointer flex items-center justify-center gap-1.5 border border-outline-variant/20"
            >
              <span className="material-symbols-outlined text-[16px]">flag</span>
              <span>End &amp; Submit Quiz</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
