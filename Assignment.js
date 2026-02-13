const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    partyRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PartyRequest",
      required: true
    },
    vehicleOwner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleOwner",
      required: true
    },
    adminFirebaseUid: { type: String, required: true, index: true },
    freightAmount: { type: Number, required: true },
    commissionAmount: { type: Number, required: true },
    ownerPayableAmount: { type: Number, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Assignment", assignmentSchema);

