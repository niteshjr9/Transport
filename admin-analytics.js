import { callApi } from "./api-client.js";

const tbody = document.getElementById("analytics-body");

async function loadAnalytics() {
  try {
    const rows = await callApi("analytics-summary", null, "GET");
    tbody.innerHTML = "";
    rows.forEach((r) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.userId}</td>
        <td>${r.orderCount}</td>
        <td>${r.totalFreight}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="3" class="text-danger">${err.message}</td></tr>`;
  }
}

loadAnalytics();

