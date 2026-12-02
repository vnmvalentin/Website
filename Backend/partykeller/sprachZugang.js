// partykeller/sprachZugang.js — Zugangsdaten für den Sprachchat: über welchen Vermittler der Ton läuft.
//
// Der Ton der Leute läuft NICHT direkt von Browser zu Browser (dabei sähe jeder die IP-Adresse der anderen), sondern
// immer über einen eigenen Vermittler (TURN-Server, coturn) auf diesem Server. Der Browser bekommt dafür kurzlebige
// Zugangsdaten: Name = Ablaufzeit + Kennung, Kennwort = HMAC-SHA1 darüber mit einem Geheimnis, das nur dieser Server
// und der Vermittler kennen (coturn: `use-auth-secret`). Einrichtung: Backend/deploy/sprachchat-turn.md.
//
// Umgebungsvariablen (Server-.env):
//   PK_TURN_HOST      Adresse des Vermittlers, z. B. turn.example.de — ohne sie gibt es keinen Sprachchat
//   PK_TURN_SECRET    das gemeinsame Geheimnis (wie `static-auth-secret` in turnserver.conf)
//   PK_SPRACH_DIREKT  „1“ nur zum Entwickeln am eigenen Rechner: ohne Vermittler, direkt (nie auf dem Server setzen!)
const crypto = require("crypto");

const GILT_S = 6 * 3600; // so lange gelten die Zugangsdaten

/** @returns {(kennung: string, jetzt: number) => ({ iceServers: object[], nurRelay: boolean } | null)} */
function baueSprachZugang(env = process.env) {
  return (kennung, jetzt) => {
    const host = String(env.PK_TURN_HOST || "").trim();
    const secret = String(env.PK_TURN_SECRET || "");
    if (host && secret) {
      const username = `${Math.floor(jetzt / 1000) + GILT_S}:${kennung}`;
      const credential = crypto.createHmac("sha1", secret).update(username).digest("base64");
      return {
        iceServers: [{ urls: [`turn:${host}:3478?transport=udp`, `turn:${host}:3478?transport=tcp`, `turns:${host}:5349?transport=tcp`], username, credential }],
        nurRelay: true, // der Browser darf NUR über den Vermittler verbinden
      };
    }
    if (env.PK_SPRACH_DIREKT === "1") return { iceServers: [], nurRelay: false };
    return null;
  };
}

module.exports = { baueSprachZugang, GILT_S };
