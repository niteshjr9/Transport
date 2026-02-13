const mongoose = require("mongoose");

const partyRequestSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, index: true },
    productName: { type: String, required: true },
    productType: { type: String, required: true },
    weightTons: { type: Number, required: true },
    fromLocation: { type: String, required: true, index: true },
    toLocation: { type: String, required: true, index: true },
    freightAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Pending", "Assigned", "Completed"],
      default: "Pending",
      index: true
    },
    assignedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleOwner"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PartyRequest", partyRequestSchema);

