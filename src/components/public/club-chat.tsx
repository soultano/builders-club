import { FileText, Image as ImageIcon, Lock, Mic, Users } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { CLUB, CLUB_CHAT, type ChatMessage } from "@/content/club-chat";
import { cx } from "@/components/ui/primitives";

const AVATAR_TONES = ["bg-[#5b8def]", "bg-[#43a36b]", "bg-[#c26bd6]", "bg-[#e0a23a]"];

function Avatar({ m }: { m: ChatMessage }) {
  const tone = m.role === "founder" ? "bg-accent" : AVATAR_TONES[[...m.author].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  return (
    <span aria-hidden className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white", tone)}>
      {m.author[0]}
    </span>
  );
}

function Attachment({ a, locale }: { a: NonNullable<ChatMessage["attach"]>; locale: Locale }) {
  const Icon = a.kind === "voice" ? Mic : a.kind === "image" ? ImageIcon : FileText;
  return (
    <div className="mt-2 flex items-center gap-3 rounded-lg bg-[#eef3f8] px-3 py-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#3a8ee6] text-white">
        <Icon size={15} aria-hidden />
      </span>
      {a.kind === "voice" ? (
        <span className="flex flex-1 items-center gap-[3px]" aria-hidden>
          {[4, 9, 6, 12, 8, 14, 5, 10, 7, 13, 6, 9, 4, 11, 7, 5].map((h, i) => (
            <span key={i} className="w-[3px] rounded-full bg-[#3a8ee6]/70" style={{ height: h }} />
          ))}
        </span>
      ) : null}
      <span className="text-xs font-medium text-[#3a6a9a]">{a.label[locale]}</span>
    </div>
  );
}

function Bubble({ m, locale }: { m: ChatMessage; locale: Locale }) {
  return (
    <div className="flex items-end gap-2">
      <Avatar m={m} />
      <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
        <p className="flex items-baseline gap-2 text-[13px] font-semibold">
          <span className={m.role === "founder" ? "text-accent" : "text-[#3a6a9a]"}>{m.author}</span>
          {m.role === "founder" && <span className="text-[11px] font-normal text-[#8a96a3]">{CLUB.founder[locale]}</span>}
        </p>
        <p className="mt-0.5 text-[14.5px] leading-snug text-[#111]">{m.text[locale]}</p>
        {m.code && <pre className="mt-2 overflow-x-auto rounded-md bg-[#f2f4f6] px-3 py-2 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-[#222]">{m.code[locale]}</pre>}
        {m.attach && <Attachment a={m.attach} locale={locale} />}
        <div className="mt-1 flex items-center justify-end gap-2">
          {m.reactions?.map((r) => (
            <span key={r} className="rounded-full bg-[#eef3f8] px-2 py-0.5 text-[11px] text-[#3a6a9a]">
              {r}
            </span>
          ))}
          <span className="text-[11px] text-[#8a96a3]">{m.time}</span>
        </div>
      </div>
    </div>
  );
}

/** A Telegram-style window of the club chat: the first messages are readable, the rest blurred behind a lock. */
export function ClubChat({ locale, joinHref }: { locale: Locale; joinHref: string }) {
  const open = CLUB_CHAT.filter((m) => m.open);
  const closed = CLUB_CHAT.filter((m) => !m.open);
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-[#dfe7ee] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.25)]">
      {/* header */}
      <div className="flex items-center gap-3 border-b border-black/5 bg-white px-4 py-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-fg">
          <Users size={18} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{CLUB.chatName[locale]}</p>
          <p className="text-xs text-[#8a96a3]">{CLUB.chatStatus[locale]}</p>
        </div>
        <Lock size={16} className="ml-auto text-[#8a96a3]" aria-hidden />
      </div>

      {/* messages: the open ones in full, then the hidden ones blurred under a lock */}
      <div className="space-y-3 px-3 pt-4 sm:px-4">
        {open.map((m) => (
          <Bubble key={m.time + m.author} m={m} locale={locale} />
        ))}
      </div>
      <div className="relative mt-3 h-[240px] overflow-hidden">
        <div aria-hidden className="pointer-events-none space-y-3 px-3 blur-[5px] select-none sm:px-4">
          {closed.map((m) => (
            <Bubble key={m.time + m.author} m={m} locale={locale} />
          ))}
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-[#dfe7ee] via-[#dfe7ee]/85 to-[#dfe7ee]/10 px-6 pb-5 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow">
            <Lock size={18} aria-hidden />
          </span>
          <p className="mt-3 font-semibold">{CLUB.lockTitle[locale]}</p>
          <p className="mt-1 text-sm text-[#5d6b78]">{CLUB.lockText[locale]}</p>
          <a
            href={joinHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg hover:opacity-90"
          >
            {CLUB.join[locale]}
          </a>
        </div>
      </div>
    </div>
  );
}
