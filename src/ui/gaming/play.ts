import { useEffect, useMemo, useRef, useState } from "react";
import { random } from "../../core/random";
import { augustus, throwBones, throwKind, throwScore, winners, type Side } from "../../core/games/knucklebones";
import { HOME, rollUr, urApply, urMoves, urPass, urPick, urStart, type UrMove, type UrState } from "../../core/games/ur";
import { choHan, hazard, throwPair, type Pair } from "../../core/games/dice";
import { diceFor, tablesApply, tablesEnd, tablesMoves, tablesPick, tablesStart, type TablesMove, type TablesState } from "../../core/games/tables";
import { owareMoves, owarePick, owarePlay, owareStart, type OwareState } from "../../core/games/oware";
import type { TableGame } from "../../content/games";

/** What a sitting comes to, settled with the engine when the player gets up. */
export type Sitting = { net: number; minutes: number; outcome?: "caught" | "thrown-out" };
export type Money = (n: number) => string;

function useRand(seed: string) {
  const n = useRef(0);
  return () => random(seed, n.current++);
}

function useLog(first: string) {
  const [note, setNote] = useState(first);
  const [log, setLog] = useState<string[]>([]);
  const say = (line: string) => {
    setNote(line);
    setLog((l) => [line, ...l].slice(0, 30));
  };
  return { note, log, say };
}

/** A whole game staked between two players: the stake leaves the purse at the first throw, and the winner takes both. */
function useMatch(start: number | undefined, money: Money, say: (line: string) => void) {
  const [purse, setPurse] = useState(start ?? 0);
  const [stake, setStake] = useState(start ? 1 : 0);
  const [started, setStarted] = useState(false);
  const begin = () => {
    if (started) return true;
    if (purse < stake) return say(`You don't have ${money(stake)} to stake.`), false;
    setPurse((p) => p - stake);
    setStarted(true);
    return true;
  };
  const settle = (result: "won" | "lost" | "draw") => {
    setStarted(false);
    if (result !== "lost") setPurse((p) => p + (result === "won" ? stake * 2 : stake));
  };
  const won = stake ? ` ${money(stake * 2)}` : "";
  return { purse, stake, setStake: (n: number) => !started && setStake(n), started, begin, settle, won };
}

export interface Gambler {
  name: string;
  purse: number;
  loaded: number;
  history: Side[][];
  fromYou: number;
  out?: string;
}

const ROUND_MINUTES = 3;

