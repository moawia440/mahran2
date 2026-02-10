// backend.js
// ملاحظة: أي تحقق "أدمن" من الـ Frontend لازم يكون معه Firestore Rules.
// هنا بنعمل Check للواجهة (UI) فقط + Logging.

import { auth, db } from "./firebase.js";

import {
  doc,
  getDoc,
  serverTimestamp,
  collection,
  addDoc,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

/**
 * Admin check (admins/{uid})
 * doc شكلُه المقترح:
 * admins/{uid} { active: true, role: "admin" }
 */
let _adminCache = { uid: null, ok: false };

export async function isAdminAsync(user = auth.currentUser) {
  if (!user) return false;
  if (_adminCache.uid === user.uid) return _adminCache.ok;

  const snap = await getDoc(doc(db, "admins", user.uid));
  const ok = snap.exists() && snap.data()?.active === true;
  _adminCache = { uid: user.uid, ok };
  return ok;
}

// Deprecated: كان بيعتمد على إيميل ثابت — سيبه للتوافق لو في ملفات قديمة
export const ADMIN_EMAIL = "haronmohamad2010@gmail.com";
export const isAdmin = (u) => !!u && u.email === ADMIN_EMAIL;

/** Activity log */
export async function logActivity(action, bookId = "", meta = {}) {
  const u = auth.currentUser;
  if (!u) return;

  await addDoc(collection(db, "activity_logs"), {
    uid: u.uid,
    userEmail: u.email || "",
    action,
    bookId,
    meta,
    createdAt: serverTimestamp(),
  });
}
