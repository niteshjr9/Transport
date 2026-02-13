import { auth } from "./firebase-config.js";
import { path } from "./config.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { callApi } from "./api-client.js";

const $ = (id) => document.getElementById(id);

const logoutBtn = $("logout-btn");
const profileForm = $("profile-form");
const profileMsg = $("profile-message");
const ordersBody = $("orders-body");
const orderForm = $("order-form");
const orderMsg = $("order-message");

const statTotalOrders = $("stat-total-orders");
const statCompletedOrders = $("stat-completed-orders");
const statTotalFreight = $("stat-total-freight");

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = path("login.html");
    return;
  }
  currentUser = user;
  await loadProfile();
  await loadOrders();
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = path("login.html");
});

async function loadProfile() {
  const res = await fetch(`../api.php?action=profile-get&userId=${encodeURIComponent(currentUser.uid)}`);
  const profile = await res.json();

  $("profile-email").value = currentUser.email || "";
  if (profile) {
    $("profile-name").value = profile.name || "";
    $("profile-phone").value = profile.phone || "";
  }
}

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  profileMsg.textContent = "";
  try {
    await callApi("profile-save", {
      userId: currentUser.uid,
      name: $("profile-name").value.trim(),
      email: $("profile-email").value.trim(),
      phone: $("profile-phone").value.trim(),
      role: "user",
    });
    profileMsg.textContent = "Profile updated.";
    profileMsg.className = "small text-success";
  } catch (err) {
    profileMsg.textContent = err.message;
    profileMsg.className = "small text-danger";
  }
});

orderForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  orderMsg.textContent = "";
  if (!currentUser) {
    orderMsg.textContent = "Not logged in.";
    orderMsg.className = "small text-danger";
    return;
  }
  try {
    const payload = {
      userId: currentUser.uid,
      vehicleNumber: $("vehicleNumber").value.trim(),
      fromLocation: $("fromLocation").value.trim(),
      toLocation: $("toLocation").value.trim(),
      productType: $("productType").value.trim(),
      weightTons: Number($("weightTons").value),
      freightAmount: Number($("freightAmount").value),
    };
    await callApi("order-create", payload);
    orderMsg.textContent = "Order saved to MongoDB.";
    orderMsg.className = "small text-success";
    orderForm.reset();
    await loadOrders();
  } catch (err) {
    orderMsg.textContent = err.message;
    orderMsg.className = "small text-danger";
  }
});

async function loadOrders() {
  ordersBody.innerHTML = "";
  const res = await fetch(`../api.php?action=order-list-user&userId=${encodeURIComponent(currentUser.uid)}`);
  const orders = await res.json();

  let total = 0;
  let completed = 0;
  let totalFreight = 0;

  orders.forEach((o) => {
    total++;
    if (o.status === "Completed") completed++;
    totalFreight += Number(o.freightAmount || 0);

    const badgeClass =
      o.status === "Completed"
        ? "success"
        : o.status === "Cancelled"
        ? "danger"
        : "secondary";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${o.vehicleNumber}</td>
      <td>${o.fromLocation} → ${o.toLocation}</td>
      <td>${o.productType}</td>
      <td><span class="badge bg-${badgeClass}">${o.status}</span></td>
      <td>₹${o.freightAmount}</td>
    `;
    ordersBody.appendChild(tr);
  });

  statTotalOrders.textContent = total;
  statCompletedOrders.textContent = completed;
  statTotalFreight.textContent = totalFreight;
}

