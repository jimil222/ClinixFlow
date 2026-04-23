import { connectDB } from "@/lib/db";
import Clinic from "@/models/Clinic";
import Token from "@/models/Token";

export async function GET(req, { params }) {
  await connectDB();

  const { clinicCode } = await params;

  const clinic = await Clinic.findOne({ clinicCode }).select("-password");

  if (!clinic) {
    return Response.json({ clinic: null, currentToken: 0 });
  }

  // Find the highest called token number
  const calledTokens = await Token.find({ clinicId: clinic._id, status: "called" })
    .sort({ tokenNumber: -1 })
    .limit(1)
    .select("tokenNumber");

  const currentToken = calledTokens.length > 0 ? calledTokens[0].tokenNumber : 0;

  return Response.json({ clinic, currentToken });
}