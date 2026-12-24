"use client";

import { useEffect, useState } from "react";
import type { Dict } from "./i18n";
import { webApp } from "./tg";

type Card = { key: string; title: string; pitch: string; emoji: string; link: string };

/** Cards of our other Telegram games (cross-promotion hub at /api/xpromo). */
export function OurGames({ t, lang }: { t: Dict; lang: string }) {
  const [cards, setCards] = useState<Card[]>([]);
  useEffect(() => {
    const initData = webApp()?.initData;
    if (!initData) return;
    fetch("/api/xpromo", { method: "POST", body: JSON.stringify({ initData, action: "status", lang }), cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; cards?: Card[] }) => j.ok && setCards(j.cards ?? []))
      .catch(() => {});
  }, [lang]);
  if (!cards.length) return null;
  const open = (link: string) => {
    const w = webApp();
    if (w) w.openTelegramLink(link);
    else window.open(link, "_blank");
  };
  return (
    <div className="card">
      <h3>🎮 {t.ourGames}</h3>
      <div className="games">
        {cards.map((c) => (
          <button key={c.key} className="game-row" onClick={() => open(c.link)}>
            <span className="game-ico">{c.emoji}</span>
            <span className="game-txt">
              <b>{c.title}</b>
              <small className="muted">{c.pitch}</small>
            </span>
            <span className="game-go">›</span>
          </button>
        ))}
      </div>
    </div>
  );
}
