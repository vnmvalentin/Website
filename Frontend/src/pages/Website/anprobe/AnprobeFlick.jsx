// anprobe/AnprobeFlick.jsx — Anprobe im Laden für Flick Soccer: die Scheibe in beiden Teamfarben auf einem Stück Rasen,
// gezeichnet vom echten Zeichner (discArt.js). Scheiben mit Augen schauen dem Zeiger nach, wie im Spiel dem Ball.
import { useEffect, useRef } from "react";
import { drawDiscBody } from "../../FlickSoccer/discArt.js";
import { SKINS, SKIN_IDS } from "../../FlickSoccer/engine/skins.js";

const W = 800, H = 600, GROESSE = 3.3;
const SCHEIBEN = [{ x: 262, y: 300, team: 0, nummer: 7 }, { x: 538, y: 300, team: 1, nummer: 10 }];

export default function AnprobeFlick({ artikel }) {
  const ref = useRef(null);
  const skin = SKIN_IDS.find((id) => SKINS[id].laden === artikel.id);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !skin) return undefined;
    const g = canvas.getContext("2d");
    const male = (zeiger) => {
      for (let x = 0, i = 0; x < W; x += 100, i++) {
        g.fillStyle = i % 2 ? "#1f7a3a" : "#1b6e34";
        g.fillRect(x, 0, 100, H);
      }
      g.strokeStyle = "rgba(255,255,255,0.7)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(W / 2, 0);
      g.lineTo(W / 2, H);
      g.stroke();
      g.beginPath();
      g.arc(W / 2, H / 2, 150, 0, Math.PI * 2);
      g.stroke();
      for (const s of SCHEIBEN) {
        const dx = zeiger.x - s.x, dy = zeiger.y - s.y, l = Math.hypot(dx, dy) || 1;
        g.fillStyle = "rgba(0,0,0,0.28)";
        g.beginPath();
        g.arc(s.x + 5, s.y + 9, 34 * GROESSE, 0, Math.PI * 2);
        g.fill();
        g.save();
        g.translate(s.x, s.y);
        g.scale(GROESSE, GROESSE);
        drawDiscBody(g, 0, 0, s.team, s.nummer, skin, { x: dx / l, y: dy / l });
        g.restore();
      }
    };
    male({ x: W / 2, y: H * 0.2 });
    const bewegt = (e) => {
      const r = canvas.getBoundingClientRect();
      male({ x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H });
    };
    canvas.addEventListener("pointermove", bewegt);
    return () => canvas.removeEventListener("pointermove", bewegt);
  }, [skin]);

  if (!skin) return <img src={artikel.bild} alt="" className="h-full w-full object-cover" />;
  return <canvas ref={ref} width={W} height={H} className="block h-full w-full" />;
}
