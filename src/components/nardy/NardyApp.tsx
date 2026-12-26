"use client";

import { useCallback, useEffect, useState } from "react";
import { cityName, COUNTRIES, countryName, friendTitle, langOf, NARDY_BOT, UZ_CITIES } from "@/modules/nardy/meta";
import type { leaderboard, profile } from "@/modules/nardy/service";
import { GameScreen, LeagueProgress } from "./GameScreen";
import { DICT, type Dict, type Lang } from "./i18n";
import { api, haptic, webApp } from "./tg";
import { Friends } from "./Friends";
import { Logo, LogoMark } from "./Logo";
import { OurGames } from "./OurGames";
import { Avatar, LangSwitch, LeagueBadge, TitleTag } from "./ui";

type Profile = Awaited<ReturnType<typeof profile>>;
type Board = Awaited<ReturnType<typeof leaderboard>>;
type Screen = { name: "loading" } | { name: "notg" } | { name: "error" } | { name: "location" } | { name: "home" } | { name: "friends" } | { name: "game"; id: string };

export function NardyApp() {
  const [screen, setScreen] = useState<Screen>({ name: "loading" });
  const [me, setMe] = useState<Profile | null>(null);
  const [lang, setLang] = useState<Lang>("ru");
  const t = DICT[lang];

  const loadMe = useCallback(async () => {
    const p = await api<Profile>("me");
    setMe(p);
    return p;
  }, []);

  const changeLang = useCallback((l: Lang) => {
    setLang(l);
    haptic("light");
    void api("lang", { body: { lang: l } }).catch(() => {});
  }, []);

  const goHome = useCallback(() => {
    setScreen({ name: "home" });
    void loadMe().catch(() => {});
  }, [loadMe]);

  useEffect(() => {
    let tries = 0;
    const boot = async () => {
      const w = webApp();
      if (!w) {
        if (tries++ < 20) return void setTimeout(boot, 100);
        window.location.replace(`https://t.me/${NARDY_BOT}`);
        return setScreen({ name: "notg" });
      }
      if (!w.initData) {
        // the game lives only inside Telegram
        window.location.replace(`https://t.me/${NARDY_BOT}`);
        return setScreen({ name: "notg" });
      }
      w.ready();
      w.expand();
      try {
        w.setHeaderColor?.("#0e1b15");
        w.setBackgroundColor?.("#0e1b15");
        if (w.isVersionAtLeast?.("7.7")) w.disableVerticalSwipes?.();
      } catch {}
      const lc = w.initDataUnsafe.user?.language_code ?? "";
      setLang(langOf(lc));
      try {
        const p = await loadMe();
        setLang(p.lang);
        const q = new URLSearchParams(window.location.search);
        const sp = w.initDataUnsafe.start_param ?? "";
        const join = q.get("join") ?? (/^g_[A-Z0-9]{6}$/.test(sp) ? sp.slice(2) : null);
        const gameId = q.get("game");
        if (join) {
          try {
            const r = await api<{ id: string }>("join", { body: { code: join } });
            return setScreen({ name: "game", id: r.id });
          } catch (e) {
            const code = e instanceof Error ? e.message : "";
            const d = DICT[p.lang];
            const msg = code === "in_game" ? d.joinInGame : code === "taken" ? d.joinTaken : d.joinBad;
            if (w.showAlert) w.showAlert(msg);
            else alert(msg);
          }
        }
        if (gameId) return setScreen({ name: "game", id: gameId });
        if (q.get("screen") === "friends" && p.me.country) return setScreen({ name: "friends" });
        setScreen(p.me.country ? { name: "home" } : { name: "location" });
      } catch {
        setScreen({ name: "error" });
      }
    };
    void boot();
  }, [loadMe]);

  // Telegram back button
  useEffect(() => {
    const bb = webApp()?.BackButton;
    if (!bb) return;
    const back = () => goHome();
    if (screen.name === "game" || screen.name === "friends" || (screen.name === "location" && me?.me.country)) {
      bb.show();
      bb.onClick(back);
    } else bb.hide();
    return () => bb.offClick(back);
  }, [screen.name, goHome, me?.me.country]);

  if (screen.name === "loading") return <div className="center spinner" />;
  if (screen.name === "notg")
    return (
      <div className="center">
        <LogoMark size={88} />
        <h1>{t.title}</h1>
        <p className="muted">{t.openInTg}</p>
        <a className="btn btn-gold" href={`https://t.me/${NARDY_BOT}`}>
          {t.openBtn}
        </a>
      </div>
    );
  if (screen.name === "error" || !me)
    return (
      <div className="center">
        <p>{t.error}</p>
        <button className="btn btn-gold" onClick={() => window.location.reload()}>
          {t.retry}
        </button>
      </div>
    );
  if (screen.name === "location")
    return (
      <Location
        t={t}
        lang={lang}
        onLang={changeLang}
        initial={me.me}
        onSaved={(p) => {
          setMe(p);
          setScreen({ name: "home" });
        }}
      />
    );
  if (screen.name === "game")
    return (
      <GameScreen
        key={screen.id}
        id={screen.id}
        t={t}
        lang={lang}
        tgId={me.me.tgId}
        mainApp={me.mainApp}
        onHome={goHome}
        onOpen={(id) => setScreen({ name: "game", id })}
      />
    );
  if (screen.name === "friends")
    return <Friends t={t} lang={lang} tgId={me.me.tgId} mainApp={me.mainApp} onOpen={(id) => setScreen({ name: "game", id })} />;
  return (
    <Home
      t={t}
      lang={lang}
      me={me}
      onOpen={(id) => setScreen({ name: "game", id })}
      onLocation={() => setScreen({ name: "location" })}
      onFriends={() => setScreen({ name: "friends" })}
      onLang={changeLang}
    />
  );
}

