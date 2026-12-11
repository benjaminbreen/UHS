import { useEffect, useRef, useState } from "react";
import type { CharacterAppearance } from "../../core/character";
import { SIDES, type Side } from "../../core/games/knucklebones";
import { cellOf, HOME, type UrMove, type UrSide, type UrState } from "../../core/games/ur";
import { BAR, indexOf, type TablesMove, type TablesState } from "../../core/games/tables";
import type { OwareState } from "../../core/games/oware";
import { CharacterSprite } from "../CharacterSprite";
import { barX, boardCanvas, boneCanvas, BOARD_H, BOARD_W, cellAt, cellBox, cupCanvas, dieCanvas, digits, MAN, manCanvas, PIECE, pieceCanvas, pipDieCanvas, pointX, seedsCanvas, T, TABLES_H, TABLES_W, tablesCanvas, trayX } from "./art";

export function Sprite({ src, scale, className }: { src: HTMLCanvasElement; scale: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.clearRect(0, 0, src.width, src.height);
    ctx.drawImage(src, 0, 0);
  }, [src]);
  return <canvas ref={ref} className={`g-pixel ${className ?? ""}`} width={src.width} height={src.height} style={{ width: src.width * scale, height: src.height * scale }} />;
}

/** Four bones; while `tumbling`, they flicker through their sides and roll. */
export function BoneThrow({ bones, scale, tumbling }: { bones?: Side[]; scale: number; tumbling?: boolean }) {
  const [flicker, setFlicker] = useState(0);
  useEffect(() => {
    if (!tumbling) return;
    const t = window.setInterval(() => setFlicker((n) => n + 1), 90);
    return () => window.clearInterval(t);
  }, [tumbling]);
  if (!bones) return <div className="g-bones is-empty" style={{ height: 12 * scale }} />;
  return (
    <div className={`g-bones${tumbling ? " is-tumbling" : ""}`}>
      {bones.map((side, i) => (
        <span key={i} style={{ ["--i" as string]: i }}>
          <Sprite src={boneCanvas(tumbling ? SIDES[(flicker + i * 3) % 4] : side)} scale={scale} />
        </span>
      ))}
    </div>
  );
}

export function Dice({ roll, scale, tumbling }: { roll?: { dice: boolean[]; total: number }; scale: number; tumbling?: boolean }) {
  const [flicker, setFlicker] = useState(0);
  useEffect(() => {
    if (!tumbling) return;
    const t = window.setInterval(() => setFlicker((n) => n + 1), 80);
    return () => window.clearInterval(t);
  }, [tumbling]);
  const dice = roll?.dice ?? [false, false, false, false];
  return (
    <div className={`g-dice${tumbling ? " is-tumbling" : ""}${roll ? "" : " is-idle"}`}>
      {dice.map((d, i) => (
        <span key={i} style={{ ["--i" as string]: i }}>
          <Sprite src={dieCanvas(tumbling ? (flicker + i) % 3 === 0 : d)} scale={scale} />
        </span>
      ))}
    </div>
  );
}

const GOLD = "#f2c35b";

