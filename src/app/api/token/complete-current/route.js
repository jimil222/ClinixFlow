import { connectDB } from "@/lib/db";
import Token from "@/models/Token";
import { initSocket, getIO } from "@/lib/socket";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

export async function POST(req) {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get("auth-token")?.value;

  if (!tokenCookie) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const decoded = verifyToken(tokenCookie);
  if (!decoded || !decoded.clinicId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { clinicId } = await req.json();
  if (decoded.clinicId !== clinicId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const current = await Token.findOne({ clinicId, status: "called" }).sort({ tokenNumber: -1 });
  if (!current) {
    return Response.json({ message: "No active called token" });
  }

  current.status = "completed";
  await current.save();

  try {
    initSocket();
    const io = getIO();
    io.to(clinicId).emit("queue-updated");
  } catch (socketError) {
    console.log("Socket emit skipped (complete-current):", socketError.message);
  }

  return Response.json({ ok: true, completedTokenNumber: current.tokenNumber });
}