export function useBones(game: TableGame, seed: string, names: string[], start: number, money: Money) {
  const rand = useRand(seed);
  const [cheat] = useState(() => (game.cheat ? 1 + Math.floor(random(seed, "cheat") * names.length) : -1));
  const [players, setPlayers] = useState<Gambler[]>(() => [
    { name: "You", purse: start, loaded: 0, history: [], fromYou: 0 },
    ...names.map((name, i) => ({ name, purse: 8 + Math.floor(random(seed, "purse", i) * 12), loaded: i + 1 === cheat ? 2 : 0, history: [], fromYou: 0 })),
  ]);
  const [pot, setPot] = useState(0);
  const [inPot, setInPot] = useState(0);
  const [stake, setStake] = useState(1);
  const [rounds, setRounds] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [last, setLast] = useState<{ throws: (Side[] | undefined)[]; win: number[] }>();
  const [outcome, setOutcome] = useState<Sitting["outcome"]>();
  const [over, setOver] = useState<string>();
  const [log, setLog] = useState<string[]>([]);
  const [note, setNote] = useState(game.rule === "augustus" ? "Every one or six you throw costs a coin into the pool. Throw Venus and it is yours." : "Everyone puts in the stake and throws four bones. The highest throw takes the pot.");
  const say = (line: string) => {
    setNote(line);
    setLog((l) => [line, ...l].slice(0, 30));
  };
  const named = (t: Side[]) => (throwKind(t) === "best" ? game.best! : throwKind(t) === "dog" ? "the Dog" : String(throwScore(t)));
  // Under Augustus's rule a throw can cost up to four coins; nobody sits down without them.
  const need = game.rule === "augustus" ? 4 : stake;

  const play = () => {
    if (rolling || over) return;
    if (players[0].purse < need) return say(`You don't have ${money(need)} to play with.`);
    const live = players.map((p) => !p.out && p.purse >= need);
    if (live.filter(Boolean).length < 2) return say("No one is left to play.");
    const throws = players.map((p, i) => (live[i] ? throwBones(rand, p.loaded) : undefined));
    setRolling(true);
    setLast({ throws, win: [] });
    window.setTimeout(() => {
      setRolling(false);
      setRounds((n) => n + 1);
      if (game.rule === "augustus") {
        const r = augustus(throws, pot);
        const w = r.take.findIndex((n) => n > 0);
        setLast({ throws, win: w >= 0 ? [w] : [] });
        setPot(r.pot);
        setPlayers((ps) =>
          ps.map((p, i) => {
            if (!throws[i]) return p;
            const purse = p.purse - r.pay[i] + r.take[i];
            return { ...p, purse, out: i > 0 && !p.out && purse < 4 ? "has run out and goes home" : p.out, history: [throws[i]!, ...p.history] };
          }),
        );
        const mine = r.pay[0];
        say(w === 0 ? `Venus! You take the pool: ${money(r.take[0])}.` : w > 0 ? `${players[w].name} throws Venus and takes ${money(r.take[w])}.` : mine ? `You put ${money(mine)} in the pool. It holds ${money(r.pot)}.` : `Nothing to pay. The pool holds ${money(r.pot)}.`);
        return;
      }
      const inPlay = throws.flatMap((t, i) => (t ? [i] : []));
      const win = winners(inPlay.map((i) => throws[i]!)).map((k) => inPlay[k]);
      const total = pot + stake * inPlay.length;
      setLast({ throws, win });
      setPlayers((ps) =>
        ps.map((p, i) => {
          if (!throws[i]) return p;
          const purse = p.purse - stake + (win[0] === i ? total : 0);
          const out = i > 0 && !p.out && purse < 1 ? "has nothing left and goes home" : p.out;
          return { ...p, purse, out, history: [throws[i]!, ...p.history], fromYou: p.fromYou + (win[0] === i && i > 0 ? inPot + stake : 0) };
        }),
      );
      const w = win[0];
      if (w === undefined) {
        setPot(total);
        setInPot((n) => n + stake);
        say(`A tie at the top. ${money(total)} stay in the pot.`);
      } else {
        setPot(0);
        setInPot(0);
        say(w === 0 ? `You throw ${named(throws[0]!)} and take ${money(total)}.` : `${players[w].name} throws ${named(throws[w]!)} and takes ${money(total)}.`);
      }
    }, 950);
  };

  const accuse = (i: number) => {
    if (rolling || over || !players[i] || players[i].out) return;
    const p = players[i];
    if (p.loaded) {
      setPlayers((ps) => ps.map((q, j) => (j === 0 ? { ...q, purse: q.purse + p.fromYou } : j === i ? { ...q, purse: q.purse - p.fromYou, out: "was caught with weighted bones", fromYou: 0 } : q)));
      setOutcome("caught");
      say(`You grab ${p.name}'s bones. Two are filed flat on the narrow side and heavy with lead. ${p.name} pays back the ${money(p.fromYou)} taken from you and is thrown out.`);
    } else {
      setOutcome("thrown-out");
      setOver(`${p.name}'s bones are honest. The table turns on you and you are shown the door.`);
      say(`${p.name}'s bones are honest.`);
    }
  };

  const sitting = (): Sitting => ({ net: players[0].purse - start, minutes: Math.max(1, rounds * ROUND_MINUTES), outcome });
  return { players, pot, stake, setStake, need, rolling, last, note, log, over, play, accuse, sitting, named };
}

export function moveLabel(m: UrMove) {
  const head = m.from === 0 ? `Enter a piece on square ${m.to}` : m.to === HOME ? `Bear off the piece on ${m.from}` : `Move from ${m.from} to ${m.to}`;
  const tail = [m.capture && "takes theirs", m.rosette && "rosette, throw again"].filter(Boolean).join(" · ");
  return { head, tail };
}

