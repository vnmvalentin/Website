// Routen von Blobby Volley und Blobby 3D (eingehängt in App.jsx): eigene Strand-Hülle (ui/Shell.jsx). Zwei Spiele mit
// eigener Adresse, dieselben Seiten — welches Spiel läuft, sagt die Hülle (ui/shellContext.js).
import { lazy } from "react";
import { Route } from "react-router-dom";

const BlobbyShell = lazy(() => import("./ui/Shell.jsx"));
const BlobbyPage = lazy(() => import("./BlobbyPage"));
const BlobbyRoom = lazy(() => import("./BlobbyRoom"));

export const blobbyRoutes = (
  <>
    <Route path="/blobby" element={<BlobbyShell />}>
      <Route index element={<BlobbyPage/>} />
      <Route path=":code" element={<BlobbyRoom/>} />
    </Route>
    <Route path="/blobby-3d" element={<BlobbyShell drei />}>
      <Route index element={<BlobbyPage/>} />
      <Route path=":code" element={<BlobbyRoom/>} />
    </Route>
  </>
);
