import { connectDB } from "@/lib/db";
import Token from "@/models/Token";
import Clinic from "@/models/Clinic";
import { initSocket, getIO } from "@/lib/socket";
import { notifyPatientsTwoAhead } from "@/lib/queue-alerts";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { sendWebPushNotification } from "@/lib/push";

const isInvalidPushSubscriptionError = (error) => {
  const message = String(error?.message || "").toLowerCase();
  const body = String(error?.body || "").toLowerCase();
  const combined = `${message} ${body}`;

  return (
    error?.statusCode === 404 ||
    error?.statusCode === 410 ||
    combined.includes("vapid credentials in the authorization header do not correspond")
  );
};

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

  const next = await Token.findOne({
    clinicId,
    status: "waiting"
  }).sort({ tokenNumber: 1 });

  if (!next) {
    return Response.json({ message: "No tokens" });
  }

  // Keep only one active called token at a time.
  await Token.updateMany(
    { clinicId, status: "called" },
    { $set: { status: "completed" } }
  );

  next.status = "called";
  await next.save();

  // Notify all listeners in this clinic room that queue changed.
  try {
    initSocket();
    const io = getIO();
    io.to(clinicId).emit("queue-updated");
  } catch (socketError) {
    console.log("Socket emit skipped (call-next):", socketError.message);
  }

  // Notify the patient who was just called
  if (next.pushSubscription) {
    try {
      const clinic = await Clinic.findById(clinicId).select("clinicCode name");
      if (clinic) {
        await sendWebPushNotification(next.pushSubscription, {
          title: "It's your turn!",
          body: `Token ${next.tokenNumber} has been called. Please proceed to the doctor's cabin.`,
          url: `/clinic/${clinic.clinicCode}`
        });
      }
    } catch (e) {
      if (isInvalidPushSubscriptionError(e)) {
        next.pushSubscription = null;
        await next.save();
      }

      console.log(
        `Push failed for called patient ${next.tokenNumber}:`,
        e?.body || e?.message || "Unknown error"
      );
    }
  }

  await notifyPatientsTwoAhead(clinicId);

  return Response.json(next);
}