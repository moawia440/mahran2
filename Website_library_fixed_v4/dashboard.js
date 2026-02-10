// dashboard.js
import { auth } from "./firebase.js";
import { buildMonthlyReport } from "./reports_backend.js";
import { ADMIN_EMAIL } from "./backend.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const monthSelect = document.getElementById("monthSelect");
const btnBuild = document.getElementById("btnBuild");
const reportBox = document.getElementById("reportBox");
const msg = document.getElementById("msg");

function nowKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function lastMonths(n = 12) {
  const arr = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, "0");
    arr.push(`${y}-${m}`);
  }
  return arr;
}

function renderReport(r) {
  reportBox.innerHTML = `
    <h3>تقرير شهر: ${r.key}</h3>
    <div>👁️ Views: <b>${r.views}</b></div>
    <div>⬇️ Downloads: <b>${r.downloads}</b></div>
    <div>⭐ Ratings Count: <b>${r.ratingsCount}</b></div>
    <div>💬 New Comments: <b>${r.newComments}</b></div>
    <div>✅ Approved Comments: <b>${r.approvedComments}</b></div>
    <div>🏆 Top Book ID: <b>${r.topBookId || "-"}</b></div>
    <div style="opacity:.75;margin-top:8px">ملاحظة: ده تقرير مبني من activity_logs</div>
  `;
}

function fillMonths() {
  const list = lastMonths(12);
  monthSelect.innerHTML = list
    .map((k) => `<option value="${k}">${k}</option>`)
    .join("");
  monthSelect.value = nowKey();
}

fillMonths();

onAuthStateChanged(auth, (u) => {
  if (!u || u.email !== ADMIN_EMAIL) {
    document.body.innerHTML = "<h2>❌ Dashboard للأدمن فقط</h2>";
    return;
  }
});

btnBuild?.addEventListener("click", async () => {
  try {
    msg.textContent = "جاري بناء التقرير...";
    const key = monthSelect.value;
    const r = await buildMonthlyReport(key);
    renderReport(r);
    msg.textContent = "✅ تم تحديث التقرير";
  } catch (e) {
    console.error(e);
    msg.textContent = "❌ حصل خطأ";
  }
});
