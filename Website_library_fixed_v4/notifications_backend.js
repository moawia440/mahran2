// notifications_backend.js
import { auth, db } from "./firebase.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

/** جلب آخر إشعارات للمستخدم الحالي (مرة واحدة) */
export async function getLatestNotifications(max = 10) {
  const user = auth.currentUser;
  if (!user) return [];

  const qUser = query(
    collection(db, "notifications"),
    where("toUid", "==", user.uid),
    orderBy("createdAt", "desc"),
    limit(max),
  );

  const snap = await getDocs(qUser);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** الاستماع لإشعارات المستخدم الحالي فقط (Realtime) */
export function listenMyNotifications(onRows, max = 30) {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      onRows([]);
      return;
    }

    const qUser = query(
      collection(db, "notifications"),
      where("toUid", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(max),
    );

    return onSnapshot(qUser, (snap) => {
      const rows = snap.docs.map((d) => {
        const x = d.data();
        const dt = x.createdAt?.toDate?.();
        return {
          id: d.id,
          ...x,
          createdAtText: dt ? dt.toLocaleString("ar-EG") : "",
        };
      });
      onRows(rows);
    });
  });
}
