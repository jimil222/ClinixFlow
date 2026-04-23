import { getSocketServerUrl, initSocket } from "@/lib/socket";

export async function GET() {
  initSocket();

  return Response.json({
    ok: true,
    message: "Socket initialized",
    socketUrl: getSocketServerUrl(),
    path: "/api/socket"
  });
}