import { connectDB } from "@/lib/db";
import Token from "@/models/Token";

export async function POST(req) {
  await connectDB();

  const { clinicId, phone } = await req.json();

  const token = await Token.findOne({
    clinicId,
    phone,
    status: "waiting"
  });

  return Response.json(token);
}