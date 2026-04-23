import { connectDB } from "@/lib/db";
import { initSocket, getIO } from "@/lib/socket";
import { notifyPatientsTwoAhead } from "@/lib/queue-alerts";
import Token from "@/models/Token";
import Clinic from "@/models/Clinic";

export async function POST(req) {
  try {
    await connectDB();

    const { clinicId, patientName } = await req.json();
    const clinic = await Clinic.findById(clinicId).select("queueOpen");
    if (!clinic) {
      return Response.json({ error: "Clinic not found" }, { status: 404 });
    }

    // Backward compatible: old clinic docs may not have queueOpen field.
    if (clinic.queueOpen === false) {
      return Response.json({ error: "Queue is currently closed for new patients" }, { status: 403 });
    }

    // Prevent duplicate — only block if already waiting (allow rejoin after being called)
    const existing = await Token.findOne({
      clinicId,
      patientName: patientName.trim(),
      status: "waiting"
    });

    if (existing) {
      return Response.json(existing);
    }

    // 🔢 generate next token
    const lastToken = await Token.findOne({ clinicId })
      .sort({ tokenNumber: -1 });

    const nextTokenNumber = lastToken ? lastToken.tokenNumber + 1 : 1;

    const token = await Token.create({
      clinicId,
      tokenNumber: nextTokenNumber,
      patientName
    });

    // Notify all listeners in this clinic room that queue changed.
    try {
      initSocket();
      const io = getIO();
      io.to(clinicId).emit("queue-updated");
    } catch (socketError) {
      console.log("Socket emit skipped (join):", socketError.message);
    }

    await notifyPatientsTwoAhead(clinicId);

    return Response.json(token);

  } catch (error) {
    console.log(error);
    return Response.json({ error: "Error joining queue" }, { status: 500 });
  }
}