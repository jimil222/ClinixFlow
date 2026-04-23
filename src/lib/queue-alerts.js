import Clinic from "@/models/Clinic";
import Token from "@/models/Token";
import { sendWebPushNotification } from "@/lib/push";

const getAheadCount = (tokenNumber, currentCalledToken) => {
  return Math.max(tokenNumber - currentCalledToken - 1, 0);
};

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

export const notifyPatientsTwoAhead = async (clinicId) => {
  const clinic = await Clinic.findById(clinicId).select("clinicCode name");
  if (!clinic) return [];

  const allTokens = await Token.find({ clinicId })
    .sort({ tokenNumber: 1 })
    .select("tokenNumber status patientName pushSubscription push2AheadNotifiedAt");

  const currentCalledToken = allTokens.reduce((maxCalled, token) => {
    if (token.status === "called") {
      return Math.max(maxCalled, token.tokenNumber);
    }

    return maxCalled;
  }, 0);

  const eligibleTokens = allTokens.filter((token) => {
    if (token.status !== "waiting") return false;
    if (!token.pushSubscription) return false;
    if (token.push2AheadNotifiedAt) return false;

    const aheadCount = getAheadCount(token.tokenNumber, currentCalledToken);
    console.log(`Token ${token.tokenNumber}: aheadCount=${aheadCount}, hasSub=${!!token.pushSubscription}`);
    // Product rule: alert only when exactly 2 patients are ahead.
    return aheadCount === 2;
  });

  const notifiedTokens = [];

  for (const token of eligibleTokens) {
    try {
      await sendWebPushNotification(token.pushSubscription, {
        title: `Queue update for ${clinic.name}`,
        body: `You now have 2 patients ahead of you.`,
        url: `/clinic/${clinic.clinicCode}`,
        tokenNumber: token.tokenNumber,
        clinicId: String(clinicId)
      });

      token.push2AheadNotifiedAt = new Date();
      await token.save();
      notifiedTokens.push(token.tokenNumber);
    } catch (error) {
      // Drop stale subscriptions so future sends don't keep failing.
      if (isInvalidPushSubscriptionError(error)) {
        token.pushSubscription = null;
        await token.save();
      }

      console.log(
        `Web push failed for token ${token.tokenNumber}:`,
        error?.body || error?.message || "Unknown error"
      );
    }
  }

  return notifiedTokens;
};