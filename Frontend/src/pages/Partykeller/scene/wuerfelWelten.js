// scene/wuerfelWelten.js — die Welten des Illusionswürfels als EIN Shader (Runde 61, 2.12.2026). Der Trick, der aus
// sechs Bildschirmen einen Blick in eine Welt macht: Jeder Bildpunkt einer Wand rechnet den Sehstrahl vom Auge des
// Betrachters durch diesen Punkt (rd) und fragt die Welt, was in dieser Richtung liegt. Dadurch passen Wände, Decke und
// Boden an jeder Kante zusammen, und wer läuft, sieht nahe Dinge (Meeresgrund, Wolkendecke, Tunnelwand) gegen ferne
// wandern — die Flächen selbst verschwinden. ro = Auge relativ zur Mitte des Würfels (Meter).
// Nie weiß: Am Ende wird jede Farbe gedeckelt, die Sonnen sind kleine Scheiben (Nutzer: „niemanden flashbangen“).
// Reihenfolge der Welten wie ../wuerfel.js WELTEN: 0 Tiefsee, 1 Weltraum, 2 Wolkenmeer, 3 Hyperraum, 4 Lava.

export const WELT_VERTEX = `
varying vec3 vWelt;
varying vec3 vNorm;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWelt = w.xyz;
  vNorm = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const weltFragment = (low) => `
#define OKT ${low ? 3 : 4}
uniform float uZeit, uHell, uWelt, uWeltVor, uMix, uKick, uBass, uAussen, uFahrt, uRuhig, uDecken;
uniform vec3 uMitte, uA, uB;
varying vec3 vWelt;
varying vec3 vNorm;

float h11(float p) { return fract(sin(p * 127.1 + 11.3) * 43758.5453); }
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n2(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float n3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 0.0)), h31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(h31(i + vec3(0.0, 0.0, 1.0)), h31(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 1.0)), h31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm2(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < OKT; i++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}
float zacke(float x, float k) { return pow(1.0 - abs(fract(x) * 2.0 - 1.0), k); }
// Lichtnetz wie am Grund eines Beckens: helle Linien, wo zwei wandernde Rauschfelder gleich hoch sind
float netz(vec2 p, float t) {
  float a = n2(p + vec2(t * 0.3, t * 0.11));
  float b = n2(p * 1.07 + vec2(-t * 0.21, t * 0.27) + 5.0);
  return pow(clamp(1.0 - abs(a - b) * 4.5, 0.0, 1.0), 5.0);
}

