import { auth } from "./firebase-config.js";
import { path } from "./config.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";

const adminEmails = ["admin@example.com", "admin@fleet.com"]; // configure admins here
const $ = (id) => document.getElementById(id);

const loginForm = $("login-form");
const msg = $("auth-message");

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  msg.textContent = "";
  msg.className = "small";
  try {
    const email = $("login-email").value.trim();
    const pass = $("login-pass").value;
    await signInWithEmailAndPassword(auth, email, pass);
    const isAdmin = adminEmails.includes(email);
    if (isAdmin) {
      window.location.href = path("admin-dashboard.html");
    } else {
      window.location.href = path("user-dashboard.html");
    }
  } catch (err) {
    msg.textContent = err.message;
    msg.classList.add("text-danger");
  }
});

