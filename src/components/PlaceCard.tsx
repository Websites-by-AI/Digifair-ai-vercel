"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ChevronDown,
  Copy,
  Star,
  Users,
  Wrench,
  Globe,
  Mail,
  MapPin,
  Navigation,
  PackageSearch,
  Phone,
  ShoppingBag,
  Share2,
  ShoppingCart,
  Store,
  Timer,
  DoorOpen,
  Footprints,
} from "lucide-react";
import { KIND_COLOR } from "@/components/PlanCanvas";
import {
  BOOTHS,
  KIND_EMOJI,
  boothId,
  directionsUrl,
  hallOf,
  shareMessage,
  telegramChat,
  telegramShare,
  MARKETPLACES,
  boothStats,
  whatsappChat,
  whatsappShare,
} from "@/lib/venue";

export type LocatedPlace = {
  id: string;
  kind: "booth" | "hall" | "gate" | "amenity";
  label: string;
  sub: string;
  lat: number;
  lon: number;
  boothCode?: string;
  hallId?: string;
  gate: string;
  gateDesc: string;
  meters: number;
  minutes: number;
};

const WA = (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
    <path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.7 1-.9 1.2-.2.2-.3.2-.6.1-1.7-.9-2.9-1.6-4-3.6-.3-.5.3-.5.8-1.5.1-.2 0-.4 0-.5s-.7-1.6-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.5.7.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.5-.3z" />
    <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.2-.4-4.5-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2z" />
  </svg>
);

const TG = (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
    <path d="M21.9 4.3 18.7 19c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.3-.1-.5-.6-.2L6.2 12.7l-4.8-1.5c-1-.3-1-1 .2-1.5l18.9-7.3c.9-.3 1.6.2 1.4 1.9z" />
  </svg>
);

const TONES = {
  slate: "bg-slate-800 text-slate-200 hover:bg-slate-700",
  wa: "bg-[#25D366]/15 text-[#25D366] hover:bg-[#25D366]/25 border border-[#25D366]/40",
  tg: "bg-[#29A9EB]/15 text-[#29A9EB] hover:bg-[#29A9EB]/25 border border-[#29A9EB]/40",
  map: "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/40",
} as const;