// ── 0 Tiefsee: Lichtnetz der Oberfläche 26 m über einem, Meeresgrund 16 m darunter, Sonnenstrahlen, ein Wal im Dunst ──
vec3 tiefsee(vec3 ro, vec3 rd) {
  float y = rd.y;
  vec3 col = mix(vec3(0.0, 0.14, 0.24), vec3(0.08, 0.46, 0.56), smoothstep(0.0, 1.0, y));
  col = mix(col, vec3(0.003, 0.03, 0.07), smoothstep(0.15, -0.85, y) * 0.92);
  if (y > 0.02) {
    float t = (26.0 - ro.y) / y;
    vec2 q = ro.xz + rd.xz * t;
    float nah = exp(-t * 0.011);
    col += vec3(0.45, 0.85, 0.8) * netz(q * 0.085, uZeit * 0.55) * nah * 0.6 * smoothstep(0.02, 0.3, y);
    col += vec3(0.25, 0.5, 0.46) * smoothstep(0.72, 1.0, y) * 0.3; // das helle Fenster senkrecht über einem
  }
  // Sonnenstrahlen: fallen von oben schräg durch das Wasser, wandern langsam
  float st = n2(vec2(rd.x / (abs(y) + 0.4) * 2.4 + uZeit * 0.045, rd.z / (abs(y) + 0.4) * 2.4 - uZeit * 0.02));
  col += vec3(0.2, 0.5, 0.5) * pow(st, 3.0) * smoothstep(-0.35, 0.6, y) * (0.5 + 0.25 * uRuhig);
  if (y < -0.02) {
    float t = (-16.0 - ro.y) / y;
    vec2 q = ro.xz + rd.xz * t;
    float d = fbm2(q * 0.07);
    float riffel = sin(q.x * 1.3 + d * 9.0) * 0.5 + 0.5;
    vec3 grund = mix(vec3(0.04, 0.12, 0.15), vec3(0.15, 0.29, 0.27), d) * (0.75 + 0.25 * riffel);
    grund += vec3(0.24, 0.48, 0.42) * netz(q * 0.15, uZeit * 0.6) * 0.5;
    grund = mix(grund, vec3(0.008, 0.035, 0.05), smoothstep(0.58, 0.72, fbm2(q * 0.033 + 7.0))); // Felsen, Seegras
    col = mix(grund, col, 1.0 - exp(-t * 0.026));
  }
  // der Wal: ein dunkler Schatten, der in einer Minute einmal rundum zieht
  float wa = uZeit * 0.035 + 1.0;
  vec3 wr = normalize(vec3(cos(wa), -0.06 + 0.08 * sin(uZeit * 0.05), sin(wa)));
  vec3 wt = normalize(vec3(-sin(wa), 0.0, cos(wa)));
  vec3 wu = cross(wr, wt);
  float nahe = dot(rd, wr);
  if (nahe > 0.7) {
    float du = dot(rd, wt) / nahe, dv = dot(rd, wu) / nahe;
    dv -= 0.02 * sin(du * 9.0 - uZeit * 0.9); // der Leib biegt sich im Schwimmen
    float leib = length(vec2((du + 0.03) / 0.33, dv / (0.085 * (1.0 - 0.45 * smoothstep(-0.05, -0.33, du)))));
    float fluke = length(vec2((du + 0.36) / 0.05, dv / 0.11));
    float flosse = length(vec2((du - 0.1) / 0.07, (dv + 0.09) / 0.03));
    float m = smoothstep(1.05, 0.9, min(leib, min(fluke, flosse)));
    col = mix(col, col * 0.3 + vec3(0.0, 0.01, 0.02), m * 0.85);
  }
  return col;
}

