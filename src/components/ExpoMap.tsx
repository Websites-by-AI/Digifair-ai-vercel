"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import PlanCanvas, { KIND_COLOR, placesById } from "@/components/PlanCanvas";
import PlaceCard from "@/components/PlaceCard";
import {
  BOOTHS,
  GATES,
  TRANSIT,
  VENUE,
  VISIT_HOURS,
  boothPoint,
  directionsUrl,
  hallOf,
  osmEmbedUrl,
  osmLinkUrl,
  MARKETPLACES,
  routeTo,
  telegramChat,
  whatsappChat,
  type Booth,
} from "@/lib/venue";

const SatelliteMap = dynamic(() => import("@/components/SatelliteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[520px] items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 text-sm text-slate-500">
      در حال بارگذاری نقشه ماهواره‌ای…
    </div>
  ),
});

type Props = {
  /** place ids such as "booth:A12", "hall:38", "amenity:mosque" */
  selected: string[];
  onSelect: (id: string) => void;
};

export default function ExpoMap({ selected, onSelect }: Props) {
  const [showAmenities, setShowAmenities] = useState(true);
  const [view, setView] = useState<"aerial" | "plan" | "street">("aerial");

  const active = placesById(selected);
  const focus = active[0];
  const geo = useMemo(
    () => (focus ? { lat: focus.lat, lon: focus.lon } : { lat: VENUE.lat, lon: VENUE.lon }),
    [focus],
  );
  const route = focus ? routeTo(focus) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["aerial", "🛰️ ماهواره‌ای واقعی"],
              ["plan", "پلان سایت"],
              ["street", "نقشه خیابانی"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              className={`rounded-lg px-3 py-1.5 text-xs transition ${
                view === k
                  ? "bg-emerald-500 font-semibold text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-400">
          <input
            type="checkbox"
            checked={showAmenities}
            onChange={(e) => setShowAmenities(e.target.checked)}
            className="accent-emerald-500"
          />
          نمایش امکانات (مسجد، باجه اطلاع‌رسانی، خودپرداز، پلیس)
        </label>
      </div>

      {/* what the RAG linked */}
      {active.length > 0 && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
          <p className="mb-2 text-xs text-emerald-300">
            📍 مکان‌های مرتبط با پاسخ ({active.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {active.map((p) => (
              <button
                key={p.id}
                onClick={() => onSelect(p.id)}
                className="rounded-full px-3 py-1 text-xs"
                style={{
                  background: `${KIND_COLOR[p.kind]}22`,
                  color: KIND_COLOR[p.kind],
                  border: `1px solid ${KIND_COLOR[p.kind]}66`,
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {view === "aerial" && (
        <div className="space-y-2">
          <SatelliteMap selected={selected} onSelect={onSelect} showAmenities={showAmenities} />
          <p className="text-[11px] leading-5 text-slate-500">
            تصویر ماهواره‌ای واقعی محل دائمی نمایشگاه‌های بین‌المللی تهران (Esri World Imagery). سالن‌ها،
            درب‌ها، امکانات و غرفه‌ها روی مختصات جغرافیایی واقعی تصویر شده‌اند.
          </p>
        </div>
      )}

      {view === "plan" && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
          <PlanCanvas selectedIds={selected} onSelect={onSelect} showAmenities={showAmenities} />
          <p className="mt-2 text-[11px] leading-5 text-slate-500">
            پلان شماتیک بر پایه راهنمای رسمی{" "}
            <a href="https://iranfair.com/map" target="_blank" rel="noreferrer" className="text-emerald-400 underline">
              iranfair.com/map
            </a>{" "}
            — سالن‌ها، درب‌ها، مسجد حضرت ابراهیم، باجه‌های اطلاع‌رسانی و میدان تهران مطابق نقشه واقعی است.
          </p>
        </div>
      )}

      {view === "street" && (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold">{focus ? focus.label : VENUE.name}</h3>
              <p className="text-xs text-slate-500" dir="ltr">
                {geo.lat.toFixed(5)}, {geo.lon.toFixed(5)}
              </p>
            </div>
            <div className="flex gap-2">
              <a
                href={osmLinkUrl(geo.lat, geo.lon)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-slate-800 px-3 py-1 text-xs text-emerald-300 hover:bg-slate-700"
              >
                نقشه بزرگ‌تر ↗
              </a>
              <a
                href={directionsUrl(geo.lat, geo.lon)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950"
              >
                مسیریابی 🧭
              </a>
            </div>
          </div>
          <iframe
            key={`${geo.lat}-${geo.lon}`}
            title="venue-map"
            src={osmEmbedUrl(geo.lat, geo.lon)}
            className="h-80 w-full border-0"
            loading="lazy"
          />
        </div>
      )}

      {focus && route && (
        <PlaceCard
          place={{
            ...focus,
            gate: route.gate.name,
            gateDesc: route.gate.desc,
            meters: route.meters,
            minutes: route.minutes,
          }}
          onShowOnMap={() => setView("aerial")}
        />
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {BOOTHS.map((b) => (
          <BoothCard
            key={b.code}
            booth={b}
            highlighted={selected.includes(`booth:${b.code}`)}
            onSelect={() => onSelect(`booth:${b.code}`)}
          />
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <InfoCard title="راه‌های دسترسی">
          <ul className="space-y-2">
            {TRANSIT.map((t) => (
              <li key={t.title} className="flex gap-2 text-xs leading-6 text-slate-400">
                <span className="text-base">{t.icon}</span>
                <span>
                  <span className="font-semibold text-slate-200">{t.title}</span> — {t.detail}
                </span>
              </li>
            ))}
          </ul>
        </InfoCard>
        <InfoCard title="درب‌های ورودی">
          <ul className="space-y-2">
            {GATES.map((g) => (
              <li key={g.id} className="text-xs leading-6 text-slate-400">
                <button onClick={() => onSelect(`gate:${g.id}`)} className="font-semibold text-emerald-300 hover:underline">
                  {g.name}
                </button>{" "}
                — {g.desc}
                <div className="mt-0.5 text-[11px] text-slate-500">
                  دسترسی به: {g.serves.map((s) => `سالن ${s}`).join("، ")}
                </div>
              </li>
            ))}
          </ul>
        </InfoCard>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-100">
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
          </svg>
          فروش آنلاین محصولات شرکت‌ها
        </h3>
        <p className="mb-3 text-xs leading-6 text-slate-400">
          محصولات هر شرکت در کارت پاسخ گفت‌وگو قابل فهرست‌شدن در <b className="text-[#FF9900]">آمازون</b> و{" "}
          <b className="text-[#ef4056]">دیجی‌کالا</b> است — با لینک مستقیم جست‌وجوی محصول و ثبت‌نام فروشنده.
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://sell.amazon.com"
            target="_blank"
            rel="noreferrer"
            className="card-lift rounded-xl px-4 py-2 text-xs font-bold text-slate-950"
            style={{ background: "#FF9900" }}
          >
            🛒 فروش در آمازون جهانی
          </a>
          <a
            href="https://www.amazon.ae"
            target="_blank"
            rel="noreferrer"
            className="card-lift rounded-xl border border-[#FF9900]/50 bg-[#FF9900]/10 px-4 py-2 text-xs font-bold text-[#FF9900]"
          >
            آمازون امارات (.ae)
          </a>
          <a
            href="https://seller.digikala.com"
            target="_blank"
            rel="noreferrer"
            className="card-lift rounded-xl px-4 py-2 text-xs font-bold text-white"
            style={{ background: "#ef4056" }}
          >
            🛍️ فروش در دیجی‌کالا
          </a>
        </div>
      </div>

      <InfoCard title="اطلاعات محل برگزاری">
        <p className="text-xs leading-6 text-slate-400">
          <span className="text-slate-200">آدرس:</span> {VENUE.address}
          <br />
          <span className="text-slate-200">تلفن:</span> {VENUE.phone} ·{" "}
          <span className="text-slate-200">ساعت بازدید:</span> {VISIT_HOURS}
          <br />
          <span className="text-slate-200">ابعاد مجموعه:</span> {VENUE.stats}
        </p>
      </InfoCard>
    </div>
  );
}

/** Compact plan snapshot rendered inside chat answers. */
export function MiniPlan({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <div className="mt-2">
      <PlanCanvas selectedIds={ids} showAmenities compact />
    </div>
  );
}

function BoothCard({
  booth,
  highlighted,
  onSelect,
}: {
  booth: Booth;
  highlighted: boolean;
  onSelect: () => void;
}) {
  const hall = hallOf(booth);
  const r = routeTo(boothPoint(booth));
  return (
    <div
      className={`rounded-xl border p-3 transition ${
        highlighted ? "border-rose-500/60 bg-rose-500/10" : "border-slate-800 bg-slate-950"
      }`}
    >
      <button onClick={onSelect} className="w-full text-right">
        <div className="flex items-center gap-2">
          <span className="text-lg">{booth.logo}</span>
          <span className="flex-1 truncate text-sm font-semibold text-slate-100">
            {booth.company}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-xs ${
              highlighted ? "bg-rose-500 text-slate-950" : "bg-slate-800 text-slate-300"
            }`}
          >
            {booth.code}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          🏛️ {hall?.label} · {booth.category}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          🚶 از {r.gate.name} حدود {r.meters} متر
        </p>
      </button>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <a
          href={whatsappChat(
            booth.whatsapp,
            booth.code
              ? `سلام، درباره غرفه ${booth.code} سوال داشتم.`
              : `سلام، درباره شرکت ${booth.company} سوال داشتم.`,
          )}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-[#25D366]/40 bg-[#25D366]/10 px-2 py-0.5 text-[10px] text-[#25D366] hover:bg-[#25D366]/20"
        >
          واتس‌اپ
        </a>
        <a
          href={telegramChat(booth.telegram)}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-[#29A9EB]/40 bg-[#29A9EB]/10 px-2 py-0.5 text-[10px] text-[#29A9EB] hover:bg-[#29A9EB]/20"
        >
          تلگرام
        </a>
        <a
          href={`tel:${booth.whatsapp}`}
          className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 hover:bg-slate-700"
        >
          📞 {booth.contact}
        </a>
        {booth.products[0] && (
          <>
            <a
              href={MARKETPLACES.amazon.searchUrl(booth.products[0])}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#FF9900]/50 bg-[#FF9900]/10 px-2 py-0.5 text-[10px] font-semibold text-[#FF9900] hover:bg-[#FF9900]/20"
            >
              آمازون
            </a>
            <a
              href={MARKETPLACES.digikala.searchUrl(booth.products[0])}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#ef4056]/50 bg-[#ef4056]/10 px-2 py-0.5 text-[10px] font-semibold text-[#ef4056] hover:bg-[#ef4056]/20"
            >
              دیجی‌کالا
            </a>
          </>
        )}
      </div>
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
      <h3 className="mb-2 text-sm font-semibold text-slate-100">{title}</h3>
      {children}
    </div>
  );
}
