"use client";

import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  ChevronLeft,
  LayoutDashboard,
  MapPin,
  Globe2,
  Link2,
  Search,
  Store,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  AMENITIES,
  BOOTHS,
  EVENTS,
  EVENT_KIND,
  HALLS,
  boothId,
  boothStats,
  hallCrowd,
  hallOf,
  mapHallId,
} from "@/lib/venue";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
);

export type Exhibitor = {
  name: string;
  website: string;
  activity: string;
  category: string;
  hall: string;
  booth: string;
};

const FA = "۰۱۲۳۴۵۶۷۸۹";
const faNum = (n: number) => String(n).replace(/\d/g, (d) => FA[+d]);
const HOURS = Array.from({ length: 12 }, (_, i) => faNum(i + 9));
const PALETTE = ["#10b981", "#38bdf8", "#f59e0b", "#f43f5e", "#c084fc", "#14b8a6", "#fb923c", "#a3e635"];

const chartFont = { family: "Vazirmatn, sans-serif" };
const grid = { color: "rgba(148,163,184,0.08)" };
const ticks = { color: "#64748b", font: { size: 10, ...chartFont } };

type Section = "overview" | "insights" | "companies" | "services" | "booths" | "halls" | "events";

const SECTIONS: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "نمای کلی", icon: LayoutDashboard },
  { id: "insights", label: "تحلیل داده", icon: BarChart3 },
  { id: "companies", label: "فهرست شرکت‌ها", icon: Building2 },
  { id: "services", label: "خدمات بازدید", icon: Store },
  { id: "booths", label: "غرفه‌های ویژه", icon: Trophy },
  { id: "halls", label: "سالن‌ها", icon: Users },
  { id: "events", label: "رویدادهای امروز", icon: CalendarClock },
];

