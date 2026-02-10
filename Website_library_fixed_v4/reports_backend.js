// reports_backend.js
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// YYYY-MM
function monthKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

// للأدمن: يبني تقرير الشهر من activity_logs
export async function buildMonthlyReport(key = monthKey()) {
  // فلترة بالتاريخ: حل سريع (مش مثالي بدون index/time range)
  const snap = await getDocs(collection(db, "activity_logs"));

  let views = 0,
    downloads = 0,
    ratingsCount = 0,
    newComments = 0,
    approvedComments = 0;
  const topCounter = {}; // bookId => downloads

  snap.forEach((d) => {
    const a = d.data();
    const createdAt = a.createdAt?.toDate ? a.createdAt.toDate() : null;
    if (!createdAt) return;

    const k = monthKey(createdAt);
    if (k !== key) return;

    if (a.action === "view_book") views++;
    if (a.action === "download_book") {
      downloads++;
      if (a.bookId) topCounter[a.bookId] = (topCounter[a.bookId] || 0) + 1;
    }
    if (a.action === "rate_book") ratingsCount++;
    if (a.action === "comment_book") newComments++;
    if (a.action === "approve_comment") approvedComments++;
  });

  let topBookId = "";
  let best = -1;
  Object.entries(topCounter).forEach(([bid, c]) => {
    if (c > best) {
      best = c;
      topBookId = bid;
    }
  });

  await setDoc(
    doc(db, "reports_monthly", key),
    {
      views,
      downloads,
      ratingsCount,
      newComments,
      approvedComments,
      topBookId,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  return {
    key,
    views,
    downloads,
    ratingsCount,
    newComments,
    approvedComments,
    topBookId,
  };
}
