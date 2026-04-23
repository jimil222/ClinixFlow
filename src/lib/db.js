import mongoose from "mongoose";
import { initSocket } from "./socket";

export const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) return;

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB Connected");
    initSocket()
  } catch (error) {
    console.log("DB Error:", error);
  }
};