"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useDocumentsStore } from "@/hooks/use-documents";
import { useStudyGuideStore } from "@/hooks/use-study-guide";
import { toast } from "@/hooks/use-toast";

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  time: string;
}

export default function AIWorkspacePage() {
  const { user } = useAuth();
  const { documents, fetchDocuments } = useDocumentsStore();
  const { studyGuides, loading, processingProgress, fetchStudyGuide, generateStudyGuide } = useStudyGuideStore();

  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([
    { id: "1", sender: "bot", text: "Hello! I am your StudyBuddy AI assistant. Ask me questions about this chapter.", time: "10:30 AM" }
  ]);
  const [input, setInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"summary" | "concepts" | "definitions">("summary");
  const [zoomLevel, setZoomLevel] = useState(125);
  const [pdfPage, setPdfPage] = useState(1);

  // Fetch documents on load
  useEffect(() => {
    if (user) {
      fetchDocuments(user.uid);
    }
  }, [user, fetchDocuments]);

  // Set default document selection
  useEffect(() => {
    if (documents.length > 0 && !selectedDocId) {
      setSelectedDocId(documents[0].id);
    }
  }, [documents, selectedDocId]);

  const activeDoc = documents.find((d) => d.id === selectedDocId) || documents[0];

  // Load study guide for selected document
  useEffect(() => {
    if (selectedDocId && user && activeDoc) {
      const fileType = activeDoc.name.split(".").pop()?.toLowerCase() || "pdf";
      fetchStudyGuide(selectedDocId, user.uid, activeDoc.url, activeDoc.name, activeDoc.subject, fileType);
    }
  }, [selectedDocId, user, activeDoc?.url, fetchStudyGuide]);

  const activeGuide = selectedDocId ? studyGuides[selectedDocId] : null;
  const activeLoading = selectedDocId ? loading[selectedDocId] : false;
  const activeProgress = selectedDocId ? processingProgress[selectedDocId] || 0 : 0;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isChatLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: input,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    const currentMessages = [...messages, userMessage];
    setMessages(currentMessages);
    setInput("");
    setIsChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: currentMessages,
          documentName: activeDoc?.name || "",
          subject: activeDoc?.subject || "",
          summary: activeGuide?.summary || "",
          concepts: activeGuide?.concepts || [],
          definitions: activeGuide?.definitions || []
        })
      });
      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "bot",
          text: data.text || "Sorry, I could not generate a response.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "bot",
          text: "Sorry, I encountered an issue connecting to the AI. Please try again.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!selectedDocId || !user || !activeDoc) return;
    toast.info("Regenerating AI Study Guide summary...");
    const fileType = activeDoc.name.split(".").pop()?.toLowerCase() || "pdf";
    await generateStudyGuide(selectedDocId, activeDoc.name, activeDoc.subject, user.uid, activeDoc.url, fileType);
  };

  // Simple custom Markdown to HTML bold/list converter
  const renderMarkdown = (text: string) => {
    if (!text) return "";
    return text
      .split("\n")
      .map((line, idx) => {
        let clean = line;
        
        // Headers
        if (clean.startsWith("### ")) {
          return <h4 key={idx} className="text-sm font-bold text-on-surface mt-4 mb-2">{clean.replace("### ", "")}</h4>;
        }
        if (clean.startsWith("## ")) {
          return <h3 key={idx} className="text-base font-bold text-on-surface mt-5 mb-2">{clean.replace("## ", "")}</h3>;
        }
        
        // Bullet points
        if (clean.startsWith("- ")) {
          const content = clean.replace("- ", "");
          return (
            <li key={idx} className="list-disc ml-4 text-xs text-on-surface-variant leading-relaxed">
              {parseBold(content)}
            </li>
          );
        }

        return <p key={idx} className="text-xs text-on-surface-variant leading-relaxed mt-2">{parseBold(clean)}</p>;
      });
  };

  const parseBold = (str: string) => {
    const parts = str.split("**");
    return parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="text-on-surface font-bold">{part}</strong> : part));
  };

  return (
    <div className="flex flex-col md:flex-row gap-6 -m-6 md:-my-8 md:-mr-8 md:pl-0 h-[calc(100vh-4rem)] overflow-hidden bg-background text-on-surface">
      {/* Left Panel: PDF Viewer & Document Select */}
      <section className="w-full md:w-1/2 flex flex-col bg-surface-dim border-r border-outline-variant/20 relative">
        {/* PDF Controls */}
        <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-surface-container-lowest shadow-sm z-30 border-b border-outline-variant/10 gap-2">
          
          {/* Document Dropdown selector */}
          <div className="relative">
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="appearance-none bg-surface border border-outline-variant/25 pl-3 pr-8 py-1.5 rounded-lg text-xs text-on-surface cursor-pointer hover:border-primary transition-colors outline-none font-bold"
            >
              {documents.map((docItem) => (
                <option key={docItem.id} value={docItem.id}>
                  {docItem.name.length > 22 ? docItem.name.slice(0, 20) + "..." : docItem.name}
                </option>
              ))}
              {documents.length === 0 && <option value="">No material uploaded</option>}
            </select>
            <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-[16px]">
              expand_more
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
              className="p-1 hover:bg-surface-container-high rounded-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back_ios</span>
            </button>
            <span className="text-xs font-semibold px-2 select-none">Page {pdfPage}</span>
            <button
              onClick={() => setPdfPage((p) => p + 1)}
              className="p-1 hover:bg-surface-container-high rounded-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_forward_ios</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg border border-outline-variant/20">
              <button
                onClick={() => setZoomLevel((z) => Math.max(50, z - 25))}
                className="p-1 hover:bg-surface-container-high rounded cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">remove</span>
              </button>
              <span className="text-[10px] font-bold px-1.5 select-none">{zoomLevel}%</span>
              <button
                onClick={() => setZoomLevel((z) => Math.min(200, z + 25))}
                className="p-1 hover:bg-surface-container-high rounded cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
              </button>
            </div>
          </div>
        </div>

        {/* Document Viewer Area */}
        <div className="flex-grow overflow-hidden bg-[#525659] relative">
          {activeDoc?.url ? (
            (() => {
              const ext = activeDoc.name.split(".").pop()?.toLowerCase();
              if (ext === "pdf") {
                return (
                  <iframe
                    key={activeDoc.url}
                    src={`${activeDoc.url}#toolbar=1&navpanes=0`}
                    className="w-full h-full border-0"
                    title={activeDoc.name}
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: "top center", width: `${10000 / zoomLevel}%`, height: `${10000 / zoomLevel}%` }}
                  />
                );
              }
              // Non-PDF: show parsed study content as formatted preview
              return (
                <div className="w-full h-full overflow-y-auto p-6 custom-scrollbar">
                  <div className="max-w-[720px] mx-auto bg-white shadow-xl rounded-sm p-8 text-slate-800 min-h-full">
                    <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
                      <span className="text-[10px] font-bold text-primary uppercase tracking-widest">{activeDoc.subject}</span>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">{activeDoc.type}</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mb-6">{activeDoc.name}</h2>
                    {activeGuide ? (
                      <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
                        {activeGuide.summary && (
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Summary</h3>
                            <p className="text-sm leading-relaxed whitespace-pre-line">{activeGuide.summary.replace(/#+\s/g, "").replace(/\*\*/g, "")}</p>
                          </div>
                        )}
                        {activeGuide.concepts?.length > 0 && (
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Key Concepts</h3>
                            <ul className="space-y-2">
                              {activeGuide.concepts.map((c, i) => (
                                <li key={i} className="flex gap-2 items-start">
                                  <span className="text-primary font-bold shrink-0">•</span>
                                  <span><strong>{c.name}:</strong> {c.desc}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {activeGuide.definitions?.length > 0 && (
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Definitions</h3>
                            <dl className="space-y-2">
                              {activeGuide.definitions.map((d, i) => (
                                <div key={i}>
                                  <dt className="font-bold text-slate-800">{d.term}</dt>
                                  <dd className="text-slate-600 ml-4">{d.def}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
                        <span className="material-symbols-outlined text-5xl">description</span>
                        <p className="text-xs font-semibold">No study guide generated yet. Use the Regenerate button.</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-slate-300">
              <span className="material-symbols-outlined text-6xl">upload_file</span>
              <p className="text-sm font-semibold">No document selected or document URL unavailable.</p>
              <p className="text-xs opacity-70">Upload a document from the Documents page to get started.</p>
            </div>
          )}
        </div>
      </section>

      {/* Right Panel: AI study guide and chat */}
      <section className="w-full md:w-1/2 flex flex-col bg-surface overflow-hidden relative">
        {/* Tab Selection */}
        <div className="flex items-center px-4 border-b border-outline-variant/10 bg-surface-container-lowest justify-between">
          <div className="flex">
            <button
              onClick={() => setActiveTab("summary")}
              className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "summary" ? "text-primary border-primary" : "text-on-surface-variant border-transparent hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">summarize</span>
              <span>Summary</span>
            </button>
            
            <button
              onClick={() => setActiveTab("concepts")}
              className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "concepts" ? "text-primary border-primary" : "text-on-surface-variant border-transparent hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">lightbulb</span>
              <span>Key Concepts</span>
            </button>
            
            <button
              onClick={() => setActiveTab("definitions")}
              className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "definitions" ? "text-primary border-primary" : "text-on-surface-variant border-transparent hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">book</span>
              <span>Definitions</span>
            </button>
          </div>

          {activeDoc && (
            <button
              onClick={handleRegenerate}
              disabled={activeLoading}
              className="px-3 py-1 bg-surface-container-high hover:bg-primary hover:text-on-primary text-[10px] font-bold rounded-lg cursor-pointer transition-all disabled:opacity-50 flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">refresh</span>
              <span>Regenerate</span>
            </button>
          )}
        </div>

        {/* Study Guide Content Canvas */}
        <div className="flex-grow overflow-y-auto p-6 space-y-6 pb-28 custom-scrollbar">
          {activeLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin"></div>
              <div className="text-center space-y-1">
                <p className="text-xs font-bold text-on-surface">AI is processing your document...</p>
                <p className="text-[10px] text-on-surface-variant">Uploading to AI pipeline: {activeProgress}% complete</p>
              </div>
              <div className="w-48 h-1.5 bg-surface-container rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${activeProgress}%` }}></div>
              </div>
            </div>
          ) : activeGuide ? (
            <>
              {activeTab === "summary" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                        <span className="material-symbols-outlined text-white text-[18px]">auto_awesome</span>
                      </div>
                      <span className="text-[10px] font-bold text-outline uppercase tracking-wider">AI Study Summary</span>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(activeGuide.summary);
                        toast.success("Summary markdown copied!");
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-surface-container hover:bg-primary-container text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">content_copy</span>
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="prose text-xs mt-2 border border-outline-variant/15 p-4 rounded-2xl bg-surface-container-low/30">
                    {renderMarkdown(activeGuide.summary)}
                  </div>

                  {activeGuide.notes && activeGuide.notes.length > 0 && (
                    <div className="mt-6 pt-4 border-t border-outline-variant/20">
                      <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider mb-3">Important Notes</h4>
                      <ul className="space-y-2">
                        {activeGuide.notes.map((note, nIdx) => (
                          <li key={nIdx} className="flex gap-2.5 items-start text-xs text-on-surface-variant bg-surface-container-low/40 p-3 rounded-xl border border-outline-variant/10">
                            <span className="material-symbols-outlined text-primary text-[18px] shrink-0">check_circle</span>
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}

              {activeTab === "concepts" && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Key Concepts</h3>
                  <div className="space-y-3">
                    {activeGuide.concepts.map((concept, cIdx) => (
                      <div key={cIdx} className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/20">
                        <h4 className="font-bold text-xs text-primary">{concept.name}</h4>
                        <p className="text-[11px] text-on-surface-variant mt-1 leading-relaxed">{concept.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "definitions" && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Definitions</h3>
                  <div className="divide-y divide-outline-variant/10">
                    {activeGuide.definitions.map((def, dIdx) => (
                      <div key={dIdx} className="py-3 first:pt-0">
                        <strong className="text-xs text-on-surface">{def.term}</strong>
                        <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">{def.def}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-20">
              <span className="material-symbols-outlined text-[48px] text-outline">description</span>
              <p className="text-xs font-bold text-on-surface-variant mt-2">No summary exists for this document yet.</p>
              {activeDoc && (
                <button
                  onClick={handleRegenerate}
                  className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold cursor-pointer"
                >
                  Generate Study Guide
                </button>
              )}
            </div>
          )}

          {/* AI Chat Logs */}
          <div className="space-y-4 pt-6 border-t border-outline-variant/15">
            <h4 className="text-[10px] text-outline font-bold uppercase tracking-wider">Workspace Chat Logs</h4>
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-3 max-w-[90%] ${msg.sender === "user" ? "ml-auto flex-row-reverse" : ""}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  msg.sender === "bot" ? "bg-primary text-on-primary" : "bg-secondary text-on-secondary"
                }`}>
                  {msg.sender === "bot" ? "AI" : "Me"}
                </div>
                <div className={`p-3 rounded-xl text-xs leading-relaxed ${
                  msg.sender === "bot" ? "bg-surface-container-low border border-outline-variant/20" : "bg-primary text-on-primary"
                }`}>
                  {parseBold(msg.text)}
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex gap-3 max-w-[90%]">
                <div className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center text-[10px] font-bold">AI</div>
                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/20 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:0ms]"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:150ms]"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:300ms]"></span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom AI Chat Input */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-surface-container-lowest border-t border-outline-variant/20">
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex gap-3 items-center">
            <button
              type="button"
              onClick={() => {
                setMessages([messages[0]]);
                toast.success("Workspace conversation history reset!");
              }}
              className="w-11 h-11 flex items-center justify-center bg-surface-container-high hover:bg-primary hover:text-on-primary text-primary rounded-xl transition-all shrink-0 cursor-pointer shadow-sm"
              title="Clear Workspace History"
            >
              <span className="material-symbols-outlined text-[20px]">refresh</span>
            </button>
            <div className="flex-grow relative">
            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isChatLoading}
                className="w-full bg-surface border border-outline-variant/50 rounded-xl py-3 pl-4 pr-12 text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all shadow-sm disabled:opacity-60"
                placeholder={isChatLoading ? "AI is thinking..." : "Ask AI anything about this chapter..."}
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-primary text-on-primary rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
