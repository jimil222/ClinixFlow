import { connectDB } from "@/lib/db";
import Token from "@/models/Token";
import { sendWebPushNotification } from "@/lib/push";

export async function POST(req) {
  try {
    await connectDB();

    const { tokenId } = await req.json();

    if (!tokenId) {
      return Response.json({ error: "tokenId is required" }, { status: 400 });
    }

    const token = await Token.findById(tokenId).select("pushSubscription tokenNumber");

    if (!token) {
      return Response.json({ error: "Token not found" }, { status: 404 });
    }

    if (!token.pushSubscription) {
      return Response.json({ error: "No push subscription found for this token" }, { status: 400 });
    }

    await sendWebPushNotification(token.pushSubscription, {
      title: "ClinixFlow test notification",
      body: `Push is working for token ${token.tokenNumber}.`,
      url: "/"
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.log("Push test error:", error);
    return Response.json({ error: error?.body || error?.message || "Push test failed" }, { status: 500 });
  }
}
