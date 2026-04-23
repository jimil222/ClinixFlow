import { createServer } from "node:http";
import { Server } from "socket.io";


const SOCKET_PORT = Number(process.env.SOCKET_PORT || 4001);
const SOCKET_PATH = "/api/socket";

export const initSocket = () => {
  if (globalThis.io) {
    return globalThis.io;
  }

  const httpServer = createServer();

  const io = new Server(httpServer, {
    path: SOCKET_PATH,
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join-clinic", (clinicId) => {
      socket.join(clinicId);
    });
  });

  httpServer.listen(SOCKET_PORT, () => {
    console.log(`Socket.IO server running on port ${SOCKET_PORT}`);
  });
  
  globalThis.io = io;

  return io;
};

export const getIO = () => {
  if (!globalThis.io) throw new Error("Socket not initialized");
  return globalThis.io;
};

export const getSocketServerUrl = () => {
  return process.env.NEXT_PUBLIC_SOCKET_URL || `http://localhost:${SOCKET_PORT}`;
};