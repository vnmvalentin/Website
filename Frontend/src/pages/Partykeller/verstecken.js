// verstecken.js — „Verstecken im Dunkeln“ (Runde 59, Nutzer 30.11.2026): Maße, Zeiten und Rechnungen, die die Seite
// braucht. Regeln und Zustand stehen im Server (Backend/partykeller/verstecken.js — VERSTECK gleich halten, der Test
// dort vergleicht). Gebaut in scene/verstecken3d.js (Tafel, Dunkelheit, Taschenlampe, Finden), angezeigt in
// ui/VersteckTafel.jsx und ui/VersteckHud.jsx. Rein, ohne three.js.

/** Siehe Backend/partykeller/verstecken.js VERSTECK (dort ist jeder Wert erklärt). */
export const VERSTECK = {
  tafel: { x: -5.6, z: 13.2 },
  nah: 3.6,
  min: 2,
  max: 16,
  verstecktMs: 45 * 1000,
  suchMs: 4 * 60 * 1000,
  endeMs: 20 * 1000,
  offenMs: 10 * 60 * 1000,
  sichtNah: 23,
  finden: { weit: 16, winkel: 0.3, ms: 600 },
  pruefen: { weit: 19, winkel: 0.8 },
  pfiffMs: 20 * 1000,
  sucher: { x: -5.6, z: 13.05, r: 0 },
  plaetze: [12.0, 11.0].flatMap((z) => [-6.6, -5.4, -4.2, -3.0, -1.8, -0.6, 0.6, 1.8].map((x) => ({ x, z, r: Math.PI }))),
};

/**
 * Die Taschenlampe (ein Spotlicht, gebaut in scene/verstecken3d.js): Stärke im Dunkeln (sie wird dort um die gesenkte
 * Belichtung angehoben), Reichweite in Metern, halber Öffnungswinkel, weicher Rand (Anteil), Abklingen mit der
 * Entfernung (Exponent). Seit Runde 70 (Nutzer 3.12.2026: „leuchtet nur, wenn man vor der Wand steht — in den Raum
 * rein leuchtet man nicht“) wie eine echte Lampe: Vorher 46 | 15 m | 0,34 | 0,45 | 1,5 — gemessen war die Mitte des
 * Bildes quer durch den Saal schwarz (Helligkeit 1 von 255), ab 10 m kam kaum noch Licht an und ab 15 m keins.
 * Gefunden wird bis finden.weit (unter der Reichweite: was weiter weg nur schwach angeleuchtet ist, sieht man, muss aber
 * näher heran); die Orte der Versteckten bekommt der Sucher bis sichtNah — so weit fällt noch sichtbar Licht hin (bei
 * 23 m gut ein Viertel der Helligkeit von 15 m), sonst stünde dort eine angeleuchtete Stelle leer.
 */
export const LAMPE = { staerke: 36, weit: 28, winkel: 0.42, rand: 0.6, abfall: 0.6 };

/** Die Tafel selbst an der Vorderwand (Innenseite bei z ≈ 14): Mitte, Breite, Höhe der Unterkante und der Fläche. */
export const TAFEL = { x: VERSTECK.tafel.x, z: 13.92, breit: 2.2, unten: 0.95, hoch: 1.5 };

/** Läuft eine Runde (Licht aus)? v = Saalstand.versteck */
export const laeuft = (v) => !!v && (v.phase === "verstecken" || v.phase === "suchen");

/** Rolle von id im Stand v: "sucher" | "versteckt" | "gefunden" | "dabei" | null. */
export function rolle(v, id) {
  if (!v || !Array.isArray(v.leute) || !v.leute.includes(id)) return null;
  if (!laeuft(v)) return "dabei";
  if (id === v.sucher) return "sucher";
  return (v.gefunden || []).includes(id) ? "gefunden" : "versteckt";
}

/**
 * Ist die laufende Runde für id „an“ — spielt id mit (sucht, ist versteckt oder schon gefunden und schaut zu)?
 * Nur dann wird es im eigenen Bild dunkel, nur dann sieht man Taschenlampe, Ringe, Pfiffe und die Anzeige oben
 * (Runde 61, Nutzer 2.12.2026: „es könnte alle beeinflussen, die nicht dran teilnehmen“ — alle anderen sehen und
 * hören den Club unverändert).
 */
export const dabei = (v, id) => laeuft(v) && Array.isArray(v.leute) && v.leute.includes(id);

/** Ist id gerade versteckt (macht mit, sucht nicht, noch nicht gefunden, Runde läuft)? */
export const versteckt = (v, id) => rolle(v, id) === "versteckt";

/** Wie viele sind noch versteckt, von wie vielen? */
export function stand(v) {
  if (!v) return { noch: 0, von: 0 };
  const von = v.leute.filter((id) => id !== v.sucher).length;
  return { noch: von - (v.gefunden || []).length, von };
}

/** Restzeit der Phase in ganzen Sekunden (jetzt = Serverzeit in ms). */
export const restSek = (v, jetzt) => (v ? Math.max(0, Math.ceil((v.bis - jetzt) / 1000)) : 0);

/** 125 → "2:05" */
export const uhr = (sek) => `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, "0")}`;

/**
 * Liegt der Punkt (x, y, z) im Lichtkegel einer Lampe bei (lx, ly, lz), die nach `r` (Drehung wie die Figuren: 0 = +z)
 * und `n` (Neigung, nach oben positiv) leuchtet? weit/winkel wie VERSTECK.finden. → Abstand oder −1
 */
export function imKegel(lx, ly, lz, r, n, x, y, z, weit = VERSTECK.finden.weit, winkel = VERSTECK.finden.winkel) {
  const dx = x - lx;
  const dy = y - ly;
  const dz = z - lz;
  const d = Math.hypot(dx, dy, dz);
  if (d > weit || d < 0.01) return d < 0.01 ? 0 : -1;
  const cn = Math.cos(n);
  const rx = Math.sin(r) * cn;
  const ry = Math.sin(n);
  const rz = Math.cos(r) * cn;
  const cos = (dx * rx + dy * ry + dz * rz) / d;
  return cos >= Math.cos(winkel) ? d : -1;
}

/** Wer war in der Runde am mutigsten (meiste Pfiffe)? → { id, zahl } oder null */
export function mutigster(v) {
  let best = null;
  for (const [id, n] of Object.entries(v?.pfiffe || {})) if (n > 0 && (!best || n > best.zahl)) best = { id: Number(id), zahl: n };
  return best;
}
