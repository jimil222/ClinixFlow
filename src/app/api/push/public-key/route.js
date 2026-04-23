import { getVapidPublicKey } from "@/lib/push";

export async function GET() {
  const publicKey = getVapidPublicKey();

  if (!publicKey) {
    return Response.json({ error: "VAPID public key is not configured" }, { status: 500 });
  }

  return Response.json({ publicKey });
}