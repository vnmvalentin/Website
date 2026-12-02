// Routen des Partykellers (eingehängt in App.jsx): großer 3D-Saal mit Tanzfläche und DJ-Pult, eigene Hülle (ui/Shell.jsx).
// /partykeller öffnet einen neuen Saal, /partykeller/:code ist die Einladung.
import { lazy } from "react";
import { Route } from "react-router-dom";

import { imVorrendern } from "./seo.js";

const PkShell = lazy(() => import("./ui/Shell.jsx"));
const Keller = lazy(() => import("./Keller.jsx"));
// beim Vorrendern (prerender.js) nur der Startbildschirm — ohne 3D und Server; siehe ui/StartVorschau.jsx
const StartVorschau = lazy(() => import("./ui/StartVorschau.jsx"));

export const partykellerRoutes = (
  <Route path="/partykeller" element={<PkShell />}>
    <Route index element={imVorrendern() ? <StartVorschau /> : <Keller />} />
    <Route path=":code" element={<Keller />} />
  </Route>
);
