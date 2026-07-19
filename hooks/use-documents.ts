"use client";

import { create } from "zustand";
import { db, storage } from "@/lib/firebase";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { collection, addDoc, getDocs, query, where, doc, updateDoc, deleteDoc, setDoc } from "firebase/firestore";
import { toast } from "@/hooks/use-toast";

export interface DocumentMetadata {
  id: string;
  name: string;
  subject: string;
  type: "PDF" | "PPTX" | "DOCX" | "MP4" | "Word" | "AI GEN";
  size: string;
  time: string;
  status: "Processed" | "Analyzing" | "Failed";
  url?: string;
  cardsCount: number;
  quizzesCount: number;
  userId: string;
}

export interface UploadTask {
  id: string;
  name: string;
  size: string;
  progress: number;
  status: "Uploading..." | "Processing..." | "Success" | "Failed";
  error?: string;
  type: "pdf" | "pptx" | "docx";
  file: File;
  subject: string;
  retryCount: number;
}

interface DocumentsStore {
  documents: DocumentMetadata[];
  uploads: UploadTask[];
  loading: boolean;
  fetchDocuments: (userId: string) => Promise<void>;
  uploadFile: (file: File, subject: string, userId: string) => void;
  cancelUpload: (id: string) => void;
  retryUpload: (id: string, userId: string) => void;
  deleteDocument: (docId: string) => Promise<void>;
  reprocessDocument?: (docId: string, downloadUrl: string, subject: string, name: string, userId: string) => Promise<void>;
}

export const useDocumentsStore = create<DocumentsStore>((set, get) => ({
  documents: [],
  uploads: [],
  loading: false,

  fetchDocuments: async (userId: string) => {
    set({ loading: true });
    try {
      const q = query(collection(db, "documents"), where("userId", "==", userId));
      const querySnapshot = await getDocs(q);
      const docsList: DocumentMetadata[] = [];
      querySnapshot.forEach((docSnap) => {
        docsList.push({ id: docSnap.id, ...docSnap.data() } as DocumentMetadata);
      });
      set({ documents: docsList, loading: false });
    } catch (err: any) {
      console.warn("Firestore fetch failed; falling back to local storage only.", err);
      const localDocs = localStorage.getItem(`studybuddy_docs_${userId}`);
      if (localDocs) {
        set({ documents: JSON.parse(localDocs), loading: false });
      } else {
        set({ documents: [], loading: false });
      }
    }
  },

  uploadFile: (file: File, subject: string, userId: string) => {
    const fileExtension = file.name.split(".").pop()?.toLowerCase();
    let fileType: "pdf" | "pptx" | "docx" = "pdf";
    if (fileExtension === "docx") fileType = "docx";
    else if (fileExtension === "pptx") fileType = "pptx";

    const fileSizeStr = (file.size / (1024 * 1024)).toFixed(1) + " MB";
    const taskId = Date.now().toString();

    const newTask: UploadTask = {
      id: taskId,
      name: file.name,
      size: fileSizeStr,
      progress: 0,
      status: "Uploading...",
      type: fileType,
      file,
      subject,
      retryCount: 0
    };

    set((state) => ({ uploads: [newTask, ...state.uploads] }));
    toast.info(`Preparing upload for ${file.name}`);

    // Perform actual Firebase upload or simulated fallback
    performUploadProcess(newTask, userId, set, get);
  },

  cancelUpload: (id: string) => {
    set((state) => {
      const task = state.uploads.find((u) => u.id === id);
      if (task) {
        toast.info(`Cancelled upload of: ${task.name}`);
      }
      return { uploads: state.uploads.filter((u) => u.id !== id) };
    });
  },

  retryUpload: (id: string, userId: string) => {
    set((state) => {
      const updatedUploads = state.uploads.map((task) => {
        if (task.id === id) {
          toast.info(`Retrying upload for ${task.name}...`);
          return {
            ...task,
            progress: 0,
            status: "Uploading..." as const,
            retryCount: task.retryCount + 1
          };
        }
        return task;
      });
      return { uploads: updatedUploads };
    });

    const refreshedTask = get().uploads.find((u) => u.id === id);
    if (refreshedTask) {
      performUploadProcess(refreshedTask, userId, set, get);
    }
  },

  deleteDocument: async (docId: string) => {
    try {
      await deleteDoc(doc(db, "documents", docId));
      set((state) => ({
        documents: state.documents.filter((d) => d.id !== docId)
      }));
      toast.success("Document deleted from library.");
    } catch (err) {
      console.warn("Failed to delete document from firestore, removing locally.", err);
      set((state) => {
        const remaining = state.documents.filter((d) => d.id !== docId);
        const firstUser = state.documents[0]?.userId || "default";
        localStorage.setItem(`studybuddy_docs_${firstUser}`, JSON.stringify(remaining));
        return { documents: remaining };
      });
      toast.success("Document deleted locally.");
    }
  }
  ,
  // Reprocess an already-uploaded document by fetching its bytes and calling the AI pipeline
  reprocessDocument: async (docId: string, downloadUrl: string, subject: string, name: string, userId: string) => {
    try {
      const resp = await fetch(downloadUrl);
      if (!resp.ok) throw new Error(`Failed to download file: ${resp.status}`);
      const buf = await resp.arrayBuffer();
      const fileType = name.split('.').pop()?.toLowerCase() || 'pdf';
      const fileContent = arrayBufferToBase64(buf);

      const apiRes = await fetch('/api/process-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, subject, fileType, fileContent })
      });

      if (!apiRes.ok) throw new Error(`Processing failed: ${apiRes.status}`);
      const processedData = await apiRes.json();

      // Write guide under the document id so UI picks it up
      await setDoc(doc(db, 'study_guides', docId), {
        documentId: docId,
        summary: processedData.summary,
        concepts: processedData.concepts,
        definitions: processedData.definitions,
        notes: processedData.notes,
        userId
      });

      // Update local state if present
      set((state: any) => ({
        documents: state.documents.map((d: any) => (d.id === docId ? { ...d, status: 'Processed' } : d))
      }));

      toast.success(`Reprocessed document ${name}`);
    } catch (err: any) {
      console.error('Reprocess failed', err);
      toast.error(`Reprocess failed: ${err?.message || err}`);
    }
  }
}));

