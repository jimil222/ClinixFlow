import { connectDB } from "@/lib/db";
import Token from "@/models/Token";
import Clinic from "@/models/Clinic";
import { notifyPatientsTwoAhead } from "@/lib/queue-alerts";
import { sendWebPushNotification } from "@/lib/push";

export async function POST(req) {
  try {
    await connectDB();

    const { clinicId, tokenNumber, subscription } = await req.json();

    if ((!clinicId || !tokenNumber) || !subscription) {
      return Response.json({ error: "clinicId, tokenNumber and subscription are required" }, { status: 400 });
    }

    const token = await Token.findOneAndUpdate(
      { clinicId, tokenNumber },
      {
        pushSubscription: subscription,
        push2AheadNotifiedAt: null
      },
      { new: true }
    );

    if (!token) {
      return Response.json({ error: "Token not found" }, { status: 404 });
    }

    let immediateTurnPushWarning = null;

    // If the patient subscribes after already being called, try sending immediately.
    // This must not fail the subscription-linking step.
    if (token.status === "called") {
      try {
        const clinic = await Clinic.findById(token.clinicId).select("clinicCode");
        if (clinic) {
          await sendWebPushNotification(token.pushSubscription, {
            title: "It's your turn!",
            body: `Token ${token.tokenNumber} has been called. Please proceed to the doctor's cabin.`,
            url: `/clinic/${clinic.clinicCode}`
          });
        }
      } catch (pushError) {
        immediateTurnPushWarning =
          pushError?.body || pushError?.message || "Immediate turn push failed";
        console.log(
          `Immediate turn push failed for token ${token.tokenNumber}:`,
          immediateTurnPushWarning
        );
      }
    }

    await notifyPatientsTwoAhead(token.clinicId);

    return Response.json({
      ok: true,
      warning: immediateTurnPushWarning
    });
  } catch (error) {
    console.log("Push subscribe error:", error);
    return Response.json(
      {
        error: "Failed to save push subscription",
        details: error?.message || "Unknown error"
      },
      { status: 500 }
    );
  }
}