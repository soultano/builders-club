"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { absOf, applySteps, countAt, legalTurns, newGame, other, pathOf, type Color, type NardyState, type Pos, type Step } from "@/modules/nardy/engine";
import { inviteLink, leagueOf, referralLink } from "@/modules/nardy/meta";
import type { getGame, TurnEvent } from "@/modules/nardy/service";
import { Board, checkerXY, Dice, offXY, type Flying } from "./Board";
import type { Dict, Lang } from "./i18n";
import { adsEnabled, api, haptic, shareLink, showAd, webApp } from "./tg";
import { Avatar, LeagueBadge, TitleTag } from "./ui";

export type GameView = Awaited<ReturnType<typeof getGame>>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const FLY_MS = 230;

export function GameScreen(props: { id: string; t: Dict; lang: Lang; tgId: string; mainApp: boolean; onHome: () => void; onOpen: (id: string) => void }) {
  const { t } = props;
  const [game, setGame] = useState<GameView | null>(null);
  const [disp, setDisp] = useState<Pos | null>(null);
  const [dispDice, setDispDice] = useState<{ dice: [number, number] | null; color: Color; used: number[]; roll: number }>({ dice: null, color: 0, used: [], roll: 0 });
  const [played, setPlayed] = useState<Step[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [flying, setFlying] = useState<Flying>(null);
  const [hiddenTop, setHiddenTop] = useState<number | null>(null);
  const [lastTo, setLastTo] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [err, setErr] = useState<string | null>(null);
  const [adBack, setAdBack] = useState<number | null>(null);
  const [waitSince] = useState(() => Date.now());
  const busyRef = useRef(false);
  const gameRef = useRef<GameView | null>(null);
  const flyKey = useRef(0);
  const [clockSkew, setClockSkew] = useState(0);
  const lossAdShown = useRef<string | null>(null);

  const me = game?.myColor ?? 0;

  const say = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast((x) => (x === m ? null : x)), 2200);
  }, []);

  const showServer = useCallback((g: GameView) => {
    gameRef.current = g;
    setClockSkew(g.serverNow - Date.now());
    setGame(g);
    setDisp({ points: g.state.points, off: g.state.off });
    setDispDice({ dice: g.state.dice, color: g.state.turn, used: [], roll: g.version * 10 + 1 });
    setPlayed([]);
    setSelected(null);
  }, []);

  /** Animate a checker of `color` along steps from position `base`. Returns the final position. */
  const animate = useCallback(async (base: Pos, color: Color, dice: [number, number], steps: Step[], viewer: Color) => {
    let pos = base;
    setDispDice((d) => ({ dice, color, used: [], roll: d.roll + 1 }));
    await sleep(450);
    const used: number[] = [];
    const landed = new Set<number>();
    const st: NardyState = { points: pos.points, off: pos.off, turn: color, dice, turns: [9, 9], winner: null, mars: false };
    for (const s of steps) {
      const fromAbs = absOf(color, s.from);
      const n = countAt(pos.points, color, fromAbs);
      const from = checkerXY(viewer, fromAbs, n - 1, n);
      const toIdx = s.from + s.die;
      let to;
      if (toIdx > 23) to = offXY(viewer, color, pos.off[color]);
      else {
        const ta = absOf(color, toIdx);
        const m = countAt(pos.points, color, ta);
        to = checkerXY(viewer, ta, m, m + 1);
        landed.add(ta);
      }
      flyKey.current++;
      setHiddenTop(fromAbs);
      setFlying({ key: flyKey.current, color, from, to });
      await sleep(FLY_MS);
      try {
        pos = applySteps({ ...st, points: pos.points, off: pos.off }, [s]);
      } catch {
        break;
      }
      used.push(s.die);
      setDisp(pos);
      setHiddenTop(null);
      setFlying(null);
      setDispDice((d) => ({ ...d, used: [...used] }));
      haptic("light");
      await sleep(90);
    }
    setLastTo(landed);
    return pos;
  }, []);

  const playEvents = useCallback(
    async (base: Pos, events: TurnEvent[], viewer: Color) => {
      let pos = base;
      for (const ev of events) {
        if (ev.steps.length === 0) {
          setDispDice((d) => ({ dice: ev.dice, color: ev.color, used: [], roll: d.roll + 1 }));
          say(t.noMoves);
          await sleep(1100);
          continue;
        }
        if (ev.auto) say(t.autoMove);
        pos = await animate(pos, ev.color, ev.dice, ev.steps, viewer);
        await sleep(250);
      }
    },
    [animate, say, t],
  );

  const applyUpdate = useCallback(
    async (g: GameView, base: Pos | null, events: TurnEvent[]) => {
      if (base && events.length) {
        busyRef.current = true;
        setBusy(true);
        await playEvents(base, events, g.myColor);
        busyRef.current = false;
        setBusy(false);
      }
      showServer(g);
      if (g.status === "active" && g.state.turn === g.myColor) haptic("medium");
    },
    [playEvents, showServer],
  );

  // show a game; a game that has just started replays its opening moves from the start position
  const present = useCallback(
    (g: GameView) => {
      const fresh = g.state.turns[0] + g.state.turns[1] === g.events.length && g.events.length > 0;
      if (fresh && g.status === "active") {
        const start = newGame(0, [1, 1]);
        setGame(g);
        gameRef.current = g;
        setDisp({ points: start.points, off: start.off });
        void applyUpdate(g, { points: start.points, off: start.off }, g.events);
      } else showServer(g);
    },
    [applyUpdate, showServer],
  );

  // initial load
  useEffect(() => {
    let off = false;
    api<GameView>("game", { query: { id: props.id } })
      .then((g) => !off && present(g))
      .catch((e) => !off && setErr(String(e.message)));
    return () => {
      off = true;
    };
  }, [props.id, present]);

  // public search: if nobody joins within a few seconds, start against the computer
  const searchingId = game && game.status === "waiting" && game.isPublic ? game.id : null;
  useEffect(() => {
    if (!searchingId) return;
    const h = setTimeout(
      () => {
        busyRef.current = true;
        api<GameView>("matchbot", { body: { id: searchingId } })
          .then((g) => {
            busyRef.current = false;
            present(g);
          })
          .catch(() => {
            busyRef.current = false;
          });
      },
      // somebody else has the app open: give them 20–30 s to press «Play online»; nobody: the computer right away
      (gameRef.current?.othersOnline ?? 0) > 0 ? 20000 + Math.floor(Math.random() * 10000) : 1500 + Math.floor(Math.random() * 1000),
    );
    return () => clearTimeout(h);
  }, [searchingId, present]);

  // polling while waiting for the opponent
  const waitingForOther = !!game && (game.status === "waiting" || (game.status === "active" && game.state.turn !== game.myColor));
  useEffect(() => {
    if (!waitingForOther) return;
    const h = setInterval(async () => {
      if (busyRef.current) return;
      const cur = gameRef.current;
      if (!cur) return;
      try {
        const g = await api<GameView>("game", { query: { id: cur.id } });
        if (busyRef.current || g.version === gameRef.current?.version) return;
        const prev = gameRef.current!;
        const continuous = g.version === prev.version + 1 && prev.status === "active";
        await applyUpdate(g, continuous ? { points: prev.state.points, off: prev.state.off } : null, continuous ? g.events : []);
      } catch {}
    }, 1500);
    return () => clearInterval(h);
  }, [waitingForOther, applyUpdate]);

  // clock
  useEffect(() => {
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, []);

  const myTurn = !!game && game.status === "active" && game.state.turn === me && !busy && !!game.state.dice;
  const legal = useMemo(() => (myTurn && game ? legalTurns(game.state) : []), [myTurn, game]);
  const candidates = useMemo(
    () => legal.filter((q) => played.every((s, k) => q[k] && q[k].from === s.from && q[k].die === s.die)),
    [legal, played],
  );
  const maxLen = legal[0]?.length ?? 0;
  const complete = myTurn && played.length === maxLen && maxLen > 0;

  const selectable = useMemo(() => {
    const s = new Set<number>();
    if (!myTurn || complete) return s;
    for (const q of candidates) if (q[played.length]) s.add(absOf(me, q[played.length].from));
    return s;
  }, [candidates, played.length, myTurn, complete, me]);

  /** destinations for the selected checker, each with the step chain that gets there */
  const chains = useMemo(() => {
    const m = new Map<number, Step[]>();
    if (selected === null || !myTurn) return m;
    const f = pathOf(me, selected);
    for (const q of candidates) {
      let cur = f;
      const chain: Step[] = [];
      for (let j = played.length; j < q.length && q[j].from === cur; j++) {
        chain.push(q[j]);
        const dest = Math.min(cur + q[j].die, 24);
        if (!m.has(dest) || m.get(dest)!.length > chain.length) m.set(dest, [...chain]);
        if (dest > 23) break;
        cur = dest;
      }
    }
    return m;
  }, [selected, candidates, played.length, myTurn, me]);

  const targets = useMemo(() => {
    const s = new Set<number>();
    for (const d of chains.keys()) if (d <= 23) s.add(absOf(me, d));
    return s;
  }, [chains, me]);

  const doChain = useCallback(
    async (chain: Step[]) => {
      if (!disp) return;
      busyRef.current = true;
      setSelected(null);
      let pos = disp;
      const done: Step[] = [];
      for (const s of chain) {
        const fromAbs = absOf(me, s.from);
        const n = countAt(pos.points, me, fromAbs);
        const from = checkerXY(me, fromAbs, n - 1, n);
        const ti = s.from + s.die;
        let to;
        if (ti > 23) to = offXY(me, me, pos.off[me]);
        else {
          const ta = absOf(me, ti);
          const m2 = countAt(pos.points, me, ta);
          to = checkerXY(me, ta, m2, m2 + 1);
        }
        flyKey.current++;
        setHiddenTop(fromAbs);
        setFlying({ key: flyKey.current, color: me, from, to });
        await sleep(FLY_MS);
        const st = gameRef.current!.state;
        pos = applySteps({ ...st, points: pos.points, off: pos.off }, [s]);
        done.push(s);
        setDisp(pos);
        setHiddenTop(null);
        setFlying(null);
        haptic("light");
      }
      setPlayed((p) => {
        const next = [...p, ...done];
        setDispDice((d) => ({ ...d, used: next.map((x) => x.die) }));
        return next;
      });
      busyRef.current = false;
    },
    [disp, me],
  );

  const onPoint = (abs: number) => {
    if (!myTurn || busyRef.current) return;
    if (selected !== null) {
      const d = pathOf(me, abs);
      const chain = chains.get(d);
      if (chain && abs !== selected) return void doChain(chain);
    }
    if (selectable.has(abs) && abs !== selected) {
      setSelected(abs);
      haptic("light");
    } else setSelected(null);
  };
  const onOff = () => {
    const chain = chains.get(24);
    if (chain && !busyRef.current) void doChain(chain);
  };

  const undo = () => {
    if (!game || busyRef.current) return;
    setPlayed([]);
    setSelected(null);
    setDisp({ points: game.state.points, off: game.state.off });
    setDispDice((d) => ({ ...d, used: [] }));
  };

  const submit = async () => {
    if (!game || !disp || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const g = await api<GameView>("move", { body: { id: game.id, version: game.version, steps: played } });
      busyRef.current = false;
      setBusy(false);
      await applyUpdate(g, disp, g.events.slice(1));
    } catch {
      busyRef.current = false;
      setBusy(false);
      const g = await api<GameView>("game", { query: { id: game.id } }).catch(() => null);
      if (g) showServer(g);
    }
  };

  const resign = () => {
    const w = webApp();
    const go = async () => {
      const g = await api<GameView>("resign", { body: { id: game!.id } }).catch(() => null);
      if (g) showServer(g);
    };
    if (w?.showConfirm && w.isVersionAtLeast?.("6.2")) w.showConfirm(t.resignConfirm, (ok) => ok && void go());
    else if (window.confirm(t.resignConfirm)) void go();
  };

  // ad after a loss (once per game)
  const finished = game?.status === "finished";
  const iLost = finished && game!.winnerColor !== me;
  useEffect(() => {
    if (!finished || !iLost || !game || lossAdShown.current === game.id) return;
    lossAdShown.current = game.id;
    if (adsEnabled()) void showAd();
  }, [finished, iLost, game]);

  const again = async () => {
    if (!game) return;
    try {
      let id: string;
      if (game.isPublic) id = (await api<{ id: string }>("match", { body: {} })).id;
      else if (game.mode === "bot") id = (await api<{ id: string }>("bot", { body: { level: game.botLevel ?? 1 } })).id;
      else id = (await api<{ id: string }>("invite", { body: {} })).id;
      props.onOpen(id);
    } catch {
      say(t.error);
    }
  };

  const claimAd = async () => {
    if (!game) return;
    const ok = await showAd();
    if (!ok) return;
    try {
      const r = await api<{ back: number }>("ad", { body: { id: game.id } });
      setAdBack(r.back);
      haptic("success");
    } catch {}
  };

  if (err) {
    return (
      <div className="center">
        <p>{t.error}</p>
        <button className="btn" onClick={props.onHome}>
          {t.home}
        </button>
      </div>
    );
  }
  if (!game || !disp) return <div className="center spinner" />;

  // ── waiting room ──
  if (game.status === "waiting" || game.status === "cancelled") {
    const link = game.code ? inviteLink(game.code, props.mainApp) : "";
    const cancel = async () => {
      await api("cancel", { body: { id: game.id } }).catch(() => {});
      props.onHome();
    };
    // stop the search and open a private game with a link for a friend
    const inviteInstead = async () => {
      busyRef.current = true;
      try {
        props.onOpen((await api<{ id: string }>("invite", { body: {} })).id);
      } catch {
        busyRef.current = false;
        say(t.error);
      }
    };
    return (
      <div className="wait">
        <div className="wait-dice">
          <Dice dice={[6, 5]} used={[]} rolling={Math.floor(now / 1500)} />
        </div>
        {game.isPublic ? (
          <>
            <h2>{t.searching}</h2>
            <p className="muted">{t.searchingHint}</p>
            <p className="muted">{Math.floor((now - waitSince) / 1000)} {t.timeLeft}</p>
            {(game.othersOnline ?? 0) > 0 && <p className="muted">🟢 {t.onlineNow.replace("{n}", String((game.othersOnline ?? 0) + 1))}</p>}
            <button className="btn btn-gold" onClick={inviteInstead}>
              🤝 {t.callFriend}
            </button>
            <p className="muted small">{t.callFriendHint}</p>
          </>
        ) : (
          <>
            <h2>{t.waitingFriend}</h2>
            <p className="muted">{t.sendLink}</p>
            <button className="btn btn-gold" onClick={() => shareLink(link, t.shareText)}>
              ✈️ {t.sendBtn}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                void navigator.clipboard?.writeText(link).then(() => say(t.copied));
              }}
            >
              {t.copy}
            </button>
            <p className="muted small">{t.challengeNote}</p>
          </>
        )}
        <button className="btn btn-ghost" onClick={cancel}>
          {t.cancel}
        </button>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  const opp = other(me);
  const oppName = game.opponent?.name ?? "…";
  const skewNow = now + clockSkew;
  const secs = game.turnDeadline && game.status === "active" ? Math.max(0, Math.ceil((game.turnDeadline - skewNow) / 1000)) : null;
  const turnLabel = game.status !== "active" ? "" : game.state.turn === me ? t.yourTurn : t.oppTurn;
  const delta = game.ratingDelta?.[me] ?? 0;
  const won = finished && game.winnerColor === me;

  return (
    <div className="game">
      <div className="pbar">
        <div className={`pl${game.state.turn === opp && game.status === "active" ? " pl-on" : ""}`}>
          <Avatar name={oppName} url={game.opponent?.photoUrl} />
          <div>
            <div className="pl-name">
              {oppName} <TitleTag title={game.opponent?.title} lang={props.lang} />
            </div>
            <div className="pl-sub">
              {game.opponent && <LeagueBadge rating={game.opponent.rating} lang={props.lang} small />}
              <span className="chip-off">
                {disp.off[opp]}/15 {t.off}
              </span>
            </div>
          </div>
        </div>
        {secs !== null && game.state.turn === opp && <div className={`timer${secs <= 10 ? " timer-low" : ""}`}>{secs}</div>}
      </div>

      <div className="board-wrap">
        <Board
          pos={disp}
          viewer={me}
          selectable={selectable}
          selected={selected}
          targets={targets}
          offTarget={chains.has(24)}
          hiddenTop={hiddenTop}
          flying={flying}
          lastTo={lastTo}
          onPoint={onPoint}
          onOff={onOff}
        />
        <div className={`dice-float ${dispDice.color === me ? "dice-me" : "dice-opp"}`}>
          <Dice dice={dispDice.dice} used={dispDice.used} rolling={dispDice.roll} />
        </div>
      </div>

      <div className="pbar">
        <div className={`pl${game.state.turn === me && game.status === "active" ? " pl-on" : ""}`}>
          <Avatar name={game.me.name} url={game.me.photoUrl} />
          <div>
            <div className="pl-name">{t.you}</div>
            <div className="pl-sub">
              <LeagueBadge rating={game.me.rating} lang={props.lang} small />
              <span className="chip-off">
                {disp.off[me]}/15 {t.off}
              </span>
            </div>
          </div>
        </div>
        {secs !== null && game.state.turn === me && <div className={`timer${secs <= 10 ? " timer-low" : ""}`}>{secs}</div>}
      </div>

      <div className="controls">
        <div className="turn-label">{turnLabel}</div>
        <div className="row">
          {myTurn && played.length > 0 && (
            <button className="btn btn-ghost" onClick={undo}>
              ↩ {t.undo}
            </button>
          )}
          {complete && (
            <button className="btn btn-gold btn-pulse" onClick={submit}>
              ✓ {t.done}
            </button>
          )}
        </div>
        {game.status === "active" && (
          <button className="link-btn" onClick={resign}>
            🏳 {t.resign}
          </button>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}

      {finished && !busy && (
        <div className="overlay">
          <div className={`result ${won ? "result-win" : "result-lose"}`}>
            <div className="result-emoji">{won ? "🏆" : "🎲"}</div>
            <h2>{won ? t.win : t.lose}</h2>
            {game.winPoints === 2 && <p className="gold">{won ? t.mars : t.marsLose}</p>}
            <div className={`delta ${delta >= 0 ? "up" : "down"}`}>
              {delta >= 0 ? "+" : ""}
              {delta} {t.rating}
            </div>
            <LeagueProgress rating={game.me.rating} lang={props.lang} t={t} />
            {!won && adsEnabled() && !game.adClaimed && adBack === null && delta < 0 && (
              <button className="btn btn-green" onClick={claimAd}>
                📺 {t.adBack.replace("{n}", String(Math.ceil(-delta / 2)))}
              </button>
            )}
            {adBack !== null && <p className="gold">{t.adDone.replace("{n}", String(adBack))}</p>}
            <button className="btn btn-gold" onClick={again}>
              {won ? t.again : t.rematch}
            </button>
            {won && (
              <button className="btn btn-ghost" onClick={() => shareLink(referralLink(props.tgId, props.mainApp), t.winText)}>
                📣 {t.shareWin}
              </button>
            )}
            <button className="btn btn-ghost" onClick={props.onHome}>
              {t.home}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function LeagueProgress({ rating, lang, t }: { rating: number; lang: Lang; t: Dict }) {
  const lg = leagueOf(rating);
  const pct = lg.next ? Math.min(100, Math.round(((rating - lg.min) / (lg.next.min - lg.min)) * 100)) : 100;
  return (
    <div className="lprog">
      <div className="lprog-top">
        <LeagueBadge rating={rating} lang={lang} />
        {lg.next && (
          <span className="muted">
            {lg.next.min - rating} {t.toNext} {lg.next[lang]}
          </span>
        )}
      </div>
      <div className="lprog-bar">
        <div style={{ width: `${pct}%`, background: lg.color }} />
      </div>
    </div>
  );
}
