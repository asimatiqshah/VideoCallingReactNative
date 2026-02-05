import { io } from "socket.io-client";

const SOCKET_URL = "http://192.168.0.100:3000"; 
// ⚠️ Use IP, not localhost (important)

export const socket = io(SOCKET_URL, {
  transports: ["websocket"],
  autoConnect: false,
});