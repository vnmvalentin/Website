// engine/bildLaden.js
//
// Bilder laden mit Nachholen. Die Farm fordert beim Betreten einer Welt mehrere
// hundert Bilder auf einmal an. Weist der Server einen Teil davon ab (429, zu
// viele Anfragen auf einmal) oder reißt die Verbindung kurz ab, blieb das Bild
// bisher bis zum Neuladen der Seite leer: der Renderer merkte sich den Fehler
// für immer.
//
// Fehlgeschlagene Bilder kommen deshalb in EINE gemeinsame Warteschlange, die sie
// langsam nacheinander neu anfordert. Jedes Bild einzeln mit eigener Wartezeit
// neu zu laden, würde nur dieselbe Flut ein paar Sekunden später wiederholen.

const NACHHOL_START_MS = 1000;  // dem Server Luft lassen, bevor das Nachholen beginnt
const NACHHOL_ABSTAND_MS = 90;  // rund 11 Bilder je Sekunde
const MAX_NACHHOLEN = 4;        // danach gilt das Bild als fehlend (z. B. echte 404)

/** Adresse → Bilder, die auf einen neuen Versuch warten (Vorlader und Renderer teilen sich die Adresse). */
const wartend = new Map();
let timer = null;

function naechstes() {
    timer = null;
    const erster = wartend.entries().next();
    if (erster.done) return;
    const [url, bilder] = erster.value;
    wartend.delete(url);
    for (const img of bilder) {
        // onerror ist weg, wenn der Renderer das Bild inzwischen entsorgt hat
        if (img.onerror) img.src = url;
    }
    if (wartend.size) timer = setTimeout(naechstes, NACHHOL_ABSTAND_MS);
}

function einreihen(url, img) {
    let bilder = wartend.get(url);
    if (!bilder) {
        bilder = new Set();
        wartend.set(url, bilder);
    }
    bilder.add(img);
    if (timer === null) timer = setTimeout(naechstes, NACHHOL_START_MS);
}

/**
 * Lädt ein Bild und holt es bei einem Fehler bis zu MAX_NACHHOLEN-mal nach.
 * `onload` kommt, sobald es da ist; `onerror` erst, wenn auch das Nachholen
 * gescheitert ist. Wer schon den ersten Fehlschlag mitbekommen will, hängt
 * sich mit addEventListener("error") an das zurückgegebene Bild.
 */
export function ladeBild(url, { onload, onerror } = {}) {
    const img = new Image();
    let nachgeholt = 0;
    img.onload = () => onload?.(img);
    const beiFehler = () => {
        if (nachgeholt >= MAX_NACHHOLEN) {
            onerror?.(img);
            return;
        }
        // Ein Bild verrät nicht, WARUM es scheiterte. Kurz nachfragen: gibt es die Datei
        // gar nicht (404 — manche Bilder sind bewusst optional, der Renderer weicht dann
        // aus), ist Nachholen sinnlos und füllt nur die Konsole. Alles andere (429,
        // Serverfehler, Verbindung weg) wird nachgeholt.
        fetch(url, { method: "HEAD", cache: "no-store" })
            .then((antwort) => antwort.status === 404 || antwort.status === 410)
            .catch(() => false)
            .then((gibtEsNicht) => {
                if (img.onerror !== beiFehler) return; // inzwischen entsorgt
                if (gibtEsNicht) {
                    onerror?.(img);
                    return;
                }
                nachgeholt += 1;
                einreihen(url, img);
            });
    };
    img.onerror = beiFehler;
    img.src = url;
    return img;
}
