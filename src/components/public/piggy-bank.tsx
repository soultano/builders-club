/** Glass piggy bank with som coins and notes falling into the slot. Pure SVG + CSS (see .piggy-* in globals.css). */

function Coin({ x, y, r = 11 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#f7b733" stroke="#d98e0b" strokeWidth="2" />
      <text x={x} y={y + 3.5} textAnchor="middle" fontSize={r * 0.75} fontWeight="700" fill="#9a5d00">
        so&apos;m
      </text>
    </g>
  );
}

function Note({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <g transform={`rotate(${rot} ${x + 22} ${y + 11})`}>
      <rect x={x} y={y} width="44" height="22" rx="3" fill="#7cc79a" stroke="#3c9a63" strokeWidth="1.5" />
      <circle cx={x + 22} cy={y + 11} r="6" fill="none" stroke="#3c9a63" strokeWidth="1.5" />
    </g>
  );
}

export function PiggyBank({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -40 260 240" className={className} overflow="visible" role="img" aria-label="Piggy bank">
      <defs>
        <clipPath id="piggy-inside">
          <ellipse cx="125" cy="125" rx="82" ry="57" />
        </clipPath>
        <linearGradient id="piggy-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe3d6" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* falling money */}
      <g className="piggy-drop" style={{ animationDelay: "0s" }}>
        <Coin x={125} y={50} />
      </g>
      <g className="piggy-drop" style={{ animationDelay: "0.8s" }}>
        <Note x={103} y={38} />
      </g>
      <g className="piggy-drop" style={{ animationDelay: "1.6s" }}>
        <Coin x={125} y={50} r={10} />
      </g>

      <g className="piggy-body">
        {/* legs */}
        {[70, 100, 150, 178].map((x) => (
          <rect key={x} x={x} y="168" width="18" height="24" rx="6" fill="#ffd4c2" stroke="#f25a1d" strokeOpacity="0.5" strokeWidth="2.5" />
        ))}
        {/* tail */}
        <path d="M44 118 c-16 -4 -18 14 -6 14 c10 0 6 -14 -6 -10" fill="none" stroke="#f25a1d" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
        {/* ear */}
        <path d="M160 74 L178 48 L186 82 Z" fill="#ffd4c2" stroke="#f25a1d" strokeOpacity="0.55" strokeWidth="2.5" strokeLinejoin="round" />
        {/* body glass */}
        <ellipse cx="125" cy="125" rx="85" ry="60" fill="url(#piggy-glass)" stroke="#f25a1d" strokeOpacity="0.55" strokeWidth="3" />
        {/* money inside */}
        <g clipPath="url(#piggy-inside)">
          <Note x={60} y={150} rot={-8} />
          <Note x={140} y={152} rot={10} />
          <Coin x={80} y={168} />
          <Coin x={104} y={160} />
          <Coin x={128} y={170} />
          <Coin x={152} y={162} />
          <Coin x={176} y={170} />
          <Coin x={92} y={146} r={10} />
          <Coin x={118} y={142} r={10} />
          <Note x={110} y={128} rot={-4} />
          <Coin x={160} y={140} r={10} />
        </g>
        {/* glass highlight */}
        <path d="M68 100 q20 -26 58 -30" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
        {/* snout */}
        <ellipse cx="208" cy="125" rx="15" ry="19" fill="#ffd4c2" stroke="#f25a1d" strokeOpacity="0.55" strokeWidth="2.5" />
        <circle cx="204" cy="120" r="2.6" fill="#c2410c" />
        <circle cx="212" cy="130" r="2.6" fill="#c2410c" />
        {/* eye */}
        <circle cx="178" cy="102" r="4" fill="#16150f" />
        {/* coin slot */}
        <rect x="108" y="63" width="34" height="7" rx="3.5" fill="#16150f" opacity="0.8" />
      </g>
    </svg>
  );
}
