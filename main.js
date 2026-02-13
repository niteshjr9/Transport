import { initAuth } from "./auth.js";

const $ = (id) => document.getElementById(id);

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const tab = btn.dataset.tab;
    if (tab === "auth") {
      $("auth-section").classList.add("active");
      $("dash-section").classList.remove("active");
    } else {
      $("dash-section").classList.add("active");
      $("auth-section").classList.remove("active");
    }
  });
});

initAuth();

