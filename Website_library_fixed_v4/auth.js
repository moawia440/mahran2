// auth.js

import { auth, db } from "./firebase.js";

import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

/* ================== Create Profile ================== */
async function ensureUserProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    await setDoc(ref, {
      uid: user.uid,
      name: user.displayName || "",
      email: user.email || "",
      photo: user.photoURL || "",
      role: "user",
      points: 0,
      badges: [],
      active: true,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
  }
}

/* ================== Config ================== */
const ADMIN_EMAIL = "haronmohamad2010@gmail.com";

const btnGoogleLogin = document.getElementById("btnGoogleLogin");
const btnLogout = document.getElementById("btnLogout");
const userBox = document.getElementById("userBox");

/* ================== UI ================== */
function renderUser(u, role) {
  if (!userBox) return;

  userBox.innerHTML = `
    <div>👤 ${u.displayName || "User"}</div>
    <div>📧 ${u.email}</div>
    <div>🔑 Role: <b>${role}</b></div>
  `;
}

/* ================== Login ================== */
btnGoogleLogin?.addEventListener("click", async () => {
  try {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);

    const u = res.user;

    // أنشئ بروفايل لو مش موجود
    await ensureUserProfile(u);

    // حدّد Role
    const role = u.email === ADMIN_EMAIL ? "admin" : "user";

    // تحديث بياناته
    await setDoc(
      doc(db, "users", u.uid),
      {
        name: u.displayName || "",
        email: u.email || "",
        role,
        lastLoginAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    alert("Login error: " + (err.code || err.message));
  }
});

/* ================== Logout ================== */
btnLogout?.addEventListener("click", async () => {
  await signOut(auth);
});

/* ================== Auth State ================== */
const profileBtn = document.getElementById("profileBtn");

onAuthStateChanged(auth, async (u) => {
  if (!u) {
    if (btnGoogleLogin) btnGoogleLogin.style.display = "";
    if (btnLogout) btnLogout.style.display = "none";
    if (profileBtn) profileBtn.style.display = "none";
    return;
  }

  if (btnGoogleLogin) btnGoogleLogin.style.display = "none";
  if (btnLogout) btnLogout.style.display = "";
  if (profileBtn) profileBtn.style.display = "inline-block";

  await ensureUserProfile(u);
});
