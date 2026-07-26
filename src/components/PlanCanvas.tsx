"use client";

import {
  AMENITIES,
  BOOTHS,
  GATES,
  HALLS,
  allPlaces,
  boothPoint,
  boothId,
  hallCorners,
  routeTo,
  toSvg,
  type Place,
} from "@/lib/venue";

export const ZONE_TONE: Record<string, string> = {
  west: "#0f766e",
  north: "#1d4ed8",
  central: "#b45309",
  south: "#7e22ce",
  east: "#0369a1",
};

export const KIND_COLOR: Record<Place["kind"], string> = {
  booth: "#f43f5e",
  hall: "#f59e0b",
  gate: "#22c55e",
  amenity: "#38bdf8",
};

export function placesById(ids: string[]): Place[] {
  const map = new Map(allPlaces().map((p) => [p.id, p]));
  return ids.map((id) => map.get(id)).filter((p): p is Place => Boolean(p));
}

/** viewBox sized from the PLAN bounds in venue.ts */
const VB = { w: 940, h: 700 };

type Props = {
  selectedIds: string[];
  onSelect?: (id: string) => void;
  showAmenities?: boolean;
  showRoute?: boolean;
  compact?: boolean;
};

/** Site plan styled after the official iranfair map. */
export default function PlanCanvas({
  selectedIds,
  onSelect,
  showAmenities = true,
  showRoute = true,
  compact = false,
}: Props) {
  const active = placesById(selectedIds);
  const activeHalls = new Set(
    active.flatMap((p) =>
      p.hallId ? [p.hallId] : p.kind === "hall" ? [p.id.slice(5)] : [],
    ),
  );
  const primary = active[0];
  const route = primary && showRoute ? routeTo(primary) : null;
  const primaryPt = primary ? toSvg(primary.x, primary.y) : null;
  const gatePt = route ? toSvg(route.gate.x, route.gate.y) : null;
  const c = toSvg(0, 0); // main circle centre in SVG units

  return (
    <svg
      viewBox={`0 0 ${VB.w} ${VB.h}`}
      className="w-full rounded-xl bg-[#0b1220]"
      role="img"
      aria-label="پلان نمایشگاه بین‌المللی تهران"
    >
      <defs>
        <pattern id="pc-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#15203a" strokeWidth="1" />
        </pattern>
        <radialGradient id="pc-plaza" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0e7490" stopOpacity="0.35" />
          <stop offset="70%" stopColor="#164e63" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#0b1220" stopOpacity="0" />
        </radialGradient>
        <filter id="pc-glow" x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <path
          id="pc-chamran"
          d={`M ${c.x + 40} ${c.y - 218} A 222 222 0 0 1 ${c.x + 150} ${c.y + 170}`}
          fill="none"
        />
        <path
          id="pc-yadegar"
          d={`M ${c.x - 545} ${c.y + 275} L ${c.x + 250} ${c.y + 275}`}
          fill="none"
        />
      </defs>

      <rect width={VB.w} height={VB.h} fill="url(#pc-grid)" />

      {/* highways */}
      {!compact && (
        <>
          <path
            d={`M ${c.x + 40} ${c.y - 230} A 235 235 0 0 1 ${c.x + 165} ${c.y + 185} L ${c.x + 165} ${c.y + 300}`}
            fill="none"
            stroke="#facc15"
            strokeOpacity="0.5"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <text fontSize="12" fill="#fde047" opacity="0.8">
            <textPath href="#pc-chamran" startOffset="18%">
              بزرگراه شهید چمران
            </textPath>
          </text>
          <line
            x1={c.x - 560}
            y1={c.y + 278}
            x2={c.x + 260}
            y2={c.y + 278}
            stroke="#facc15"
            strokeOpacity="0.4"
            strokeWidth="12"
          />
          <text fontSize="12" fill="#fde047" opacity="0.8">
            <textPath href="#pc-yadegar" startOffset="30%">
              بزرگراه یادگار امام / نیایش
            </textPath>
          </text>
        </>
      )}

      {/* ring road around the main plaza */}
      <circle cx={c.x} cy={c.y} r="150" fill="none" stroke="#1e293b" strokeWidth="30" />
      <circle cx={c.x} cy={c.y} r="150" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="4 6" />
      {/* plaza + pool */}
      <circle cx={c.x} cy={c.y} r="118" fill="url(#pc-plaza)" stroke="#22d3ee" strokeOpacity="0.35" />
      <circle cx={c.x} cy={c.y} r="42" fill="#0e7490" fillOpacity="0.5" stroke="#67e8f9" strokeOpacity="0.6" />
      {!compact && (
        <text x={c.x} y={c.y + 4} fontSize="11" textAnchor="middle" fill="#a5f3fc">
          میدان اصلی · استخر
        </text>
      )}

      {/* connector roads: plaza ↔ west block, plaza ↔ gates */}
      <path
        d={`M ${c.x - 115} ${c.y} L ${c.x - 430} ${c.y} M ${c.x - 200} ${c.y} L ${c.x - 200} ${c.y + 210} M ${c.x} ${c.y + 150} L ${c.x} ${c.y + 270} M ${c.x + 40} ${c.y - 150} L ${c.x + 60} ${c.y - 290}`}
        stroke="#1e293b"
        strokeWidth="20"
        strokeLinecap="round"
        fill="none"
      />

      {/* halls */}
      {HALLS.map((h) => {
        const p = toSvg(h.x, h.y);
        const on = activeHalls.has(h.id);
        const tone = ZONE_TONE[h.zone];
        return (
          <g
            key={h.id}
            transform={h.rot ? `rotate(${-h.rot} ${p.x} ${p.y})` : undefined}
            onClick={() => onSelect?.(`hall:${h.id}`)}
            className={onSelect ? "cursor-pointer" : ""}
          >
            <rect
              x={p.x - h.w / 2}
              y={p.y - h.h / 2}
              width={h.w}
              height={h.h}
              rx="5"
              fill={on ? "#f43f5e" : tone}
              fillOpacity={on ? 0.5 : compact ? 0.16 : 0.22}
              stroke={on ? "#fb7185" : tone}
              strokeOpacity={on ? 1 : 0.65}
              strokeWidth={on ? 2.5 : 1.2}
            />
            {(!compact || on) && (
              <text
                x={p.x}
                y={p.y + 4}
                fontSize={compact ? 14 : 12}
                fontWeight={on ? 800 : 700}
                textAnchor="middle"
                fill={on ? "#fff" : "#cbd5e1"}
                direction="rtl"
              >
                {h.label.replace("سالن ", "")}
              </text>
            )}
            <title>{h.label}</title>
          </g>
        );
      })}

      {/* west parking label */}
      {!compact && (
        <text x={c.x - 470} y={c.y + 130} fontSize="11" fill="#475569" direction="rtl">
          پارکینگ غربی
        </text>
      )}

      {/* walking route */}
      {primaryPt && gatePt && (
        <path
          d={`M ${gatePt.x} ${gatePt.y} L ${gatePt.x} ${primaryPt.y} L ${primaryPt.x} ${primaryPt.y}`}
          fill="none"
          stroke="#f43f5e"
          strokeWidth="3"
          strokeDasharray="10 8"
          strokeLinejoin="round"
        >
          <animate attributeName="stroke-dashoffset" values="36;0" dur="1.2s" repeatCount="indefinite" />
        </path>
      )}

      {/* gates: red triangles like the official plan */}
      {GATES.map((g) => {
        const p = toSvg(g.x, g.y);
        const on = route?.gate.id === g.id || selectedIds.includes(`gate:${g.id}`);
        if (compact) {
          return (
            <g key={g.id}>
              <path
                d={`M ${p.x} ${p.y - 9} L ${p.x + 9} ${p.y + 7} L ${p.x - 9} ${p.y + 7} Z`}
                fill={on ? "#22c55e" : "#dc2626"}
                fillOpacity={on ? 1 : 0.7}
              />
            </g>
          );
        }
        return (
          <g
            key={g.id}
            onClick={() => onSelect?.(`gate:${g.id}`)}
            className={onSelect ? "cursor-pointer" : ""}
          >
            {on && (
              <circle cx={p.x} cy={p.y} r="22" fill="#22c55e" fillOpacity="0.18">
                <animate attributeName="r" values="14;30;14" dur="1.8s" repeatCount="indefinite" />
              </circle>
            )}
            <path
              d={`M ${p.x} ${p.y - 12} L ${p.x + 12} ${p.y + 9} L ${p.x - 12} ${p.y + 9} Z`}
              fill={on ? "#22c55e" : "#dc2626"}
              stroke="#0b1220"
              strokeWidth="1.5"
            />
            <rect
              x={p.x - 58}
              y={p.y + 13}
              width="116"
              height="20"
              rx="10"
              fill="#0b1220"
              stroke={on ? "#22c55e" : "#dc2626"}
              strokeOpacity="0.6"
            />
            <text x={p.x} y={p.y + 27} fontSize="10.5" textAnchor="middle" fill="#fecaca" direction="rtl">
              {g.name}
            </text>
          </g>
        );
      })}

      {/* amenities */}
      {showAmenities &&
        AMENITIES.filter((a) => a.id !== "square").map((a) => {
          const p = toSvg(a.x, a.y);
          const on = selectedIds.includes(`amenity:${a.id}`);
          if (compact && !on) return null;
          return (
            <g
              key={a.id}
              onClick={() => onSelect?.(`amenity:${a.id}`)}
              className={onSelect ? "cursor-pointer" : ""}
            >
              {on && (
                <circle cx={p.x} cy={p.y} r="16" fill="#38bdf8" fillOpacity="0.25">
                  <animate attributeName="r" values="11;24;11" dur="1.8s" repeatCount="indefinite" />
                </circle>
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r="10"
                fill="#0b1220"
                stroke={on ? "#38bdf8" : "#475569"}
                strokeWidth={on ? 2 : 1}
              />
              <text x={p.x} y={p.y + 4.5} fontSize="11" textAnchor="middle">
                {a.icon}
              </text>
              <title>{`${a.name} — ${a.desc}`}</title>
            </g>
          );
        })}

      {/* booth pins */}
      {BOOTHS.map((b) => {
        const pt = boothPoint(b);
        const p = toSvg(pt.x, pt.y);
        const id = boothId(b);
        const reg = Boolean(b.code);
        const on = selectedIds.includes(id);
        if (compact && !on) return null;
        const pin = on ? "#f43f5e" : reg ? "#e2e8f0" : "#fbbf24";
        return (
          <g
            key={id}
            onClick={() => onSelect?.(id)}
            className={onSelect ? "cursor-pointer" : ""}
            filter={on ? "url(#pc-glow)" : undefined}
          >
            {on && (
              <circle cx={p.x} cy={p.y - 4} r="18" fill={reg ? "#f43f5e" : "#f59e0b"} fillOpacity="0.22">
                <animate attributeName="r" values="12;30;12" dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="fill-opacity" values="0.4;0;0.4" dur="1.8s" repeatCount="indefinite" />
              </circle>
            )}
            <path
              d={`M ${p.x} ${p.y + 6} c -10 -13 -15 -19 -15 -26 a 15 15 0 1 1 30 0 c 0 7 -5 13 -15 26 z`}
              fill={pin}
              fillOpacity={reg ? 1 : 0.85}
              stroke="#0b1220"
              strokeWidth="1.5"
              strokeDasharray={reg ? undefined : "3 2"}
            />
            <text
              x={p.x}
              y={p.y - 15}
              fontSize="11"
              fontWeight="bold"
              textAnchor="middle"
              fill={on ? "#fff1f2" : reg ? "#0b1220" : "#78350f"}
            >
              {b.code || "؟"}
            </text>
            <title>{b.code ? `${b.company} — غرفه ${b.code}` : `${b.company} — محل غرفه ثبت نشده`}</title>
          </g>
        );
      })}
    </svg>
  );
}