/** `start` undefined: nobody here plays for coin, so the game is played for nothing. */
export function useUr(seed: string, them: string, start: number | undefined, money: Money) {
  const rand = useRand(seed);
  const [game, setGame] = useState<UrState>(urStart);
  const [roll, setRoll] = useState<{ dice: boolean[]; total: number }>();
  const [rolling, setRolling] = useState(false);
  const [turns, setTurns] = useState(0);
  const { note, log, say } = useLog(`${them} sets out the pieces.${start === undefined ? " Nobody here plays for coin." : " You each stake on the game."}`);
  const m = useMatch(start, money, say);
  const moves = roll && !rolling && game.turn === 0 ? urMoves(game, roll.total) : [];

  const finish = (next: UrState) => {
    if (next.winner === undefined) return;
    m.settle(next.winner === 0 ? "won" : "lost");
    say(next.winner === 0 ? `All seven home. You win${m.won}.` : `${them} bears off the last piece${m.stake ? " and takes the stakes" : ""}.`);
  };

  const throwDice = () => {
    if (rolling || game.turn !== 0 || roll || game.winner !== undefined || !m.begin()) return;
    const r = rollUr(rand);
    setRolling(true);
    setRoll(r);
    setTurns((n) => n + 1);
    window.setTimeout(() => {
      setRolling(false);
      if (!urMoves(game, r.total).length) {
        say(r.total ? `You throw ${r.total}, but nothing can move.` : "You throw 0. Nothing moves.");
        window.setTimeout(() => {
          setRoll(undefined);
          setGame(urPass);
        }, 900);
      } else say(`You throw ${r.total}.`);
    }, 650);
  };

  const move = (m: UrMove) => {
    const next = urApply(game, m);
    setGame(next);
    setRoll(undefined);
    if (m.capture) say("You knock one of theirs back to the start.");
    else if (m.rosette && next.winner === undefined) say("A rosette. Throw again.");
    finish(next);
  };

  useEffect(() => {
    if (game.turn !== 1 || game.winner !== undefined) return;
    const r = rollUr(rand);
    let t = window.setTimeout(() => {
      setRoll(r);
      setRolling(true);
      t = window.setTimeout(() => {
        setRolling(false);
        const options = urMoves(game, r.total);
        t = window.setTimeout(() => {
          setRoll(undefined);
          if (!options.length) {
            say(`${them} throws ${r.total} and can't move.`);
            return setGame(urPass);
          }
          const m = urPick(game, options);
          const next = urApply(game, m);
          say(m.capture ? `${them} throws ${r.total} and sends one of yours back.` : m.rosette ? `${them} throws ${r.total}, lands on a rosette and goes again.` : `${them} throws ${r.total}.`);
          setGame(next);
          finish(next);
        }, 700);
      }, 650);
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);

  const again = () => {
    setGame(urStart());
    setRoll(undefined);
    say("The pieces go back in their box and out again.");
  };

  // A game abandoned halfway forfeits the stake, which is already out of the purse.
  const sitting = (): Sitting => ({ net: m.purse - (start ?? 0), minutes: Math.max(1, turns) });
  return { game, roll, rolling, moves, ...m, note, log, throwDice, move, again, sitting };
}

const CHO_STAKES = [0, 1, 2, 5];

/** The dealer shakes and turns the cup down; the player calls chō or han; the cup comes up. */
export function useChoHan(seed: string, names: string[], start: number | undefined, money: Money) {
  const rand = useRand(seed);
  const { note, log, say } = useLog(`${names[0]} shakes the cup and turns it down. Chō or han?`);
  const [purse, setPurse] = useState(start ?? 0);
  const [stake, setStake] = useState(start ? 1 : 0);
  const [dice, setDice] = useState<Pair>();
  const [calls, setCalls] = useState<("chō" | "han")[]>([]);
  const [rolling, setRolling] = useState(false);
  const [rounds, setRounds] = useState(0);
  const call = (mine: "chō" | "han") => {
    if (rolling) return;
    if (purse < stake) return say(`You don't have ${money(stake)} to bet.`);
    const others = names.slice(1).map((_, i) => (random(seed, "call", rounds, i) < 0.5 ? "chō" : "han") as "chō" | "han");
    setCalls([mine, ...others]);
    setDice(undefined);
    setRolling(true);
    window.setTimeout(() => {
      const d = throwPair(rand);
      const won = choHan(d) === mine;
      const cut = won && stake >= 5 ? 1 : 0;
      setRolling(false);
      setDice(d);
      setRounds((n) => n + 1);
      setPurse((p) => p + (won ? stake - cut : -stake));
      say(`${d[0]} and ${d[1]}: ${choHan(d)}. ${won ? (stake ? `You win ${money(stake - cut)}${cut ? ` after the house takes ${money(cut)}` : ""}.` : "You called it.") : stake ? `You lose ${money(stake)}.` : "You called it wrong."}`);
    }, 1100);
  };
  const sitting = (): Sitting => ({ net: purse - (start ?? 0), minutes: Math.max(1, rounds * 2) });
  return { purse, stake, stakes: start === undefined ? [] : CHO_STAKES, setStake: (n: number) => !rolling && setStake(n), dice, calls, rolling, note, log, call, sitting };
}

/** The player casts against one setter: call a main, throw for a nick or a chance. */
export function useHazard(seed: string, them: string, start: number | undefined, money: Money) {
  const rand = useRand(seed);
  const { note, log, say } = useLog(`${them} will set against you. Call a main from 5 to 9 and throw.`);
  const [purse, setPurse] = useState(start ?? 0);
  const [stake, setStake] = useState(start ? 1 : 0);
  const [main, setMain] = useState(7);
  const [chance, setChance] = useState<number>();
  const [dice, setDice] = useState<Pair>();
  const [rolling, setRolling] = useState(false);
  const [throws, setThrows] = useState(0);
  const throwDice = () => {
    if (rolling) return;
    if (chance === undefined && purse < stake) return say(`You don't have ${money(stake)} to stake.`);
    setRolling(true);
    window.setTimeout(() => {
      const d = throwPair(rand);
      const total = d[0] + d[1];
      const r = hazard(main, chance, total);
      setRolling(false);
      setDice(d);
      setThrows((n) => n + 1);
      if (r === "chance") {
        setChance(total);
        return say(`${total}. That's your chance: throw ${total} again before ${main} to win.`);
      }
      if (r === "again") return say(`${total}. Still looking for ${chance}, and dreading ${main}.`);
      setChance(undefined);
      setPurse((p) => p + (r === "nick" ? stake : -stake));
      const prize = stake ? ` ${money(stake)}` : "";
      say(r === "nick" ? `${total}. You win${prize}${chance === undefined ? ": a nick" : ""}.` : `${total}. ${chance === undefined ? "Thrown out" : "Your main came up"}; ${them} wins${prize}.`);
    }, 800);
  };
  const sitting = (): Sitting => ({ net: purse - (start ?? 0), minutes: Math.max(1, Math.ceil(throws / 2)) });
  return { purse, stake, setStake: (n: number) => chance === undefined && !rolling && setStake(n), main, setMain: (n: number) => chance === undefined && !rolling && setMain(n), chance, dice, rolling, note, log, throwDice, sitting };
}

/** Tables against one opponent; `start` undefined plays for nothing. */
export function useTables(seed: string, them: string, start: number | undefined, money: Money) {
  const rand = useRand(seed);
  const { note, log, say } = useLog(`${them} sets out the men.${start === undefined ? " Nobody here plays for coin." : " You each stake on the game."}`);
  const m = useMatch(start, money, say);
  const [game, setGame] = useState<TablesState>(tablesStart);
  const [shown, setShown] = useState<Pair>();
  const [rolling, setRolling] = useState(false);
  const [turns, setTurns] = useState(0);
  const moves = useMemo(() => (game.turn === 0 && !rolling ? tablesMoves(game) : []), [game, rolling]);
  const finish = (next: TablesState) => {
    if (next.winner === undefined) return;
    m.settle(next.winner === 0 ? "won" : "lost");
    say(next.winner === 0 ? `All fifteen off. You win${m.won}.` : `${them} bears off the last man${m.stake ? " and takes the stakes" : ""}.`);
  };
  const throwDice = () => {
    if (rolling || game.turn !== 0 || game.dice.length || game.winner !== undefined || !m.begin()) return;
    const d = throwPair(rand);
    setShown(d);
    setRolling(true);
    setTurns((n) => n + 1);
    window.setTimeout(() => {
      setRolling(false);
      const next = tablesEnd({ ...game, dice: diceFor(d) });
      if (next.turn !== 0) say(`You throw ${d[0]} and ${d[1]}, but no man can move.`);
      else say(d[0] === d[1] ? `Doubles: four ${d[0]}s to play.` : `You throw ${d[0]} and ${d[1]}.`);
      setGame(next);
    }, 650);
  };
  const move = (mv: TablesMove) => {
    const next = tablesEnd(tablesApply(game, mv));
    if (mv.hit) say(`You hit their man and send it to the bar.`);
    setGame(next);
    finish(next);
  };
  useEffect(() => {
    if (game.turn !== 1 || game.winner !== undefined) return;
    const d = throwPair(rand);
    let t = window.setTimeout(() => {
      setShown(d);
      setRolling(true);
      t = window.setTimeout(() => {
        setRolling(false);
        const plays = tablesPick({ ...game, dice: diceFor(d) });
        const after = plays.reduce(tablesApply, { ...game, dice: diceFor(d) });
        const hits = plays.filter((p) => p.hit).length;
        t = window.setTimeout(() => {
          say(!plays.length ? `${them} throws ${d[0]} and ${d[1]} and can't move.` : hits ? `${them} throws ${d[0]} and ${d[1]} and sends ${hits > 1 ? "two of your men" : "your man"} to the bar.` : `${them} throws ${d[0]} and ${d[1]}.`);
          const next = after.winner === undefined ? { ...after, turn: 0 as const, dice: [] } : after;
          setGame(next);
          finish(next);
        }, 500);
      }, 650);
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);
  const again = () => {
    setGame(tablesStart());
    setShown(undefined);
    say("The men go back to their places.");
  };
  const sitting = (): Sitting => ({ net: m.purse - (start ?? 0), minutes: Math.max(1, turns) });
  return { game, shown, rolling, moves, ...m, note, log, throwDice, move, again, sitting };
}

/** Oware against one opponent, who answers each sowing after a pause. */
export function useOware(them: string, start: number | undefined, money: Money) {
  const { note, log, say } = useLog(`${them} drops four seeds in every pit. You sow first.${start === undefined ? "" : " You each stake on the game."}`);
  const m = useMatch(start, money, say);
  const [game, setGame] = useState<OwareState>(owareStart);
  const [turns, setTurns] = useState(0);
  const moves = game.turn === 0 ? owareMoves(game) : [];
  const finish = (next: OwareState) => {
    if (next.winner === undefined) return false;
    m.settle(next.winner === 0 ? "won" : next.winner === 1 ? "lost" : "draw");
    say(next.winner === "draw" ? "Twenty-four seeds each: a draw." : next.winner === 0 ? `You have ${next.stores[0]} seeds. You win${m.won}.` : `${them} has ${next.stores[1]} seeds and wins${m.stake ? " the stakes" : ""}.`);
    return true;
  };
  const sow = (pit: number) => {
    if (!moves.includes(pit) || !m.begin()) return;
    const r = owarePlay(game, pit);
    setGame(r.state);
    setTurns((n) => n + 1);
    if (!finish(r.state)) say(r.took ? `You take ${r.took} seeds.` : `You sow ${game.pits[pit]}.`);
  };
  useEffect(() => {
    if (game.turn !== 1 || game.winner !== undefined) return;
    const t = window.setTimeout(() => {
      const r = owarePlay(game, owarePick(game));
      setGame(r.state);
      if (!finish(r.state)) say(r.took ? `${them} takes ${r.took} of your seeds.` : `${them} sows.`);
    }, 900);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);
  const again = () => {
    setGame(owareStart());
    say("The seeds go back, four to a pit.");
  };
  const sitting = (): Sitting => ({ net: m.purse - (start ?? 0), minutes: Math.max(1, turns) });
  return { game, moves, ...m, note, log, sow, again, sitting };
}
