import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const tabUsers = document.getElementById("tabUsers");
const tabOrders = document.getElementById("tabOrders");
const thead = document.getElementById("thead");
const tbody = document.getElementById("tbody");
const qEl = document.getElementById("q");
const statusEl = document.getElementById("status");

let mode = "users"; // users | orders
let allRows = [];

function esc(s = "") {
  return String(s).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
}
function dtText(ts) {
  const d = ts?.toDate?.();
  return d ? d.toLocaleString("ar-EG") : "—";
}

async function isAdmin(uid) {
  try {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() && snap.data()?.role === "admin";
  } catch (e) {
    return false;
  }
}

function setActiveTab() {
  tabUsers.classList.toggle("active", mode === "users");
  tabOrders.classList.toggle("active", mode === "orders");
  qEl.value = "";
}

function renderHeader() {
  if (mode === "users") {
    thead.innerHTML = `
      <tr>
        <th>UID</th>
        <th>الاسم</th>
        <th>الإيميل</th>
        <th>Role</th>
        <th>Active</th>
        <th>Created</th>
        <th>Last Login</th>
      </tr>
    `;
  } else {
    thead.innerHTML = `
      <tr>
        <th>التسلسلي</th>
        <th>الاسم</th>
        <th>الرقم</th>
        <th>العنوان</th>
        <th>الطلب</th>
        <th>التاريخ</th>
        <th>الحالة</th>
        <th>UID</th>
      </tr>
    `;
  }
}

function applySearch() {
  const s = (qEl.value || "").trim().toLowerCase();
  const list = !s
    ? allRows
    : allRows.filter((r) => {
        const blob = JSON.stringify(r).toLowerCase();
        return blob.includes(s);
      });
  renderBody(list);
  statusEl.textContent = `عرض: ${list.length} / ${allRows.length}`;
}

function renderBody(list) {
  tbody.innerHTML = list
    .map((r) => {
      if (mode === "users") {
        return `
        <tr>
          <td><span class="pill">${esc(r.uid || r.id)}</span></td>
          <td>${esc(r.name || "")}</td>
          <td>${esc(r.email || "")}</td>
          <td>${esc(r.role || "user")}</td>
          <td>${r.active === false ? `<span class="danger">false</span>` : `<span class="ok">true</span>`}</td>
          <td class="meta">${esc(dtText(r.createdAt))}</td>
          <td class="meta">${esc(dtText(r.lastLoginAt))}</td>
        </tr>
      `;
      } else {
        const serial = r.serial || r.id;
        const orderText =
          r.orderText ||
          (Array.isArray(r.items)
            ? r.items.map((x) => x?.name || x).join(" ، ")
            : r.items || "");
        return `
        <tr>
          <td><span class="pill">${esc(serial)}</span></td>
          <td>${esc(r.customerName || r.name || "")}</td>
          <td>${esc(r.phone || "")}</td>
          <td>${esc(r.address || "")}</td>
          <td>${esc(orderText || "")}</td>
          <td class="meta">${esc(dtText(r.createdAt))}</td>
          <td>${esc(r.status || "pending")}</td>
          <td class="meta">${esc(r.uid || "")}</td>
        </tr>
      `;
      }
    })
    .join("");
}

async function loadUsers() {
  renderHeader();
  statusEl.textContent = "تحميل المستخدمين...";
  const snap = await getDocs(collection(db, "users"));
  allRows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  applySearch();
}

async function loadOrders() {
  renderHeader();
  statusEl.textContent = "تحميل الطلبات...";
  const snap = await getDocs(collection(db, "orders"));
  allRows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  applySearch();
}

tabUsers?.addEventListener("click", async () => {
  mode = "users";
  setActiveTab();
  await loadUsers();
});
tabOrders?.addEventListener("click", async () => {
  mode = "orders";
  setActiveTab();
  await loadOrders();
});
qEl?.addEventListener("input", applySearch);

onAuthStateChanged(auth, async (u) => {
  if (!u) {
    location.href = "index.html";
    return;
  }

  const ok = await isAdmin(u.uid);
  if (!ok) {
    statusEl.textContent = "❌ ممنوع: الصفحة دي للأدمن فقط";
    tbody.innerHTML = "";
    thead.innerHTML = "";
    return;
  }

  // افتح افتراضيًا المستخدمين
  setActiveTab();
  await loadUsers();
});
