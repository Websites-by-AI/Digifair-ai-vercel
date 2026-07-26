"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import {
  AMENITIES,
  BOOTHS,
  GATES,
  HALLS,
  VENUE,
  boothId,
  boothPoint,
  directionsUrl,
  hallCorners,
  hallOf,
  telegramChat,
  toLatLon,
  whatsappChat,
} from "@/lib/venue";

const ZONE_TONE: Record<string, string> = {
  west: "#14b8a6",
  north: "#60a5fa",
  central: "#f59e0b",
  south: "#c084fc",
  east: "#38bdf8",
};

type Props = {
  /** place ids: booth:CODE | hall:ID | gate:ID | amenity:ID */
  selected: string[];
  onSelect: (id: string) => void;
  showAmenities?: boolean;
};

const HW_COLOR: Record<string, string> = {
  primary: "#facc15",
  secondary: "#fbbf24",
  tertiary: "#94a3b8",
  residential: "#64748b",
  service: "#475569",
  unclassified: "#64748b",
};

/**
 * Real aerial imagery of the Tehran fairground (Esri World Imagery — no API key)
 * with hall footprints, gates, amenities and exhibitor booths projected on top.
 * Anything the RAG links to an answer gets highlighted and flown to.
 */
export default function SatelliteMap({ selected, onSelect, showAmenities = true }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const osmRef = useRef<import("leaflet").LayerGroup | null>(null);
  const osmData = useRef<GeoJSON.FeatureCollection | null>(null);
  const [showOsm, setShowOsm] = useState(true);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  const key = `${selected.join(",")}|${showAmenities}|${showOsm}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !holder.current || mapRef.current) return;

      const map = L.map(holder.current, {
        center: [VENUE.lat, VENUE.lon],
        zoom: 16,
        scrollWheelZoom: false,
      });

      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 19, attribution: "Imagery © Esri, Maxar, Earthstar Geographics" },
      ).addTo(map);

      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      osmRef.current = L.layerGroup().addTo(map);
      fetch("/data/fairground-osm.json")
        .then((r) => r.json())
        .then((gj) => {
          osmData.current = gj as GeoJSON.FeatureCollection;
          paintOsm();
        })
        .catch(() => {});
      draw(L);
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      const L = (await import("leaflet")).default;
      if (mapRef.current && layerRef.current) draw(L);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  function paintOsm() {
    const L = (window as unknown as { __L?: typeof import("leaflet") }).__L;
    if (!L) return;
    const map = mapRef.current;
    const group = osmRef.current;
    if (!map || !group || !osmData.current) return;
    group.clearLayers();
    if (!showOsm) return;
    for (const f of osmData.current.features) {
      const pr = f.properties as { kind: string; hw?: string; hall?: string; name?: string };
      const g = f.geometry;
      if (pr.kind === "highway" && g.type === "LineString") {
        L.polyline(g.coordinates.map(([lon, lat]) => [lat, lon] as [number, number]), {
          color: HW_COLOR[pr.hw ?? ""] ?? "#475569",
          weight: pr.hw === "primary" || pr.hw === "secondary" ? 2.5 : 1,
          opacity: 0.55,
        }).addTo(group);
      } else if (pr.kind === "leisure" && g.type === "Polygon") {
        L.polygon(
          g.coordinates[0].map(([lon, lat]) => [lat, lon] as [number, number]),
          { color: "#22c55e", weight: 1, fillOpacity: 0.14 },
        ).addTo(group);
      } else if (pr.kind === "building" && g.type === "Polygon") {
        const matched = Boolean(pr.hall);
        const layer = L.polygon(
          g.coordinates[0].map(([lon, lat]) => [lat, lon] as [number, number]),
          {
            color: matched ? "#34d399" : "#7dd3fc",
            weight: matched ? 1.8 : 0.8,
            fillOpacity: matched ? 0.22 : 0.08,
          },
        ).addTo(group);
        if (pr.hall) layer.bindTooltip(`ساختمان سالن ${pr.hall}`, { className: "expo-tip" });
        else if (pr.name) layer.bindTooltip(pr.name, { className: "expo-tip" });
      }
    }
  }

  // expose L for paintOsm and re-paint on toggle
  useEffect(() => {
    (async () => {
      const L = (await import("leaflet")).default;
      (window as unknown as { __L: typeof L }).__L = L;
      if (mapRef.current && osmData.current) paintOsm();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOsm]);

  function draw(L: typeof import("leaflet")) {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const sel = new Set(selected);
    const activeHalls = new Set<string>();
    for (const id of selected) {
      if (id.startsWith("hall:")) activeHalls.add(id.slice(5));
      if (id.startsWith("booth:")) {
        const b = BOOTHS.find((x) => x.code === id.slice(6));
        if (b) activeHalls.add(b.hallId);
      }
    }

    for (const h of HALLS) {
      const on = activeHalls.has(h.id);
      const corners = hallCorners(h).map((pt) => {
        const g = toLatLon(pt.x, pt.y);
        return [g.lat, g.lon] as [number, number];
      });
      L.polygon(corners, {
        color: on ? "#f43f5e" : ZONE_TONE[h.zone],
        weight: on ? 3 : 1.5,
        fillOpacity: on ? 0.4 : 0.18,
      })
        .on("click", () => selectRef.current(`hall:${h.id}`))
        .bindTooltip(h.label, { direction: "center", className: "expo-tip" })
        .addTo(group);
    }

    for (const g of GATES) {
      const p = toLatLon(g.x, g.y);
      const on = sel.has(`gate:${g.id}`);
      L.marker([p.lat, p.lon], {
        icon: L.divIcon({
          className: "",
          html: `<div style="transform:translate(-50%,-50%);background:${
            on ? "#22c55e" : "rgba(22,163,74,.85)"
          };color:#fff;border-radius:9999px;padding:2px 8px;font-size:11px;white-space:nowrap;border:1px solid #052e16;${
            on ? "box-shadow:0 0 0 4px rgba(34,197,94,.35)" : ""
          }">${g.name}</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      })
        .on("click", () => selectRef.current(`gate:${g.id}`))
        .bindPopup(`<b>${g.name}</b><br/>${g.desc}`)
        .addTo(group);
    }

    if (showAmenities) {
      for (const a of AMENITIES) {
        const p = toLatLon(a.x, a.y);
        const on = sel.has(`amenity:${a.id}`);
        L.marker([p.lat, p.lon], {
          zIndexOffset: on ? 800 : 0,
          icon: L.divIcon({
            className: "",
            html: `<div style="transform:translate(-50%,-50%);width:26px;height:26px;border-radius:9999px;display:flex;align-items:center;justify-content:center;background:${
              on ? "#38bdf8" : "rgba(15,23,42,.9)"
            };border:1px solid ${on ? "#0ea5e9" : "#475569"};font-size:13px;${
              on ? "box-shadow:0 0 0 6px rgba(56,189,248,.3)" : ""
            }">${a.icon}</div>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
        })
          .on("click", () => selectRef.current(`amenity:${a.id}`))
          .bindPopup(`<b>${a.name}</b><br/>${a.desc}`)
          .addTo(group);
      }
    }

    for (const b of BOOTHS) {
      const pt = boothPoint(b);
      const p = toLatLon(pt.x, pt.y);
      const id = boothId(b);
      const reg = Boolean(b.code);
      const on = sel.has(id);
      const size = on ? 42 : 30;
      const pinFill = on ? "#f43f5e" : reg ? "#f8fafc" : "#fbbf24";
      L.marker([p.lat, p.lon], {
        zIndexOffset: on ? 1000 : 100,
        icon: L.divIcon({
          className: "",
          iconSize: [size, size],
          iconAnchor: [size / 2, size],
          html: `
            <div style="position:relative;width:${size}px;height:${size}px">
              ${
                on
                  ? `<span style="position:absolute;left:50%;top:${size - 10}px;width:${size}px;height:${size}px;border-radius:9999px;background:rgba(244,63,94,.35);animation:expoPulse 1.6s infinite"></span>`
                  : ""
              }
              <svg viewBox="0 0 24 24" width="${size}" height="${size}" style="position:absolute;inset:0;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))">
                <path d="M12 23c-5-7-8-10.5-8-14a8 8 0 1 1 16 0c0 3.5-3 7-8 14z" fill="${pinFill}" stroke="#0f172a" stroke-width="1.2" ${reg ? "" : 'stroke-dasharray="2.5 1.6"'}/>
                <text x="12" y="12" text-anchor="middle" font-size="6.5" font-weight="bold" fill="${on ? "#fff" : reg ? "#0f172a" : "#78350f"}">${b.code || "؟"}</text>
              </svg>
            </div>`,
        }),
      })
        .on("click", () => selectRef.current(id))
        .bindPopup(
          `<div style="min-width:190px">
             <div style="font-size:14px"><b>${b.logo} ${b.company}</b></div>
             <div style="color:#94a3b8;font-size:11px;margin:2px 0 6px">${b.tagline}</div>
             <div style="font-size:11px">🏛️ ${hallOf(b)?.label ?? ""} · ${b.code ? `غرفه <b>${b.code}</b>` : "<b style=\"color:#f59e0b\">محل غرفه ثبت نشده</b>"}</div>
             <div style="font-size:11px;margin-bottom:6px">📞 ${b.contact}</div>
             <div style="display:flex;gap:4px;flex-wrap:wrap">
               <a href="${whatsappChat(b.whatsapp, b.code ? `سلام، درباره غرفه ${b.code} سوال داشتم.` : `سلام، درباره شرکت ${b.company} سوال داشتم.`)}" target="_blank"
                  style="background:#25D36622;color:#25D366;border:1px solid #25D36666;border-radius:999px;padding:2px 8px;font-size:10px;text-decoration:none">واتس‌اپ</a>
               <a href="${telegramChat(b.telegram)}" target="_blank"
                  style="background:#29A9EB22;color:#29A9EB;border:1px solid #29A9EB66;border-radius:999px;padding:2px 8px;font-size:10px;text-decoration:none">تلگرام</a>
               <a href="${directionsUrl(p.lat, p.lon)}" target="_blank"
                  style="background:#f43f5e22;color:#fb7185;border:1px solid #f43f5e66;border-radius:999px;padding:2px 8px;font-size:10px;text-decoration:none">🧭 مسیریابی</a>
             </div>
           </div>`,
        )
        .addTo(group);
    }

    // fly to what the RAG linked
    const first = selected[0];
    if (first) {
      let target: { lat: number; lon: number } | null = null;
      if (first.startsWith("booth:")) {
        const b = BOOTHS.find((x) => boothId(x) === first);
        if (b) {
          const p = boothPoint(b);
          target = toLatLon(p.x, p.y);
        }
      } else if (first.startsWith("hall:")) {
        const h = HALLS.find((x) => x.id === first.slice(5));
        if (h) target = toLatLon(h.x, h.y);
      } else if (first.startsWith("gate:")) {
        const g = GATES.find((x) => x.id === first.slice(5));
        if (g) target = toLatLon(g.x, g.y);
      } else if (first.startsWith("amenity:")) {
        const a = AMENITIES.find((x) => x.id === first.slice(8));
        if (a) target = toLatLon(a.x, a.y);
      }
      if (target) {
        map.flyTo([target.lat, target.lon], 18, { duration: 0.8 });
        return;
      }
    }
    map.flyTo([VENUE.lat, VENUE.lon], 16, { duration: 0.8 });
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800">
      <div className="absolute left-3 top-3 z-[500] flex flex-col gap-1.5">
        <button
          onClick={() => setShowOsm((v) => !v)}
          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold shadow-lg backdrop-blur transition active:scale-95 ${
            showOsm ? "bg-sky-500 text-slate-950" : "bg-slate-900/85 text-slate-300"
          }`}
        >
          🏗️ لایه واقعی OSM
        </button>
        {showOsm && (
          <div className="rounded-lg bg-slate-950/85 p-2 text-[10px] leading-5 text-slate-400 shadow-lg backdrop-blur">
            <p><span className="inline-block h-2 w-3 rounded-sm bg-emerald-400/70" /> ساختمان سالن تطبیق‌یافته</p>
            <p><span className="inline-block h-2 w-3 rounded-sm bg-sky-300/50" /> سایر ساختمان‌ها</p>
            <p><span className="inline-block h-0.5 w-3 bg-yellow-400" /> بزرگراه / خیابان</p>
            <p><span className="inline-block h-2 w-3 rounded-sm bg-green-500/40" /> فضای سبز</p>
          </div>
        )}
      </div>
      <style>{`
        @keyframes expoPulse {
          0% { transform: translateX(-50%) translateY(-50%) scale(.5); opacity:.7 }
          100% { transform: translateX(-50%) translateY(-50%) scale(1.8); opacity:0 }
        }
        .leaflet-container { background:#0b1220; font-family:inherit; }
        .expo-tip { background:rgba(2,6,23,.85); color:#e2e8f0; border:0; font-size:11px; box-shadow:none; }
        .expo-tip::before { display:none }
        .leaflet-popup-content-wrapper { background:#0f172a; color:#e2e8f0; border-radius:12px }
        .leaflet-popup-tip { background:#0f172a }
        .leaflet-control-attribution { background:rgba(2,6,23,.7)!important; color:#94a3b8!important }
        .leaflet-control-attribution a { color:#22d3ee!important }
      `}</style>
      <div ref={holder} className="h-[520px] w-full" />
    </div>
  );
}
