import { createRoot } from "react-dom/client";
import { lazy, Suspense, useEffect, useState } from "react";
import type { Engine } from "./core/engine";
import "./ui/style.css";
import { PropLabHost } from "./dev/PropLabHost";
import { installVitals, vitalsEnabled } from "./runtime/vitals";
import { VitalsOverlay } from "./ui/VitalsOverlay";
import { shrinkCaches } from "./core/cache";
import { landShare } from "./runtime/device";
import { storedDisplaySettings } from "./render/live-graphics";
import { Analytics } from "@vercel/analytics/react";
const Game = lazy(() => import("./runtime/bootstrap").then((m) => ({ default: m.Game })));
async function start() {
  installVitals();
  shrinkCaches(landShare(storedDisplaySettings().visualStyle === "diorama"));
  if (window.location.pathname === "/edumode" || window.location.pathname === "/edumode/teacher") {
    const { EduMode, EduTeacher } = await import("./edu/EduMode");
    createRoot(document.getElementById("root")!).render(
      window.location.pathname === "/edumode/teacher" ? <EduTeacher /> : <EduMode />,
    );
    return;
  }
  if (window.location.pathname === "/water-experiments") {
    const { WaterExperiments } = await import("./dev/WaterExperiments");
    createRoot(document.getElementById("root")!).render(<WaterExperiments />);
    return;
  }
  if (window.location.pathname === "/arena") {
    const { Arena } = await import("./arena/Arena");
    createRoot(document.getElementById("root")!).render(<Arena />);
    return;
  }
  if (window.location.pathname === "/gaming-lab") {
    const { GamingLab } = await import("./dev/GamingLab");
    createRoot(document.getElementById("root")!).render(<GamingLab />);
    return;
  }
  if (window.location.pathname === "/nature-lab") {
    const { NatureLab } = await import("./dev/NatureLab");
    createRoot(document.getElementById("root")!).render(<NatureLab />);
    return;
  }
  if (window.location.pathname === "/fauna-lab") {
    const { FaunaLab } = await import("./dev/FaunaLab");
    createRoot(document.getElementById("root")!).render(<FaunaLab />);
    return;
  }
  if (window.location.pathname === "/character-lab") {
    const { CharacterLab } = await import("./dev/CharacterLab");
    createRoot(document.getElementById("root")!).render(<CharacterLab />);
    return;
  }
  if (window.location.pathname === "/portrait-lab") {
    const { PortraitLab } = await import("./dev/PortraitLab");
    createRoot(document.getElementById("root")!).render(<PortraitLab />);
    return;
  }
  if (window.location.pathname === "/terrain-lab") {
    const { TerrainLab } = await import("./dev/TerrainLab");
    createRoot(document.getElementById("root")!).render(<TerrainLab />);
    return;
  }
  if (window.location.pathname === "/terrain-experiments") {
    const { TerrainExperiments } = await import("./dev/TerrainExperiments");
    createRoot(document.getElementById("root")!).render(<TerrainExperiments />);
    return;
  }
  if (window.location.pathname === "/edge-lab") {
    const { EdgeLab } = await import("./dev/EdgeLab");
    createRoot(document.getElementById("root")!).render(<EdgeLab />);
    return;
  }
  if (window.location.pathname === "/grass-lab") {
    const { GrassLab } = await import("./dev/GrassLab");
    createRoot(document.getElementById("root")!).render(<GrassLab />);
    return;
  }
  if (window.location.pathname === "/terrain-kits") {
    const { TerrainKitsLab } = await import("./dev/TerrainKitsLab");
    createRoot(document.getElementById("root")!).render(<TerrainKitsLab />);
    return;
  }
  if (window.location.pathname === "/materials-lab") {
    const { MaterialsLab } = await import("./dev/MaterialsLab");
    createRoot(document.getElementById("root")!).render(<MaterialsLab />);
    return;
  }
  if (window.location.pathname === "/interior-lab") {
    const { InteriorLab } = await import("./dev/InteriorLab");
    createRoot(document.getElementById("root")!).render(<InteriorLab />);
    return;
  }
  if (window.location.pathname === "/tree-lab") {
    const { TreeLab } = await import("./dev/TreeLab");
    createRoot(document.getElementById("root")!).render(<TreeLab />);
    return;
  }
  if (window.location.pathname === "/art-audit") {
    const { ArtAuditLab } = await import("./dev/ArtAuditLab");
    createRoot(document.getElementById("root")!).render(<ArtAuditLab />);
    return;
  }
  if (window.location.pathname === "/building-lab") {
    const { BuildingLab } = await import("./dev/BuildingLab");
    createRoot(document.getElementById("root")!).render(<BuildingLab />);
    return;
  }
  if (window.location.pathname === "/prop-lab") {
    createRoot(document.getElementById("root")!).render(
      <PropLabHost standalone />,
    );
    return;
  }
  if (window.location.pathname === "/history-lab") {
    const { HistoryLab } = await import("./dev/HistoryLab");
    createRoot(document.getElementById("root")!).render(
      <PropLabHost>
        <HistoryLab />
      </PropLabHost>,
    );
    return;
  }
  if (window.location.pathname === "/graphics-lab") {
    const { GraphicsLab } = await import("./dev/GraphicsLab");
    createRoot(document.getElementById("root")!).render(
      <PropLabHost>
        <GraphicsLab />
      </PropLabHost>,
    );
    return;
  }
  const { Splash } = await import("./ui/Splash");
  const root = createRoot(document.getElementById("root")!);
  function Session() {
    const [engine, setEngine] = useState<Engine>();
    const [entered, setEntered] = useState(false);
    const [ready, setReady] = useState(false);
    const [vitals, setVitals] = useState(vitalsEnabled);
    useEffect(() => {
      const sync = () => setVitals(vitalsEnabled());
      window.addEventListener("uhs-vitals", sync);
      return () => window.removeEventListener("uhs-vitals", sync);
    }, []);
    return <>
      {engine && <div className="prepared-game" inert={!entered}><Suspense fallback={null}>
        <Game engine={engine} active={entered} onReady={() => setReady(true)} />
      </Suspense></div>}
      {!entered && <Splash ready={ready}
        onPrepared={(engine) => { setReady(false); setEngine(engine); }}
        onStart={() => setEntered(true)}
        onCancel={() => { setEngine(undefined); setReady(false); }} />}
      {/* Here, not in the game: after a crash the phone reloads to the start screen. */}
      {vitals && <VitalsOverlay />}
      <Analytics />
    </>;
  }
  root.render(<Session />);
}
void start();
