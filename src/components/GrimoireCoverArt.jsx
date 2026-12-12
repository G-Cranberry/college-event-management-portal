import { useId } from "react";

export function AntiqueLeatherCoverArt() {
  const id = useId().replace(/:/g, "");

  return (
    <svg
      className="hp-leather-tooling"
      viewBox="0 0 340 440"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {/* Mottled antique leather grain */}
        <filter id={`${id}-grain`} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="4" seed="11" result="noise" />
          <feColorMatrix
            type="matrix"
            values="0.22 0 0 0 0.45
                    0.14 0 0 0 0.27
                    0.06 0 0 0 0.12
                    0    0 0 0.28 0"
            in="noise"
            result="coloredNoise"
          />
          <feComposite in="coloredNoise" in2="SourceGraphic" operator="atop" />
        </filter>

        {/* Greek-key meander tile for top/bottom & left/right borders */}
        <pattern id={`${id}-meander-h`} width="20" height="16" patternUnits="userSpaceOnUse">
          <path
            d="M0 14 H16 V2 H4 V10 H12 V6 H8"
            fill="none"
            stroke="#2a1508"
            strokeWidth="1.9"
            strokeLinecap="square"
          />
        </pattern>
        <pattern id={`${id}-meander-v`} width="16" height="20" patternUnits="userSpaceOnUse">
          <path
            d="M14 0 V16 H2 V4 H10 V12 H6 V8"
            fill="none"
            stroke="#2a1508"
            strokeWidth="1.9"
            strokeLinecap="square"
          />
        </pattern>

        {/* Outer bead & diamond trim */}
        <pattern id={`${id}-beads-h`} width="14" height="8" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="4" r="1.4" fill="#2a1508" />
          <polygon points="10.5,1.8 12.6,4 10.5,6.2 8.4,4" fill="#2a1508" />
        </pattern>
        <pattern id={`${id}-beads-v`} width="8" height="14" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="3.5" r="1.4" fill="#2a1508" />
          <polygon points="4,8.4 6.2,10.5 4,12.6 1.8,10.5" fill="#2a1508" />
        </pattern>

        {/* Reusable ornate botanical/acanthus corner flourish */}
        <g id={`${id}-corner-flourish`}>
          <path
            d="M0 0 C18 4, 34 18, 44 40 C30 34, 18 24, 10 14 C16 28, 22 42, 20 56 C10 42, 4 24, 0 0 Z"
            fill="#341a0a"
            stroke="#1e0d04"
            strokeWidth="0.9"
          />
          <path
            d="M0 0 C4 18, 18 34, 40 44 C34 30, 24 18, 14 10 C28 16, 42 22, 56 20 C42 10, 24 4, 0 0 Z"
            fill="#341a0a"
            stroke="#1e0d04"
            strokeWidth="0.9"
          />
          <path
            d="M10 10 C22 12, 34 22, 42 36 C28 32, 16 22, 10 10 Z"
            fill="#6d4320"
            stroke="#241106"
            strokeWidth="1"
          />
          <circle cx="14" cy="14" r="4.2" fill="#2a1408" />
          <circle cx="14" cy="14" r="1.8" fill="#8b5a2e" />
          <path
            d="M46 6 C54 4, 62 10, 60 18 C58 24, 50 24, 48 18"
            fill="none"
            stroke="#2a1508"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M6 46 C4 54, 10 62, 18 60 C24 58, 24 50, 18 48"
            fill="none"
            stroke="#2a1508"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      </defs>

      {/* Base mottled antique leather surface */}
      <rect x="0" y="0" width="340" height="440" fill="transparent" filter={`url(#${id}-grain)`} />

      {/* Outer perimeter blind-tooled frame lines */}
      <rect x="10" y="10" width="320" height="420" fill="none" stroke="#261307" strokeWidth="1.6" />
      <rect x="20" y="20" width="300" height="400" fill="none" stroke="#261307" strokeWidth="1.5" />
      <rect x="38" y="38" width="264" height="364" fill="none" stroke="#261307" strokeWidth="1.8" />
      <rect x="43" y="43" width="254" height="354" fill="none" stroke="#261307" strokeWidth="0.9" opacity="0.8" />

      {/* Bead & diamond outer strips */}
      <rect x="22" y="11" width="296" height="8" fill={`url(#${id}-beads-h)`} />
      <rect x="22" y="421" width="296" height="8" fill={`url(#${id}-beads-h)`} />
      <rect x="11" y="22" width="8" height="396" fill={`url(#${id}-beads-v)`} />
      <rect x="321" y="22" width="8" height="396" fill={`url(#${id}-beads-v)`} />

      {/* Greek-key meander border strips */}
      <rect x="40" y="21" width="260" height="16" fill={`url(#${id}-meander-h)`} />
      <rect x="40" y="403" width="260" height="16" fill={`url(#${id}-meander-h)`} />
      <rect x="21" y="40" width="16" height="360" fill={`url(#${id}-meander-v)`} />
      <rect x="303" y="40" width="16" height="360" fill={`url(#${id}-meander-v)`} />

      {/* 4 Ornate Corner Medallions */}
      <use href={`#${id}-corner-flourish`} x="38" y="38" />
      <use href={`#${id}-corner-flourish`} transform="translate(302 38) scale(-1 1)" />
      <use href={`#${id}-corner-flourish`} transform="translate(38 402) scale(1 -1)" />
      <use href={`#${id}-corner-flourish`} transform="translate(302 402) scale(-1 -1)" />
    </svg>
  );
}