function Location({
  t,
  lang,
  onLang,
  initial,
  onSaved,
}: {
  t: Dict;
  lang: Lang;
  onLang: (l: Lang) => void;
  initial: Profile["me"];
  onSaved: (p: Profile) => void;
}) {
  const [country, setCountry] = useState(initial.country ?? "UZ");
  const [city, setCity] = useState(initial.city ?? "");
  const [busy, setBusy] = useState(false);
  const listed = country === "UZ" && UZ_CITIES.some((c) => c.key === city);
  const save = async () => {
    setBusy(true);
    try {
      onSaved(await api<Profile>("location", { body: { country, city } }));
      haptic("success");
    } catch {
      setBusy(false);
    }
  };
  return (
    <div className="page">
      <LangSwitch lang={lang} onChange={onLang} />
      <div className="logo">📍</div>
      <h1>{t.whereFrom}</h1>
      <p className="muted">{t.whereHint}</p>
      <h3>{t.country}</h3>
      <div className="chips">
        {COUNTRIES.map((c) => (
          <button
            key={c.key}
            className={`chip${c.key === country ? " chip-on" : ""}`}
            onClick={() => {
              setCountry(c.key);
              setCity("");
            }}
          >
            {c.flag} {c[lang]}
          </button>
        ))}
      </div>
      <h3>{t.city}</h3>
      {country === "UZ" && (
        <div className="chips">
          {UZ_CITIES.map((c) => (
            <button key={c.key} className={`chip${c.key === city ? " chip-on" : ""}`} onClick={() => setCity(c.key)}>
              {c[lang]}
            </button>
          ))}
        </div>
      )}
      <input
        className="input"
        placeholder={t.cityPlaceholder}
        value={listed ? "" : city}
        maxLength={40}
        onChange={(e) => setCity(e.target.value)}
      />
      <button className="btn btn-gold" disabled={busy || city.trim().length < 2} onClick={save}>
        {t.save}
      </button>
    </div>
  );
}