export default function CompanionDashboard({
  onPin,
}: {
  onPin: (ids: string[]) => void;
}) {
  const [section, setSection] = useState<Section>("overview");
  const [exhibitors, setExhibitors] = useState<Exhibitor[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  useEffect(() => {
    fetch("/data/exhibitors.json")
      .then((r) => r.json())
      .then((d) => setExhibitors(d as Exhibitor[]))
      .catch(() => setExhibitors([]));
  }, []);

  const withBooth = useMemo(() => exhibitors.filter((e) => e.booth).length, [exhibitors]);

  const topCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of exhibitors) counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [exhibitors]);

  const hallCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of exhibitors) {
      const m = mapHallId(e.hall);
      if (m) counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [exhibitors]);

  const insights = useMemo(() => {
    const PERSIAN = /[\u0600-\u06FF]/;
    const foreign = exhibitors.filter(
      (e) => !PERSIAN.test(e.name) || /[A-Za-z]{3,}/.test(e.activity),
    );
    const withWeb = exhibitors.filter((e) => e.website);
    const ir = withWeb.filter((e) => e.website.includes(".ir")).length;
    const com = withWeb.filter((e) => e.website.includes(".com")).length;

    const stop = new Set(["کننده","و","در","با","از","برای","به","انواع","ارائه","طراحی","ساخت","تولید","خدمات","شرکت","صنایع","صنعتی","تجهیزات","سیستم","سیستمهای","های","سازی","فنی","مورد","نیز"]);
    const counts = new Map<string, number>();
    for (const e of exhibitors) {
      const words = e.activity.match(/[\u0600-\u06FF]{4,}/g) ?? [];
      for (let w of words) {
        w = w.replace(/[،.]/g, "").replace("تولیدکننده", "تولیدکننده");
        if (stop.has(w)) continue;
        counts.set(w, (counts.get(w) ?? 0) + 1);
      }
    }
    const keywords = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

    const fh = new Map<string, number>();
    for (const e of foreign) fh.set(e.hall || "open", (fh.get(e.hall || "open") ?? 0) + 1);
    const foreignHalls = [...fh.entries()].filter(([h]) => h !== "open").sort((a, b) => b[1] - a[1]).slice(0, 6);

    return { foreign, foreignCount: foreign.length, withWeb: withWeb.length, ir, com, keywords, foreignHalls };
  }, [exhibitors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exhibitors
      .filter((e) => (category === "all" ? true : e.category === category))
      .filter((e) =>
        q ? e.name.toLowerCase().includes(q) || e.activity.toLowerCase().includes(q) : true,
      );
  }, [exhibitors, query, category]);

  const totalHourly = useMemo(
    () => HOURS.map((_, i) => BOOTHS.reduce((s, b) => s + boothStats(b).hourly[i], 0)),
    [],
  );

  const lineData = {
    labels: HOURS,
    datasets: [
      {
        label: "بازدیدکننده در ساعت",
        data: totalHourly,
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.15)",
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: "#10b981",
        pointBorderColor: "#020617",
      },
    ],
  };

  const catDoughnut = {
    labels: topCategories.slice(0, 6).map(([c]) => c),
    datasets: [
      {
        data: topCategories.slice(0, 6).map(([, n]) => n),
        backgroundColor: PALETTE,
        borderColor: "#020617",
        borderWidth: 2,
      },
    ],
  };

  const hallBar = {
    labels: hallCounts.slice(0, 8).map(([id]) => HALLS.find((h) => h.id === id)?.label.replace("سالن ", "") ?? id),
    datasets: [
      {
        label: "تعداد شرکت",
        data: hallCounts.slice(0, 8).map(([, n]) => n),
        backgroundColor: hallCounts.slice(0, 8).map((_, i) => PALETTE[i % PALETTE.length] + "cc"),
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
      <div className="flex flex-col md:flex-row">
        {/* drawer rail */}
        <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-800 bg-slate-950/60 p-2 md:w-44 md:flex-col md:border-b-0 md:border-l">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSection(id)}
              className={`group relative flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                section === id
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
              {section === id && <ChevronLeft className="ms-auto hidden h-3.5 w-3.5 md:block" />}
            </button>
          ))}
        </nav>

        {/* content */}
        <div className="min-w-0 flex-1 p-4">
          {section === "overview" && (
            <div className="space-y-4">
              <a
                href="https://huggingface.co/spaces/sosa123454321/Exhibition-connector-rag1/resolve/main/iran-oil_iran-oil_iran%20oil.xlsx"
                target="_blank"
                rel="noreferrer"
                className="group flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-[11px] text-slate-400 transition hover:border-emerald-500/50 hover:bg-emerald-500/10"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-300">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <path d="M14 2v6h6M8 13h8M8 17h5" />
                  </svg>
                </span>
                <span>
                  منبع داده:{" "}
                  <b className="text-emerald-300">iran-oil_iran_oil.xlsx</b> — نمایشگاه بیست‌ونهم نفت، گاز و پتروشیمی
                </span>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-emerald-300">
                  {exhibitors.length.toLocaleString("fa-IR")} شرکت · {withBooth.toLocaleString("fa-IR")} غرفه
                </span>
                <span className="ms-auto text-emerald-400 opacity-0 transition group-hover:opacity-100">
                  دانلود فایل اصلی ↓
                </span>
              </a>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <Kpi icon={<Building2 className="h-4 w-4" />} tone="#10b981" value={exhibitors.length} label="شرکت حاضر در نمایشگاه" trend="داده واقعی" />
                <Kpi icon={<MapPin className="h-4 w-4" />} tone="#38bdf8" value={withBooth} label="غرفه ثبت‌شده" trend={`از ${exhibitors.length || "…"}`} />
                <Kpi icon={<Users className="h-4 w-4" />} tone="#f59e0b" value={hallCounts.length} label="سالن فعال" trend="مبتنی بر XLSX" />
                <Kpi icon={<Store className="h-4 w-4" />} tone="#f43f5e" value={topCategories.length} label="گروه کالایی" trend="فعال" />
              </div>

              <div className="grid gap-3 lg:grid-cols-5">
                <ChartCard title="توزیع شرکت‌ها در سالن‌ها (داده واقعی)" className="lg:col-span-3">
                  <div className="h-52">
                    {hallCounts.length ? (
                      <Bar
                        data={hallBar}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                          scales: { x: { grid, ticks }, y: { grid, ticks } },
                        }}
                      />
                    ) : (
                      <Loading />
                    )}
                  </div>
                </ChartCard>
                <ChartCard title="سهم گروه‌های کالایی" className="lg:col-span-2">
                  <div className="h-52">
                    {topCategories.length ? (
                      <Doughnut
                        data={catDoughnut}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          cutout: "62%",
                          plugins: {
                            legend: {
                              position: "bottom",
                              rtl: true,
                              labels: { color: "#94a3b8", boxWidth: 10, font: { size: 9, ...chartFont } },
                            },
                          },
                        }}
                      />
                    ) : (
                      <Loading />
                    )}
                  </div>
                </ChartCard>
              </div>

              <ChartCard title="منحنی تردد ساعتی غرفه‌های ویژه">
                <div className="h-44">
                  <Line
                    data={lineData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { x: { grid, ticks }, y: { grid, ticks } },
                    }}
                  />
                </div>
              </ChartCard>
            </div>
          )}

          {section === "insights" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <Kpi icon={<Building2 className="h-4 w-4" />} tone="#38bdf8" value={insights.foreignCount} label="شرکت خارجی" trend={`${Math.round((100 * insights.foreignCount) / Math.max(exhibitors.length, 1))}٪ کل`} />
                <Kpi icon={<Globe2 className="h-4 w-4" />} tone="#10b981" value={exhibitors.length - insights.foreignCount} label="شرکت ایرانی" trend="فعال" />
                <Kpi icon={<Link2 className="h-4 w-4" />} tone="#f59e0b" value={insights.withWeb} label="دارای وب‌سایت" trend={`${Math.round((100 * insights.withWeb) / Math.max(exhibitors.length, 1))}٪`} />
                <Kpi icon={<Activity className="h-4 w-4" />} tone="#c084fc" value={insights.keywords.length ? insights.keywords[0][1] : 0} label={`پرتکرارترین واژه «${insights.keywords[0]?.[0] ?? "—"}»`} trend="در شرح فعالیت" />
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <ChartCard title="ایرانی در برابر خارجی">
                  <div className="h-52">
                    <Doughnut
                      data={{
                        labels: ["ایرانی", "خارجی"],
                        datasets: [{ data: [exhibitors.length - insights.foreignCount, insights.foreignCount], backgroundColor: ["#10b981", "#f59e0b"], borderColor: "#020617", borderWidth: 2 }],
                      }}
                      options={{ responsive: true, maintainAspectRatio: false, cutout: "60%", plugins: { legend: { position: "bottom", rtl: true, labels: { color: "#94a3b8", boxWidth: 10, font: { size: 11, ...chartFont } } } } }}
                    />
                  </div>
                </ChartCard>
                <ChartCard title="پوشش وب‌سایت شرکت‌ها">
                  <div className="h-52">
                    <Bar
                      data={{
                        labels: ["بدون وب‌سایت", "دامنه .com", "دامنه .ir", "سایر"],
                        datasets: [{ data: [exhibitors.length - insights.withWeb, insights.com, insights.ir, insights.withWeb - insights.com - insights.ir], backgroundColor: ["#475569cc", "#f59e0bcc", "#10b981cc", "#38bdf8cc"], borderRadius: 6 }],
                      }}
                      options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid, ticks }, y: { grid, ticks } } }}
                    />
                  </div>
                </ChartCard>
              </div>

              <div className="grid gap-3 lg:grid-cols-5">
                <ChartCard title="کلیدواژه‌های داغ صنعت (شرح فعالیت)" className="lg:col-span-3">
                  <div className="h-64">
                    <Bar
                      data={{
                        labels: insights.keywords.map(([w]) => w),
                        datasets: [{ data: insights.keywords.map(([, n]) => n), backgroundColor: insights.keywords.map((_, i) => PALETTE[i % PALETTE.length] + "cc"), borderRadius: 5 }],
                      }}
                      options={{ indexAxis: "y", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid, ticks }, y: { grid: { display: false }, ticks: { ...ticks, font: { size: 11, ...chartFont } } } } }}
                    />
                  </div>
                </ChartCard>
                <ChartCard title="سالن‌های میزبان شرکت‌های خارجی" className="lg:col-span-2">
                  <ul className="space-y-2">
                    {insights.foreignHalls.map(([h, n]) => {
                      const hall = HALLS.find((x) => x.id === mapHallId(h));
                      return (
                        <li key={h}>
                          <button onClick={() => onPin([`hall:${mapHallId(h)}`])} className="w-full rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-right transition hover:border-amber-500/40">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-200">{hall?.label ?? `سالن ${h}`}</span>
                              <span className="font-bold text-amber-300">{n.toLocaleString("fa-IR")}</span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                              <div className="h-full rounded-full bg-amber-500" style={{ width: `${(n / insights.foreignHalls[0][1]) * 100}%` }} />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                    <li className="rounded-lg bg-slate-950/50 p-2 text-[11px] leading-5 text-slate-500">
                      {insights.foreign.filter((e) => !e.hall || /open/i.test(e.hall)).length.toLocaleString("fa-IR")} شرکت خارجی دیگر در فضای باز محوطه حاضرند.
                    </li>
                  </ul>
                </ChartCard>
              </div>
            </div>
          )}

          {section === "companies" && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`جست‌وجو در ${exhibitors.length.toLocaleString("fa-IR")} شرکت…`}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-10 pl-3 text-sm outline-none transition focus:border-emerald-500"
                  />
                </label>
                <span className="self-center text-xs text-slate-500">
                  {filtered.length.toLocaleString("fa-IR")} نتیجه
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Chip active={category === "all"} onClick={() => setCategory("all")}>
                  همه
                </Chip>
                {topCategories.slice(0, 7).map(([c]) => (
                  <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
                    {c}
                  </Chip>
                ))}
              </div>

              <div className="max-h-[430px] space-y-1.5 overflow-y-auto pl-1">
                {filtered.slice(0, 90).map((e, i) => {
                  const mapped = mapHallId(e.hall);
                  return (
                    <div
                      key={`${e.name}-${i}`}
                      className="group flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 transition hover:border-emerald-500/40"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sm">
                        {e.name.trim().charAt(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-100">{e.name}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {e.category}
                          {e.activity ? ` — ${e.activity}` : ""}
                        </p>
                      </div>
                      <div className="hidden shrink-0 items-center gap-1.5 text-[10px] text-slate-500 sm:flex">
                        {e.hall && <span className="rounded bg-slate-800 px-1.5 py-0.5">سالن {e.hall}</span>}
                        {e.booth && <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono">غرفه {e.booth}</span>}
                      </div>
                      {mapped ? (
                        <button
                          onClick={() => onPin([`hall:${mapped}`])}
                          className="shrink-0 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[10px] text-rose-300 opacity-80 transition hover:bg-rose-500/25 group-hover:opacity-100"
                        >
                          📍 نقشه
                        </button>
                      ) : (
                        <span className="shrink-0 text-[10px] text-slate-600">
                          {e.hall ? `سالن ${e.hall}` : "فضای باز"}
                        </span>
                      )}
                    </div>
                  );
                })}
                {filtered.length > 90 && (
                  <p className="py-2 text-center text-[11px] text-slate-500">
                    و {(filtered.length - 90).toLocaleString("fa-IR")} شرکت دیگر — برای یافتنشان جست‌وجو کنید
                  </p>
                )}
              </div>
            </div>
          )}

          {section === "services" && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {AMENITIES.map((a) => (
                <button
                  key={a.id}
                  onClick={() => onPin([`amenity:${a.id}`])}
                  className="card-lift group rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-right transition hover:border-sky-500/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/10 text-lg transition group-hover:scale-110">
                      {a.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-100">{a.name}</p>
                      <p className="line-clamp-2 text-[11px] leading-5 text-slate-500">{a.desc}</p>
                    </div>
                  </div>
                  <span className="mt-2 inline-block rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-sky-300">
                    📍 نمایش روی نقشه
                  </span>
                </button>
              ))}
            </div>
          )}

          {section === "booths" && (
            <div className="space-y-2">
              {[...BOOTHS]
                .sort((a, b) => boothStats(b).visitors - boothStats(a).visitors)
                .map((b, i) => {
                  const st = boothStats(b);
                  const max = Math.max(...BOOTHS.map((x) => boothStats(x).visitors));
                  return (
                    <button
                      key={b.company}
                      onClick={() => onPin([boothId(b)])}
                      className="group block w-full rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-right transition hover:border-emerald-500/40"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-slate-200">
                          <span className="w-5 text-center font-bold text-slate-500">{(i + 1).toLocaleString("fa-IR")}</span>
                          <span className="text-base">{b.logo}</span>
                          <span className="font-semibold">{b.company}</span>
                          {b.code && <span className="rounded bg-slate-800 px-1.5 font-mono text-[10px] text-slate-400">{b.code}</span>}
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="text-amber-300">★ {st.rating.toLocaleString("fa-IR")}</span>
                          <span className="tabular-nums font-bold text-emerald-300">{st.visitors.toLocaleString("fa-IR")}</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-sky-500 transition-all duration-700 group-hover:from-emerald-400 group-hover:to-sky-400"
                          style={{ width: `${(st.visitors / max) * 100}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
            </div>
          )}

          {section === "halls" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="space-y-2">
                {hallCounts.slice(0, 10).map(([id, n]) => {
                  const hall = HALLS.find((h) => h.id === id);
                  const crowd = hallCrowd(id);
                  const max = hallCounts[0]?.[1] ?? 1;
                  return (
                    <button
                      key={id}
                      onClick={() => onPin([`hall:${id}`])}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-right transition hover:border-slate-600"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{hall?.label}</span>
                        <span className="tabular-nums text-sky-300">{n.toLocaleString("fa-IR")} شرکت</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-sky-500 to-emerald-500"
                          style={{ width: `${(n / max) * 100}%` }}
                        />
                      </div>
                      {crowd > 0 && (
                        <p className="mt-1 text-[10px] text-slate-500">
                          {crowd.toLocaleString("fa-IR")} بازدید ویژه امروز
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                {HALLS.filter((h) => hallCrowd(h.id) > 0)
                  .sort((a, b) => hallCrowd(b.id) - hallCrowd(a.id))
                  .map((h) => {
                    const crowd = hallCrowd(h.id);
                    const level = crowd > 3500 ? "شلوغ" : crowd > 1500 ? "متوسط" : "خلوت";
                    const tone = crowd > 3500 ? "#f43f5e" : crowd > 1500 ? "#f59e0b" : "#22c55e";
                    return (
                      <div key={h.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200">{h.label}</span>
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${tone}22`, color: tone }}>
                            {level}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-1">
                          {Array.from({ length: 12 }).map((_, i) => (
                            <span
                              key={i}
                              className="h-4 flex-1 rounded-sm"
                              style={{ background: tone, opacity: i < Math.min(12, Math.round((crowd / 5000) * 12)) ? 0.9 : 0.15 }}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {section === "events" && (
            <div className="relative space-y-0 before:absolute before:right-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-800">
              {EVENTS.map((e) => {
                const k = EVENT_KIND[e.kind];
                const hall = HALLS.find((h) => h.id === e.hallId);
                return (
                  <div key={e.time + e.title} className="relative flex gap-4 py-2 pr-6">
                    <span className="absolute right-0 top-3.5 h-[15px] w-[15px] rounded-full border-2 border-slate-950" style={{ background: k.color }} />
                    <div className="w-12 shrink-0 pt-0.5 font-mono text-sm font-bold text-slate-300">{e.time}</div>
                    <div className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-slate-950/70 p-3 transition hover:border-slate-600">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${k.color}22`, color: k.color }}>
                          {k.label}
                        </span>
                        <p className="text-sm font-semibold text-slate-100">{e.title}</p>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        {e.speaker && <span>🎙️ {e.speaker}</span>}
                        <button
                          onClick={() => onPin([`hall:${e.hallId}`])}
                          className="rounded-full bg-slate-800 px-2 py-0.5 text-emerald-300 hover:bg-slate-700"
                        >
                          📍 {hall?.label ?? e.hallId}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Loading() {
  return <div className="flex h-full items-center justify-center text-xs text-slate-600">در حال بارگذاری داده‌های واقعی…</div>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-[11px] transition active:scale-95 ${
        active ? "bg-emerald-500 font-semibold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
      }`}
    >
      {children}
    </button>
  );
}

function Kpi({ icon, tone, value, label, trend }: { icon: React.ReactNode; tone: string; value: number; label: string; trend: string }) {
  return (
    <div className="card-lift relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <div className="absolute -left-6 -top-6 h-16 w-16 rounded-full opacity-15 blur-xl" style={{ background: tone }} />
      <div className="flex items-center justify-between">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${tone}1f`, color: tone }}>
          {icon}
        </span>
        <span className="rounded-full bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-400">{trend}</span>
      </div>
      <p className="mt-2 text-2xl font-extrabold tabular-nums" style={{ color: tone }}>
        {value.toLocaleString("fa-IR")}
      </p>
      <p className="text-[11px] text-slate-500">{label}</p>
    </div>
  );
}

function ChartCard({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-800 bg-slate-950/70 p-3 ${className}`}>
      <h4 className="mb-2 text-xs font-semibold text-slate-300">{title}</h4>
      {children}
    </div>
  );
}