// ── 1 Weltraum: Sterne, Nebel, ein Planet tief unter einem (mit Wolken, Nachtseite und Lichtsaum), die Sonne ──
vec3 weltraum(vec3 ro, vec3 rd) {
  vec3 col = vec3(0.004, 0.005, 0.014);
  float nb = n3(rd * 2.6 + vec3(0.0, uZeit * 0.004, 3.0)) * 0.72 + n3(rd * 7.0 + 5.0) * 0.28;
  col += mix(vec3(0.3, 0.05, 0.42), vec3(0.03, 0.24, 0.46), n3(rd * 1.4 + 9.0)) * pow(nb * 1.15, 3.0) * 0.8;
  for (int i = 0; i < 2; i++) {
    float gr = i == 0 ? 95.0 : 38.0;
    vec3 g = rd * gr + float(i) * 13.7;
    vec3 id = floor(g);
    float h = h31(id);
    vec3 f = fract(g) - 0.5 - (vec3(h, fract(h * 7.3), fract(h * 13.1)) - 0.5) * 0.5;
    float s = step(i == 0 ? 0.9 : 0.955, h) * smoothstep(i == 0 ? 0.2 : 0.14, 0.0, length(f));
    col += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.85, 0.7), fract(h * 31.0)) * s * (0.55 + 0.45 * sin(uZeit * (1.0 + h * 4.0) + h * 50.0)) * (i == 0 ? 0.8 : 1.3);
  }
  vec3 sonne = normalize(vec3(0.62, 0.3, -0.72));
  // der Planet: Mitte 430 m schräg unter dem Würfel, Halbmesser 360 m — er füllt den Blick nach unten
  vec3 pc = vec3(-70.0, -430.0, -260.0);
  float pr = 360.0;
  vec3 oc = ro - pc;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - pr * pr;
  float disk = b * b - c;
  if (disk > 0.0 && -b - sqrt(disk) > 0.0) {
    vec3 n = normalize(oc + rd * (-b - sqrt(disk)));
    float w = uZeit * 0.012; // er dreht sich unter einem weg
    vec3 nr = vec3(n.x * cos(w) - n.z * sin(w), n.y, n.x * sin(w) + n.z * cos(w));
    float land = smoothstep(0.5, 0.56, n3(nr * 3.2) * 0.65 + n3(nr * 7.5) * 0.35);
    vec3 boden = mix(vec3(0.02, 0.1, 0.3), mix(vec3(0.1, 0.24, 0.1), vec3(0.32, 0.26, 0.16), n3(nr * 5.0 + 4.0)), land);
    float wolke = smoothstep(0.5, 0.72, n3(nr * 5.5 + vec3(uZeit * 0.01, 0.0, 0.0)) * 0.6 + n3(nr * 13.0) * 0.4);
    boden = mix(boden, vec3(0.85, 0.88, 0.92), wolke * 0.85);
    float tag = clamp(dot(n, sonne) * 1.3 + 0.12, 0.0, 1.0);
    vec3 nacht = vec3(1.0, 0.72, 0.35) * step(0.72, n3(nr * 60.0)) * land * (1.0 - wolke) * 0.5; // Städte auf der Nachtseite
    col = boden * (0.015 + tag * 0.9) + nacht * (1.0 - smoothstep(0.0, 0.25, tag));
    float saum = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    col += vec3(0.2, 0.5, 1.0) * saum * (0.15 + 0.85 * tag);
  } else {
    // Lichtsaum der Lufthülle über dem Rand des Planeten
    float ab = sqrt(max(dot(oc, oc) - b * b, 0.0)) - pr;
    if (b < 0.0) col += vec3(0.12, 0.35, 0.9) * exp(-max(ab, 0.0) * 0.09) * 0.45;
    float sd = max(dot(rd, sonne), 0.0);
    col += vec3(1.0, 0.86, 0.6) * (pow(sd, 900.0) * 0.95 + pow(sd, 40.0) * 0.16);
    // ein kleiner Mond
    vec3 mc = vec3(-230.0, 140.0, 330.0); // (der Sonne gegenüber: so sieht man seine helle Seite)
    vec3 om = ro - mc;
    float bm = dot(om, rd);
    float dm = bm * bm - (dot(om, om) - 38.0 * 38.0);
    if (dm > 0.0 && bm < 0.0) {
      vec3 n = normalize(om + rd * (-bm - sqrt(dm)));
      col = vec3(0.5, 0.48, 0.45) * (0.4 + 0.6 * n3(n * 6.0)) * clamp(dot(n, sonne), 0.0, 1.0) + vec3(0.006);
    }
  }
  return col;
}

