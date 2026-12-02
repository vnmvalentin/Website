// attrappe.cjs — kleiner Server nur für die Video-Aufnahmen des Partykellers (Port 3366).
// Hängt allein die Sockets des Partykellers ein: keine Datenbank der Seite, kein Konto, kein Laden. Die beiden
// Speicher des Partykellers (DJ-Wertungen, Andenken) laufen im Arbeitsspeicher (PK_DB=:memory:), an Backend/data wird
// nichts gelesen oder geschrieben. Nie auf Port 3001 starten.
//
// Rollen kommen aus dem Cookie `pkrolle` der Verbindung: admin (Betreiber), vip (VIP-Pass), sonst Gast.
process.env.PK_DB = ":memory:";
const path = require("path");
const http = require("http");

const BACKEND = path.resolve(__dirname, "..", "..", "..", "Backend");
const PORT = Number(process.env.PK_VIDEO_PORT) || 3366;
if (PORT === 3001) throw new Error("Port 3001 gehört dem echten Backend.");

const express = require(path.join(BACKEND, "node_modules", "express"));
const { Server } = require(path.join(BACKEND, "node_modules", "socket.io"));
const { registerPartykellerSocket } = require(path.join(BACKEND, "partykeller", "socket"));

const app = express();
// Alles unter /api gibt es hier nicht: Die Seite kommt damit zurecht (nicht angemeldet, kein Laden).
app.use("/api", (req, res) => res.status(404).json({ ok: false, error: "Video-Attrappe: keine Schnittstelle" }));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true } });

io.on("connection", (socket) => {
  const rolle = /(?:^|;\s*)pkrolle=([a-z]+)/.exec(socket.handshake.headers.cookie || "")?.[1] || "gast";
  registerPartykellerSocket(socket, io, {
    isAdmin: rolle === "admin",
    kontoId: null,
    istVip: () => rolle === "vip" || rolle === "admin",
    vipMonate: () => (rolle === "vip" ? 3 : 0),
    ladenBesitz: () => [],
  });
});

server.listen(PORT, "127.0.0.1", () => console.log(`[video-attrappe] bereit auf ${PORT}`));
