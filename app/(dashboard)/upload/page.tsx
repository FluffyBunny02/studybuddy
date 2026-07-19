"use client";

import React, { useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useDocumentsStore, UploadTask } from "@/hooks/use-documents";
import { toast } from "@/hooks/use-toast";

export default function UploadPage() {
  const { user } = useAuth();
  const { uploads, uploadFile, cancelUpload, retryUpload } = useDocumentsStore();

  const [dragActive, setDragActive] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("Biology");
  const [previewTask, setPreviewTask] = useState<UploadTask | null>(null);
  const [localFilePreview, setLocalFilePreview] = useState<{ name: string; size: string; type: string } | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      triggerUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      triggerUpload(e.target.files[0]);
    }
  };

  const triggerUpload = (file: File) => {
    if (!user) {
      toast.error("Please log in to upload files.");
      return;
    }
    
    // Preview setup
    setLocalFilePreview({
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(1) + " MB",
      type: file.name.split(".").pop()?.toUpperCase() || "PDF"
    });

    uploadFile(file, selectedSubject, user.uid);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full pb-12 text-on-surface">
      {/* Page Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-on-surface">Upload Material</h2>
        <p className="text-xs text-on-surface-variant mt-1">
          Turn your study documents into interactive AI flashcards and quizzes instantly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Side: Upload controls */}
        <div className="md:col-span-8 space-y-6">
          
          {/* Subject Selector */}
          <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/25 space-y-2">
            <label className="text-xs font-bold text-on-surface-variant block uppercase tracking-wider">Select Subject Tag</label>
            <div className="flex gap-2 flex-wrap">
              {["Biology", "Economics", "History", "Mathematics", "Chemistry"].map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSelectedSubject(sub)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedSubject === sub
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`relative group bg-surface-container-lowest border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all duration-300 hover:border-primary cursor-pointer h-72 overflow-hidden shadow-sm ${
              dragActive ? "border-primary bg-primary/5 scale-[1.01]" : "border-outline-variant"
            }`}
          >
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-14 h-14 bg-primary-container/10 text-primary rounded-full flex items-center justify-center mb-4 shadow-sm group-hover:scale-105 transition-transform duration-300 border border-primary/20">
                <span className="material-symbols-outlined !text-3xl">cloud_upload</span>
              </div>
              <h3 className="text-sm font-bold text-on-surface mb-1">Drag &amp; drop your files here</h3>
              <p className="text-[10px] text-on-surface-variant mb-6 max-w-sm">
                PDF, PowerPoint (PPTX), and Word (DOCX) files supported up to 50MB.
              </p>
              
              <input
                accept=".pdf,.docx,.pptx"
                className="hidden"
                id="file-input"
                type="file"
                onChange={handleFileSelect}
              />
              
              <button
                type="button"
                onClick={() => document.getElementById("file-input")?.click()}
                className="bg-primary text-on-primary px-5 py-2 rounded-full font-bold shadow-md hover:shadow-lg hover:bg-primary/95 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer text-xs"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Select Files</span>
              </button>
            </div>
          </div>

          {/* Supported Formats Bar */}
          <div className="flex flex-wrap items-center justify-center gap-4 py-2.5 bg-surface-container-low rounded-xl px-4">
            <span className="text-[9px] text-outline font-semibold uppercase tracking-widest mr-1">Formats:</span>
            <div className="flex items-center gap-1 px-3 py-1 bg-surface-container-highest rounded-full text-on-surface-variant text-[10px] font-bold">
              <span className="material-symbols-outlined text-red-600 text-[16px]">picture_as_pdf</span>
              <span>PDF</span>
            </div>
            <div className="flex items-center gap-1 px-3 py-1 bg-surface-container-highest rounded-full text-on-surface-variant text-[10px] font-bold">
              <span className="material-symbols-outlined text-orange-500 text-[16px]">slideshow</span>
              <span>PPTX</span>
            </div>
            <div className="flex items-center gap-1 px-3 py-1 bg-surface-container-highest rounded-full text-on-surface-variant text-[10px] font-bold">
              <span className="material-symbols-outlined text-blue-600 text-[16px]">description</span>
              <span>DOCX</span>
            </div>
          </div>

          {/* In Progress Section */}
          {uploads.length > 0 && (
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold flex items-center gap-2 uppercase tracking-wide">
                  <span className="material-symbols-outlined text-primary text-[18px] animate-spin">sync</span>
                  <span>Uploading Queue</span>
                </h4>
                <span className="text-[9px] bg-primary/10 text-primary px-3 py-1 rounded-full font-bold">
                  {uploads.length} File{uploads.length > 1 ? "s" : ""}
                </span>
              </div>

              <div className="space-y-3">
                {uploads.map((task) => (
                  <div key={task.id} className="bg-surface-container-low rounded-xl p-4 space-y-2 border border-outline-variant/10">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-surface-container-highest rounded-lg flex items-center justify-center text-primary">
                        <span className={`material-symbols-outlined ${
                          task.type === "pdf" ? "text-red-600" : task.type === "pptx" ? "text-orange-500" : "text-blue-600"
                        }`}>
                          {task.type === "pdf" ? "picture_as_pdf" : task.type === "pptx" ? "slideshow" : "description"}
                        </span>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs truncate text-on-surface">{task.name}</span>
                          <span className="text-[10px] font-bold text-primary">{task.progress}%</span>
                        </div>
                        <span className="text-[9px] text-on-surface-variant block mt-0.5">
                          {task.size} • {task.status} • Tag: {task.subject}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setPreviewTask(task)}
                          className="p-1 hover:bg-surface-container rounded-lg text-primary"
                          title="Preview draft"
                        >
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                        </button>
                        {task.status === "Failed" && (
                          <button
                            onClick={() => user && retryUpload(task.id, user.uid)}
                            className="p-1 hover:bg-surface-container rounded-lg text-secondary"
                            title="Retry upload"
                          >
                            <span className="material-symbols-outlined text-[18px]">replay</span>
                          </button>
                        )}
                        <button
                          onClick={() => cancelUpload(task.id)}
                          className="p-1 hover:bg-error-container hover:text-on-error-container rounded-lg text-on-surface-variant"
                          title="Cancel"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </div>
                    </div>

                    <div className="w-full h-1.5 bg-surface-variant rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300 ease-out"
                        style={{ width: `${task.progress}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Side: Storage info & Preview file */}
        <div className="md:col-span-4 space-y-6">
          
          {/* Storage widget */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/25 relative overflow-hidden flex flex-col justify-between h-44 shadow-sm">
            <div className="flex items-center justify-between z-10">
              <h5 className="font-bold text-xs uppercase tracking-wider text-on-surface-variant">Storage Status</h5>
              <span className="text-[10px] font-bold">1.2 GB / 5 GB</span>
            </div>
            <div className="w-full h-1.5 bg-surface-variant rounded-full overflow-hidden z-10">
              <div className="h-full bg-primary" style={{ width: "24%" }}></div>
            </div>
            <p className="text-[9px] text-on-surface-variant z-10">You have 3.8 GB of workspace study space remaining.</p>
            <div className="absolute -right-4 -bottom-4 opacity-5 z-0 pointer-events-none">
              <span className="material-symbols-outlined !text-6xl">storage</span>
            </div>
          </div>

          {/* Quick instructions */}
          <div className="bg-surface-container-high/40 p-5 rounded-2xl border border-outline-variant/20 space-y-2">
            <div className="flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined text-[18px]">info</span>
              <span className="text-xs font-bold uppercase tracking-wider">How to Upload</span>
            </div>
            <ul className="text-[11px] text-on-surface-variant space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>Choose a subject tag first so files are organized.</li>
              <li>Drop documents directly to start automated processing.</li>
              <li>Once loaded, go to Library to build flashcards.</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Preview Modal Dialog */}
      {previewTask && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden flex flex-col border border-outline-variant/30 max-h-[85vh]">
            <div className="p-4 border-b border-outline-variant/20 flex justify-between items-center bg-surface-container-low">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">visibility</span>
                <span>Document Preview</span>
              </h3>
              <button onClick={() => setPreviewTask(null)} className="p-1 hover:bg-surface-container rounded-full text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed custom-scrollbar">
              <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/25">
                <p className="font-bold text-on-surface text-xs">{previewTask.name}</p>
                <p className="text-[10px] text-on-surface-variant mt-0.5">{previewTask.size} • Tag: {previewTask.subject}</p>
              </div>
              <div className="space-y-3 font-medium text-on-surface-variant">
                <p className="font-bold text-on-surface">Simulated Document Analysis Content:</p>
                <p>
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aliquam ac tincidunt sapien. Curabitur vitae purus quis lectus varius tristique eget ac urna.
                </p>
                <p>
                  Vestibulum at imperdiet diam. In scelerisque hendrerit ipsum, sed bibendum tellus congue in. Class aptent taciti sociosqu ad litora torquent per conubia nostra.
                </p>
              </div>
            </div>
            <div className="p-4 border-t border-outline-variant/20 bg-surface-container-low flex justify-end gap-2">
              <button
                onClick={() => setPreviewTask(null)}
                className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
