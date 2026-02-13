import { auth, rtdb } from "./firebase.js";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { ref, set, get, child } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-database.js";
import { setupAfterLogin, hideAllDashboards } from "./dashboard.js";

const $ = (id) => document.getElementById(id);

export function initAuth() {
  const registerForm = $("register-form");
  const loginForm = $("login-form");
  const logoutBtn = $("logout-btn");

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("register-name").value.trim();
    const email = $("register-email").value.trim();
    const pass = $("register-password").value;
    const pass2 = $("register-password-confirm").value;
    const role = $("register-role").value;
    const msgEl = $("register-message");

    msgEl.textContent = "";
    msgEl.className = "";

    if (pass !== pass2) {
      msgEl.textContent = "Passwords do not match.";
      msgEl.className = "error-msg";
      return;
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      const uid = cred.user.uid;

      await set(ref(rtdb, "users/" + uid), {
        name,
        email,
        role,
        createdAt: Date.now()
      });

      msgEl.textContent = "Account created successfully. You can login now.";
      msgEl.className = "success-msg";
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = "error-msg";
    }
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("login-email").value.trim();
    const pass = $("login-password").value;
    const expectedRole = $("login-role").value;
    const msgEl = $("login-message");

    msgEl.textContent = "";
    msgEl.className = "";

    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      const uid = cred.user.uid;
      const snap = await get(child(ref(rtdb), "users/" + uid));

      if (!snap.exists()) {
        throw new Error("User profile not found in Realtime Database.");
      }
      const userData = snap.val();
      if (userData.role !== expectedRole) {
        throw new Error("Role mismatch. You are registered as: " + userData.role);
      }

      await setupAfterLogin(cred.user, userData.role);
      msgEl.textContent = "Login successful.";
      msgEl.className = "success-msg";

      document
        .querySelectorAll(".tab-btn")
        .forEach((b) => b.classList.remove("active"));
      document.querySelector('.tab-btn[data-tab="dash"]').classList.add("active");
      $("auth-section").classList.remove("active");
      $("dash-section").classList.add("active");
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = "error-msg";
    }
  });

  onAuthStateChanged(auth, async (user) => {
    const globalMsg = $("global-message");
    if (!user) {
      $("current-role-pill").classList.add("hidden");
      $("logout-btn").classList.add("hidden");
      hideAllDashboards();
      globalMsg.textContent = "Not logged in.";
      return;
    }

    const snap = await get(child(ref(rtdb), "users/" + user.uid));
    const role = snap.exists() ? snap.val().role : "unknown";
    await setupAfterLogin(user, role);
  });

  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
  });
}