// ── 2 Wolkenmeer: Sonnenaufgang hinter dem DJ, eine Wolkendecke 9 m unter den Füßen, Schleier hoch darüber ──
vec3 wolken(vec3 ro, vec3 rd) {
  float y = rd.y;
  vec3 sonne = normalize(vec3(-0.18, 0.09, -1.0));
  vec3 hor = vec3(0.98, 0.5, 0.27);
  vec3 col = mix(hor, vec3(0.08, 0.15, 0.4), pow(smoothstep(-0.05, 0.85, y), 0.55));
  float sd = max(dot(rd, sonne), 0.0);
  col += vec3(1.0, 0.55, 0.25) * pow(sd, 7.0) * 0.3;
  vec3 dunst = col;
  col += vec3(1.0, 0.86, 0.6) * pow(sd, 500.0) * 0.8;
  if (y > 0.03) {
    float t = (90.0 - ro.y) / y;
    vec2 q = ro.xz + rd.xz * t;
    float ci = smoothstep(0.45, 0.8, fbm2(q * vec2(0.006, 0.016) + uZeit * 0.004));
    col = mix(col, vec3(1.0, 0.7, 0.58), ci * 0.4 * smoothstep(0.03, 0.3, y));
  }
  // Wolkentürme am Horizont, von hinten beleuchtet
  float az = atan(rd.x, rd.z);
  float turm = 0.015 + 0.13 * fbm2(vec2(az * 2.6, 3.0)) * (0.6 + 0.4 * n2(vec2(az * 9.0, 1.0)));
  float tm = smoothstep(turm, turm - 0.02, y) * step(-0.02, y);
  col = mix(col, mix(vec3(0.34, 0.2, 0.3), vec3(1.0, 0.62, 0.42), pow(sd, 3.0)), tm * 0.9);
  if (y < -0.01) {
    float t = (-9.0 - ro.y) / y;
    vec2 q = ro.xz + rd.xz * t + vec2(uZeit * 0.9, uZeit * 0.25);
    float d = fbm2(q * 0.045) * 0.7 + fbm2(q * 0.12 + 3.0) * 0.3;
    float licht = clamp((d - fbm2((q + sonne.xz * 5.0) * 0.045) * 0.7 - fbm2((q + sonne.xz * 5.0) * 0.12 + 3.0) * 0.3) * 3.2 + 0.5, 0.0, 1.0);
    vec3 wk = mix(vec3(0.27, 0.19, 0.36), vec3(1.0, 0.7, 0.5), licht);
    wk = mix(wk, vec3(0.14, 0.12, 0.3), smoothstep(0.5, 0.3, d) * 0.6); // Täler zwischen den Wolken: blauer Schatten
    col = mix(wk, dunst, 1.0 - exp(-t * 0.009));
  }
  return col;
}

// ── 3 Hyperraum: eine Röhre von 15 m Halbmesser, durch die man auf den DJ zurast — Ringe im Takt, Lichtbahnen ──
vec3 hyperraum(vec3 ro, vec3 rd) {
  vec3 uC = clamp(uA.gbr * 0.6 + uB.brg * 0.6, 0.0, 1.0);
  float aa = dot(rd.xy, rd.xy) + 1e-4;
  float bb = dot(ro.xy, rd.xy);
  float cc = dot(ro.xy, ro.xy) - 225.0;
  float t = (-bb + sqrt(max(bb * bb - aa * cc, 0.0))) / aa;
  vec3 hit = ro + rd * t;
  float winkel = atan(hit.y, hit.x) + uZeit * 0.05;
  float v = hit.z + uFahrt;
  float fern = exp(-t * 0.012);
  float ring = zacke(v / 14.0, 9.0) * (0.55 + 0.75 * uKick);
  float spalte = floor(winkel / 6.2831853 * 26.0);
  float h = h11(spalte);
  float bahn = smoothstep(9.0 + 22.0 * h, 0.0, mod(v * (1.0 + h) + h * 60.0, 46.0 + 30.0 * h)) * step(0.3, h) * zacke(winkel / 6.2831853 * 26.0, 1.4);
  float tafel = max(step(0.97, fract(winkel / 6.2831853 * 26.0)), step(0.985, fract(v / 3.5))) * 0.07;
  vec3 farbe = h < 0.55 ? mix(uA, uB, h * 1.8) : mix(uB, uC, (h - 0.55) * 2.2);
  vec3 col = vec3(0.004, 0.004, 0.012) + (farbe * bahn * 1.25 + mix(uA, uB, fract(floor(v / 14.0) * 0.37)) * ring + uB * tafel) * fern * (0.75 + 0.35 * uRuhig);
  // der Fluchtpunkt vorn glimmt in der Farbe der Stimmung (hinten bleibt es dunkel)
  col += mix(uA, uB, 0.5) * pow(max(-rd.z, 0.0), 26.0) * 0.4;
  return col;
}

