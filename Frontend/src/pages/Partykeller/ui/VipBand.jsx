// ui/VipBand.jsx — goldenes Band „VIP“ schräg über der oberen rechten Ecke von allem, was nur mit VIP-Pass geht
// (Runde 63, Nutzer 2.12.2026: „bei Sachen, die nur für VIP sind, so ein kleines VIP-Abzeichen oder Band dran — beim
// DJ-Pult sehen Nicht-VIPs die Effekte trotzdem, aber mit VIP-Band an der Ecke oder einem VIP-Schloss“).
//
// Ein Bauteil für Tablet, Umkleide und Menü, damit es überall gleich aussieht. Alle sehen das Band — wer den Pass hat,
// sieht so, was er ihm bringt; ohne Pass steht zusätzlich ein Schloss darin. Der Knopf selbst bleibt ohne Pass
// anklickbar und sagt dann, wo es den Pass gibt (die Stelle, die das Band einsetzt, kümmert sich darum).
// Das Elternelement braucht nichts: Die Styles (Spieleabend/ui/theme.css, „VIP-Band“) machen es per :has() zum Bezug.
import React from "react";
import { Lock } from "lucide-react";

/** zu: man hat den Pass nicht (Schloss im Band); klein: für Knöpfe unter ~60 px Höhe. */
export default function VipBand({ zu = false, klein = false }) {
  return (
    <span className={`pk-vipband${klein ? " klein" : ""}`} aria-hidden="true">
      <span>
        {zu && <Lock size={10} strokeWidth={3} />}
        VIP
      </span>
    </span>
  );
}
