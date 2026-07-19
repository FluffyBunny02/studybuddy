import { db } from '@/lib/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';

const COLLECTIONS = ['documents', 'study_guides', 'flashcards', 'quiz_attempts', 'planner_events'] as const;

export async function initializeFirestoreCollections(userId?: string) {
  const results: string[] = [];

  for (const name of COLLECTIONS) {
    const ref = doc(collection(db, name), '__schema__');
    await setDoc(ref, {
      initializedAt: serverTimestamp(),
      name,
      schemaVersion: 1,
      ...(userId ? { userId } : {})
    });
    results.push(name);
  }

  return results;
}
