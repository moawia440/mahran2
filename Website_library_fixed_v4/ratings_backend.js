// ratings_backend.js
import { auth, db } from "./firebase.js";
import { logActivity } from "./backend.js";

import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

function ratingDocId(bookId, uid) {
  return `${bookId}_${uid}`;
}

export async function setRating(bookId, value) {
  const u = auth.currentUser;
  if (!u) throw new Error("LOGIN_REQUIRED");

  const id = ratingDocId(bookId, u.uid);

  await setDoc(
    doc(db, "ratings", id),
    {
      bookId,
      uid: u.uid,
      value: Number(value),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await recomputeBookRating(bookId);
  await logActivity("rate_book", bookId, { value: Number(value) });
}

// يحسب المتوسط من ratings للكتاب ويحدثه في books
export async function recomputeBookRating(bookId) {
  const q = query(collection(db, "ratings"), where("bookId", "==", bookId));
  const snap = await getDocs(q);

  let sum = 0;
  let cnt = 0;

  snap.forEach((d) => {
    sum += Number(d.data().value || 0);
    cnt += 1;
  });

  const avg = cnt ? +(sum / cnt).toFixed(2) : 0;

  await setDoc(
    doc(db, "books", bookId),
    {
      ratingAvg: avg,
      ratingCount: cnt,
    },
    { merge: true },
  );
}

export async function getMyRating(bookId) {
  const u = auth.currentUser;
  if (!u) return 0;
  const id = ratingDocId(bookId, u.uid);
  const snap = await getDoc(doc(db, "ratings", id));
  return snap.exists() ? Number(snap.data().value || 0) : 0;
}
