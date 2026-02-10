// comments_backend.js
import { auth, db } from "./firebase.js";
import { isAdmin, logActivity } from "./backend.js";

import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

export async function submitComment(bookId, text) {
  const u = auth.currentUser;
  if (!u) throw new Error("LOGIN_REQUIRED");

  await addDoc(collection(db, "comments"), {
    bookId,
    uid: u.uid,
    userName: u.displayName || "",
    userEmail: u.email || "",
    text,
    status: "pending",
    createdAt: serverTimestamp(),
  });

  await logActivity("comment_book", bookId);
}

// عرض كومنتات approved للكتاب
export async function getApprovedComments(bookId) {
  const q = query(
    collection(db, "comments"),
    where("bookId", "==", bookId),
    where("status", "==", "approved"),
    orderBy("createdAt", "desc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// للأدمن: عرض pending
export async function getPendingComments() {
  const q = query(
    collection(db, "comments"),
    where("status", "==", "pending"),
    orderBy("createdAt", "desc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// للأدمن: approve/reject
export async function setCommentStatus(commentId, status) {
  const u = auth.currentUser;
  if (!isAdmin(u)) throw new Error("ADMIN_ONLY");

  await updateDoc(doc(db, "comments", commentId), {
    status,
    approvedAt: serverTimestamp(),
  });

  await logActivity(
    status === "approved" ? "approve_comment" : "reject_comment",
    "",
    { commentId },
  );
}
