import { auth, rtdb } from "./firebase.js";
import { apiRequest } from "./api.js";
import {
  ref,
  onValue,
  query,
  orderByChild,
  equalTo,
  get,
  set,
  update
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-database.js";

const $ = (id) => document.getElementById(id);

export async function setupAfterLogin(user, role) {
  $("logout-btn").classList.remove("hidden");
  $("current-role-pill").classList.remove("hidden");
  $("current-role-pill").textContent = `${user.email} · ${role.toUpperCase()}`;
  $("global-message").textContent =
    "Logged in with Firebase. ID token protects secure PHP + MongoDB APIs.";

  hideAllDashboards();
  if (role === "vehicleOwner") {
    $("vehicleOwner-dashboard").classList.remove("hidden");
    initVehicleForms();
    subscribeVehicleOwnerStreams(user);
  } else if (role === "party") {
    $("party-dashboard").classList.remove("hidden");
    initPartyForms();
    subscribePartyStreams(user);
  } else if (role === "admin") {
    $("admin-dashboard").classList.remove("hidden");
    initAdminForms();
    subscribeAdminStreams();
  }
}

export function hideAllDashboards() {
  $("vehicleOwner-dashboard").classList.add("hidden");
  $("party-dashboard").classList.add("hidden");
  $("admin-dashboard").classList.add("hidden");
}

// VEHICLE OWNER
function initVehicleForms() {
  const form = $("vehicle-form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const msgEl = $("vehicle-message");
    msgEl.textContent = "";
    msgEl.className = "";

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Not authenticated.");

      const payload = {
        vehicleNumber: $("vehicle-number").value.trim(),
        vehicleType: $("vehicle-type").value,
        capacityTons: Number($("vehicle-capacity").value),
        availabilityStatus: $("vehicle-availability").value,
        preferredProductType: $("vehicle-productType").value.trim(),
        fromLocation: $("vehicle-from").value.trim(),
        toLocation: $("vehicle-to").value.trim()
      };

      const data = await apiRequest("/vehicles.php", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      msgEl.textContent = "Vehicle saved to MongoDB and synced.";
      msgEl.className = "success-msg";

      await set(ref(rtdb, "vehicles/" + data._id), {
        ...payload,
        mongoId: data._id,
        firebaseUid: user.uid,
        updatedAt: Date.now()
      });
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = "error-msg";
    }
  };
}

function subscribeVehicleOwnerStreams(user) {
  const tableBody = $("vehicle-trips-table").querySelector("tbody");
  const requestsRef = ref(rtdb, "partyRequests");

  tableBody.innerHTML = "";
  onValue(requestsRef, (snapshot) => {
    tableBody.innerHTML = "";
    snapshot.forEach((child) => {
      const data = child.val();
      if (!data.assignedVehicleOwnerUid || data.assignedVehicleOwnerUid !== user.uid) {
        return;
      }
      const statusClass =
        data.status === "Assigned"
          ? "status-assigned"
          : data.status === "Completed"
          ? "status-completed"
          : "status-pending";
      const pending = data.status === "Completed" ? 0 : data.freightAmount || 0;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${data.partyName || "Party"}</td>
        <td>${data.fromLocation || ""} → ${data.toLocation || ""}</td>
        <td>${data.productName || ""}</td>
        <td><span class="tag ${statusClass}">${data.status}</span></td>
        <td class="amount">₹${pending}</td>
      `;
      tableBody.appendChild(tr);
    });
  });
}

// PARTY
function initPartyForms() {
  const form = $("party-request-form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const msgEl = $("party-message");
    msgEl.textContent = "";
    msgEl.className = "";

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Not authenticated.");

      const payload = {
        productName: $("product-name").value.trim(),
        productType: $("product-type").value.trim(),
        weightTons: Number($("product-weight").value),
        fromLocation: $("request-from").value.trim(),
        toLocation: $("request-to").value.trim(),
        freightAmount: Number($("freight-amount").value)
      };

      const data = await apiRequest("/party_requests.php", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      msgEl.textContent = "Request saved to MongoDB and synced.";
      msgEl.className = "success-msg";

      await set(ref(rtdb, "partyRequests/" + data._id), {
        ...payload,
        mongoId: data._id,
        firebaseUid: user.uid,
        status: "Pending",
        updatedAt: Date.now()
      });
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = "error-msg";
    }
  };
}

function subscribePartyStreams(user) {
  const tableBody = $("party-requests-table").querySelector("tbody");
  const q = query(ref(rtdb, "partyRequests"), orderByChild("firebaseUid"), equalTo(user.uid));

  tableBody.innerHTML = "";
  onValue(q, (snapshot) => {
    tableBody.innerHTML = "";
    snapshot.forEach((child) => {
      const data = child.val();
      const statusClass =
        data.status === "Pending"
          ? "status-pending"
          : data.status === "Assigned"
          ? "status-assigned"
          : "status-completed";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${data.assignedVehicleId || "-"}</td>
        <td>${data.fromLocation || ""} → ${data.toLocation || ""}</td>
        <td><span class="tag ${statusClass}">${data.status}</span></td>
        <td class="amount">₹${data.freightAmount || 0}</td>
      `;
      tableBody.appendChild(tr);
    });
  });
}

// ADMIN
function initAdminForms() {
  $("commission-percent").addEventListener("input", calculateOwnerPayable);
  $("assignment-request-select").addEventListener("change", calculateOwnerPayable);

  $("assignment-form").onsubmit = async (e) => {
    e.preventDefault();
    const msgEl = $("admin-message");
    msgEl.textContent = "";
    msgEl.className = "";

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Not authenticated.");

      const requestId = $("assignment-request-select").value;
      const vehicleNodeId = $("assignment-vehicle-select").value;
      const commissionPercent = Number($("commission-percent").value) || 0;

      if (!requestId || !vehicleNodeId) {
        throw new Error("Please select both request and vehicle.");
      }

      const reqSnap = await get(ref(rtdb, "partyRequests/" + requestId));
      const vehSnap = await get(ref(rtdb, "vehicles/" + vehicleNodeId));
      if (!reqSnap.exists() || !vehSnap.exists()) {
        throw new Error("Realtime data not found.");
      }
      const reqData = reqSnap.val();
      const vehData = vehSnap.val();

      const freight = Number(reqData.freightAmount || 0);
      const commissionAmount = (freight * commissionPercent) / 100;
      const ownerPayableAmount = freight - commissionAmount;

      const payload = {
        partyRequestMongoId: reqData.mongoId,
        vehicleMongoId: vehData.mongoId,
        freightAmount,
        commissionAmount,
        ownerPayableAmount
      };

      const assignment = await apiRequest("/assignments.php", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      await update(ref(rtdb, "partyRequests/" + requestId), {
        status: "Assigned",
        assignedVehicleId: vehicleNodeId,
        assignedVehicleOwnerUid: vehData.firebaseUid,
        assignmentMongoId: assignment._id,
        updatedAt: Date.now()
      });
      await update(ref(rtdb, "vehicles/" + vehicleNodeId), {
        availabilityStatus: "Not Available",
        updatedAt: Date.now()
      });

      msgEl.textContent = "Assignment created. Commission and owner payment updated.";
      msgEl.className = "success-msg";

      await updateCommissionMetric();
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = "error-msg";
    }
  };
}

async function calculateOwnerPayable() {
  const requestId = $("assignment-request-select").value;
  if (!requestId) {
    $("owner-payable").value = "";
    return;
  }
  const commissionPercent = Number($("commission-percent").value) || 0;
  const snap = await get(ref(rtdb, "partyRequests/" + requestId));
  if (!snap.exists()) {
    $("owner-payable").value = "";
    return;
  }
  const data = snap.val();
  const freight = Number(data.freightAmount || 0);
  const commission = (freight * commissionPercent) / 100;
  const payable = freight - commission;
  $("owner-payable").value = `₹${payable.toFixed(2)}`;
}

function subscribeAdminStreams() {
  const partyTableBody = $("admin-party-table").querySelector("tbody");
  const reqSelect = $("assignment-request-select");
  const vehicleSelect = $("assignment-vehicle-select");

  const partyRef = ref(rtdb, "partyRequests");
  const vehiclesRef = ref(rtdb, "vehicles");

  partyTableBody.innerHTML = "";
  reqSelect.innerHTML = '<option value="">Select pending request</option>';
  vehicleSelect.innerHTML = '<option value="">Select available vehicle</option>';

  onValue(partyRef, (snapshot) => {
    partyTableBody.innerHTML = "";
    reqSelect.innerHTML = '<option value="">Select pending request</option>';
    let pendingCount = 0;
    snapshot.forEach((child) => {
      const id = child.key;
      const data = child.val();
      if (data.status === "Pending") {
        pendingCount++;
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${data.partyName || "Party"}</td>
          <td>${data.productName || ""} / ${data.weightTons || ""}T</td>
          <td>${data.fromLocation || ""} → ${data.toLocation || ""}</td>
          <td class="amount">₹${data.freightAmount || 0}</td>
          <td><span class="tag status-pending">Pending</span></td>
        `;
        partyTableBody.appendChild(tr);

        const opt = document.createElement("option");
        opt.value = id;
        opt.textContent = `${data.productName} · ₹${data.freightAmount} (${data.fromLocation} → ${data.toLocation})`;
        reqSelect.appendChild(opt);
      }
    });
    $("metricRequests").textContent = pendingCount;
  });

  onValue(vehiclesRef, (snapshot) => {
    vehicleSelect.innerHTML = '<option value="">Select available vehicle</option>';
    let availableCount = 0;
    snapshot.forEach((child) => {
      const id = child.key;
      const data = child.val();
      if (data.availabilityStatus === "Available") {
        availableCount++;
        const opt = document.createElement("option");
        opt.value = id;
        opt.textContent = `${data.vehicleNumber} (${data.capacityTons}T) ${data.fromLocation || ""} → ${
          data.toLocation || ""
        }`;
        vehicleSelect.appendChild(opt);
      }
    });
    $("metricVehicles").textContent = availableCount;
  });

  updateCommissionMetric();
}

async function updateCommissionMetric() {
  try {
    const result = await apiRequest("/analytics_commission.php");
    $("metricCommission").textContent = `₹${result.totalCommission || 0}`;
  } catch {
    $("metricCommission").textContent = "₹0";
  }
}

