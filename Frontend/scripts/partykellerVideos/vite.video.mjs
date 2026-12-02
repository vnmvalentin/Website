// vite.video.mjs — Vite nur für die Video-Aufnahmen des Partykellers (Port 5366 → Attrappe 3366).
// Übernimmt die Projekt-Config, lädt aber nie mitten in der Aufnahme neu (hmr aus) und gibt der Seite einen Haken
// auf die eigene Verbindung (`window.__pkSocket`), damit das Drehbuch für die Kamera-Figur tanzen und trinken kann.
// Der Haken entsteht hier beim Ausliefern — an Keller.jsx selbst ändert das nichts.
import { defineConfig, mergeConfig } from "vite";
import basis from "../../vite.config.js";

const ATTRAPPE = `http://127.0.0.1:${Number(process.env.PK_VIDEO_PORT) || 3366}`;
const ANKER = "window.__pkSzene = szene;";

const socketHaken = {
  name: "pk-video-socket",
  enforce: "pre",
  transform(code, id) {
    if (!/pages[\\/]Partykeller[\\/]Keller\.jsx$/.test(id.split("?")[0])) return null;
    if (!code.includes(ANKER)) {
      this.warn(`Keller.jsx enthält „${ANKER}“ nicht mehr — die Kamera-Figur kann nichts senden (vite.video.mjs anpassen).`);
      return null;
    }
    return code.replace(ANKER, `${ANKER} Object.defineProperty(window, "__pkSocket", { get: () => socketRef.current, configurable: true });`);
  },
};

export default defineConfig(async (env) => {
  const projekt = typeof basis === "function" ? await basis(env) : basis;
  return mergeConfig(projekt, {
    plugins: [socketHaken],
    server: {
      port: Number(process.env.PK_VIDEO_VITE) || 5366,
      strictPort: true,
      hmr: false,
      proxy: {
        "/api": { target: ATTRAPPE, changeOrigin: true },
        "/logos": { target: ATTRAPPE, changeOrigin: true },
        "/socket.io": { target: ATTRAPPE, changeOrigin: true, ws: true },
      },
    },
  });
});
