// invoice.js
// صفحة مراجعة الفاتورة (شكل booxstore)
// - تقرأ السلة من localStorage
// - تقرأ بيانات العميل من localStorage
// - عند "الذهاب للدفع" تنشئ Order في Firestore (collection: orders)

import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection,
  addDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const $ = (id) => document.getElementById(id);

const els = {
  grandTotal: $("grandTotal"),
  shippingMsg: $("shippingMsg"),
  gov: $("gov"),
  center: $("center"),
  addr: $("addr"),
  phone: $("phone"),
  itemsBody: $("itemsBody"),
  qtyTotal: $("qtyTotal"),
  discountTotal: $("discountTotal"),
  finalTotal: $("finalTotal"),
  couponInput: $("couponInput"),
  applyCouponBtn: $("applyCouponBtn"),
  payBtn: $("payBtn"),
  hint: $("hint"),
};

let currentUser = null;
let CART = JSON.parse(localStorage.getItem("school_cart") || "[]");
let checkout = JSON.parse(localStorage.getItem("school_checkout") || "{}");

// ================= Helpers =================
function money(n) {
  return Number(n || 0).toLocaleString("ar-EG");
}

function subtotal() {
  return CART.reduce(
    (sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 0),
    0,
  );
}

// الشحن الافتراضي + شرط الخصم الكامل (زي الصورة)
function computeShipping(sub) {
  const base = 30; // عدّلها براحتك
  const freeOver = 200; // لو الإجمالي >= 200 يبقى الشحن مجاناً
  return sub >= freeOver ? 0 : base;
}

// coupon types:
// - percent (value=50)
// - fixed (value=20)
// - free_shipping
function computeCouponDiscount(code, sub, ship) {
  if (!code) return { discount: 0, freeShip: false, label: "" };

  const c = code.trim().toUpperCase();

  // ✅ غير الأكواد دي براحتك
  if (c === "FREE") {
    return {
      discount: 0,
      freeShip: true,
      label: "تم تطبيق خصم الشحن بالكامل ✅",
    };
  }
  if (c === "OFF10") {
    return {
      discount: Math.round(sub * 0.1),
      freeShip: false,
      label: "تم تطبيق خصم 10% ✅",
    };
  }
  if (c === "LESS20") {
    return {
      discount: Math.min(20, sub),
      freeShip: false,
      label: "تم تطبيق خصم 20 جنيه ✅",
    };
  }

  return { discount: 0, freeShip: false, label: "الكوبون غير صحيح ❌" };
}

let appliedCoupon = { code: "", discount: 0, freeShip: false, label: "" };

function buildOrderText() {
  const lines = [];
  lines.push("🧾 طلب جديد");
  lines.push("—");
  lines.push(`الاسم: ${checkout.name || ""}`);
  lines.push(`الهاتف: ${checkout.phone || ""}`);
  lines.push(`العنوان: ${checkout.address || ""}`);
  if (checkout.notes) lines.push(`ملاحظات: ${checkout.notes}`);
  lines.push("—");
  CART.forEach((it) => {
    const lineTotal = (Number(it.price) || 0) * (Number(it.qty) || 0);
    lines.push(`• ${it.title} × ${it.qty} = ${money(lineTotal)} جنيه`);
  });
  lines.push("—");
  lines.push(`الإجمالي: ${els.finalTotal.textContent} جنيه`);
  return lines.join("\n");
}

// ================= UI Render =================
function renderAddress() {
  // لو المستخدم كاتبها نص واحد، هنحطها في "العنوان" والباقي فاضي
  // لو مش موجود محافظة/مركز في بياناتك، هنعرض شرطة
  els.gov.textContent = checkout.governorate || "-";
  els.center.textContent = checkout.center || "-";
  els.addr.textContent = checkout.address || "-";
  els.phone.textContent = checkout.phone || checkout.altPhone || "-";
}