function arrayBufferToBase64(buffer: ArrayBuffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Background handler for Firebase or Simulated Upload logic
async function processUploadedDocument(file: File, subject: string, name: string) {
  const fileType = file.name.split(".").pop()?.toLowerCase() || "text";
  let textContent = "";
  
  if (!["pdf", "docx", "pptx"].includes(fileType)) {
    try {
      textContent = await file.text();
    } catch (err) {
      console.warn("Could not read uploaded file as text, using filename-based processing.", err);
    }
  }

  const fileContent = arrayBufferToBase64(await file.arrayBuffer());

  const response = await fetch("/api/process-document", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      subject,
      textContent: textContent || `${name} ${subject} study material`,
      fileType,
      fileContent
    })
  });

  if (!response.ok) {
    throw new Error(`Processing failed with status ${response.status}`);
  }

  return response.json();
}

function setUploadFailure(taskId: string, message: string, set: any) {
  set((state: any) => ({
    uploads: state.uploads.map((u: any) =>
      u.id === taskId ? { ...u, status: "Failed", error: message, progress: 0 } : u
    )
  }));
}

function buildStoragePath(userId: string, fileName: string) {
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `documents/${userId}/${Date.now()}_${sanitized}`;
}

function performUploadProcess(
  task: UploadTask,
  userId: string,
  set: any,
  get: any
) {
  if (!userId) {
    setUploadFailure(task.id, "You must be signed in to upload files.", set);
    toast.error("Please sign in before uploading a document.");
    return;
  }

  let storageRef;
  try {
    storageRef = ref(storage, buildStoragePath(userId, task.name));
    const uploadJob = uploadBytesResumable(storageRef, task.file);

    uploadJob.on(
      "state_changed",
      (snapshot) => {
        const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        set((state: any) => ({
          uploads: state.uploads.map((u: any) =>
            u.id === task.id ? { ...u, progress: Math.min(progress, 90), status: "Uploading..." } : u
          )
        }));
      },
      async (error) => {
        const message = error instanceof Error ? error.message : "Storage upload failed.";
        console.error("Storage upload failed.", error);
        setUploadFailure(task.id, message, set);
        toast.error(`Upload failed: ${message}`);
      },
      async () => {
        // Complete
        try {
          const downloadUrl = await getDownloadURL(uploadJob.snapshot.ref);
          set((state: any) => ({
            uploads: state.uploads.map((u: any) =>
              u.id === task.id ? { ...u, progress: 92, status: "Processing..." } : u
            )
          }));

          const processedData = await processUploadedDocument(task.file, task.subject, task.name);
          const guideData = {
            summary: processedData.summary,
            concepts: processedData.concepts,
            definitions: processedData.definitions,
            notes: processedData.notes
          };

          const metadata: Omit<DocumentMetadata, "id"> = {
            name: task.name,
            subject: task.subject,
            type: task.type.toUpperCase() as any,
            size: task.size,
            time: "Uploaded just now",
            status: "Processed",
            url: downloadUrl,
            cardsCount: Math.max(8, guideData.concepts.length * 3 + guideData.definitions.length),
            quizzesCount: Math.max(1, Math.ceil((guideData.concepts.length + guideData.definitions.length) / 4)),
            userId
          };

          const docRef = await addDoc(collection(db, "documents"), metadata);
          await setDoc(doc(db, "study_guides", docRef.id), {
            documentId: docRef.id,
            ...guideData,
            userId
          });

          set((state: any) => ({
            documents: [{ id: docRef.id, ...metadata } as DocumentMetadata, ...state.documents],
            uploads: state.uploads.filter((u: any) => u.id !== task.id)
          }));
          toast.success(`Successfully uploaded and analyzed ${task.name}!`);
        } catch (dbErr) {
          const message = dbErr instanceof Error ? dbErr.message : "Firestore write failed.";
          console.error("Firestore save failed.", dbErr);
          setUploadFailure(task.id, message, set);
          toast.error(`Could not save document to Firestore: ${message}`);
        }
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Firebase context not ready.";
    console.error("Firebase context not ready.", err);
    setUploadFailure(task.id, message, set);
    toast.error(`Upload failed: ${message}`);
  }
}