function Home({
  t,
  lang,
  me,
  onOpen,
  onLocation,
  onFriends,
  onLang,
}: {
  t: Dict;
  lang: Lang;
  me: Profile;
  onOpen: (id: string) => void;
  onLocation: () => void;
  onFriends: () => void;
  onLang: (l: Lang) => void;
}) {
  const [scope, setScope] = useState<"city" | "country" | "world">(me.me.city ? "city" : "world");
  const [board, setBoard] = useState<Board | null>(null);
  const [botPick, setBotPick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(me.online);

  // «Playing now: N» stays fresh while the main screen is open (the request also marks this player as online)
  useEffect(() => {
    const h = setInterval(() => {
      void api<{ online: number }>("online")
        .then((r) => setOnline(r.online))
        .catch(() => {});
    }, 20000);
    return () => clearInterval(h);
  }, []);

  useEffect(() => {
    let off = false;
    api<Board>("leaderboard", { query: { scope } })
      .then((b) => !off && setBoard(b))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [scope]);

  const run = async (action: string, body: unknown) => {
    if (busy) return;
    setBusy(true);
    haptic("medium");
    try {
      const r = await api<{ id: string }>(action, { body });
      onOpen(r.id);
    } catch (e) {
      setBusy(false);
      if (e instanceof Error && e.message === "in_game" && me.activeGameId) {
        const w = webApp();
        if (w?.showAlert) w.showAlert(t.joinInGame);
        onOpen(me.activeGameId);
      }
    }
  };

  const p = me.me;
  const rankLine = (n: number | null, label: string) => (
    <div className="rank">
      <b>{n ? `#${n}` : "—"}</b>
      <span>{label}</span>
    </div>
  );

  return (
    <div className="page home">
      <div className="topbar">
        <Logo title={t.title} sub={t.tagline} />
        <button className="fr-btn" onClick={onFriends}>
          👥 {t.friendsBtn}
          {me.me.friends > 0 && <span className="fr-count">{me.me.friends}</span>}
        </button>
      </div>
      <div className="hero">
        <Avatar name={p.name} url={p.photoUrl} size={56} />
        <div className="hero-txt">
          <div className="hero-name">
            {p.name} <TitleTag title={p.title} lang={lang} />
          </div>
          <button className="link-btn" onClick={onLocation}>
            📍 {cityName(p.city, lang)} · {countryName(p.country, lang)}
          </button>
        </div>
      </div>
      <LeagueProgress rating={p.rating} lang={lang} t={t} />

      {me.activeGameId && (
        <button className="btn btn-green" onClick={() => onOpen(me.activeGameId!)}>
          ▶️ {t.resume}
        </button>
      )}

      <button className="cta cta-main" disabled={busy} onClick={() => run("match", {})}>
        <span className="cta-ico">⚡</span>
        <span>
          <b>{t.playOnline}</b>
          <small>{t.playOnlineSub}</small>
          <small className="online-now">🟢 {t.onlineNow.replace("{n}", String(online))}</small>
        </span>
      </button>
      <div className="row2">
        <button className="cta" disabled={busy} onClick={() => setBotPick((x) => !x)}>
          <span className="cta-ico">🎯</span>
          <b>{t.playBot}</b>
        </button>
        <button className="cta" disabled={busy} onClick={() => run("invite", {})}>
          <span className="cta-ico">🤝</span>
          <b>{t.challenge}</b>
        </button>
      </div>
      {botPick && (
        <div className="row2">
          <button className="btn btn-ghost" disabled={busy} onClick={() => run("bot", { level: 1 })}>
            🙂 {t.botEasy}
          </button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => run("bot", { level: 2 })}>
            😈 {t.botHard}
          </button>
        </div>
      )}

      <div className="card">
        <h3>{t.ranksTitle}</h3>
        {p.games === 0 ? (
          <p className="muted">{t.noRank}</p>
        ) : (
          <div className="ranks">
            {rankLine(me.ranks.city, `${t.inCity}`)}
            {rankLine(me.ranks.country, t.inCountry)}
            {rankLine(me.ranks.world, t.inWorld)}
          </div>
        )}
        <div className="stats">
          <span>
            {t.stats}: <b>{p.wins}</b> / <b>{p.losses}</b>
          </span>
          <span>
            🔥 {t.streak}: <b>{p.streak}</b>
          </span>
        </div>
      </div>

      <button className="card invite" onClick={onFriends}>
        <span className="invite-ico">🎁</span>
        <span className="invite-txt">
          <b>{t.invite}</b>
          <small className="muted">
            {(() => {
              const nx = friendTitle(p.friends).next;
              return nx ? t.toNextTitle.replace("{n}", String(nx.need - p.friends)).replace("{t}", nx[lang]) : t.allTitles;
            })()}
            {me.referrals > 0 ? ` · ${t.friendsInvited}: ${me.referrals}` : ""}
          </small>
        </span>
        <span className="invite-go">›</span>
      </button>

      <OurGames t={t} lang={lang} />

      <div className="card">
        <h3>🏆 {t.leaders}</h3>
        <div className="tabs">
          {(["city", "country", "world"] as const).map((s) => (
            <button key={s} className={`tab${s === scope ? " tab-on" : ""}`} onClick={() => setScope(s)}>
              {s === "city" ? cityName(p.city, lang) : s === "country" ? countryName(p.country, lang) : `🌍 ${t.tabWorld}`}
            </button>
          ))}
        </div>
        {!board ? (
          <div className="spinner small" />
        ) : board.rows.length === 0 ? (
          <p className="muted">{t.emptyBoard}</p>
        ) : (
          <ol className="lb">
            {board.rows.map((r) => (
              <li key={r.id} className={r.isMe ? "lb-me" : ""}>
                <span className="lb-place">{r.place <= 3 ? ["🥇", "🥈", "🥉"][r.place - 1] : r.place}</span>
                <Avatar name={r.name} url={r.photoUrl} size={28} />
                <span className="lb-name">
                  {r.name}
                  {(r.title || scope !== "city") && (
                    <small>
                      <TitleTag title={r.title} lang={lang} /> {scope !== "city" ? cityName(r.city, lang) : ""}
                    </small>
                  )}
                </span>
                <LeagueBadge rating={r.rating} lang={lang} small />
              </li>
            ))}
          </ol>
        )}
        {board?.myPlace && board.myPlace > 50 && <p className="muted">#{board.myPlace} — {t.you}</p>}
      </div>

      <button
        className="card invite"
        onClick={() => {
          const url = "https://t.me/Claudebrouz_bot?start=nardy";
          const w = webApp();
          if (w) w.openTelegramLink(url);
          else window.open(url, "_blank");
        }}
      >
        <span className="invite-ico">🛠️</span>
        <span className="invite-txt">
          <b>{t.orderGame}</b>
          <small className="muted">{t.orderGameSub}</small>
        </span>
        <span className="invite-go">›</span>
      </button>

      <div className="lang-row">
        <span className="muted">🌐 {t.language}</span>
        <LangSwitch lang={lang} onChange={onLang} />
      </div>
    </div>
  );
}
