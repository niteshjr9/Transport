import { auth } from "./firebase-config.js";
import { createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { callApi } from "./api-client.js";

const adminEmails = ["admin@example.com", "admin@fleet.com"]; // configure admins here
const $ = (id) => document.getElementById(id);

const form = $("register-form");
const msg = $("reg-message");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msg.textContent = "";
  msg.className = "small";
  try {
    const name = $("reg-name").value.trim();
    const email = $("reg-email").value.trim();
    const phone = $("reg-phone").value.trim();
    const pass = $("reg-pass").value;
    const pass2 = $("reg-pass2").value;
    if (pass !== pass2) throw new Error("Passwords do not match");

    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    const uid = cred.user.uid;
    const role = adminEmails.includes(email) ? "admin" : "user";

    await callApi("profile-save", {
      userId: uid,
      name,
      email,
      phone,
      role,
    });

    msg.textContent = "Registered successfully. You can now login.";
    msg.classList.add("text-success");
  } catch (err) {
    msg.textContent = err.message;
    msg.classList.add("text-danger");
  }
});

