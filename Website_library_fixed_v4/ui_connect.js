import { auth } from "./firebase.js";
import { getTopBooks, trackDownload } from "./books_backend.js";
import { getLatestNotifications } from "./notifications_backend.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const $ = (s) => document.querySelector(s);

async function renderTopBooks() {
  const box = $("#topBooksList");
  if (!box) return;

  const books = await getTopBooks("downloads", 6);
  box.innerHTML = books
    .map(
      (b) => `
    <div style="padding:10px;border:1px solid #223;margin:8px;border-radius:10px">
      <div style="font-weight:700">${b.title || "بدون عنوان"}</div>
      <div style="opacity:.8;font-size:13px">${b.desc || ""}</div>
      <div style="margin-top:6px;font-size:12px;opacity:.8">
        ⬇️ ${b.downloads || 0} | ⭐ ${b.ratingAvg || 0} (${b.ratingCount || 0})
      </div>
      <button data-dl="${b.id}" style="margin-top:8px">تحميل</button>
    </div>
  `,
    )
    .join("");

  box.querySelectorAll("[data-dl]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-dl");
      const book = books.find((x) => x.id === id);
      if (!book) return;

      await trackDownload(id);
      if (book.pdfUrl) window.open(book.pdfUrl, "_blank");
      else alert("لا يوجد رابط PDF لهذا الكتاب");
    });
  });
}

async function renderNotifications() {
  const box = $("#notiList");
  if (!box) return;

  const items = await getLatestNotifications(10);
  box.innerHTML = items.length
    ? items
        .map(
          (n) => `
      <div style="padding:10px;border:1px solid #223;margin:8px;border-radius:10px">
        <div style="font-weight:700">${n.title || ""}</div>
        <div style="opacity:.85">${n.body || ""}</div>
      </div>
    `,
        )
        .join("")
    : "<div style='opacity:.7'>لا يوجد إشعارات.</div>";
}

onAuthStateChanged(auth, async () => {
  //   await renderNotifications();
});

(async function boot() {
  await renderTopBooks();
  //   await renderNotifications();
})();
