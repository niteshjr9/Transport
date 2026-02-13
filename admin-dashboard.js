import { auth } from "./firebase-config.js";
import { path } from "./config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { callApi } from "./api-client.js";

const $ = (id) => document.getElementById(id);

const logoutBtn = $("logout-btn");
const statusFilter = $("statusFilter");
const ordersBody = $("orders-body");

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = path("login.html");
    return;
  }
  currentUser = user;
  loadOrders();
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = path("login.html");
});

statusFilter.addEventListener("change", loadOrders);

async function loadOrders() {
  const status = statusFilter.value || "All";
  const url = `../api.php?action=order-list-admin&status=${encodeURIComponent(status)}`;
  const res = await fetch(url);
  const orders = await res.json();
  ordersBody.innerHTML = "";
  orders.forEach((o) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${o.userId}</td>
      <td>${o.vehicleNumber}</td>
      <td>${o.fromLocation} → ${o.toLocation}</td>
      <td>${o.productType}</td>
      <td>${o.freightAmount}</td>
      <td>
        <select class="form-select form-select-sm status-select" data-id="${o._id}">
          <option ${o.status === "Pending" ? "selected" : ""}>Pending</option>
          <option ${o.status === "Assigned" ? "selected" : ""}>Assigned</option>
          <option ${o.status === "Completed" ? "selected" : ""}>Completed</option>
          <option ${o.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
        </select>
      </td>
      <td>
        <button class="btn btn-sm btn-danger delete-btn" data-id="${o._id}">Delete</button>
      </td>
    `;
    ordersBody.appendChild(tr);
  });
}

ordersBody.addEventListener("change", async (e) => {
  if (e.target.classList.contains("status-select")) {
    const id = e.target.dataset.id;
    const newStatus = e.target.value;
    await callApi("order-update", { id, status: newStatus });
  }
});

ordersBody.addEventListener("click", async (e) => {
  if (e.target.classList.contains("delete-btn")) {
    const id = e.target.dataset.id;
    if (!confirm("Delete this order?")) return;
    await callApi("order-delete", { id });
    await loadOrders();
  }
});

