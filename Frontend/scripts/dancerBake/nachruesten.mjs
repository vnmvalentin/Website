// nachruesten.mjs — weitere CMU-Tänze in die fertige Bewegungs-Datei der Comic-Figuren und Blobs nachrüsten
// (public/media/stream3d/people/clips.glb), ohne die Quaternius-Bibliothek und die FBX-Figuren neu zu besorgen.
//
// bake.mjs und retargetPeople.mjs erwarten die ungepackten Ausgangsdateien. Dieses Werkzeug arbeitet stattdessen mit
// dem, was im Projekt liegt (dancer.glb als Mannequin, clips.glb als Ziel), und passt dafür Kopien der beiden Skripte
// an — die Originale bleiben, wie sie sind. So lief es am 24.11.2026 (zehn Tänze aus dances2.json):
//
//   Arbeitsordner außerhalb des Projekts anlegen (Scratch), dort:
//     npm i three@<Fassung des Projekts> @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//     nachruesten.mjs, dances2.json und die BVH-Dateien hineinkopieren (BVH: github.com/Shriinivas/cmubvh, je Aufnahme
//     eine ZIP-Datei unter Sequence-…/<Nummer>/Data/, Verzeichnis der Aufnahmen: cmu-mocap-index-text.txt)
//   node nachruesten.mjs skripte <Pfad zu Frontend/>          → bake.mjs und retargetPeople.mjs als angepasste Kopien
//   node nachruesten.mjs entpacken <dancer.glb> dancer.plain.glb
//   node nachruesten.mjs entpacken <clips.glb> clips.plain.glb
//   DANCES=dances2.json node bake.mjs neu.dancer.glb dancer.plain.glb <bvh-ordner>
//   ALTE_BEHALTEN=1 node retargetPeople.mjs neu.dancer.glb clips.plain.glb neu.clips.plain.glb
//   node nachruesten.mjs packen neu.clips.plain.glb clips.glb  → diese Datei ersetzt people/clips.glb
//   node nachruesten.mjs liste clips.glb                       → Namen und Längen aller Bewegungen
//
// Was die Kopien anders machen:
//   bake.mjs            findet die Ruhe-Bewegung auch unter dem Namen „idle“ (so heißt sie in dancer.glb)
//   retargetPeople.mjs  lässt mit ALTE_BEHALTEN=1 die vorhandenen Bewegungen der Zieldatei stehen; die Endknochen
//                       (…_end) fehlen in der gepackten Datei — ersatzweise zählt die Längsachse (+Y) des Knochens.
//                       Geprüft: Damit kommen alle 29 vorhandenen Bewegungen auf 0,2° genau wieder heraus.
//
// Die Datei wächst je Sekunde Tanz um rund 9 KB (zehn Tänze: 814 KB → 1,4 MB). Sie lädt erst, wenn ein Spiel einen
// Tanz verlangt, der nicht in der kleinen Kern-Datei steht (public/media/blobs/kern.glb, scripts/dancerBake/blobKern.mjs).
import fs from "fs";
import path from "path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const was = process.argv[2];
await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

/** Genau eine Stelle ersetzen — sonst abbrechen (dann sieht das Skript anders aus als gedacht). */
function ersetze(text, alt, neu) {
  if (text.split(alt).length !== 2) throw new Error(`nicht genau einmal gefunden: ${alt.slice(0, 80)}`);
  return text.replace(alt, () => neu);
}
const MIT_ERWEITERUNGEN = "const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');\nconst io = new NodeIO().registerExtensions(ALL_EXTENSIONS);";

if (was === "skripte") {
  const frontend = process.argv[3];
  if (!frontend) throw new Error("Pfad zum Ordner Frontend/ fehlt");
  let bake = fs.readFileSync(path.join(frontend, "scripts/dancerBake/bake.mjs"), "utf8");
  bake = ersetze(bake, "gltf.animations.find((a) => a.name === 'Idle_Loop')", "gltf.animations.find((a) => a.name === 'Idle_Loop' || a.name === 'idle')");
  bake = ersetze(bake, "const io = new NodeIO();", MIT_ERWEITERUNGEN);
  fs.writeFileSync("bake.mjs", bake);
  let rt = fs.readFileSync(path.join(frontend, "scripts/dancerBake/retargetPeople.mjs"), "utf8");
  rt = ersetze(rt, "for (const a of root.listAnimations()) a.dispose();", "if (!process.env.ALTE_BEHALTEN) for (const a of root.listAnimations()) a.dispose();");
  rt = ersetze(rt, "const io = new NodeIO();", MIT_ERWEITERUNGEN);
  rt = ersetze(
    rt,
    "  const dT = wp(T(tc)).sub(wp(bone)).normalize();",
    "  const kind = T(tc);\n  const dT = kind ? wp(kind).sub(wp(bone)).normalize() : new THREE.Vector3(0, 1, 0).applyQuaternion(wq(bone)).normalize();",
  );
  fs.writeFileSync("retargetPeople.mjs", rt);
  console.log("bake.mjs und retargetPeople.mjs kopiert und angepasst");
} else if (was === "entpacken") {
  const doc = await io.read(process.argv[3]);
  for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === "EXT_meshopt_compression") e.dispose();
  await io.write(process.argv[4], doc);
  console.log("entpackt", process.argv[4], fs.statSync(process.argv[4]).size);
} else if (was === "packen") {
  const { resample, prune } = await import("@gltf-transform/functions");
  const doc = await io.read(process.argv[3]);
  await doc.transform(resample(), prune());
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(process.argv[4], doc);
  console.log("gepackt", process.argv[4], fs.statSync(process.argv[4]).size, "Bewegungen:", doc.getRoot().listAnimations().length);
} else if (was === "liste") {
  const doc = await io.read(process.argv[3]);
  for (const a of doc.getRoot().listAnimations()) {
    const t = a.listSamplers()[0]?.getInput()?.getArray();
    console.log(a.getName().padEnd(14), t ? `${t[t.length - 1].toFixed(2)} s` : "?");
  }
} else {
  console.log("Aufruf: node nachruesten.mjs skripte <Frontend/> | entpacken <ein> <aus> | packen <ein> <aus> | liste <datei>");
}