function renderTable() {
  if (!CART.length) {
    els.itemsBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#6b7280; padding:18px">السلة فارغة</td></tr>`;
    els.payBtn.disabled = true;
    return;
  }

  const rows = CART.map((it) => {
    const price = Number(it.price) || 0;
    const qty = Number(it.qty) || 0;
    const lineTotal = price * qty;

    return `
      <tr>
        <td style="text-align:right">
          <div class="prod">${escapeHtml(it.title || "")}</div>
        </td>
        <td>${money(price)} جنيه</td>
        <td>${money(qty)}</td>
        <td>${money(0)}</td>
        <td>${money(lineTotal)} جنيه</td>
      </tr>
    `;
  }).join("");

  els.itemsBody.innerHTML = rows;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderTotals() {
  const sub = subtotal();
  const baseShip = computeShipping(sub);

  let ship = baseShip;
  let disc = 0;

  if (appliedCoupon.freeShip) ship = 0;
  disc = appliedCoupon.discount || 0;

  const final = Math.max(0, sub - disc) + ship;

  // إجمالي أعلى الصفحة
  els.grandTotal.textContent = money(final);

  // إجمالي الكميات
  const qtySum = CART.reduce((s, it) => s + (Number(it.qty) || 0), 0);
  els.qtyTotal.textContent = qtySum ? money(qtySum) : "-";

  // الخصم
  els.discountTotal.textContent = money(disc);

  // الإجمالي النهائي داخل الجدول
  els.finalTotal.textContent = money(final);

  // رسالة الشحن الأخضر (زي booxstore)
  if (ship === 0) {
    els.shippingMsg.style.display = "block";
    els.shippingMsg.textContent =
      "تم خصم سعر الشحن بالكامل عشان شاري منتجات تعملك خصم على سعر التوصيل";
  } else {
    els.shippingMsg.style.display = "none";
  }
}

function renderAll() {
  renderAddress();
  renderTable();
  renderTotals();
}

// ================= Actions =================
els.applyCouponBtn?.addEventListener("click", () => {
  const code = els.couponInput.value;
  const sub = subtotal();
  const ship = computeShipping(sub);

  appliedCoupon = { code, ...computeCouponDiscount(code, sub, ship) };

  els.couponMsg.textContent = appliedCoupon.label || "";
  els.couponMsg.style.color = appliedCoupon.label.includes("❌")
    ? "#b91c1c"
    : "#166534";

  // لو الكوبون غير صحيح نرجع discount=0
  if (appliedCoupon.label.includes("❌")) {
    appliedCoupon.discount = 0;
    appliedCoupon.freeShip = false;
  }

  renderTotals();
});

els.backBtn?.addEventListener("click", () => {
  location.href = "checkout.html";
});

els.payBtn?.addEventListener("click", async () => {
  if (!currentUser) {
    alert("لازم تسجل دخول الأول");
    location.href = "index.html";
    return;
  }
  if (!CART.length) {
    alert("السلة فارغة");
    return;
  }

  const sub = subtotal();
  const baseShip = computeShipping(sub);
  const ship = appliedCoupon.freeShip ? 0 : baseShip;
  const disc = appliedCoupon.discount || 0;
  const total = Math.max(0, sub - disc) + ship;

  const orderPayload = {
    uid: currentUser.uid,
    customerName: checkout.name || "",
    phone: checkout.phone || "",
    address: checkout.address || "",
    governorate: checkout.governorate || "",
    center: checkout.center || "",

    items: CART.map((it) => ({
      title: it.title || "",
      price: Number(it.price) || 0,
      qty: Number(it.qty) || 0,
      total: (Number(it.price) || 0) * (Number(it.qty) || 0),
    })),

    pricing: {
      subtotal: sub,
      shipping: ship,
      discount: disc,
      total,
      coupon: appliedCoupon.code
        ? { code: appliedCoupon.code, label: appliedCoupon.label }
        : null,
    },

    orderText: buildOrderText(),
    status: "pending",
    createdAt: serverTimestamp(),
  };

  try {
    els.payBtn.disabled = true;
    els.payBtn.textContent = "جاري التأكيد...";

    const ref = await addDoc(collection(db, "orders"), orderPayload);

    // تفريغ السلة بعد إنشاء الطلب
    localStorage.setItem("school_cart", "[]");
    CART = [];

    alert("تم إنشاء الطلب ✅ رقم الطلب: " + ref.id);
    location.href = "my-orders.html";
  } catch (e) {
    console.error(e);
    alert("حصل خطأ أثناء إنشاء الطلب (Rules/Permissions)");
  } finally {
    els.payBtn.disabled = false;
    els.payBtn.textContent = "الذهاب للدفع";
  }
});

// ================= Auth + Boot =================
onAuthStateChanged(auth, (u) => {
  currentUser = u;
  // الصفحة تشتغل حتى لو مش مسجل — بس زر الدفع يطلب تسجيل
  renderAll();
});

const waBtn = document.getElementById("waBtn");

function buildInvoiceWhatsAppText() {
  // حسب طريقتك الحالية: لو بتجيب الداتا من localStorage
  // عدّل اسم المفتاح لو مختلف عندك
  const invoice = JSON.parse(localStorage.getItem("invoiceData") || "{}");

  function buildInvoiceText(invoice) {
  const itemsArr = Array.isArray(invoice?.items) ? invoice.items : [];

  const items = itemsArr
    .map((it, i) => {
      const name = it?.name || it?.title || it?.productName || "منتج";
      const qty = Number(it?.qty ?? it?.quantity ?? 1) || 1;
      const price = Number(it?.price ?? it?.unitPrice ?? 0) || 0;
      const disc = Number(it?.discount ?? 0) || 0;

      const lineSubtotal = qty * price;
      const lineTotal = Math.max(0, lineSubtotal - disc * qty);

      return `${i + 1}) ${name} | عدد: ${qty} | سعر: ${price} | خصم: ${disc} | إجمالي: ${lineTotal}`;
    })
    .join("\n");

  const ship =
    invoice?.shipping ||
    invoice?.shippingAddress ||
    invoice?.delivery ||
    {};

  const name =
    invoice?.fullName ||
    ship?.fullName ||
    ship?.name ||
    invoice?.name ||
    "";

  const phone =
    invoice?.phone ||
    ship?.phone ||
    ship?.mobile ||
    "";

  const gov =
    invoice?.governorate ||
    ship?.governorate ||
    ship?.gov ||
    "";

  const center =
    invoice?.center ||
    ship?.center ||
    "";

  const address =
    invoice?.addressLine ||
    ship?.addressLine ||
    ship?.address ||
    "";

  // totals: جرّب كل المسارات
  const subtotal =
    invoice?.subtotal ??
    invoice?.pricing?.subtotal ??
    invoice?.totals?.subtotal ??
    0;

  const discount =
    invoice?.discount ??
    invoice?.pricing?.discount ??
    invoice?.totals?.discount ??
    0;

  const shippingCost =
    invoice?.shippingCost ??
    invoice?.shipping ??
    invoice?.pricing?.shipping ??
    invoice?.totals?.shipping ??
    0;

  const total =
    invoice?.total ??
    invoice?.pricing?.total ??
    invoice?.totals?.total ??
    (Number(subtotal) - Number(discount) + Number(shippingCost)) ??
    0;

  return [
    "🧾 *فاتورة جديدة*",
    "",
    `👤 الاسم: ${name || "-"}`,
    `📞 الهاتف: ${phone || "-"}`,
    `📍 المحافظة: ${gov || "-"}`,
    `🏢 المركز: ${center || "-"}`,
    `🏠 العنوان: ${address || "-"}`,
    "",
    "📦 *المنتجات:*",
    items || "-",
    "",
    `💰 Subtotal: ${subtotal}`,
    `🎁 Discount: ${discount}`,
    `🚚 Shipping: ${shippingCost}`,
    `✅ *الإجمالي: ${total} جنيه*`,
  ].join("\n");
}

waBtn?.addEventListener("click", () => {
  const adminNumberInternational = "201000051078"; // +20 1000051078
  const text = buildInvoiceWhatsAppText();
  const url = `https://wa.me/${adminNumberInternational}?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
});

const imgBtn = document.getElementById("imgBtn");

let lastInvoiceImageBlob = null;

async function captureInvoiceAsPng() {
  const box = document.getElementById("invoiceBox");
  if (!box) {
    alert("مش لاقي صندوق الفاتورة invoiceBox");
    return null;
  }

  // خد صورة للفاتورة
  const canvas = await html2canvas(box, {
    scale: 2,
    backgroundColor: "#ffffff",
  });
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 1);
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

imgBtn?.addEventListener("click", async () => {
  imgBtn.disabled = true;
  imgBtn.textContent = "جاري تجهيز الصورة...";
  try {
    const blob = await captureInvoiceAsPng();
    if (!blob) return;
    lastInvoiceImageBlob = blob;
    downloadBlob(blob, "invoice.png");
    alert("✅ اتحفظت صورة الفاتورة. دلوقتي افتح واتساب وابعتها للأدمن.");
  } catch (e) {
    console.error(e);
    alert("❌ حصل خطأ أثناء حفظ الصورة.");
  } finally {
    imgBtn.disabled = false;
    imgBtn.textContent = "حفظ الفاتورة صورة";
  }
});

waBtn?.addEventListener("click", () => {
  const adminNumberInternational = "20100051078"; // +20 1000051078
  const msg =
    "📸 تم تجهيز صورة الفاتورة. من فضلك ارفق صورة invoice.png في الرسالة.";
  const url = `https://wa.me/${adminNumberInternational}?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank");
});

import { auth, storage } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  ref as sRef,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js";

const btn = document.getElementById("sendInvoiceBtn");

function buildMsg(imageUrl) {
  const total =
    document.getElementById("finalTotal")?.textContent?.trim() || "0";
  const gov = document.getElementById("gov")?.textContent?.trim() || "-";
  const center = document.getElementById("center")?.textContent?.trim() || "-";
  const addr = document.getElementById("addr")?.textContent?.trim() || "-";
  const phone = document.getElementById("phone")?.textContent?.trim() || "-";

  return `🧾 فاتورة جديدة
📍 المحافظة: ${gov}
🏢 المركز: ${center}
🏠 العنوان: ${addr}
📞 الرقم: ${phone}
✅ الإجمالي: ${total} جنيه

📸 صورة الفاتورة:
${imageUrl}`;
}

async function captureInvoiceBlob() {
  const box = document.getElementById("invoiceBox");
  const canvas = await html2canvas(box, { scale: 2, backgroundColor: "#fff" });
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png", 1));
}

onAuthStateChanged(auth, (user) => {
  if (!btn) return;

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = "جاري تجهيز وإرسال…";

    try {
      // 1) صوّر الفاتورة
      const blob = await captureInvoiceBlob();
      if (!blob) throw new Error("blob failed");

      // 2) ارفعها على Storage
      const uid = user?.uid || "guest";
      const path = `invoice_images/${uid}/invoice_${Date.now()}.png`;
      const r = sRef(storage, path);
      await uploadBytes(r, blob, { contentType: "image/png" });

      // 3) لينك للصورة
      const imageUrl = await getDownloadURL(r);

      // 4) افتح واتساب للأدمن بالرسالة + لينك الصورة
      const admin = "201000051078"; // +20 1000051078
      const msg = buildMsg(imageUrl);
      const waUrl = `https://wa.me/${admin}?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, "_blank");
    } catch (e) {
      console.error(e);
      alert("❌ حصل خطأ. راجع Storage Rules أو تسجيل الدخول.");
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  });
});
