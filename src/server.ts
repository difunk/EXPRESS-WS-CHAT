import express from "express";
import WebSocket, { WebSocketServer } from "ws";
import http from "http";

const app = express();
const server = http.createServer(app);

// Serve static frontend
app.use(express.static("public"));

// Attach WebSocket server on custom path
const wss = new WebSocketServer({ server, path: "/ws" });

const clientRooms = new Map<WebSocket, string>();

// Handle connections
wss.on("connection", (ws: WebSocket) => {
  console.log("Client connected");

  // Send welcome message
  ws.send("Hello from server");

  // Listen for client messages
  ws.on("message", (msg) => {
    let data;

    try {
      data = JSON.parse(msg.toString());
    } catch (error) {
      data = { username: "Unknown", message: msg.toString(), room: "main" };
    }

    const room = data.room || "main";

    if (data.type === "join") {
      const currentRoom = clientRooms.get(ws);
      if (currentRoom === room) {
        ws.send(`Du bist bereits im Raum: ${room}`);
        return;
      }
      clientRooms.set(ws, room);
      ws.send(`Du bist jetzt im Raum: ${room}`);
      return;
    }

    clientRooms.set(ws, room);
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour12: false });

    const text = `[${time}] [${room}] ${data.username}: ${data.input}`;
    console.log("Received:", text);

    // Broadcast to all clients
    wss.clients.forEach((client: WebSocket) => {
      if (
        client.readyState === WebSocket.OPEN &&
        clientRooms.get(client) === room
      ) {
        client.send(text);
      }
    });
  });

  // Handle disconnect
  ws.on("close", () => {
    clientRooms.delete(ws);
    console.log("Client disconnected");
  });
});

server.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
