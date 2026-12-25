"use client";

import { useEffect, useState } from "react";
import { FRIEND_TITLES, friendTitle, REFERRAL_BONUS, REFERRAL_GAMES, referralLink } from "@/modules/nardy/meta";
import type { friendsList } from "@/modules/nardy/service";
import type { Dict, Lang } from "./i18n";
import { LogoMark } from "./Logo";
import { api, haptic, shareLink, webApp } from "./tg";
import { Avatar } from "./ui";

type List = Awaited<ReturnType<typeof friendsList>>;

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k: string) => String(v[k] ?? ""));

export function Friends({
  t,
  lang,
  tgId,
  mainApp,
  onOpen,
}: {
  t: Dict;
  lang: Lang;
  tgId: string;
  mainApp: boolean;
  onOpen: (id: string) => void;
}) {
  const [list, setList] = useState<List | null>(null);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const link = referralLink(tgId, mainApp);

  useEffect(() => {
    api<List>("friends")
      .then(setList)
      .catch(() => {});
  }, []);

  const say = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 1800);
  };

  const challenge = async () => {
    if (busy) return;
    setBusy(true);
    haptic("medium");
    try {
      onOpen((await api<{ id: string }>("invite", { body: {} })).id);
    } catch (e) {
      setBusy(false);
      if (e instanceof Error && e.message === "in_game") webApp()?.showAlert?.(t.joinInGame);
    }
  };

  const credited = list?.credited ?? 0;
  const { cur, next } = friendTitle(credited);
  const prevNeed = cur?.need ?? 0;
  const pct = next ? Math.round(((credited - prevNeed) / (next.need - prevNeed)) * 100) : 100;

  return (
    <div className="page friends">
      <div className="fr-hero">
        <LogoMark size={64} />
        <h1>{t.friendsTitle}</h1>
        <p className="muted">{fill(t.friendsLead, { n: REFERRAL_BONUS })}</p>
      </div>

      <div className="fr-stats">
        <div>
          <b>{list?.invited ?? "…"}</b>
          <span>{t.friendsInvited}</span>
        </div>
        <div>
          <b>{list ? credited : "…"}</b>
          <span>{t.friendsCredited}</span>
        </div>
        <div>
          <b>{list ? `+${list.earned}` : "…"}</b>
          <span>{t.friendsEarned}</span>
        </div>
      </div>

      <div className="card">
        <h3>{t.myLink}</h3>
        <div className="fr-link">
          <code>{link.replace("https://", "")}</code>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              void navigator.clipboard?.writeText(link).then(() => {
                haptic("success");
                say(t.copied);
              });
            }}
          >
            {t.copy}
          </button>
        </div>
        <button className="btn btn-gold" onClick={() => shareLink(link, fill(t.inviteShareText, { n: REFERRAL_BONUS }))}>
          👥 {t.inviteFriend}
        </button>
        <button className="btn btn-green" disabled={busy} onClick={challenge}>
          🤝 {t.challengeFriend}
        </button>
        <p className="muted small">{t.challengeNote}</p>
      </div>

      <div className="card">
        <h3>{t.titlesTitle}</h3>
        <div className="fr-prog">
          <div className="lprog-bar">
            <div style={{ width: `${pct}%`, background: "linear-gradient(90deg,#b8862b,#f7d774)" }} />
          </div>
          <span className="muted">{next ? fill(t.toNextTitle, { n: next.need - credited, t: next[lang] }) : t.allTitles}</span>
        </div>
        <ul className="titles">
          {FRIEND_TITLES.map((x) => {
            const got = credited >= x.need;
            return (
              <li key={x.key} className={got ? "got" : ""}>
                <span className="t-ico">{x.icon}</span>
                <span className="t-name">
                  <b>{x[lang]}</b>
                  <small>
                    {fill(t.titleNeed, { n: x.need })} · {fill(t.titleBonus, { n: x.bonus })}
                  </small>
                </span>
                {got && <span className="t-got">✓ {t.titleGot}</span>}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card">
        <h3>{t.howTitle}</h3>
        <ol className="how">
          <li>{t.how1}</li>
          <li>{fill(t.how2, { g: REFERRAL_GAMES })}</li>
          <li>{fill(t.how3, { n: REFERRAL_BONUS })}</li>
        </ol>
      </div>

      <div className="card">
        <h3>
          {t.myFriends} {list && list.invited > 0 ? `· ${list.invited}` : ""}
        </h3>
        {!list ? (
          <div className="spinner small" />
        ) : list.rows.length === 0 ? (
          <p className="muted">{t.noFriends}</p>
        ) : (
          <ul className="fr-list">
            {list.rows.map((r) => (
              <li key={r.id}>
                <Avatar name={r.name} url={r.photoUrl} size={30} />
                <span className="lb-name">{r.name}</span>
                {r.credited ? (
                  <span className="fr-ok">✓ {t.friendDone}</span>
                ) : (
                  <span className="muted small">{fill(t.friendGames, { a: r.games, b: REFERRAL_GAMES })}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
