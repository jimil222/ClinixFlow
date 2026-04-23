import { connectDB } from "@/lib/db";
import Clinic from "@/models/Clinic";
import QRCode from "qrcode";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { signToken } from "@/lib/auth";

export async function POST(req) {
  try {
    await connectDB();

    const { name, doctorName, address, email, password } = await req.json();

    if (!name || !doctorName || !address || !email || !password) {
      return Response.json({ error: "All fields are required" }, { status: 400 });
    }

    const existingEmail = await Clinic.findOne({ email });
    if (existingEmail) {
      return Response.json({ error: "Email is already registered" }, { status: 400 });
    }

    // generate unique clinic code (retry on collision)
    let clinicCode = "";
    let attempts = 0;

    while (!clinicCode && attempts < 10) {
      const candidate = Math.random().toString(36).substring(2, 8).toUpperCase();
      // eslint-disable-next-line no-await-in-loop
      const existing = await Clinic.findOne({ clinicCode: candidate }).select("_id");
      if (!existing) clinicCode = candidate;
      attempts += 1;
    }

    if (!clinicCode) {
      return Response.json({ error: "Failed to generate unique clinic code" }, { status: 500 });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // create URL
    const clinicURL = `http://localhost:3000/clinic/${clinicCode}`;

    // generate QR
    const qrCodeURL = await QRCode.toDataURL(clinicURL);

    const clinic = await Clinic.create({
      name,
      doctorName,
      address,
      email,
      password: hashedPassword,
      clinicCode,
      qrCodeURL
    });

    const token = signToken({ clinicId: clinic._id, clinicCode: clinic.clinicCode });

    const cookieStore = await cookies();
    cookieStore.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: "/",
    });

    return Response.json({
      success: true,
      clinicCode: clinic.clinicCode
    });

  } catch (error) {
    console.log("Create clinic error:", error);
    return Response.json({ error: error?.message || "Error creating clinic" }, { status: 500 });
  }
}