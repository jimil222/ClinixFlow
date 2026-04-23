import { connectDB } from "@/lib/db";
import Clinic from "@/models/Clinic";

export async function POST(req) {
  await connectDB();

  const { clinicCode, secret } = await req.json();

  const clinic = await Clinic.findOne({
    clinicCode,
    clinicSecret: secret
  });

  if (!clinic) {
    return Response.json({ success: false });
  }

  return Response.json({
    success: true,
    clinicId: clinic._id
  });
}