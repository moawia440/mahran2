// order.js
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection,
  addDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const form = document.getElementById("orderForm");
const btnSend = document.getElementById("btnSend");
const msg = document.getElementById("msg");

let currentUser = null;

onAuthStateChanged(auth, (u) => {
  currentUser = u;
  if (!u) {
    msg.textContent = "⚠️ سجّل دخول بجوجل الأول من الصفحة الرئيسية.";
  } else {
    msg.textContent = "";
  }
});

form?.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!currentUser) {
    alert("لازم تسجل دخول بجوجل الأول");
    return;
  }

  const name = document.getElementById("name")?.value?.trim() || "";
  const phone = document.getElementById("phone")?.value?.trim() || "";
  const address = document.getElementById("address")?.value?.trim() || "";
  const orderText = document.getElementById("notes")?.value?.trim() || "—";

  if (!name || !phone || !address) {
    alert("من فضلك املأ الاسم ورقم الهاتف والعنوان");
    return;
  }

  try {
    btnSend.disabled = true;
    btnSend.textContent = "جاري الإرسال...";

    const ref = await addDoc(collection(db, "orders"), {
      uid: currentUser.uid,
      customerName: name,
      phone,
      address,
      orderText,
      status: "pending",
      createdAt: serverTimestamp(),
    });

    msg.innerHTML = `<span class="ok">✅ تم إرسال الطلب</span> (رقم: ${ref.id})`;
    form.reset();
  } catch (err) {
    console.error(err);
    alert("حصل خطأ أثناء الإرسال (Rules/Permissions)");
  } finally {
    btnSend.disabled = false;
    btnSend.textContent = "إرسال الطلب";
  }
});
