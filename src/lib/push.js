import webpush from "web-push";

const getVapidSubject = () => process.env.VAPID_SUBJECT || "mailto:admin@localhost";

const configureWebPush = () => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    throw new Error("VAPID keys are missing. Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.");
  }

  webpush.setVapidDetails(getVapidSubject(), publicKey, privateKey);
};

export const getVapidPublicKey = () => process.env.VAPID_PUBLIC_KEY || "";

export const sendWebPushNotification = async (subscription, payload) => {
  configureWebPush();

  return webpush.sendNotification(subscription, JSON.stringify(payload));
};

export const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
};