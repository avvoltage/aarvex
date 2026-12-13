import { useId } from "react";

export type ArtKind = "headphones" | "earbuds" | "keyboards" | "mice" | "speakers" | "microphones" | "smart-gadgets";

const ALIASES: Record<string, ArtKind> = {
  headphones: "headphones", headsets: "headphones", earbuds: "earbuds", keyboards: "keyboards", mice: "mice", mousepads: "mice",
  speakers: "speakers", microphones: "microphones", "smart-gadgets": "smart-gadgets",
};

/** Which illustration fits a category slug. */
export const artKindFor = (slug?: string): ArtKind | undefined => (slug ? ALIASES[slug] : undefined);

/**
 * Drawn product illustration in the brand colours. Used wherever a product has no photo yet,
 * so cards and the hero never show an empty box. Real photos replace it automatically.
 */
export function ProductArt({ kind, className }: { kind?: ArtKind | string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const k = (kind && ALIASES[kind]) || (kind as ArtKind | undefined);
  const body = `url(#b${id})`, rim = `url(#r${id})`, rgb = `url(#g${id})`;
  return (
    <svg viewBox="0 0 400 400" fill="none" aria-hidden className={className}>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#34374F" /><stop offset="1" stopColor="#14151F" /></linearGradient>
        <linearGradient id={`r${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B7A9FF" /><stop offset="1" stopColor="#6B4DF0" /></linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8A74FF" /><stop offset="0.5" stopColor="#35D6FF" /><stop offset="1" stopColor="#FF5DA2" /></linearGradient>
        <radialGradient id={`o${id}`} cx="0.5" cy="0.55" r="0.5"><stop offset="0" stopColor="#8A74FF" stopOpacity="0.32" /><stop offset="1" stopColor="#8A74FF" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="200" cy="210" r="190" fill={`url(#o${id})`} />
      {k === "headphones" && (
        <g>
          <path d="M92 238v-46a108 108 0 0 1 216 0v46" stroke="#41445F" strokeWidth="24" strokeLinecap="round" />
          <path d="M92 238v-46a108 108 0 0 1 216 0v46" stroke={rim} strokeWidth="2" strokeLinecap="round" opacity=".7" />
          {[66, 272].map((x) => (
            <g key={x}>
              <rect x={x} y="206" width="62" height="122" rx="30" fill={body} stroke={rim} strokeWidth="2.5" />
              <rect x={x + 16} y="228" width="30" height="78" rx="15" fill={rim} opacity=".9" />
            </g>
          ))}
          <path d="M97 326c-6 36 30 52 66 44" stroke="#41445F" strokeWidth="7" strokeLinecap="round" />
          <rect x="158" y="356" width="40" height="24" rx="12" fill={rim} />
        </g>
      )}
      {k === "earbuds" && (
        <g>
          <rect x="105" y="232" width="190" height="118" rx="44" fill={body} stroke={rim} strokeWidth="2.5" />
          <path d="M108 280h184" stroke={rim} strokeWidth="2" opacity=".6" />
          <circle cx="200" cy="316" r="6" fill={rim} />
          {[{ x: 150, r: -16 }, { x: 250, r: 16 }].map(({ x, r }) => (
            <g key={x} transform={`rotate(${r} ${x} 170)`}>
              <rect x={x - 11} y="182" width="22" height="78" rx="11" fill={body} stroke={rim} strokeWidth="2" />
              <ellipse cx={x} cy="160" rx="36" ry="44" fill={body} stroke={rim} strokeWidth="2.5" />
              <circle cx={x} cy="156" r="13" fill={rim} />
            </g>
          ))}
        </g>
      )}
      {k === "keyboards" && (
        <g>
          <rect x="34" y="112" width="332" height="190" rx="18" fill={body} stroke={rgb} strokeWidth="2.5" />
          {[0, 1, 2, 3].flatMap((row) =>
            Array.from({ length: row === 3 ? 6 : 12 }, (_, c) => {
              const space = row === 3 && c === 2;
              const x = row === 3 ? (c < 2 ? 54 + c * 28 : c === 2 ? 110 : 218 + (c - 3) * 28) : 54 + c * 25.2 + (row === 1 ? 6 : row === 2 ? 12 : 0);
              return <rect key={`${row}-${c}`} x={x} y={132 + row * 40} width={space ? 100 : 21} height="30" rx="5" fill="#161722" stroke={rgb} strokeWidth="1.6" />;
            }),
          )}
        </g>
      )}
      {k === "mice" && (
        <g>
          <path d="M200 52c76 0 104 66 104 148 0 92-40 150-104 150S96 292 96 200c0-82 28-148 104-148Z" fill={body} stroke={rim} strokeWidth="2.5" />
          <path d="M200 52v130M100 190c30 6 70 0 100-8 30 8 70 14 100 8" stroke={rim} strokeWidth="2" opacity=".55" />
          <rect x="187" y="92" width="26" height="58" rx="13" fill={rim} />
          <path d="M296 196c0 80-30 132-82 148" stroke={rgb} strokeWidth="5" strokeLinecap="round" opacity=".9" />
          <circle cx="200" cy="270" r="16" stroke={rim} strokeWidth="3" />
          <path d="M200 52V14" stroke={body} strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {k === "speakers" && (
        <g>
          <rect x="120" y="50" width="160" height="300" rx="48" fill={body} stroke={rim} strokeWidth="2.5" />
          {[56, 38, 20].map((r) => <circle key={r} cx="200" cy="160" r={r} stroke={rim} strokeWidth="2" opacity={r === 20 ? 1 : 0.55} />)}
          <circle cx="200" cy="160" r="9" fill={rim} />
          <circle cx="200" cy="274" r="40" stroke={rgb} strokeWidth="3" />
          <circle cx="200" cy="274" r="22" fill="#161722" stroke={rim} strokeWidth="2" />
          <rect x="176" y="76" width="48" height="8" rx="4" fill={rim} opacity=".8" />
        </g>
      )}
      {k === "microphones" && (
        <g>
          <rect x="158" y="46" width="84" height="150" rx="42" fill={body} stroke={rim} strokeWidth="2.5" />
          {[78, 98, 118, 138, 158].map((y) => <path key={y} d="M168 0h64" transform={`translate(0 ${y})`} stroke="#6E70A0" strokeWidth="1.8" />)}
          <rect x="150" y="190" width="100" height="16" rx="8" fill={rim} />
          <path d="M120 140v66a80 80 0 0 0 160 0v-66" stroke="#41445F" strokeWidth="9" strokeLinecap="round" />
          <path d="M200 286v50" stroke="#41445F" strokeWidth="10" strokeLinecap="round" />
          <rect x="140" y="332" width="120" height="16" rx="8" fill={body} stroke={rim} strokeWidth="2" />
        </g>
      )}
      {k === "smart-gadgets" && (
        <g>
          <rect x="164" y="36" width="72" height="110" rx="16" fill="#2A2C44" />
          <rect x="164" y="254" width="72" height="110" rx="16" fill="#2A2C44" />
          <rect x="128" y="112" width="144" height="176" rx="40" fill={body} stroke={rim} strokeWidth="2.5" />
          <rect x="144" y="128" width="112" height="144" rx="28" fill="#0C0D15" />
          <circle cx="200" cy="190" r="36" stroke="#2A2C44" strokeWidth="9" />
          <path d="M200 154a36 36 0 0 1 34 24" stroke={rgb} strokeWidth="9" strokeLinecap="round" />
          <rect x="176" y="238" width="48" height="8" rx="4" fill={rim} />
          <rect x="272" y="170" width="8" height="34" rx="4" fill={rim} />
        </g>
      )}
      {!k && (
        <g>
          <rect x="110" y="110" width="180" height="180" rx="36" fill={body} stroke={rim} strokeWidth="2.5" />
          <circle cx="200" cy="200" r="38" stroke={rgb} strokeWidth="6" />
          <circle cx="200" cy="200" r="10" fill={rim} />
        </g>
      )}
    </svg>
  );
}