// ── 4 Lava: ein See aus Glut 5 m unter den Füßen, Risse wandern, Höhlendecke darüber, Glutfälle an den fernen Wänden ──
vec3 lava(vec3 ro, vec3 rd) {
  float y = rd.y;
  vec3 dunst = vec3(0.115, 0.022, 0.006);
  vec3 col = dunst;
  if (y < -0.01) {
    float t = (-5.0 - ro.y) / y;
    vec2 q = ro.xz + rd.xz * t;
    vec2 fl = q * 0.11 + vec2(uZeit * 0.018, uZeit * 0.007);
    float a = n2(fl + n2(fl * 2.0 + uZeit * 0.05) * 0.8);
    float b = n2(fl * 1.9 + 11.0);
    float riss = pow(clamp(1.0 - abs(a - b) * 5.0, 0.0, 1.0), 3.0);
    vec3 la = vec3(0.045, 0.014, 0.01) * (0.5 + fbm2(q * 0.3)) + vec3(1.0, 0.3, 0.035) * riss * (0.75 + 0.35 * uRuhig) + vec3(0.85, 0.1, 0.0) * pow(a, 3.0) * 0.55;
    col = mix(la, dunst, 1.0 - exp(-t * 0.018));
  } else if (y > 0.01) {
    float t = (18.0 - ro.y) / y;
    vec2 q = ro.xz + rd.xz * t;
    float f = fbm2(q * 0.11);
    vec3 fels = vec3(0.045, 0.028, 0.026) * (0.35 + f) + vec3(0.34, 0.07, 0.015) * f * f;
    col = mix(fels, dunst, 1.0 - exp(-t * 0.02));
  }
  float az = atan(rd.x, rd.z);
  float fall = pow(zacke(az * 1.9 + 0.3, 1.0), 26.0) * smoothstep(-0.2, -0.02, y) * smoothstep(0.42, 0.05, y);
  col += vec3(1.0, 0.34, 0.04) * fall * (0.45 + 0.55 * n2(vec2(az * 40.0, y * 14.0 + uZeit * 1.6))) * 0.85;
  return col;
}

vec3 welt(float w, vec3 ro, vec3 rd) {
  if (w < 0.5) return tiefsee(ro, rd);
  if (w < 1.5) return weltraum(ro, rd);
  if (w < 2.5) return wolken(ro, rd);
  if (w < 3.5) return hyperraum(ro, rd);
  return lava(ro, rd);
}