/** The board with both sides' pieces; your movable pieces ringed, their landing squares marked on hover. */
export function UrBoard({ game, moves, onMove, scale }: { game: UrState; moves: UrMove[]; onMove: (m: UrMove) => void; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<UrMove>();
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.clearRect(0, 0, BOARD_W, BOARD_H);
    ctx.drawImage(boardCanvas(), 0, 0);
    for (const side of [0, 1] as UrSide[])
      for (const pos of game.pieces[side]) {
        const box = cellBox(side, pos);
        if (!box) continue;
        const x = box.x + (box.size - PIECE) / 2;
        const y = box.y + (box.size - PIECE) / 2;
        ctx.filter = "brightness(0)";
        ctx.globalAlpha = 0.45;
        ctx.drawImage(pieceCanvas(side), x + 1, y + 2);
        ctx.filter = "none";
        ctx.globalAlpha = 1;
        ctx.drawImage(pieceCanvas(side), x, y - 1);
      }
    ctx.fillStyle = GOLD;
    for (const m of moves) {
      const box = cellBox(0, m.from);
      if (box) ring(ctx, box.x, box.y, box.size);
    }
    const target = hover && cellBox(0, hover.to);
    if (target) {
      ctx.globalAlpha = 0.55;
      ctx.drawImage(pieceCanvas(0), target.x + (target.size - PIECE) / 2, target.y + (target.size - PIECE) / 2);
      ctx.globalAlpha = 1;
      ring(ctx, target.x, target.y, target.size);
    }
  }, [game, moves, hover]);
  const pick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const at = cellAt(((e.clientX - r.left) / r.width) * BOARD_W, ((e.clientY - r.top) / r.height) * BOARD_H);
    if (!at) return;
    const same = (pos: number) => cellOf(0, pos)?.row === at.row && cellOf(0, pos)?.col === at.col;
    return moves.find((m) => same(m.from)) ?? moves.find((m) => same(m.to));
  };
  return (
    <canvas
      ref={ref}
      className="g-pixel g-board"
      width={BOARD_W}
      height={BOARD_H}
      style={{ width: BOARD_W * scale, height: BOARD_H * scale, cursor: hover ? "pointer" : "default" }}
      onMouseMove={(e) => setHover(pick(e))}
      onMouseLeave={() => setHover(undefined)}
      onClick={(e) => {
        const m = pick(e);
        if (m) {
          setHover(undefined);
          onMove(m);
        }
      }}
    />
  );
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h = w) {
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
}

/** Pieces off the board: those still to enter, or those borne off. */
export function Pool({ side, game, where, scale, move, onMove }: { side: UrSide; game: UrState; where: "waiting" | "home"; scale: number; move?: UrMove; onMove?: (m: UrMove) => void }) {
  const n = game.pieces[side].filter((p) => (where === "home" ? p === HOME : p === 0)).length;
  return (
    <button className={`g-pool${move ? " is-live" : ""}`} disabled={!move} onClick={() => move && onMove?.(move)} aria-label={`${n} ${where}`}>
      {Array.from({ length: n }, (_, i) => (
        <Sprite key={i} src={pieceCanvas(side)} scale={scale} />
      ))}
      {n === 0 && <small>none {where}</small>}
    </button>
  );
}

export function Coins({ n, max = 18 }: { n: number; max?: number }) {
  return (
    <span className="g-coins" aria-label={`${n}`}>
      {Array.from({ length: Math.min(n, max) }, (_, i) => (
        <i key={i} style={{ ["--i" as string]: i }} />
      ))}
    </span>
  );
}

export function Face({ appearance, age, scale = 2 }: { appearance: CharacterAppearance; age: number; scale?: number }) {
  return <CharacterSprite appearance={appearance} portrait age={age} scale={scale} facing="front" motion="npc" />;
}

/** Two six-sided dice; under the cup when `covered`. */
export function PipDice({ dice, scale, tumbling, covered }: { dice?: number[]; scale: number; tumbling?: boolean; covered?: boolean }) {
  const [flicker, setFlicker] = useState(0);
  useEffect(() => {
    if (!tumbling) return;
    const t = window.setInterval(() => setFlicker((n) => n + 1), 80);
    return () => window.clearInterval(t);
  }, [tumbling]);
  if (covered) return <div className={`g-dice${tumbling ? " is-shaking" : ""}`}><Sprite src={cupCanvas()} scale={scale} /></div>;
  const shown = dice ?? [6, 6];
  return (
    <div className={`g-dice${tumbling ? " is-tumbling" : ""}${dice ? "" : " is-idle"}`}>
      {shown.map((d, i) => (
        <span key={i} style={{ ["--i" as string]: i }}>
          <Sprite src={pipDieCanvas(tumbling ? 1 + ((flicker * 5 + i * 2) % 6) : d)} scale={scale} />
        </span>
      ))}
    </div>
  );
}

