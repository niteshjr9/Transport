import { auth } from "./firebase-config.js";
import { path } from "./config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { callApi } from "./api-client.js";

const form = document.getElementById("order-form");
const msg = document.getElementById("order-message");

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = path("login.html");
    return;
  }
  currentUser = user;
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msg.textContent = "";
  if (!currentUser) {
    msg.textContent = "Not logged in.";
    msg.className = "small text-danger";
    return;
  }
  try {
    const payload = {
      userId: currentUser.uid,
      vehicleNumber: document.getElementById("vehicleNumber").value.trim(),
      fromLocation: document.getElementById("fromLocation").value.trim(),
      toLocation: document.getElementById("toLocation").value.trim(),
      productType: document.getElementById("productType").value.trim(),
      weightTons: Number(document.getElementById("weightTons").value),
      freightAmount: Number(document.getElementById("freightAmount").value),
    };
    await callApi("order-create", payload);
    msg.textContent = "Order saved to MongoDB.";
    msg.className = "small text-success";
    form.reset();
  } catch (err) {
    msg.textContent = err.message;
    msg.className = "small text-danger";
  }
});

