const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const PORT = Number(process.env.PORT || 3001);

const app = express();
app.use(cors({ origin: true, credentials: true }));

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

io.on("connection", (socket) => {
  console.log("Un utilisateur s'est connecté :", socket.id);

  socket.on("disconnect", () => {
    console.log("Un utilisateur s'est déconnecté :", socket.id);
  });

  socket.on("chat message", (msg) => {
    const payload = {
      id: socket.id,
      message: String(msg ?? ""),
      ts: Date.now(),
    };
    console.log("Message reçu :", payload);
    io.emit("chat message", payload);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Serveur Socket.IO démarré sur le port ${PORT} (0.0.0.0)`);
  console.log(`Exemple local : http://localhost:${PORT}`);
});