void main() {
  vec3 p = vWelt;
  // außen: grobe Leuchtpunkte — man sieht von draußen, welche Welt läuft, wie durch ein Gitter
  if (uAussen > 0.5) p = (floor(p / 0.16) + 0.5) * 0.16;
  vec3 rd = normalize(p - cameraPosition);
  vec3 ro = cameraPosition - uMitte;
  vec3 col = vec3(0.0);
  if (uHell > 0.001) {
    col = welt(uWelt, ro, rd);
    if (uMix < 0.999) {
      // Sprung in die nächste Welt: sie frisst sich in Schlieren durch die alte
      float m = smoothstep(uMix * 1.5 - 0.5, uMix * 1.5, n3(rd * 2.4 + 4.0) * 0.75 + (rd.z * 0.5 + 0.5) * 0.25);
      col = mix(col, welt(uWeltVor, ro, rd), m);
    }
  }
  // solange die Welt noch nicht läuft: dunkle Tafeln, ein Lichtband fährt hoch
  vec3 tafel = vec3(0.006, 0.007, 0.012) + mix(uA, uB, 0.5) * (max(step(0.985, fract(vWelt.x / 1.2 + 0.5)), max(step(0.985, fract(vWelt.y / 1.2)), step(0.985, fract(vWelt.z / 1.2 + 0.5)))) * 0.1 + zacke(vWelt.y / 7.0 - uZeit * 0.5, 40.0) * 0.5);
  col = mix(tafel, min(col, vec3(0.96)), uHell);
  if (uAussen > 0.5) {
    vec3 g = (fract(vWelt / 0.16) - 0.5) * (1.0 - abs(normalize(vNorm)));
    col *= 0.9 * smoothstep(0.48, 0.2, length(g));
  }
  gl_FragColor = vec4(col, uDecken);
  #include <colorspace_fragment>
}`;

// ── Dinge im Würfel (Fische, Felsbrocken, Vögel, Lichtsplitter): ein Shader, beleuchtet aus der Welt, nicht vom Saal ──
export const DING_VERTEX = `
attribute float aPhase;
uniform float uZeit, uWackel, uSchlag;
varying vec3 vN;
varying vec3 vFarbe;
varying vec3 vOrt;
void main() {
  vec3 p = position;
  // Fisch: der Leib schlängelt nach hinten stärker; Vogel: die Flügelspitzen schlagen
  p.x += sin(uZeit * 9.0 + aPhase * 6.28 + p.z * 4.0) * uWackel * (0.25 + smoothstep(0.2, -0.6, p.z));
  p.y += abs(p.x) * sin(uZeit * 7.0 + aPhase * 6.28) * uSchlag;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vFarbe = instanceColor;
  vOrt = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const DING_FRAGMENT = `
uniform vec3 uSonne, uLicht, uSchatten, uNebel, uGlut;
uniform float uSicht, uNebelDichte, uSelbst;
varying vec3 vN;
varying vec3 vFarbe;
varying vec3 vOrt;
void main() {
  vec3 n = normalize(vN);
  float d = clamp(dot(n, uSonne) * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = vFarbe * mix(uSchatten, uLicht, d * d) + uGlut * pow(max(-n.y, 0.0), 2.0) + vFarbe * uSelbst;
  float fern = 1.0 - exp(-distance(vOrt, cameraPosition) * uNebelDichte);
  col = mix(col, uNebel, fern);
  gl_FragColor = vec4(min(col, vec3(0.95)), uSicht);
  #include <colorspace_fragment>
}`;

// ── Schwebeteilchen (Luftblasen, Sternenstaub, Wolkenfetzen, Funken, Glut): ziehen durch den Kasten und kommen auf der
// anderen Seite wieder herein ──
export const STAUB_VERTEX = `
attribute vec3 aStart;
attribute float aZufall;
uniform float uZeit, uGroesse, uTaumel, uHoehe;
uniform vec3 uZug, uMin, uSpanne;
varying float vZ;
void main() {
  vec3 q = aStart * uSpanne + uZug * uZeit * (0.6 + 0.8 * aZufall);
  q.x += sin(uZeit * (0.5 + aZufall) + aZufall * 40.0) * uTaumel;
  q.z += cos(uZeit * (0.4 + aZufall * 0.7) + aZufall * 70.0) * uTaumel;
  vec3 p = mod(q, uSpanne) + uMin;
  vZ = aZufall;
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
  gl_PointSize = uGroesse * (0.45 + aZufall) * uHoehe / max(0.5, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;

export const STAUB_FRAGMENT = `
uniform vec3 uFarbe;
uniform float uSicht, uRing, uFlimmer, uZeit;
varying float vZ;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float voll = smoothstep(1.0, 0.0, r);
  float ring = smoothstep(1.0, 0.82, r) * smoothstep(0.55, 0.8, r) + smoothstep(0.35, 0.0, length(gl_PointCoord - vec2(0.36, 0.36)) * 2.0) * 0.6;
  float a = mix(voll * voll, ring, uRing) * uSicht * (1.0 - uFlimmer * (0.5 + 0.5 * sin(uZeit * (3.0 + vZ * 9.0) + vZ * 90.0)));
  gl_FragColor = vec4(uFarbe * a, a);
  #include <colorspace_fragment>
}`;
