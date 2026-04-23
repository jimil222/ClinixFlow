import { connectDB } from "@/lib/db";
import Clinic from "@/models/Clinic";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;

    if (!token) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.clinicId) {
      return Response.json({ error: "Invalid token" }, { status: 401 });
    }

    await connectDB();
    const clinic = await Clinic.findById(decoded.clinicId).select("-password");

    if (!clinic) {
      return Response.json({ error: "Clinic not found" }, { status: 404 });
    }

    return Response.json({ success: true, clinic });
  } catch (error) {
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
