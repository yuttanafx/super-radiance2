import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Entry } from "@/lib/categories";

const COLLECTION = "fess07_entries";

export function subscribeToEntries(onData: (entries: Entry[]) => void, onError?: (err: unknown) => void) {
  const q = query(collection(db, COLLECTION), orderBy("time", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      const entries: Entry[] = snap.docs.map((d) => {
        const data = d.data() as any;
        const time: string =
          data.time instanceof Timestamp ? data.time.toDate().toISOString() : data.time;
        return {
          id: d.id,
          categoryId: data.categoryId,
          value: data.value,
          observer: data.observer || "",
          note: data.note || "",
          time,
        };
      });
      onData(entries);
    },
    (err) => onError?.(err)
  );
}

export async function addEntry(entry: Omit<Entry, "id">) {
  await addDoc(collection(db, COLLECTION), {
    ...entry,
    time: Timestamp.fromDate(new Date(entry.time)),
  });
}

export async function deleteEntry(id: string) {
  await deleteDoc(doc(db, COLLECTION, id));
}
