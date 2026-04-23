import mongoose from "mongoose";

const ClinicSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  doctorName: {
    type: String,
    required: true
  },

  address: {
    type: String,
    required: true
  },

  clinicCode: {
    type: String,
    unique: true,
    required: true
  },

  email: {
    type: String,
    unique: true,
    required: true
  },

  password: {
    type: String,
    required: true
  },

  qrCodeURL: String,

  queueOpen: {
    type: Boolean,
    default: true
  }

}, { timestamps: true });

export default mongoose.models.Clinic || mongoose.model("Clinic", ClinicSchema);