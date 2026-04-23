import { connectDB } from "@/lib/db";
import Token from "@/models/Token";

export async function POST(req) {
  try {
    await connectDB();
    const { clinicId, tokenNumber } = await req.json();

    if (!clinicId || !tokenNumber) {
      return Response.json({ error: "clinicId and tokenNumber are required" }, { status: 400 });
    }

    const token = await Token.findOne({ clinicId, tokenNumber }).select("status tokenNumber");
    if (!token) {
      return Response.json({ token: null }, { status: 404 });
    }

    return Response.json({ token });
  } catch (error) {
    return Response.json(
      { error: "Failed to fetch token status", details: error?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
