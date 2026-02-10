import { auth, db } from "./firebase.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const box = document.getElementById("orders");

onAuthStateChanged(auth, async (u) => {
  if (!u) {
    location = "index.html";
    return;
  }

  const q = query(
    collection(db, "orders"),
    where("uid", "==", u.uid),
    orderBy("createdAt", "desc"),
  );

  const snap = await getDocs(q);

  if (snap.empty) {
    box.innerHTML = "مفيش طلبات لسه";
    return;
  }
  function getStepIndex(status) {
    const map = {
      pending: 0,
      confirmed: 1,
      shipping: 2,
      delivered: 3,
    };
    return map[status] ?? 0;
  }

  function renderSteps(status) {
    const steps = [
      { key: "pending", label: "🟡 قيد المراجعة" },
      { key: "confirmed", label: "🔵 تم التأكيد" },
      { key: "shipping", label: "🟣 في الطريق" },
      { key: "delivered", label: "🟢 تم التسليم" },
    ];

    const idx = getStepIndex(status);

    return `
    <div class="order-status">
      <div class="steps">
        ${steps
          .map((s, i) => {
            let cls = "step";
            if (i < idx) cls += " done";
            if (i === idx) cls += " current";
            return `<div class="${cls}">${s.label}</div>`;
          })
          .join("")}
      </div>
    </div>
  `;
  }
  const dateText = o.createdAt?.toDate?.()
    ? o.createdAt.toDate().toLocaleDateString("ar-EG")
    : "—";

  box.innerHTML = "";

  snap.forEach((d) => {
    const o = d.data();

    box.innerHTML += `
  <div class="order">
    <div>📅 ${dateText}</div>

    <div>💰 ${o.total || 0} جنيه</div>

    ${renderSteps(o.status)}
  </div>
`;
  });
});
