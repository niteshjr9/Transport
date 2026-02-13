// server.js
require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bodyParser = require("body-parser");
const admin = require("firebase-admin");

// ===== Firebase Admin Init =====
// Place your Firebase service account JSON in the project root as firebase-service-account.json
// (Download from Firebase Console → Project Settings → Service accounts → Generate new private key)
let serviceAccount;
try {
  serviceAccount = require("./firebase-service-account.json");
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  console.log("✅ Firebase Admin initialized with service account");
} catch (e) {
  console.error(
    "❌ Failed to load firebase-service-account.json. " +
      "Download it from Firebase console and place it in the project root.",
    e.message
  );
  // Initialize without credentials so the server still starts,
  // but all protected routes will return Invalid token until fixed.
  admin.initializeApp();
}

// ===== MongoDB Connection =====
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/transportation_rtd";

mongoose
  .connect(MONGO_URI, { dbName: "transportation_rtd" })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ Mongo error:", err));

// ===== Models =====
const VehicleOwner = require("./models/VehicleOwner");
const PartyRequest = require("./models/PartyRequest");
const Assignment = require("./models/Assignment");

// ===== Express App Setup =====
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(bodyParser.json());

// Serve static frontend from /public
app.use(express.static(path.join(__dirname, "public")));

// ===== Auth Middleware (Verify Firebase ID Token) =====
async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) return res.status(401).send("Missing Authorization header");

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    console.error("verifyIdToken error:", err);
    return res.status(401).send("Invalid token");
  }
}

app.use("/api", authMiddleware);

// ===== Vehicle APIs (CRUD) =====

// Create vehicle
app.post("/api/vehicles", async (req, res) => {
  try {
    const {
      vehicleNumber,
      vehicleType,
      capacityTons,
      availabilityStatus,
      preferredProductType,
      fromLocation,
      toLocation
    } = req.body;

    const doc = await VehicleOwner.create({
      firebaseUid: req.user.uid,
      vehicleNumber,
      vehicleType,
      capacityTons,
      availabilityStatus,
      preferredProductType,
      fromLocation,
      toLocation
    });

    res.json(doc);
  } catch (err) {
    console.error("POST /vehicles error:", err);
    res.status(400).send(err.message);
  }
});

// List current user's vehicles
app.get("/api/vehicles", async (req, res) => {
  try {
    const docs = await VehicleOwner.find({ firebaseUid: req.user.uid })
      .sort({ createdAt: -1 })
      .lean();
    res.json(docs);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ===== Party Request APIs =====

// Create request
app.post("/api/party-requests", async (req, res) => {
  try {
    const {
      productName,
      productType,
      weightTons,
      fromLocation,
      toLocation,
      freightAmount
    } = req.body;

    const doc = await PartyRequest.create({
      firebaseUid: req.user.uid,
      productName,
      productType,
      weightTons,
      fromLocation,
      toLocation,
      freightAmount,
      status: "Pending"
    });

    res.json(doc);
  } catch (err) {
    console.error("POST /party-requests error:", err);
    res.status(400).send(err.message);
  }
});

// List current user's requests
app.get("/api/party-requests", async (req, res) => {
  try {
    const docs = await PartyRequest.find({ firebaseUid: req.user.uid })
      .sort({ createdAt: -1 })
      .lean();
    res.json(docs);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Admin: get all pending requests
app.get("/api/admin/party-requests/pending", async (req, res) => {
  try {
    const docs = await PartyRequest.find({ status: "Pending" })
      .sort({ createdAt: -1 })
      .lean();
    res.json(docs);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Admin: get all available vehicles
app.get("/api/admin/vehicles/available", async (req, res) => {
  try {
    const docs = await VehicleOwner.find({ availabilityStatus: "Available" })
      .sort({ createdAt: -1 })
      .lean();
    res.json(docs);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ===== Assignment APIs =====
app.post("/api/assignments", async (req, res) => {
  try {
    const {
      partyRequestMongoId,
      vehicleMongoId,
      freightAmount,
      commissionAmount,
      ownerPayableAmount
    } = req.body;

    const partyReq = await PartyRequest.findById(partyRequestMongoId);
    const vehicle = await VehicleOwner.findById(vehicleMongoId);

    if (!partyReq || !vehicle) {
      return res.status(400).send("Party request or vehicle not found");
    }

    // Create assignment
    const assignment = await Assignment.create({
      partyRequest: partyReq._id,
      vehicleOwner: vehicle._id,
      adminFirebaseUid: req.user.uid,
      freightAmount,
      commissionAmount,
      ownerPayableAmount
    });

    // Update party request
    partyReq.status = "Assigned";
    partyReq.assignedVehicle = vehicle._id;
    await partyReq.save();

    // Update vehicle availability
    vehicle.availabilityStatus = "Not Available";
    await vehicle.save();

    res.json(assignment);
  } catch (err) {
    console.error("POST /assignments error:", err);
    res.status(400).send(err.message);
  }
});

// Aggregation: total commission earned
app.get("/api/analytics/commission", async (req, res) => {
  try {
    const pipeline = [
      {
        $group: {
          _id: null,
          totalCommission: { $sum: "$commissionAmount" }
        }
      }
    ];

    // Explain for academic report
    const explain = await Assignment.aggregate(pipeline).explain();
    console.log("Aggregation explain:", JSON.stringify(explain, null, 2));

    const result = await Assignment.aggregate(pipeline);
    const totalCommission = result.length ? result[0].totalCommission : 0;

    res.json({ totalCommission });
  } catch (err) {
    console.error("GET /analytics/commission error:", err);
    res.status(500).send(err.message);
  }
});

// Fallback: SPA support
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

