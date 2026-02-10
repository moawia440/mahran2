import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection,
  query,
  orderBy,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const rowsEl = document.getElementById("rows");
const metaEl = document.getElementById("meta");
const qEl = document.getElementById("q");

let all = [];

function esc(s = "") {
  return String(s).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
}

function dateText(ts) {
  const d = ts?.toDate?.();
  return d ? d.toLocaleString("ar-EG") : "—";
}

function render(list) {
  rowsEl.innerHTML = list
    .map((o) => {
      const serial = o.serial || o.id; // لو مفيش serial استخدم doc id
      const orderText =
        o.orderText ||
        (Array.isArray(o.items)
          ? o.items.map((x) => x?.name || x).join(" ، ")
          : o.items || "");
      return `
      <tr>
        <td><span class="pill">${esc(serial)}</span></td>
        <td>${esc(o.customerName || o.name || "")}</td>
        <td>${esc(o.phone || "")}</td>
        <td>${esc(o.address || "")}</td>
        <td>${esc(orderText || "")}</td>
        <td class="muted">${esc(dateText(o.createdAt))}</td>
        <td>${esc(o.status || "pending")}</td>
      </tr>
    `;
    })
    .join("");

  metaEl.textContent = `عدد الطلبات: ${list.length}`;
}

function applySearch() {
  const s = (qEl.value || "").trim().toLowerCase();
  if (!s) return render(all);
  const filtered = all.filter((o) => {
    const serial = (o.serial || o.id || "").toLowerCase();
    const name = (o.customerName || o.name || "").toLowerCase();
    const phone = (o.phone || "").toLowerCase();
    const address = (o.address || "").toLowerCase();
    const text = (o.orderText || "").toLowerCase();
    return [serial, name, phone, address, text].some((x) => x.includes(s));
  });
  render(filtered);
}

qEl?.addEventListener("input", applySearch);

onAuthStateChanged(auth, async (u) => {
  if (!u) {
    // لازم يكون مسجل دخول
    location.href = "index.html";
    return;
  }

  // قراءة orders هتنجح بس لو الأدمن (بسبب الـ Rules)
  try {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    render(all);
  } catch (e) {
    console.error(e);
    metaEl.textContent =
      "❌ ممنوع الدخول هنا (أنت مش أدمن) أو في مشكلة صلاحيات.";
    rowsEl.innerHTML = "";
  }
});
