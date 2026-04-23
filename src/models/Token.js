import mongoose from "mongoose";

const TokenSchema = new mongoose.Schema({
  clinicId: mongoose.Schema.Types.ObjectId,
  tokenNumber: Number,
  patientName: String,
  phone: String,

  status: {
    type: String,
    enum: ["waiting", "called", "completed", "left"],
    default: "waiting"
  },

  smsSent: { type: Boolean, default: false },

  pushSubscription: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },

  push2AheadNotifiedAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });

export default mongoose.models.Token || mongoose.model("Token", TokenSchema);