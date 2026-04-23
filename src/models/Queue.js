import mongoose from "mongoose";

const QueueSchema = new mongoose.Schema({
  clinicId: mongoose.Schema.Types.ObjectId,
  currentToken: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.models.Queue || mongoose.model("Queue", QueueSchema);