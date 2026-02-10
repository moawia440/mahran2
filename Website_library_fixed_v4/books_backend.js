// books_backend.js
import { db } from "./firebase.js";
import { logActivity } from "./backend.js";

import {
  doc,
  getDoc,
  updateDoc,
  increment,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

export async function trackView(bookId) {
  await updateDoc(doc(db, "books", bookId), { views: increment(1) });
  await logActivity("view_book", bookId);
}

export async function trackDownload(bookId) {
  await updateDoc(doc(db, "books", bookId), { downloads: increment(1) });
  await logActivity("download_book", bookId);
}

export async function getTopBooks(by = "downloads", topN = 10) {
  const q = query(collection(db, "books"), orderBy(by, "desc"), limit(topN));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
