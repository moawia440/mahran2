// notifications_ui.js
import { listenMyNotifications } from "./notifications_backend.js";

console.log("notifications_ui loaded ✅");

/** DOM (index.html فقط) */
const wrap =
  document.getElementById("notiWrap") ||
  document.querySelector(".noti") ||
  document.body;

const btn = document.getElementById("notiBtn");
const panel = document.getElementById("notiPanel");
const closeBtn = document.getElementById("notiClose");
const list = document.getElementById("notiList");
const badge = document.getElementById("notiBadge"); // badge رقم
const dot = document.getElementById("notiDot"); // لو عندك نقطة حمراء قديمة
const allBtn = document.getElementById("notiAllBtn"); // زر عرض الكل

console.log(
  "btn?",
  !!btn,
  "panel?",
  !!panel,
  "close?",
  !!closeBtn,
  "list?",
  !!list,
);

/** Helpers */
function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, (m) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[m];
  });
}

function timeText(createdAtText) {
  return createdAtText || "";
}

function isOpen() {
  if (!panel) return false;
  // لو hidden موجود
  if ("hidden" in panel) return panel.hidden === false;
  // fallback
  return panel.style.display === "block";
}

/** Open/Close (مضمون) */
function openPanel(e) {
  e?.preventDefault?.();
  e?.stopPropagation?.();
  if (!panel) return;

  // افتح بالاتنين لتفادي أي تعارض
  panel.hidden = false;
  panel.style.display = "block";
  panel.setAttribute("aria-hidden", "false");
}

function closePanel(e) {
  e?.preventDefault?.();
  e?.stopPropagation?.();
  if (!panel) return;

  panel.hidden = true;
  panel.style.display = "none";
  panel.setAttribute("aria-hidden", "true");
}

/** Events */
btn?.addEventListener("click", (e) => {
  console.log("🔔 click");
  if (!panel) return;

  if (isOpen()) closePanel(e);
  else openPanel(e);
});

closeBtn?.addEventListener("click", (e) => closePanel(e));

// امنع أي ضغط جوه البانيل يقفلها
panel?.addEventListener("click", (e) => e.stopPropagation());

// اقفل لما تدوس برا (بس مايقفلش لما تدوس على الجرس أو جوه البانيل)
document.addEventListener("click", (e) => {
  if (!panel || !isOpen()) return;

  // لو الضغط على الزر نفسه
  if (btn && btn.contains(e.target)) return;

  // لو الضغط داخل البانيل
  if (panel.contains(e.target)) return;

  // لو عندك wrap فعلي (notiWrap أو .noti) والضغط داخله
  if (wrap && wrap !== document.body && wrap.contains(e.target)) return;

  closePanel();
});

/** Render */
function renderNotis(rows) {
  if (!list) return;

  if (!rows || rows.length === 0) {
    if (dot) dot.style.display = "none";
    if (badge) badge.hidden = true;

    list.innerHTML = `<div class="noti__empty">مفيش إشعارات دلوقتي</div>`;
    return;
  }

  const unread = rows.filter((n) => n.read !== true).length;

  if (badge) {
    badge.textContent = String(unread);
    badge.hidden = unread === 0;
  }

  if (dot) dot.style.display = unread > 0 ? "inline-block" : "none";

  list.innerHTML = rows
    .map((n) => {
      const title = escapeHtml(n.title || "إشعار");
      const body = escapeHtml(n.body || "");
      const t = escapeHtml(timeText(n.createdAtText || ""));
      const link = n.link ? String(n.link) : "";

      return `
        <div class="noti__item" ${link ? `data-link="${escapeHtml(link)}"` : ""} style="cursor:${link ? "pointer" : "default"}">
          <div class="noti__title">${title}</div>
          ${body ? `<div>${body}</div>` : ""}
          ${t ? `<div class="noti__meta">${t}</div>` : ""}
        </div>
      `;
    })
    .join("");

  // لو فيه links للضغط
  list.querySelectorAll(".noti__item[data-link]").forEach((el) => {
    el.addEventListener("click", () => {
      const link = el.getAttribute("data-link");
      if (link) window.location.href = link;
    });
  });
}

/** زر عرض الكل (اختياري) */
allBtn?.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopPropagation();
  alert("هنعمل صفحة عرض الكل بعدين");
});

/** Start listening */
if (typeof listenMyNotifications === "function") {
  listenMyNotifications(renderNotis);
} else {
  console.error(
    "listenMyNotifications is not a function. راجع notifications_backend.js",
  );
}
