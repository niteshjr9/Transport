const mongoose = require("mongoose");

const vehicleOwnerSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, index: true },
    vehicleNumber: { type: String, required: true, unique: true },
    vehicleType: { type: String, required: true },
    capacityTons: { type: Number, required: true },
    availabilityStatus: {
      type: String,
      enum: ["Available", "Not Available"],
      default: "Available",
      index: true
    },
    preferredProductType: String,
    fromLocation: { type: String, index: true },
    toLocation: { type: String, index: true }
  },
  { timestamps: true }
);

// compound index: route-based searching
vehicleOwnerSchema.index({ fromLocation: 1, toLocation: 1 });

module.exports = mongoose.model("VehicleOwner", vehicleOwnerSchema);

