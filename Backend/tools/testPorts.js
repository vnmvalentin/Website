// tools/testPorts.js — wird vor jedem Test geladen (tools/test.js setzt es über NODE_OPTIONS).
//
// Viele Tests starten einen kleinen Server auf einem Zufalls-Port (listen(0)) und rufen ihn mit fetch auf. Nodes fetch
// verweigert aber eine feste Liste von Ports mit „bad port“ (6000, 6667, 5060 …). Wo das Betriebssystem Zufalls-Ports ab
// 1024 vergibt (Windows mit Hyper-V/WSL), erwischt ein Test gelegentlich einen davon und schlägt ohne eigenen Fehler
// fehl — so am 22.11.2026 beim Deploy (seedRunners/levelsRoutes.test.js, „TypeError: fetch failed … bad port“).
//
// Abhilfe an einer Stelle statt in 29 Testdateien: Bekommt ein Server bei listen(0) einen gesperrten Port, schließt er
// wieder und lauscht noch einmal, bevor der Aufrufer davon erfährt.
const net = require('net');

// Ports ab 1024, die fetch (undici) ablehnt
const GESPERRT = new Set([1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080]);

const original = net.Server.prototype.listen;
net.Server.prototype.listen = function listen(...args) {
  const port = typeof args[0] === 'object' && args[0] !== null ? args[0].port : args[0];
  if (port !== 0) return original.apply(this, args);
  const fertig = typeof args[args.length - 1] === 'function' ? args.pop() : null;
  let versuche = 0;
  const pruefen = () => {
    if (GESPERRT.has(this.address()?.port) && versuche < 5) {
      versuche += 1;
      this.close(() => {
        this.once('listening', pruefen);
        original.apply(this, args);
      });
      return;
    }
    fertig?.call(this);
  };
  this.once('listening', pruefen);
  return original.apply(this, args);
};

module.exports = { GESPERRT };