function Action({
  href,
  icon,
  label,
  tone = "slate",
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  tone?: keyof typeof TONES;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition active:scale-95 ${TONES[tone]}`}
    >
      {icon}
      {label}
    </a>
  );
}

function useCountUp(target: number, ms = 900): number {
  const [value, setValue] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, ms]);
  return value;
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data, 1);
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * 100},${28 - (v / max) * 24}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 30" className="h-7 w-full" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={`0,30 ${pts} 100,30`} fill={color} fillOpacity="0.12" stroke="none" />
    </svg>
  );
}

/** Rich RAG result card: identity + location + navigation + contact channels. */
const SERVICE_ICON: Record<string, string> = {
  "برق سه‌فاز": "⚡", "اینترنت اختصاصی": "📶", "ترجمه همزمان": "🗣️", "نظافت روزانه": "🧹",
  "جرثقیل باربری": "🏗️", "نمایشگر لمسی": "🖥️", "پذیرایی VIP": "🥂", "غرفه‌سازی ویژه": "🎨",
  "امنیت اختصاصی": "🛡️", "دموی زنده": "🎬", "دموی توربین": "⚙️", "ماکت‌سازی": "🧱",
  "سالن ارائه": "📽️", "پذیرایی": "☕",
};

function BoothLiveStats({ companyId, color }: { companyId: string; color: string }) {
  const booth = BOOTHS.find((b) => b.company === companyId);
  const stats = booth ? boothStats(booth) : null;
  const visitors = useCountUp(stats?.visitors ?? 0);
  const busy = stats ? Math.round((Math.max(...stats.hourly) / 250) * 100) : 0;
  if (!stats) return null;
  return (
    <div className="border-t border-slate-800/80 px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
          <Users className="h-3.5 w-3.5" style={{ color }} />
          <span className="font-bold tabular-nums" style={{ color }}>{visitors.toLocaleString("fa-IR")}</span>
          <span className="text-slate-500">بازدید</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-amber-300">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="font-bold tabular-nums">{stats.rating.toLocaleString("fa-IR")}</span>
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <Activity className="h-3 w-3 shrink-0 text-rose-400" />
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.min(busy, 100)}%`, background: "linear-gradient(90deg,#22c55e,#f59e0b,#f43f5e)" }}
            />
          </div>
          <span className="shrink-0 text-[10px] text-slate-500">شلوغی</span>
        </div>
      </div>
      <div className="mt-1.5">
        <Sparkline data={stats.hourly} color={color} />
        <div className="flex justify-between text-[9px] text-slate-600">
          <span>۹:۰۰</span><span>۱۴:۰۰</span><span>۲۰:۰۰</span>
        </div>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {stats.services.map((sv) => (
          <span
            key={sv}
            className="inline-flex items-center gap-1 rounded-full bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300"
          >
            <span>{SERVICE_ICON[sv] ?? "🛠️"}</span>
            {sv}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function PlaceCard({
  place,
  onShowOnMap,
}: {
  place: LocatedPlace;
  onShowOnMap: (id: string) => void;
}) {
  const booth = place.boothCode
    ? BOOTHS.find((b) => boothId(b) === place.boothCode)
    : undefined;
  const hall = booth ? hallOf(booth) : undefined;
  const color = KIND_COLOR[place.kind];

  const msg = shareMessage({
    label: place.label,
    sub: booth ? `${booth.category} — ${hall?.label ?? ""}` : place.sub,
    lat: place.lat,
    lon: place.lon,
    gate: place.gate,
    meters: place.meters,
    minutes: place.minutes,
  });
  const mapUrl = directionsUrl(place.lat, place.lon);

  return (
    <div
      className="overflow-hidden rounded-xl border bg-slate-950/70"
      style={{ borderColor: `${color}55` }}
    >
      {/* header */}
      <div className="flex items-start gap-3 p-3" style={{ background: `${color}12` }}>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl"
          style={{ background: `${color}22` }}
        >
          {booth?.logo ?? KIND_EMOJI[place.kind]}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-100">
            {booth?.company ?? place.label}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            {booth?.tagline ?? place.sub}
          </p>
        </div>
        {booth &&
          (booth.code ? (
            <span
              className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold"
              style={{ background: color, color: "#0f172a" }}
            >
              {booth.code}
            </span>
          ) : (
            <span className="shrink-0 rounded-md border border-amber-500/50 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">
              محل غرفه ثبت نشده
            </span>
          ))}
      </div>

      {booth && <BoothLiveStats companyId={booth.company} color={color} />}

      {/* location facts */}
      <div className="grid gap-1.5 px-3 py-2 text-[11px] text-slate-300">
        {hall && (
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3 w-3 shrink-0" style={{ color }} />
            <span className="text-slate-500">سالن:</span> {hall.label}
          </p>
        )}
        <p className="flex items-center gap-1.5">
          <DoorOpen className="h-3 w-3 shrink-0 text-emerald-400" />
          <span className="text-slate-500">نزدیک‌ترین درب:</span> {place.gate}
        </p>
        <p className="flex items-center gap-1.5">
          <Footprints className="h-3 w-3 shrink-0 text-sky-400" />
          <span className="text-slate-500">فاصله:</span> حدود {place.meters} متر (~
          {place.minutes} دقیقه)
          <Timer className="ms-auto h-3 w-3 text-slate-600" />
        </p>
        <p dir="ltr" className="font-mono text-[10px] text-slate-600">
          {place.lat.toFixed(5)}, {place.lon.toFixed(5)}
        </p>
      </div>

      {/* actions */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 px-3 py-2">
        <button
          onClick={() => onShowOnMap(place.id)}
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-[11px] font-medium text-rose-300 transition hover:bg-rose-500/25 active:scale-95"
        >
          <Navigation className="h-3 w-3" /> نمایش روی نقشه
        </button>
        <Action href={mapUrl} tone="map" icon={<Navigation className="h-3 w-3" />} label="مسیریابی" />

        {booth && (
          <>
            <Action href={`tel:${booth.whatsapp}`} icon={<Phone className="h-3 w-3" />} label="تماس" />
            <Action
              href={whatsappChat(
                booth.whatsapp,
                booth.code
                  ? `سلام، درباره غرفه ${booth.code} در نمایشگاه سوال داشتم.`
                  : `سلام، درباره شرکت ${booth.company} در نمایشگاه سوال داشتم.`,
              )}
              tone="wa"
              icon={WA}
              label="واتس‌اپ"
            />
            <Action href={telegramChat(booth.telegram)} tone="tg" icon={TG} label="تلگرام" />
            <Action href={`mailto:${booth.email}`} icon={<Mail className="h-3 w-3" />} label="ایمیل" />
            <Action href={booth.website} icon={<Globe className="h-3 w-3" />} label="وب‌سایت" />
          </>
        )}

        <span className="mx-1 inline-flex items-center gap-1 text-[10px] text-slate-600">
          <Share2 className="h-3 w-3" /> اشتراک پاسخ:
        </span>
        <Action href={whatsappShare(msg)} tone="wa" icon={WA} label="واتس‌اپ" />
        <Action href={telegramShare(mapUrl, msg)} tone="tg" icon={TG} label="تلگرام" />
        <button
          onClick={() => navigator.clipboard?.writeText(msg)}
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-[11px] text-slate-200 transition hover:bg-slate-700 active:scale-95"
        >
          <Copy className="h-3 w-3" /> کپی
        </button>
      </div>

      {booth && booth.products.length > 0 && (
        <details className="group border-t border-slate-800/80">
          <summary className="flex cursor-pointer items-center justify-between px-3 py-2 text-[11px] font-semibold text-slate-300 transition hover:bg-slate-900/60">
            <span className="inline-flex items-center gap-1.5">
              <ShoppingCart className="h-3.5 w-3.5 text-amber-400" />
              فروش آنلاین محصولات ({booth.products.length})
            </span>
            <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
          </summary>

          <div className="space-y-2 px-3 pb-3">
            <div className="flex flex-wrap gap-1.5">
              <a
                href={MARKETPLACES.amazon.sellerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-slate-950 transition active:scale-95"
                style={{ background: MARKETPLACES.amazon.color }}
              >
                <Store className="h-3 w-3" /> ثبت‌نام فروشنده آمازون
              </a>
              <a
                href={MARKETPLACES.digikala.sellerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white transition active:scale-95"
                style={{ background: MARKETPLACES.digikala.color }}
              >
                <Store className="h-3 w-3" /> ثبت‌نام فروشنده دیجی‌کالا
              </a>
            </div>

            <ul className="space-y-1.5">
              {booth.products.map((prod) => (
                <li
                  key={prod}
                  className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 px-2.5 py-1.5"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] text-slate-300">
                    <PackageSearch className="h-3 w-3 shrink-0 text-slate-500" />
                    <span className="truncate">{prod}</span>
                  </span>
                  <span className="flex shrink-0 gap-1">
                    <a
                      href={MARKETPLACES.amazon.searchUrl(prod)}
                      target="_blank"
                      rel="noreferrer"
                      title="جست‌وجو در آمازون"
                      className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] transition active:scale-95"
                      style={{ borderColor: `${MARKETPLACES.amazon.color}66`, color: MARKETPLACES.amazon.color, background: `${MARKETPLACES.amazon.color}14` }}
                    >
                      <ShoppingBag className="h-3 w-3" /> آمازون
                    </a>
                    <a
                      href={MARKETPLACES.digikala.searchUrl(prod)}
                      target="_blank"
                      rel="noreferrer"
                      title="جست‌وجو در دیجی‌کالا"
                      className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] transition active:scale-95"
                      style={{ borderColor: `${MARKETPLACES.digikala.color}66`, color: MARKETPLACES.digikala.color, background: `${MARKETPLACES.digikala.color}14` }}
                    >
                      <ShoppingCart className="h-3 w-3" /> دیجی‌کالا
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}
    </div>
  );
}
