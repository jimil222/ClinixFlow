import { connectDB } from "@/lib/db";
import Clinic from "@/models/Clinic";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { signToken } from "@/lib/auth";

export async function POST(req) {
  try {
    await connectDB();
    const { email, password } = await req.json();

    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    const clinic = await Clinic.findOne({ email });
    if (!clinic) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, clinic.password);
    if (!isMatch) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = signToken({ clinicId: clinic._id, clinicCode: clinic.clinicCode });

    const cookieStore = await cookies();
    cookieStore.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: "/",
    });

    return Response.json({ success: true, clinicCode: clinic.clinicCode });
  } catch (error) {
    console.log("Login error:", error);
    return Response.json({ error: "Server error during login" }, { status: 500 });
  }
}
