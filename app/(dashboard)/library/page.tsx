"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { useDocumentsStore, DocumentMetadata } from "@/hooks/use-documents";
import { toast } from "@/hooks/use-toast";

type SortOption = "name" | "size" | "date";

export default function LibraryPage() {
  const { user } = useAuth();
  const { documents, loading, fetchDocuments, deleteDocument } = useDocumentsStore();

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [isGridView, setIsGridView] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<DocumentMetadata | null>(null);

  // Fetch items on mount
  useEffect(() => {
    if (user) {
      fetchDocuments(user.uid);
    }
  }, [user, fetchDocuments]);

  // Apply filters & sorting
  const filteredFiles = documents
    .filter((file) => {
      const matchesSearch = file.name.toLowerCase().includes(search.toLowerCase());
      const matchesSubject = subjectFilter === "All" || file.subject === subjectFilter;
      const matchesType =
        typeFilter === "All" ||
        (typeFilter === "PDF" && file.type.toUpperCase() === "PDF") ||
        (typeFilter === "Notes" && (file.type.toUpperCase() === "DOCX" || file.type.toUpperCase() === "WORD"));
      return matchesSearch && matchesSubject && matchesType;
    })
    .sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      } else if (sortBy === "size") {
        const sizeA = parseFloat(a.size) || 0;
        const sizeB = parseFloat(b.size) || 0;
        return sizeB - sizeA;
      } else {
        // dynamic date fallback comparison based on id
        return b.id.localeCompare(a.id);
      }
    });

  const handleDelete = async (docId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this document?")) {
      await deleteDocument(docId);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full pb-12 text-on-surface">
      {/* Page Header & View Selection */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Library</h1>
            <p className="text-xs text-on-surface-variant mt-1">Manage and organize your study materials</p>
          </div>
          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl border border-outline-variant/15">
            <button
              onClick={() => setIsGridView(true)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isGridView ? "bg-surface-container-lowest shadow-sm text-primary" : "text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">grid_view</span>
            </button>
            <button
              onClick={() => setIsGridView(false)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                !isGridView ? "bg-surface-container-lowest shadow-sm text-primary" : "text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">format_list_bulleted</span>
            </button>
          </div>
        </div>

        {/* Filters and Sorting Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[140px] flex-grow sm:flex-grow-0">
            <input
              type="text"
              placeholder="Search library..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface border border-outline-variant px-4 py-2 rounded-xl text-xs hover:border-primary transition-colors outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="relative min-w-[120px]">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="appearance-none w-full bg-surface border border-outline-variant pl-4 pr-10 py-2 rounded-xl text-xs text-on-surface cursor-pointer hover:border-primary transition-colors outline-none focus:ring-2 focus:ring-primary/20 font-bold"
            >
              <option value="All">Subject: All</option>
              <option value="Biology">Biology</option>
              <option value="Economics">Economics</option>
              <option value="History">History</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Chemistry">Chemistry</option>
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-[18px]">
              expand_more
            </span>
          </div>

          <div className="relative min-w-[120px]">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="appearance-none w-full bg-surface border border-outline-variant pl-4 pr-10 py-2 rounded-xl text-xs text-on-surface cursor-pointer hover:border-primary transition-colors outline-none focus:ring-2 focus:ring-primary/20 font-bold"
            >
              <option value="All">Type: All</option>
              <option value="PDF">PDFs</option>
              <option value="Notes">Notes (DOCX)</option>
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-[18px]">
              expand_more
            </span>
          </div>

          <div className="relative min-w-[120px]">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="appearance-none w-full bg-surface border border-outline-variant pl-4 pr-10 py-2 rounded-xl text-xs text-on-surface cursor-pointer hover:border-primary transition-colors outline-none focus:ring-2 focus:ring-primary/20 font-bold"
            >
              <option value="name">Sort: Name</option>
              <option value="size">Sort: Size</option>
              <option value="date">Sort: Date</option>
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-[18px]">
              expand_more
            </span>
          </div>

          <Link
            href="/upload"
            className="ml-auto bg-primary text-on-primary px-5 py-2.5 rounded-full font-bold shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer text-xs"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Upload File</span>
          </Link>
        </div>
      </section>

      {/* Folders Section */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold text-on-surface uppercase tracking-wider">Subject Folders</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { tag: "Biology", color: "bg-primary/10 text-primary" },
            { tag: "Economics", color: "bg-secondary/10 text-secondary" },
            { tag: "History", color: "bg-tertiary/10 text-tertiary" },
            { tag: "Chemistry", color: "bg-error/10 text-error" },
            { tag: "All", color: "bg-surface-container-high text-on-surface-variant" }
          ].map((fold) => (
            <button
              key={fold.tag}
              onClick={() => setSubjectFilter(fold.tag)}
              className="group text-left bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 hover:border-primary/30 transition-all flex items-center gap-3 cursor-pointer"
            >
              <div className={`w-10 h-10 ${fold.color} rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform`}>
                <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  folder
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-bold text-xs truncate">{fold.tag === "All" ? "All Subjects" : fold.tag}</p>
                <p className="text-[9px] text-on-surface-variant">View Folder</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Loading state / Files list */}
      <section className="space-y-3 pb-8">
        <h2 className="text-xs font-bold text-on-surface uppercase tracking-wider">Document List</h2>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-8 h-8 rounded-full border-4 border-primary/20 border-t-primary animate-spin"></div>
            <p className="text-xs font-bold text-on-surface-variant">Fetching library materials...</p>
          </div>
        ) : filteredFiles.length > 0 ? (
          isGridView ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredFiles.map((file) => (
                <div
                  key={file.id}
                  onClick={() => setPreviewDoc(file)}
                  className="group bg-surface-container-lowest rounded-2xl overflow-hidden border border-outline-variant/25 hover:border-primary transition-all flex flex-col h-full cursor-pointer relative"
                >
                  <button
                    onClick={(e) => handleDelete(file.id, e)}
                    className="absolute top-2 right-2 z-10 w-7 h-7 bg-black/60 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
                    title="Delete document"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>

                  <div className="relative aspect-[4/3] bg-surface-container-low overflow-hidden flex items-center justify-center">
                    <div className="w-full h-full bg-cover bg-center bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-4xl">picture_as_pdf</span>
                    </div>
                    <div className="absolute top-2 left-2 bg-surface-container-lowest/90 backdrop-blur-sm px-2.5 py-0.5 rounded-lg flex items-center gap-1 shadow-sm border border-outline-variant/15">
                      <span className="material-symbols-outlined text-[12px] text-secondary">check_circle</span>
                      <span className="text-[9px] font-bold text-on-surface">{file.status}</span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-xs truncate text-on-surface mb-1" title={file.name}>
                        {file.name}
                      </h3>
                      <div className="flex gap-2 flex-wrap mb-2">
                        <span className="px-2 py-0.5 bg-primary/10 text-primary text-[8px] font-bold rounded-full uppercase tracking-wide">
                          {file.subject}
                        </span>
                        <span className="px-2 py-0.5 bg-surface-container-high text-on-surface-variant text-[8px] font-bold rounded-full uppercase tracking-wide">
                          {file.type}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-2 pt-2 border-t border-outline-variant/30 justify-between text-[9px] font-bold">
                      <Link href="/ai-workspace" onClick={(e) => e.stopPropagation()} className="text-primary hover:underline">
                        AI Workspace
                      </Link>
                      <Link href="/flashcards" onClick={(e) => e.stopPropagation()} className="text-secondary hover:underline">
                        Cards ({file.cardsCount})
                      </Link>
                      <Link href="/quiz" onClick={(e) => e.stopPropagation()} className="text-tertiary hover:underline">
                        Quiz ({file.quizzesCount})
                      </Link>
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-outline-variant/20 text-[9px] text-on-surface-variant">
                      <span>{file.time}</span>
                      <span>{file.size}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 overflow-hidden shadow-sm">
              <div className="divide-y divide-outline-variant/20">
                {filteredFiles.map((file) => (
                  <div
                    key={file.id}
                    onClick={() => setPreviewDoc(file)}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-surface-container-low transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-[22px]">
                        {file.type.toUpperCase() === "PDF" ? "picture_as_pdf" : "description"}
                      </span>
                      <div>
                        <h4 className="text-xs font-bold text-on-surface">{file.name}</h4>
                        <div className="flex gap-2 text-[9px] text-on-surface-variant mt-0.5">
                          <span>{file.size}</span>
                          <span>&bull;</span>
                          <span>{file.time}</span>
                          <span>&bull;</span>
                          <span className="text-primary font-bold">{file.subject}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex gap-2">
                        <Link href="/ai-workspace" onClick={(e) => e.stopPropagation()} className="text-[10px] font-bold text-primary border border-primary/20 px-2.5 py-1 rounded-lg hover:bg-primary/5">
                          Workspace
                        </Link>
                        <Link href="/flashcards" onClick={(e) => e.stopPropagation()} className="text-[10px] font-bold text-secondary border border-secondary/20 px-2.5 py-1 rounded-lg hover:bg-secondary/5">
                          Cards ({file.cardsCount})
                        </Link>
                        <Link href="/quiz" onClick={(e) => e.stopPropagation()} className="text-[10px] font-bold text-tertiary border border-tertiary/20 px-2.5 py-1 rounded-lg hover:bg-tertiary/5">
                          Quiz ({file.quizzesCount})
                        </Link>
                      </div>
                      <button
                        onClick={(e) => handleDelete(file.id, e)}
                        className="p-1.5 hover:bg-error-container hover:text-on-error-container text-on-surface-variant hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                        title="Delete file"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : (
          <div className="text-center p-12 border border-outline-variant border-dashed rounded-2xl bg-surface-container-lowest">
            <span className="material-symbols-outlined text-outline text-[40px]">folder_open</span>
            <p className="mt-2 text-xs font-bold text-on-surface-variant">No study materials in library</p>
            <p className="text-[10px] text-outline mt-1">Select &quot;Upload File&quot; to begin processing documents.</p>
          </div>
        )}
      </section>

      {/* Preview Dialog */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden flex flex-col border border-outline-variant/30 max-h-[85vh]">
            <div className="p-4 border-b border-outline-variant/20 flex justify-between items-center bg-surface-container-low">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">description</span>
                <span>Study Set Metadata Overview</span>
              </h3>
              <button onClick={() => setPreviewDoc(null)} className="p-1 hover:bg-surface-container rounded-full text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed custom-scrollbar">
              <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/25">
                <p className="font-bold text-on-surface text-xs">{previewDoc.name}</p>
                <p className="text-[10px] text-on-surface-variant mt-0.5">{previewDoc.size} • {previewDoc.subject} • {previewDoc.type}</p>
              </div>
              <div className="space-y-3 font-medium text-on-surface-variant">
                <p className="font-bold text-on-surface">Integrated AI Resources:</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-surface-container rounded-xl text-center">
                    <p className="text-lg font-bold text-primary">{previewDoc.cardsCount}</p>
                    <p className="text-[9px] uppercase font-bold text-outline">Flashcards</p>
                  </div>
                  <div className="p-3 bg-surface-container rounded-xl text-center">
                    <p className="text-lg font-bold text-secondary">{previewDoc.quizzesCount}</p>
                    <p className="text-[9px] uppercase font-bold text-outline">Quizzes</p>
                  </div>
                </div>
                {previewDoc.url && (
                  <div className="pt-2">
                    <a
                      href={previewDoc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline font-bold"
                    >
                      <span className="material-symbols-outlined text-[16px]">download</span>
                      <span>Download Original Document</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 border-t border-outline-variant/20 bg-surface-container-low flex justify-end gap-2">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
