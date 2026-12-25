/** Nardy mark: a backgammon board tile with two dice (6 and 5). Pure SVG, no assets. */
export function LogoMark({ size = 48 }: { size?: number }) {
  const pip = (cx: number, cy: number) => <circle cx={cx} cy={cy} r="2.1" fill="#7a1f1f" />;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Nardy">
      <defs>
        <linearGradient id="nlg-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f4a35" />
          <stop offset="1" stopColor="#0b1a12" />
        </linearGradient>
        <linearGradient id="nlg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7d774" />
          <stop offset="1" stopColor="#b8862b" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#nlg-bg)" stroke="url(#nlg-gold)" strokeWidth="3" />
      {/* board points */}
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={`t${i}`} d={`M${9 + i * 10} 7 l5 17 l5 -17z`} fill={i % 2 ? "#e9d8a6" : "#b8862b"} opacity="0.45" />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={`b${i}`} d={`M${9 + i * 10} 57 l5 -17 l5 17z`} fill={i % 2 ? "#b8862b" : "#e9d8a6"} opacity="0.45" />
      ))}
      {/* die 6 */}
      <g transform="rotate(-12 22 33)">
        <rect x="11" y="22" width="22" height="22" rx="5" fill="#fffaf0" stroke="#d9c79a" strokeWidth="1" />
        {pip(17, 27.5)}
        {pip(17, 33)}
        {pip(17, 38.5)}
        {pip(27, 27.5)}
        {pip(27, 33)}
        {pip(27, 38.5)}
      </g>
      {/* die 5 */}
      <g transform="rotate(14 42 31)">
        <rect x="31" y="20" width="22" height="22" rx="5" fill="#fffaf0" stroke="#d9c79a" strokeWidth="1" />
        {pip(36.5, 25.5)}
        {pip(47.5, 25.5)}
        {pip(42, 31)}
        {pip(36.5, 36.5)}
        {pip(47.5, 36.5)}
      </g>
    </svg>
  );
}

export function Logo({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="brand">
      <LogoMark size={44} />
      <div>
        <div className="brand-name">{title}</div>
        <div className="brand-sub">{sub}</div>
      </div>
    </div>
  );
}
