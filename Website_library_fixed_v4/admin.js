// admin.js
import { auth, db } from "./firebase.js";
import { isAdminAsync } from "./backend.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const statusBox = document.getElementById("status");
const reqList = document.getElementById("reqList");

function show(msg) {
  if (statusBox) statusBox.textContent = msg;
}

onAuthStateChanged(auth, async (u) => {
  const ok = await isAdminAsync(u);
  if (!u || !ok) {
    document.body.innerHTML = "<h2>❌ ممنوع الدخول</h2>";
    return;
  }

  show("✔️ تم التحقق... جاري تحميل الطلبات");

  loadRequests();
});

async function loadRequests() {
  reqList.innerHTML = "";

  const snap = await getDocs(collection(db, "requests"));

  if (snap.empty) {
    reqList.innerHTML = "<p>لا يوجد طلبات.</p>";
    return;
  }

  snap.forEach((d) => {
    const r = d.data();

    const box = document.createElement("div");
    box.className = "box";

    box.innerHTML = `
      <h4>${r.title || "بدون عنوان"}</h4>
      <p>${r.desc || ""}</p>

      <button class="ok">✔️ قبول</button>
      <button class="no">❌ رفض</button>
    `;

    // Approve
    box.querySelector(".ok").onclick = () => approve(d.id, r);

    // Reject
    box.querySelector(".no").onclick = () => reject(d.id);

    reqList.appendChild(box);
  });
}

/* =====================
   ACTIONS
===================== */

async function approve(id, r) {
  // Add to books
  await addDoc(collection(db, "books"), {
    title: r.title,
    desc: r.desc,
    pdfUrl: r.pdfUrl,
    coverUrl: r.coverUrl || "",
    downloads: 0,
    createdAt: serverTimestamp(),
  });

  // Remove request
  await deleteDoc(doc(db, "requests", id));

  alert("تم القبول ✅");

  loadRequests();
}

async function reject(id) {
  await deleteDoc(doc(db, "requests", id));

  alert("تم الرفض ❌");

  loadRequests();
}
