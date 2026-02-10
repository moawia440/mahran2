import { auth, db } from "./firebase.js";
import {
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  doc,
  getDoc,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const pPhoto = document.getElementById("pPhoto");
const pName = document.getElementById("pName");
const pEmail = document.getElementById("pEmail");
const pPoints = document.getElementById("pPoints");
const pBadges = document.getElementById("pBadges");
const btnLogout = document.getElementById("btnLogout");

onAuthStateChanged(auth, async (u) => {
  if (!u) {
    location.href = "index.html";
    return;
  }

  pPhoto.src = u.photoURL || "";
  pName.textContent = u.displayName || "";
  pEmail.textContent = u.email || "";

  const snap = await getDoc(doc(db, "users", u.uid));

  if (snap.exists()) {
    const d = snap.data();

    pPoints.textContent = d.points || 0;

    pBadges.innerHTML = "";

    (d.badges || []).forEach((b) => {
      const span = document.createElement("span");
      span.className = "badge";
      span.textContent = b;
      pBadges.appendChild(span);
    });
  }
});

btnLogout.addEventListener("click", async () => {
  await signOut(auth);
  location.href = "index.html";
});
