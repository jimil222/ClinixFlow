import { connectDB } from "@/lib/db";
import Clinic from "@/models/Clinic";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;
    if (!token) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded?.clinicId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { clinicId, queueOpen } = await req.json();
    if (decoded.clinicId !== clinicId) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (typeof queueOpen !== "boolean") {
      return Response.json({ error: "queueOpen must be boolean" }, { status: 400 });
    }

    await connectDB();
    const clinic = await Clinic.findByIdAndUpdate(
      clinicId,
      { queueOpen },
      { new: true }
    ).select("_id queueOpen");

    if (!clinic) {
      return Response.json({ error: "Clinic not found" }, { status: 404 });
    }

    return Response.json({ ok: true, clinic });
  } catch (error) {
    return Response.json(
      { error: "Failed to update queue status", details: error?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
