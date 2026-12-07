import { useId } from "react";

interface JerseyBackSvgProps {
  playerName: string;
  jerseyNumber: number | null;
  jerseyImageUrl?: string | null;
}

export function JerseyBackSvg({
  playerName,
  jerseyNumber,
  jerseyImageUrl,
}: JerseyBackSvgProps) {
  const clipId = useId();

  if (jerseyImageUrl) {
    return (
      <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-[#1E5631]/40 bg-[#07130C]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={jerseyImageUrl}
          alt={`Camiseta de ${playerName} #${jerseyNumber}`}
          className="h-full w-full object-contain p-1"
        />
      </div>
    );
  }

  const dorsalDisplay = jerseyNumber !== null ? String(jerseyNumber) : "DT";
  const backLabel = playerName.trim().split(/\s+/)[0]?.toUpperCase() ?? "";
  const numberSize = dorsalDisplay.length >= 3 ? 21 : 25;

  return (
    <svg
      viewBox="0 0 112 108"
      className="h-20 w-20 drop-shadow-[0_6px_16px_rgba(0,0,0,0.5)]"
      role="img"
      aria-label={`Parte trasera de camiseta de ${playerName} dorsal ${dorsalDisplay}`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M35 12 C44 17 68 17 77 12 L98 22 L107 48 L91 55 L84 40 L84 96 C84 99 81 101 78 101 L34 101 C31 101 28 99 28 96 L28 40 L21 55 L5 48 L14 22 Z" />
        </clipPath>
      </defs>

      {/* Striped Santos-style back body */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="112" height="108" fill="#062213" />
        <rect x="0" y="18" width="112" height="13" fill="#00A84F" />
        <rect x="0" y="31" width="112" height="11" fill="#F3F7F4" />
        <rect x="0" y="42" width="112" height="13" fill="#00A84F" />
        <rect x="0" y="55" width="112" height="11" fill="#F3F7F4" />
        <rect x="0" y="66" width="112" height="13" fill="#00A84F" />
        <rect x="0" y="79" width="112" height="11" fill="#F3F7F4" />
        <rect x="0" y="90" width="112" height="18" fill="#00A84F" />

        {/* Solid emerald back dorsal panel for clean number & name legibility */}
        <rect
          x="33"
          y="25"
          width="46"
          height="58"
          rx="6"
          fill="#07190F"
          fillOpacity="0.94"
          stroke="#4ADE80"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Sleeve cuffs */}
        <path d="M5 48 L21 55 L23 50 L7 43 Z" fill="#04150B" />
        <path d="M107 48 L91 55 L89 50 L105 43 Z" fill="#04150B" />
      </g>

      {/* Jersey silhouette outline & collar */}
      <path
        d="M35 12 C44 17 68 17 77 12 L98 22 L107 48 L91 55 L84 40 L84 96 C84 99 81 101 78 101 L34 101 C31 101 28 99 28 96 L28 40 L21 55 L5 48 L14 22 Z"
        fill="none"
        stroke="#4ADE80"
        strokeOpacity="0.55"
        strokeWidth="1.6"
      />
      <path
        d="M38 13 C46 21 66 21 74 13"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.85"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Printed player name on back */}
      <text
        x="56"
        y="40"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8.5"
        fontWeight="800"
        letterSpacing="0.8"
      >
        {backLabel.slice(0, 10)}
      </text>

      {/* Printed dorsal number */}
      <text
        x="56"
        y="71"
        textAnchor="middle"
        fill="#4ADE80"
        fontSize={numberSize}
        fontWeight="900"
        letterSpacing="-0.5"
      >
        {dorsalDisplay}
      </text>
    </svg>
  );
}
