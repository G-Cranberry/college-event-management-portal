import { useId } from "react";

export function CrestIcon({ size = 24, className = "crest-svg" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={className}
      viewBox="0 0 64 72"
      width={size}
      height={Math.round(size * 1.12)}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d="M6 6H58V36C58 54 44 64 32 69C20 64 6 54 6 36Z" />
        </clipPath>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a3" />
          <stop offset="1" stopColor="#c58a1c" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect x="0" y="0" width="32" height="38" fill="#8b1e36" />
        <rect x="32" y="0" width="32" height="38" fill="#c89427" />
        <rect x="0" y="38" width="32" height="40" fill="#1d6d53" />
        <rect x="32" y="38" width="32" height="40" fill="#23408a" />
      </g>
      <path
        d="M6 6H58V36C58 54 44 64 32 69C20 64 6 54 6 36Z"
        fill="none"
        stroke={`url(#${id}-gold)`}
        strokeWidth="3"
      />
      <circle cx="32" cy="34" r="12" fill="#14101c" stroke={`url(#${id}-gold)`} strokeWidth="2" />
      <text
        x="32"
        y="40"
        textAnchor="middle"
        fontFamily="Cinzel Decorative, Cinzel, serif"
        fontWeight="700"
        fontSize="17"
        fill="#f0c24b"
      >
        C
      </text>
    </svg>
  );
}
