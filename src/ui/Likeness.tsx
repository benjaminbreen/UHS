import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import type { CharacterAppearance } from "../core/character";
import type { Sitter } from "../render/diorama/bust";
import { drawCharacterG } from "../render/characters/doll/draw";
import { CharacterSprite } from "./CharacterSprite";

type Who = {
  appearance: CharacterAppearance;
  age?: number;
  id: string;
  /** Drawn from the 3D view's model, not in pixels. */
  solid: boolean;
};

/** Someone's face, in whichever visual style is showing. The pixel portrait stands in until the 3D one is drawn, or if it cannot be. */
export function Likeness({ appearance, age, id, solid, ...pixel }: Who & Omit<ComponentProps<typeof CharacterSprite>, "appearance" | "age" | "portrait">) {
  const holder = useRef<HTMLSpanElement>(null);
  const [drawn, setDrawn] = useState(false);
  const look = useMemo(() => JSON.stringify(appearance), [appearance]);
  useEffect(() => {
    if (!solid) return setDrawn(false);
    let gone = false;
    void import("../render/diorama/bust").then(({ bust }) => bust(JSON.parse(look), age, id)).then((drawing) => {
      if (gone || !holder.current) return;
      // One drawing may be shown in several places, and a canvas can only be in one.
      const copy = document.createElement("canvas");
      copy.width = copy.height = drawing.width;
      copy.getContext("2d")!.drawImage(drawing, 0, 0);
      holder.current.replaceChildren(copy);
      setDrawn(true);
    }).catch(() => setDrawn(false));
    return () => { gone = true; };
  }, [solid, look, age, id]);
  return (
    <>
      {solid && <span ref={holder} className="likeness-solid" />}
      {!(solid && drawn) && <CharacterSprite {...pixel} appearance={appearance} age={age} portrait />}
    </>
  );
}

/** What the figure needs of its 80-pixel sheet. The stylesheet shows it at whole multiples. */
const PIXELS = { w: 44, h: 56 };
const BEAT_MS = 75;
/** Eight facings to the clock's twelve: south is four and six o'clock. */
const compass = (hour: number) => Math.round(4 - ((6 - hour) * 2) / 3);

function PixelFigure({ appearance, hour }: { appearance: CharacterAppearance; hour: number }) {
  const ref = useRef<HTMLCanvasElement>(null), facing = useRef(compass(hour)), look = useMemo(() => JSON.stringify(appearance), [appearance]);
  useEffect(() => {
    const out = ref.current!.getContext("2d")!, sheet = document.createElement("canvas");
    sheet.width = sheet.height = 80;
    const g = sheet.getContext("2d", { willReadFrequently: true })!, person = JSON.parse(look) as CharacterAppearance;
    const draw = (face: number, turn = 0, frame = 0) => {
      drawCharacterG(g, person, 2, "idle", frame, undefined, (face + 8) % 8, "neutral", turn);
      out.clearRect(0, 0, PIXELS.w, PIXELS.h);
      out.drawImage(sheet, (80 - PIXELS.w) / 2, foot(g) - PIXELS.h + 2, PIXELS.w, PIXELS.h, 0, 0, PIXELS.w, PIXELS.h);
    };
    const goal = compass(hour), calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let timer = 0, frame = 0;
    const idle = () => { draw(goal, 0, frame++ % 4); if (!calm) timer = window.setTimeout(idle, 360); };
    // The head leads, the shoulders come half way, the cloth settles; then the next facing.
    const beats: (() => void)[] = [];
    const way = Math.sign(goal - facing.current);
    if (!calm) for (let f = facing.current; f !== goal; f += way) beats.push(() => draw(f, 3 * way), () => draw(f + way, 2 * way), () => draw(f + way, way));
    facing.current = goal;
    const play = () => { const next = beats.shift(); if (!next) return idle(); next(); timer = window.setTimeout(play, BEAT_MS); };
    play();
    return () => window.clearTimeout(timer);
  }, [look, hour]);
  return <canvas ref={ref} className="figure-pixels" width={PIXELS.w} height={PIXELS.h} aria-hidden="true" />;
}
/** The lowest row anything is drawn on. */
function foot(g: CanvasRenderingContext2D) {
  const px = g.getImageData(0, 0, 80, 80).data;
  for (let i = px.length - 1; i > 0; i -= 4) if (px[i] > 40) return Math.floor(i / 320);
  return 79;
}

function SolidFigure({ appearance, age, id, hour }: Omit<Who, "solid"> & { hour: number }) {
  const holder = useRef<HTMLSpanElement>(null), [sitter, setSitter] = useState<Sitter>(), at = useRef(hour);
  at.current = hour;
  const look = useMemo(() => JSON.stringify(appearance), [appearance]);
  useEffect(() => {
    let gone = false, made: Sitter | undefined;
    void import("../render/diorama/bust").then(({ Sitter }) => {
      const box = holder.current;
      if (gone || !box) return;
      made = new Sitter(box.clientWidth, box.clientHeight, at.current);
      box.replaceChildren(made.canvas);
      setSitter(made);
    }).catch(() => {});
    return () => { gone = true; made?.dispose(); };
  }, []);
  useEffect(() => sitter?.seat({ appearance: JSON.parse(look), age }, id), [sitter, look, age, id]);
  useEffect(() => sitter?.face(hour), [sitter, hour]);
  return <span ref={holder} className="figure-solid" data-ready={sitter ? "" : undefined} aria-hidden="true" />;
}

/** Someone standing at full length, who turns to the hour asked for: six is toward the viewer, five a little to the right. */
export function Figure({ solid, hour, ...who }: Who & { hour: number }) {
  return solid ? <SolidFigure {...who} hour={hour} /> : <PixelFigure appearance={who.appearance} hour={hour} />;
}
