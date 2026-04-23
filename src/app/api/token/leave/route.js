import { connectDB } from "@/lib/db";
import { initSocket, getIO } from "@/lib/socket";
import Token from "@/models/Token";

export async function POST(req) {
  try {
    await connectDB();
    const { clinicId, tokenNumber } = await req.json();

    if (!clinicId || !tokenNumber) {
      return Response.json({ error: "clinicId and tokenNumber are required" }, { status: 400 });
    }

    const token = await Token.findOne({ clinicId, tokenNumber });
    if (!token) {
      return Response.json({ error: "Token not found" }, { status: 404 });
    }

    token.status = "left";
    token.pushSubscription = null;
    await token.save();

    try {
      initSocket();
      const io = getIO();
      io.to(clinicId).emit("queue-updated");
    } catch (socketError) {
      console.log("Socket emit skipped (leave):", socketError.message);
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: "Failed to leave queue", details: error?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
