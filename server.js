// ===== IMPORTS =====
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

// ===== CREATE SERVER =====
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 1e8, // 100MB
});
// ===== SERVE FRONTEND =====
app.use(express.static("public"));

// ===== STORE CONNECTIONS =====
const connections = {}; // { userA: userB }

// ===== SOCKET LOGIC =====
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // ===== SEND USER ID =====
  socket.emit("your-id", socket.id);

  // ===== CONNECT USERS =====
  socket.on("connect-user", (targetId) => {
    const targetSocket = io.sockets.sockets.get(targetId);

    if (!targetId || !targetSocket) {
      socket.emit("connect-error");
      return;
    }

    // prevent self connection
    if (targetId === socket.id) {
      socket.emit("connect-error");
      return;
    }

    // set connection both sides
    connections[socket.id] = targetId;
    connections[targetId] = socket.id;

    console.log(`🔗 Connected: ${socket.id} ↔ ${targetId}`);

    // notify both users
    socket.emit("connected-to", targetId);
    targetSocket.emit("connected-to", socket.id);
  });

  // ===== PRIVATE MESSAGE =====
  socket.on("private message", ({ to, text }) => {
    const target = to;

    if (!target) return;

    io.to(target).emit("private message", {
      text,
      from: socket.id,
      time: new Date().toLocaleTimeString(),
    });
  });

  // ===== FILE / IMAGE =====
  socket.on("file", (file) => {
    const target = file.to;

    if (!target) return;

    io.to(target).emit("file", {
      ...file,
      from: socket.id,
      time: new Date().toLocaleTimeString(),
    });
  });

  // ===== DISCONNECT =====
  socket.on("disconnect", () => {
    console.log("❌ Disconnected:", socket.id);

    const partner = connections[socket.id];

    if (partner) {
      // notify partner
      io.to(partner).emit("partner-left");

      delete connections[partner];
    }

    delete connections[socket.id];
  });
});

// ===== START SERVER =====
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