/** The tables board, both sides' men, and the player's moves: click a man, then where it goes. */
export function TablesBoard({ game, moves, onMove, scale }: { game: TablesState; moves: TablesMove[]; onMove: (m: TablesMove) => void; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [picked, setPicked] = useState<number>();
  const from = moves.some((m) => m.from === BAR) ? BAR : picked;
  const targets = moves.filter((m) => m.from === from);
  useEffect(() => setPicked(undefined), [game]);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.clearRect(0, 0, TABLES_W, TABLES_H);
    ctx.drawImage(tablesCanvas(), 0, 0);
    const stack = (x: number, top: boolean, n: number, side: number, from = 0) => {
      for (let k = 0; k < Math.min(n, 5); k++) {
        const y = top ? T.F + from + k * MAN : TABLES_H - T.F - MAN - from - k * MAN;
        ctx.drawImage(manCanvas(side), x, y);
      }
      if (n > 5) digits(ctx, n, x + 2, top ? T.F + from + 4 * MAN + 2 : TABLES_H - T.F - from - 5 * MAN + 2);
    };
    game.points.forEach((n, i) => n && stack(pointX(i) + 1, i >= 12, Math.abs(n), n > 0 ? 0 : 1));
    stack(barX, false, game.bar[0], 0, T.H - 4 * MAN);
    stack(barX, true, game.bar[1], 1, T.H - 4 * MAN);
    for (const side of [0, 1])
      for (let k = 0; k < game.off[side]; k++) {
        ctx.fillStyle = side === 0 ? "#e9d9b4" : "#6b3c2e";
        ctx.fillRect(trayX + 1, side === 0 ? TABLES_H - T.F - 3 - k * 3 : T.F + 1 + k * 3, T.TRAY - 6, 2);
      }
    ctx.fillStyle = GOLD;
    const mark = (pos: number) => {
      if (pos === 0) return ring(ctx, trayX - 1, TABLES_H / 2, T.TRAY - 2, TABLES_H / 2 - T.F);
      if (pos === BAR) return ring(ctx, barX, TABLES_H / 2, T.BAR, T.H - T.GAP);
      const i = indexOf(0, pos);
      ring(ctx, pointX(i), i >= 12 ? T.F : TABLES_H / 2 + T.GAP / 2, T.PW, T.H);
    };
    if (from === undefined) new Set(moves.map((m) => m.from)).forEach(mark);
    else targets.forEach((m) => mark(m.to));
  }, [game, moves, from]);
  const at = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * TABLES_W, y = ((e.clientY - r.top) / r.height) * TABLES_H;
    if (x >= trayX - 1) return 0;
    if (x >= barX && x < barX + T.BAR) return BAR;
    const i = [...Array(24).keys()].find((i) => x >= pointX(i) && x < pointX(i) + T.PW && (i >= 12) === y < TABLES_H / 2);
    return i === undefined ? undefined : i + 1;
  };
  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = at(e);
    if (pos === undefined) return setPicked(undefined);
    const to = targets.filter((m) => m.to === pos);
    // Two dice can reach the same point: the smaller die goes first and keeps the other for later.
    if (to.length) return onMove(to.reduce((a, b) => (b.die < a.die ? b : a)));
    if (moves.some((m) => m.from === pos)) return setPicked(pos === picked ? undefined : pos);
    const only = moves.filter((m) => m.to === pos);
    if (only.length === 1) onMove(only[0]);
  };
  return <canvas ref={ref} className="g-pixel g-board" width={TABLES_W} height={TABLES_H} style={{ width: TABLES_W * scale, height: TABLES_H * scale, cursor: "pointer" }} onClick={click} />;
}

/** Two rows of six pits with a store at each end; the player's row is the near one. */
export function OwareBoard({ game, moves, onSow, scale }: { game: OwareState; moves: number[]; onSow: (pit: number) => void; scale: number }) {
  const pit = (i: number) => (
    <button key={i} className={`g-pit${moves.includes(i) ? " is-live" : ""}`} disabled={!moves.includes(i)} onClick={() => onSow(i)} aria-label={`${game.pits[i]} seeds`}>
      <Sprite src={seedsCanvas(game.pits[i])} scale={scale} />
      <small>{game.pits[i]}</small>
    </button>
  );
  const store = (side: 0 | 1) => (
    <div className="g-store">
      <Sprite src={seedsCanvas(game.stores[side], 30)} scale={scale} />
      <small>{game.stores[side]}</small>
    </div>
  );
  return (
    <div className="g-oware">
      {store(1)}
      <div className="g-pits">
        {[11, 10, 9, 8, 7, 6].map(pit)}
        {[0, 1, 2, 3, 4, 5].map(pit)}
      </div>
      {store(0)}
    </div>
  );
}
