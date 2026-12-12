import { useId } from "react";

export function GrimoirePhoenixArt() {
  const id = useId().replace(/:/g, "");

  return (
    <svg
      className="hp-phoenix-art"
      viewBox="0 0 320 420"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-copper`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5c689" />
          <stop offset="38%" stopColor="#c97d42" />
          <stop offset="75%" stopColor="#8a4b1f" />
          <stop offset="100%" stopColor="#4f250d" />
        </linearGradient>
        <linearGradient id={`${id}-copper-bright`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe0b0" />
          <stop offset="50%" stopColor="#cf8347" />
          <stop offset="100%" stopColor="#773d17" />
        </linearGradient>
        <radialGradient id={`${id}-sapphire`} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="45%" stopColor="#2563eb" />
          <stop offset="85%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
        <radialGradient id={`${id}-amber`} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </radialGradient>
        <filter id={`${id}-emboss`} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#120702" floodOpacity="0.82" />
        </filter>
      </defs>

      {/* Subtle embossed background scrollwork & botanical filigree */}
      <g fill="none" stroke={`url(#${id}-copper)`} strokeLinecap="round" opacity="0.48" filter={`url(#${id}-emboss)`}>
        <path d="M28 54 C62 24, 118 28, 134 64 C146 92, 118 116, 94 102 C74 90, 86 62, 108 68" strokeWidth="2.4" />
        <path d="M292 54 C258 24, 202 28, 186 64 C174 92, 202 116, 226 102 C246 90, 234 62, 212 68" strokeWidth="2.4" />
        <path d="M24 366 C56 392, 106 382, 122 348 C134 322, 104 300, 84 316 C68 330, 82 354, 102 346" strokeWidth="2.4" />
        <path d="M296 366 C264 392, 214 382, 198 348 C186 322, 216 300, 236 316 C252 330, 238 354, 218 346" strokeWidth="2.4" />
        <path d="M36 196 C14 234, 26 286, 68 302 C98 314, 114 282, 92 264 C74 250, 52 268, 66 284" strokeWidth="2" />
        <path d="M284 196 C306 234, 294 286, 252 302 C222 314, 206 282, 228 264 C246 250, 268 268, 254 284" strokeWidth="2" />
        {/* Filigree vines */}
        <path d="M160 220 C128 258, 92 318, 70 388" strokeWidth="2.2" />
        <path d="M160 220 C192 258, 228 318, 250 388" strokeWidth="2.2" />
        <path d="M160 228 L160 392" strokeWidth="2" />
      </g>

      {/* Embossed 3D Phoenix */}
      <g filter={`url(#${id}-emboss)`}>
        {/* Left spread wing feathers */}
        <g fill={`url(#${id}-copper)`} stroke="#361808" strokeWidth="1.2">
          <path d="M150 154 C112 132, 62 92, 28 52 C52 94, 88 128, 134 156 Z" />
          <path d="M144 162 C100 144, 52 118, 22 86 C46 122, 86 150, 136 168 Z" />
          <path d="M140 172 C96 160, 54 146, 28 122 C54 154, 92 174, 136 180 Z" />
          <path d="M138 184 C100 178, 66 172, 42 156 C68 182, 102 194, 138 192 Z" />
          <path d="M140 194 C112 194, 82 194, 62 184 C84 204, 114 208, 142 202 Z" />
        </g>

        {/* Right spread wing feathers */}
        <g fill={`url(#${id}-copper)`} stroke="#361808" strokeWidth="1.2">
          <path d="M170 154 C208 132, 258 92, 292 52 C268 94, 232 128, 186 156 Z" />
          <path d="M176 162 C220 144, 268 118, 298 86 C274 122, 234 150, 184 168 Z" />
          <path d="M180 172 C224 160, 266 146, 292 122 C266 154, 228 174, 184 180 Z" />
          <path d="M182 184 C220 178, 254 172, 278 156 C252 182, 218 194, 182 192 Z" />
          <path d="M180 194 C208 194, 238 194, 258 184 C236 204, 206 208, 178 202 Z" />
        </g>

        {/* Phoenix tail plumes */}
        <g fill={`url(#${id}-copper-bright)`} stroke="#361808" strokeWidth="1.2">
          <path d="M156 198 C144 240, 128 286, 118 334 C136 296, 150 252, 160 206 Z" />
          <path d="M164 198 C176 240, 192 286, 202 334 C184 296, 170 252, 160 206 Z" />
          <path d="M160 202 C152 252, 152 308, 160 356 C168 308, 168 252, 160 202 Z" />
        </g>

        {/* Phoenix head & crown */}
        <path
          d="M160 98 C148 106, 144 122, 152 138 L160 152 L168 138 C176 122, 172 106, 160 98 Z"
          fill={`url(#${id}-copper-bright)`}
          stroke="#361808"
          strokeWidth="1.4"
        />
        <path
          d="M154 104 C144 90, 140 76, 148 64 C150 78, 154 90, 160 98 C166 90, 170 78, 172 64 C180 76, 176 90, 166 104 Z"
          fill={`url(#${id}-copper)`}
          stroke="#361808"
          strokeWidth="1.2"
        />

        {/* Central medallion bezel + Sapphire cabochon jewel */}
        <circle cx="160" cy="172" r="24" fill={`url(#${id}-copper-bright)`} stroke="#361808" strokeWidth="1.6" />
        <circle cx="160" cy="172" r="17" fill="#2c1509" stroke="#f0be7a" strokeWidth="1.2" />
        <ellipse cx="160" cy="172" rx="11" ry="13.5" fill={`url(#${id}-sapphire)`} stroke="#c8e1ff" strokeWidth="0.9" />
        <ellipse cx="156" cy="167" rx="3.2" ry="4.5" fill="#ffffff" opacity="0.55" />

        {/* Amber / Topaz jewel studs */}
        <g stroke="#3b1b09" strokeWidth="1.2">
          <circle cx="122" cy="128" r="6" fill={`url(#${id}-amber)`} />
          <circle cx="198" cy="128" r="6" fill={`url(#${id}-amber)`} />
          <circle cx="272" cy="176" r="7.5" fill={`url(#${id}-amber)`} />
          <circle cx="272" cy="210" r="7.5" fill={`url(#${id}-amber)`} />
          <circle cx="272" cy="244" r="7.5" fill={`url(#${id}-amber)`} />
        </g>

        {/* Delicate pearl-like embossed rivets */}
        <g fill="#f5e6cc" stroke="#6e3a18" strokeWidth="0.8" opacity="0.9">
          <circle cx="132" cy="186" r="2.6" />
          <circle cx="188" cy="186" r="2.6" />
          <circle cx="160" cy="204" r="2.8" />
          <circle cx="110" cy="88" r="2.4" />
          <circle cx="210" cy="88" r="2.4" />
        </g>
      </g>
    </svg>
  );
}

export function SkeletonKeySvg() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="hp-key-svg" viewBox="0 0 40 76" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3cc7a" />
          <stop offset="48%" stopColor="#9f722d" />
          <stop offset="100%" stopColor="#4c3111" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="16" r="11" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="4" />
      <circle cx="20" cy="16" r="4.5" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="2" />
      <rect x="17.5" y="26" width="5" height="38" rx="2" fill={`url(#${id}-brass)`} />
      <rect x="22" y="50" width="9" height="4" rx="1" fill={`url(#${id}-brass)`} />
      <rect x="22" y="58" width="11" height="4.5" rx="1" fill={`url(#${id}-brass)`} />
    </svg>
  );
}
