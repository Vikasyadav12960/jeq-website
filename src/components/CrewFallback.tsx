import { useId, type CSSProperties, type ReactNode } from 'react';
import { CREW, type CrewId, type CrewMember } from '../content';

const BLOB_PATH =
  'M130 52 C107 52 91 67 87 91 C82 117 61 136 59 163 C56 194 91 214 131 214 C174 214 205 193 201 160 C197 132 177 116 172 89 C167 66 151 52 130 52 Z';

const CREAM = '#fff6e6';
const GOLD = '#ffc94a';
const GOLD_LIGHT = '#ffe08a';

interface PropPalette {
  c: string;
  d: string;
  l: string;
  ink: string;
}

/** Flat, sticker-style prop hints that match each figure's 3D prop. */
function propArt(id: CrewId, p: PropPalette): ReactNode {
  const { c, d, l, ink } = p;
  const stroke = { stroke: ink, strokeWidth: 5.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

  switch (id) {
    case 'scout':
      return (
        <g transform="rotate(-14)">
          <circle cx="0" cy="-16" r="23" fill={l} fillOpacity="0.45" />
          <circle cx="0" cy="-16" r="23" fill="none" {...stroke} strokeWidth={6} />
          <path d="M -12 -25 A 15 15 0 0 1 3 -31" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          <path d="M 14 0 L 34 22" {...stroke} strokeWidth={12} />
          <path d="M 14 0 L 34 22" stroke={d} strokeWidth={5} strokeLinecap="round" />
        </g>
      );
    case 'blueprint':
      return (
        <g transform="rotate(30) scale(0.94)">
          <rect x="-10" y="-44" width="20" height="66" rx="3" fill={l} {...stroke} />
          <rect x="-11" y="-54" width="22" height="13" rx="4" fill={CREAM} {...stroke} />
          <rect x="-10" y="-65" width="20" height="13" rx="5" fill={c} {...stroke} />
          <path d="M -10 21 L 10 21 L 0 47 Z" fill={CREAM} {...stroke} />
          <path d="M -4 37 L 4 37 L 0 47 Z" fill={ink} />
        </g>
      );
    case 'forge':
      return (
        <g transform="rotate(-18)">
          <rect x="-6" y="-12" width="12" height="68" rx="6" fill={ink} />
          <rect x="-29" y="-38" width="58" height="28" rx="8" fill={CREAM} {...stroke} />
          <rect x="-8" y="-38" width="16" height="28" fill={c} {...stroke} />
        </g>
      );
    case 'pixel':
      return (
        <g transform="rotate(-24)">
          <rect x="-6" y="-8" width="12" height="64" rx="6" fill={l} {...stroke} />
          <rect x="-9" y="-27" width="18" height="21" rx="3" fill={CREAM} {...stroke} />
          <path d="M -10 -27 C -12 -42 -4 -52 0 -58 C 4 -52 12 -42 10 -27 Z" fill={d} {...stroke} />
          <circle cx="0" cy="-53" r="5" fill={c} />
        </g>
      );
    case 'probe':
      return (
        <g>
          <rect x="-7" y="-56" width="14" height="30" fill={l} {...stroke} />
          <rect x="-13" y="-62" width="26" height="9" rx="4.5" fill={CREAM} {...stroke} />
          <path d="M -7 -28 L -27 24 Q -31 36 -18 36 L 18 36 Q 31 36 27 24 L 7 -28 Z" fill={l} {...stroke} />
          <path d="M -19 10 L -24 24 Q -26 30 -17 30 L 17 30 Q 26 30 24 24 L 19 10 Z" fill={c} />
          <circle cx="-4" cy="18" r="3.2" fill="#ffffff" opacity="0.85" />
          <circle cx="7" cy="12" r="2.4" fill="#ffffff" opacity="0.85" />
          <circle cx="20" cy="-48" r="4" fill="#ffffff" opacity="0.85" />
          <circle cx="28" cy="-62" r="2.6" fill="#ffffff" opacity="0.7" />
        </g>
      );
    case 'sentinel':
      return (
        <g transform="rotate(-8)">
          <path d="M 0 -50 L 31 -37 L 31 -2 Q 31 30 0 48 Q -31 30 -31 -2 L -31 -37 Z" fill={CREAM} {...stroke} />
          <rect x="-5" y="-26" width="10" height="40" rx="2" fill={c} />
          <rect x="-19" y="-15" width="38" height="10" rx="2" fill={c} />
        </g>
      );
    case 'wrench':
      return (
        <g transform="rotate(26)">
          <rect x="-7" y="-20" width="14" height="70" rx="7" fill={CREAM} {...stroke} />
          <circle cx="0" cy="-30" r="17" fill="none" stroke={ink} strokeWidth={17} />
          <circle cx="0" cy="-30" r="17" fill="none" stroke={CREAM} strokeWidth={8} />
        </g>
      );
    case 'quill':
      return (
        <g transform="rotate(24)">
          <path d="M 0 -60 C 24 -40 26 -6 6 26 C 0 10 -8 -4 -14 -18 C -22 -34 -16 -48 0 -60 Z" fill={CREAM} {...stroke} />
          <path d="M 0 -54 L 2 46" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M 2 -40 C 10 -28 12 -12 6 6" fill="none" stroke={l} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M 0 -32 C -6 -22 -10 -10 -10 2" fill="none" stroke={l} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'ledger':
      return (
        <g>
          {[3, 2, 1, 0].map((i) => (
            <rect key={i} x="-26" y={-36 + i * 16} width="52" height="19" rx="9.5" fill={GOLD} {...stroke} />
          ))}
          <ellipse cx="0" cy="-36" rx="26" ry="9" fill={GOLD_LIGHT} {...stroke} />
          <circle cx="0" cy="-36" r="3.4" fill={CREAM} opacity="0.85" />
        </g>
      );
    case 'echo':
      return (
        <g transform="rotate(-4)">
          <circle cx="30" cy="-46" r="9" fill={l} {...stroke} strokeWidth={5} />
          <path
            d="M -14 -44 H 14 A 20 20 0 0 1 34 -24 V -12 A 20 20 0 0 1 14 8 H -4 L -22 26 L -20 8 A 20 20 0 0 1 -34 -12 V -24 A 20 20 0 0 1 -14 -44 Z"
            fill={CREAM}
            {...stroke}
          />
          <circle cx="-14" cy="-18" r="4.6" fill={c} />
          <circle cx="0" cy="-18" r="4.6" fill={c} />
          <circle cx="14" cy="-18" r="4.6" fill={c} />
        </g>
      );
    default:
      return null;
  }
}

interface CrewFigureProps {
  member: CrewMember;
  className?: string;
}

/**
 * A crisp static jelly for one friend: same gloss, googly eyes, cheeks, curl
 * and droplets as the hero jelly, plus a sticker of their signature prop.
 * Used in the fallback grid, while the WebGL chunk loads, and in the detail card.
 */
export function CrewFigure({ member, className }: CrewFigureProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyId = `${uid}-body`;
  const innerId = `${uid}-inner`;
  const rimId = `${uid}-rim`;
  const specId = `${uid}-spec`;
  const eyeId = `${uid}-eye`;
  const clipId = `${uid}-clip`;
  const softId = `${uid}-soft`;
  const shadowId = `${uid}-shadow`;

  const { color, colorDark, colorLight, ink } = member;

  return (
    <svg
      viewBox="0 0 300 270"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={bodyId} cx="33%" cy="24%" r="84%">
          <stop offset="0" stopColor="#fffdf8" stopOpacity="0.95" />
          <stop offset="0.16" stopColor={colorLight} />
          <stop offset="0.46" stopColor={color} />
          <stop offset="0.8" stopColor={color} />
          <stop offset="1" stopColor={colorDark} />
        </radialGradient>
        <radialGradient id={innerId} cx="50%" cy="38%" r="64%">
          <stop offset="0.48" stopColor={colorDark} stopOpacity="0" />
          <stop offset="0.82" stopColor={colorDark} stopOpacity="0.18" />
          <stop offset="1" stopColor={colorDark} stopOpacity="0.5" />
        </radialGradient>
        <linearGradient id={rimId} x1="24%" y1="8%" x2="80%" y2="94%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.42" stopColor={colorLight} stopOpacity="0.18" />
          <stop offset="0.78" stopColor={colorLight} stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.8" />
        </linearGradient>
        <radialGradient id={specId} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={eyeId} cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.65" stopColor="#fff6ea" />
          <stop offset="1" stopColor="#f1d9c9" />
        </radialGradient>
        <clipPath id={clipId}>
          <path d={BLOB_PATH} />
        </clipPath>
        <filter id={softId} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={shadowId} x="-40%" y="-40%" width="180%" height="200%">
          <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor={colorDark} floodOpacity="0.34" />
        </filter>
      </defs>

      <g transform="translate(-4 8)">
        {/* grounded shadow */}
        <ellipse cx="131" cy="226" rx="60" ry="12" fill={colorDark} opacity="0.3" filter={`url(#${softId})`} />

        {/* floating droplets */}
        <g filter={`url(#${shadowId})`}>
          <ellipse cx="38" cy="128" rx="9" ry="10.5" fill={`url(#${bodyId})`} transform="rotate(-14 38 128)" />
          <circle cx="44" cy="204" r="5.5" fill={`url(#${bodyId})`} />
          <circle cx="210" cy="64" r="6" fill={`url(#${bodyId})`} />
        </g>
        <ellipse cx="35.5" cy="125" rx="2.4" ry="3.2" fill="#ffffff" opacity="0.75" />
        <circle cx="208" cy="62" r="1.8" fill="#ffffff" opacity="0.7" />

        {/* signature curl + body */}
        <g filter={`url(#${shadowId})`}>
          <path
            d="M131 55 C125 39 137 27 153 31 C140 35 138 44 144 55"
            fill="none"
            stroke={`url(#${bodyId})`}
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path d={BLOB_PATH} fill={`url(#${bodyId})`} />
        </g>

        {/* clipped gloss */}
        <g clipPath={`url(#${clipId})`}>
          <path d={BLOB_PATH} fill={`url(#${innerId})`} />
          <ellipse cx="79" cy="98" rx="34" ry="48" fill={`url(#${specId})`} opacity="0.9" transform="rotate(-26 79 98)" />
          <ellipse cx="188" cy="184" rx="26" ry="15" fill={colorLight} opacity="0.3" filter={`url(#${softId})`} />
          <path
            d="M70 184 C92 212 168 216 196 180"
            fill="none"
            stroke={colorDark}
            strokeOpacity="0.22"
            strokeWidth="12"
            strokeLinecap="round"
            filter={`url(#${softId})`}
          />
          <path d={BLOB_PATH} fill="none" stroke={`url(#${rimId})`} strokeWidth="7" />
        </g>

        {/* crisp speculars */}
        <path d="M188 198 C196 184 200 168 199 152" fill="none" stroke={colorLight} strokeOpacity="0.8" strokeWidth="4" strokeLinecap="round" />
        <path d="M84 94 C89 75 101 66 116 63" fill="none" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="8" strokeLinecap="round" />
        <circle cx="76" cy="116" r="4.5" fill="#ffffff" opacity="0.6" />
        <path d="M131 55 C125 39 137 27 153 31 C140 35 138 44 144 55" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="3.2" strokeLinecap="round" />

        {/* face */}
        <ellipse cx="108" cy="138" rx="14.5" ry="16.5" fill={colorDark} opacity="0.16" />
        <ellipse cx="152" cy="138" rx="14.5" ry="16.5" fill={colorDark} opacity="0.16" />
        <ellipse cx="108" cy="136" rx="11.5" ry="13.5" fill={`url(#${eyeId})`} stroke={ink} strokeOpacity="0.18" strokeWidth="2" />
        <ellipse cx="152" cy="136" rx="11.5" ry="13.5" fill={`url(#${eyeId})`} stroke={ink} strokeOpacity="0.18" strokeWidth="2" />
        <path d="M99.5 129 Q108 123.6 116.5 129" fill="none" stroke={colorDark} strokeOpacity="0.26" strokeWidth="3" strokeLinecap="round" />
        <path d="M143.5 129 Q152 123.6 160.5 129" fill="none" stroke={colorDark} strokeOpacity="0.26" strokeWidth="3" strokeLinecap="round" />
        <circle cx="110" cy="138" r="8.4" fill="none" stroke={colorDark} strokeOpacity="0.42" strokeWidth="1.6" />
        <circle cx="154" cy="138" r="8.4" fill="none" stroke={colorDark} strokeOpacity="0.42" strokeWidth="1.6" />
        <ellipse cx="110" cy="138" rx="6.4" ry="7.6" fill="#251512" />
        <ellipse cx="154" cy="138" rx="6.4" ry="7.6" fill="#251512" />
        <circle cx="107.6" cy="134.6" r="2.5" fill="#ffffff" />
        <circle cx="151.6" cy="134.6" r="2.5" fill="#ffffff" />
        <circle cx="112.4" cy="141" r="1.15" fill="#ffffff" opacity="0.8" />
        <circle cx="156.4" cy="141" r="1.15" fill="#ffffff" opacity="0.8" />
        <ellipse cx="87" cy="160" rx="10" ry="5.5" fill="#ff4f76" opacity="0.3" />
        <ellipse cx="173" cy="160" rx="10" ry="5.5" fill="#ff4f76" opacity="0.3" />
        <path d="M122 160 Q130 169 138 160" fill="none" stroke={ink} strokeWidth="4.4" strokeLinecap="round" />
        <path d="M125.5 163 Q130 166.6 134.5 163" fill="none" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      {/* signature prop */}
      <g transform="translate(249 144) scale(0.94)" filter={`url(#${shadowId})`}>
        {propArt(member.id, { c: color, d: colorDark, l: colorLight, ink })}
      </g>
    </svg>
  );
}

interface CrewFallbackProps {
  activeId: CrewId;
  hoverId: CrewId | null;
}

/** Static ten-figure grid shown when WebGL is unavailable, motion is reduced, or 3D is loading. */
export function CrewFallback({ activeId, hoverId }: CrewFallbackProps) {
  return (
    <div className="crew-fallback" aria-hidden="true">
      {CREW.map((member) => (
        <div
          key={member.id}
          className="crew-fallback-cell"
          data-active={member.id === activeId ? 'true' : 'false'}
          data-hover={member.id === hoverId ? 'true' : 'false'}
          style={{ '--fc-color': member.color, '--fc-ink': member.ink } as CSSProperties}
        >
          <span className="crew-fallback-halo" />
          <CrewFigure member={member} className="crew-fallback-figure" />
          <span className="crew-fallback-name">{member.name}</span>
        </div>
      ))}
    </div>
  );
}
