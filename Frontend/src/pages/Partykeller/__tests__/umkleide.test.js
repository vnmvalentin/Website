// Umkleide (Runde 53): Stand eines Stücks (frei / kaufen / VIP / Ort) und das Zufalls-Outfit
import { test } from "node:test";
import assert from "node:assert/strict";
import { stueckStand, zufallsOutfit, ZUFALL_GRUPPEN } from "../umkleide.js";
import { GRUPPEN, LADEN, TEILE, sauberTeile } from "../teile.js";

// irgendein Laden-Stück mit Kronkorken-Preis, eins im VIP-Pass, ein altes VIP-Stück
const [kaufPlatz, kaufNr] = (() => {
  for (const [platz, stuecke] of Object.entries(LADEN)) for (const [nr, s] of Object.entries(stuecke)) if (!s.vip) return [platz, Number(nr)];
  return [null, 0];
})();
const [vipPlatz, vipNr] = (() => {
  for (const [platz, stuecke] of Object.entries(LADEN)) for (const [nr, s] of Object.entries(stuecke)) if (s.vip) return [platz, Number(nr)];
  return [null, 0];
})();

test("Stand: Laden-Stück ohne Besitz ist zu kaufen, mit Besitz frei; der Betreiber trägt alles", () => {
  const s = LADEN[kaufPlatz][kaufNr];
  assert.equal(stueckStand(kaufPlatz, kaufNr, { besitz: new Set(), vip: false, admin: false }).art, "kaufen");
  assert.equal(stueckStand(kaufPlatz, kaufNr, { besitz: new Set(), vip: false, admin: false }).preis, s.preis);
  assert.equal(stueckStand(kaufPlatz, kaufNr, { besitz: new Set([s.id]), vip: false, admin: false }).art, "frei");
  assert.equal(stueckStand(kaufPlatz, kaufNr, { besitz: new Set(), vip: false, admin: true }).art, "frei");
});

test("Stand: im VIP-Pass enthaltene Stücke sind mit Pass frei, ohne zu kaufen; alte VIP-Stücke brauchen den Pass", () => {
  if (vipPlatz) {
    assert.equal(stueckStand(vipPlatz, vipNr, { besitz: new Set(), vip: true, admin: false }).art, "frei");
    const ohne = stueckStand(vipPlatz, vipNr, { besitz: new Set(), vip: false, admin: false });
    assert.equal(ohne.art, "kaufen");
    assert.equal(ohne.vip, true);
  }
  // Goldene Sonnenbrille (Brille 3) ist ein altes VIP-Stück
  assert.equal(stueckStand("brille", 3, { besitz: new Set(), vip: false, admin: false }).art, "vip");
  assert.equal(stueckStand("brille", 3, { besitz: new Set(), vip: true, admin: false }).art, "frei");
  // Kippe (Hand 8) gibt es nur am Aschenbecher
  assert.equal(stueckStand("ding", 8, { besitz: new Set(), vip: true, admin: true }).art, "ort");
});

test("Zufall: nur erlaubte Stücke, nur Kleidung — Hand, Spaßteile und Effekte bleiben, wie sie sind", () => {
  const vorher = { ...sauberTeile({}), ding: 2, brust: 1, aura: 1 };
  const darf = (platz, nr) => nr % 2 === 1; // nur ungerade Nummern „besessen“
  let z = 0;
  const zufall = () => {
    z = (z * 9301 + 49297) % 233280;
    return z / 233280;
  };
  for (let runde = 0; runde < 40; runde += 1) {
    const aus = zufallsOutfit(vorher, darf, zufall);
    assert.deepEqual([aus.ding, aus.brust, aus.aura], [2, 1, 1]);
    for (const g of GRUPPEN) {
      if (!ZUFALL_GRUPPEN.has(g.name)) continue;
      for (const [platz] of g.plaetze) {
        assert.ok(aus[platz] === 0 || (darf(platz, aus[platz]) && aus[platz] <= TEILE[platz].length), `${platz} = ${aus[platz]}`);
      }
    }
  }
  // ohne erlaubte Stücke bleibt alles leer
  const leer = zufallsOutfit(vorher, () => false, zufall);
  assert.equal(leer.schuhe, 0);
});
