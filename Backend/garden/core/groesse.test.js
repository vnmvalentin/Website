// Tests für die feine Fruchtgröße (core/groesse.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const { wuerfleGroesse, groesseAusNorm, groesseVon, WINZLING_UNTER, RIESE_AB } = require("./groesse");

const nie = () => 1;    // Extra-Glück schlägt nie an
const immer = () => 0;  // Extra-Glück schlägt immer an
const ernteNorm = () => Math.pow(Math.random(), 1.35); // wie beim Ernten (core/economy.js)
const sizeAusNorm = (n) => Math.max(1, Math.round(1 + 49 * n));

test("Skala 1,0 bis 99,9 mit einer Nachkommastelle, monoton in norm", () => {
    assert.equal(wuerfleGroesse(0, nie), 1);
    assert.equal(wuerfleGroesse(1, nie), 99.9);
    let vorher = 0;
    for (let n = 0; n <= 1; n += 0.0005) {
        const g = wuerfleGroesse(n, nie);
        assert.ok(g >= vorher, `fällt bei norm ${n}`);
        assert.equal(Math.round(g * 10) / 10, g);
        assert.ok(g >= 1 && g <= 99.9);
        vorher = g;
    }
});

test("Logbuch-Stufen passen genau: size 1 ⇔ unter WINZLING_UNTER, size 50 ⇔ ab RIESE_AB", () => {
    for (let i = 0; i < 200_000; i++) {
        const n = Math.random();
        const g = groesseAusNorm(n);
        const s = sizeAusNorm(n);
        assert.equal(s === 1, g < WINZLING_UNTER, `norm ${n}: size ${s}, groesse ${g}`);
        assert.equal(s === 50, g >= RIESE_AB, `norm ${n}: size ${s}, groesse ${g}`);
    }
    // Direkt an den Grenzen
    assert.equal(groesseAusNorm(48.5 / 49), RIESE_AB);
    assert.ok(groesseAusNorm(48.5 / 49 - 1e-9) < RIESE_AB);
    assert.ok(groesseAusNorm(0.5 / 49) >= WINZLING_UNTER);
    assert.ok(groesseAusNorm(0.5 / 49 - 1e-9) < WINZLING_UNTER);
});

test("glatte 100 nur ganz oben und nur mit Extra-Glück", () => {
    assert.equal(wuerfleGroesse(1, immer), 100);
    assert.equal(wuerfleGroesse(1, nie), 99.9);
    assert.notEqual(wuerfleGroesse(0.9999, immer), 100, "eine 95er wird nie zur 100");
});

test("Häufigkeit: Mitte wie früher, Spitze dünn (gemeldet 04.12.: fast jede Woche 99,8/99,9)", () => {
    const N = 1_000_000;
    const werte = new Float64Array(N);
    let ab90 = 0; let ab95 = 0;
    for (let i = 0; i < N; i++) {
        const g = wuerfleGroesse(ernteNorm());
        werte[i] = g;
        if (g >= 90) ab90++;
        if (g >= 95) ab95++;
    }
    werte.sort();
    const median = werte[N / 2];
    assert.ok(median > 37 && median < 42, `Median ${median} (vorher 39,8)`);
    assert.ok(ab90 / N > 1 / 1000 && ab90 / N < 1 / 450, `ab-90-Quote 1:${Math.round(N / ab90)}`);
    assert.ok(ab95 / N < 1 / 7000, `ab-95-Quote 1:${Math.round(N / ab95)}`);
});

test("Wochenmaximum: auch 10.000 Ernten landen nicht mehr am Ende der Skala", () => {
    // Maximum aus N Ernten direkt ziehen: der größte von N gleichverteilten Werten.
    const maxAus = (N) => groesseAusNorm(Math.pow(Math.pow(Math.random(), 1 / N), 1.35));
    const L = 2000;
    let ab99 = 0; let summe = 0;
    for (let i = 0; i < L; i++) {
        const g = maxAus(10_000);
        summe += g;
        if (g >= 99) ab99++;
    }
    const mittel = summe / L;
    assert.ok(mittel > 93 && mittel < 97, `mittleres Maximum ${mittel}`);
    assert.ok(ab99 / L < 0.01, `99er-Anteil ${ab99 / L}`);
});

test("alte Stücke ohne feine Größe werden wie damals umgerechnet", () => {
    assert.equal(groesseVon({ size: 1 }), 1);
    assert.equal(groesseVon({ size: 50 }), 99.9);
    assert.equal(groesseVon({ size: 50, groesse: 85.8 }), 85.8);
    assert.equal(groesseVon({}), 1);
});
