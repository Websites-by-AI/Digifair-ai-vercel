"use client";

import {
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
  BadgeCheck,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  QrCode,
  Send,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Star,
  Ticket,
  Users,
  Wrench,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Line } from "react-chartjs-2";
import { BOOTHS, MARKETPLACES, boothStats, hallCrowd, hallOf, HALLS } from "@/lib/venue";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler, Tooltip, Legend);

type Role = "admin" | "company" | "member";
type Exhibitor = { name: string; website: string; activity: string; category: string; hall: string; booth: string };

const ACCOUNTS: Record<Role, { name: string; email: string; pass: string; label: string; icon: typeof Users; tone: string }> = {
  admin: { name: "دبیرخانه نمایشگاه", email: "admin@iranfair.demo", pass: "admin-1403", label: "مدیر نمایشگاه", icon: Settings, tone: "#f59e0b" },
  company: { name: "پتروپالایش کیمیا", email: "kimia@petropalayesh.demo", pass: "booth-A12", label: "شرکت / غرفه‌دار", icon: Building2, tone: "#10b981" },
  member: { name: "سارا محمدی", email: "visitor@expo.demo", pass: "ticket-7741", label: "بازدیدکننده / عضو", icon: Users, tone: "#38bdf8" },
};

const chartOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: "rgba(148,163,184,0.08)" }, ticks: { color: "#64748b", font: { size: 10 } } },
    y: { grid: { color: "rgba(148,163,184,0.08)" }, ticks: { color: "#64748b", font: { size: 10 } } },
  },
};

export default function PanelPage() {
  const [role, setRole] = useState<Role | null>(null);
  const [exhibitors, setExhibitors] = useState<Exhibitor[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("expo-panel-role") as Role | null;
    if (saved && ACCOUNTS[saved]) setRole(saved);
    fetch("/data/exhibitors.json").then((r) => r.json()).then(setExhibitors).catch(() => setExhibitors([]));
  }, []);

  const login = (r: Role) => {
    setRole(r);
    localStorage.setItem("expo-panel-role", r);
  };
  const logout = () => {
    setRole(null);
    localStorage.removeItem("expo-panel-role");
  };

  return (
    <div className="app-bg relative min-h-screen">
      <div className="app-grid pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-4 py-6">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs tracking-widest text-emerald-400">DEMO PANEL · EXHIBITION OS</p>
            <h1 className="font-display text-2xl text-emerald-50 sm:text-3xl">پنل آزمایشی نمایشگاه نفت</h1>
          </div>
          <div className="flex items-center gap-2">
            {role && (
              <button onClick={logout} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300 transition hover:bg-slate-700 active:scale-95">
                <LogOut className="h-3.5 w-3.5" /> خروج
              </button>
            )}
            <Link href="/" className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:border-emerald-500 hover:text-emerald-300">
              بازگشت به سایت
            </Link>
          </div>
        </header>

        {!role ? (
          <LoginScreen onLogin={login} />
        ) : role === "admin" ? (
          <AdminDashboard exhibitors={exhibitors} />
        ) : role === "company" ? (
          <CompanyDashboard />
        ) : (
          <MemberDashboard exhibitors={exhibitors} />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ login */

function LoginScreen({ onLogin }: { onLogin: (r: Role) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {(Object.keys(ACCOUNTS) as Role[]).map((r) => {
        const a = ACCOUNTS[r];
        const Icon = a.icon;
        return (
          <div key={r} className="card-lift relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="absolute -left-8 -top-8 h-24 w-24 rounded-full opacity-15 blur-2xl" style={{ background: a.tone }} />
            <span className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: `${a.tone}1f`, color: a.tone }}>
              <Icon className="h-6 w-6" />
            </span>
            <h2 className="font-display mt-3 text-xl" style={{ color: a.tone }}>{a.label}</h2>
            <p className="mt-1 text-xs text-slate-500">{a.name}</p>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-950/70 p-3 font-mono text-[11px] text-slate-400" dir="ltr">
              <p className="flex justify-between"><span className="text-slate-600">user</span>{a.email}</p>
              <p className="flex justify-between"><span className="text-slate-600">pass</span>{a.pass}</p>
            </div>
            <button
              onClick={() => onLogin(r)}
              className="mt-4 w-full rounded-xl py-2.5 text-sm font-bold text-slate-950 transition active:scale-[0.98]"
              style={{ background: a.tone }}
            >
              ورود آزمایشی →
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ admin */

function AdminDashboard({ exhibitors }: { exhibitors: Exhibitor[] }) {
  const pending = useMemo(() => exhibitors.filter((e) => !e.booth).slice(0, 6), [exhibitors]);
  const [decisions, setDecisions] = useState<Record<string, "ok" | "no">>({});
  const [announcements, setAnnouncements] = useState([
    { id: 1, text: "پنل بومی‌سازی کاتالیست ساعت ۱۲ در سالن همایش برگزار می‌شود.", time: "۰۹:۴۰" },
  ]);
  const [draft, setDraft] = useState("");
  const [services, setServices] = useState<Record<string, boolean>>({ food: true, cafe: true, medical: true, "wc-w": true, "wc-e": false, baby: true });

  const totalVisitors = BOOTHS.reduce((s, b) => s + boothStats(b).visitors, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Kpi icon={<Building2 className="h-4 w-4" />} tone="#10b981" value={exhibitors.length} label="شرکت ثبت‌شده" />
        <Kpi icon={<Users className="h-4 w-4" />} tone="#38bdf8" value={totalVisitors} label="بازدید تجمیعی ویژه" />
        <Kpi icon={<ClipboardList className="h-4 w-4" />} tone="#f59e0b" value={pending.filter((p) => !decisions[p.name]).length} label="در انتظار تأیید غرفه" />
        <Kpi icon={<Bell className="h-4 w-4" />} tone="#f43f5e" value={announcements.length} label="اطلاعیه فعال" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="font-display mb-3 text-lg text-amber-200">تأیید ثبت غرفه (داده واقعی XLSX)</h3>
          <div className="space-y-2">
            {pending.map((p) => {
              const d = decisions[p.name];
              return (
                <div key={p.name} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sm">{p.name.charAt(0)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-100">{p.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{p.category} · سالن {p.hall || "—"}</p>
                  </div>
                  {d ? (
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${d === "ok" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>
                      {d === "ok" ? <BadgeCheck className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {d === "ok" ? `تأیید · غرفه ${p.hall || "31"}-${(p.name.length * 7) % 89 + 10}` : "رد شد"}
                    </span>
                  ) : (
                    <div className="flex gap-1.5">
                      <button onClick={() => setDecisions((s) => ({ ...s, [p.name]: "ok" }))} className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/30 active:scale-95">تأیید</button>
                      <button onClick={() => setDecisions((s) => ({ ...s, [p.name]: "no" }))} className="rounded-lg bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300 transition hover:bg-rose-500/30 active:scale-95">رد</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="font-display mb-3 text-lg text-rose-200">اطلاعیه سراسری</h3>
            <div className="flex gap-2">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="متن اطلاعیه…" className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-rose-500" />
              <button
                onClick={() => { if (draft.trim()) { setAnnouncements((a) => [{ id: Date.now(), text: draft.trim(), time: "اکنون" }, ...a]); setDraft(""); } }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3 py-2 text-sm font-bold text-slate-950 transition active:scale-95"
              >
                <Send className="h-4 w-4" /> ارسال
              </button>
            </div>
            <ul className="mt-3 space-y-1.5">
              {announcements.map((a) => (
                <li key={a.id} className="flex items-start gap-2 rounded-lg bg-slate-950/70 p-2 text-xs text-slate-300">
                  <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  <span className="flex-1">{a.text}</span>
                  <span className="shrink-0 text-[10px] text-slate-600">{a.time}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="font-display mb-3 text-lg text-sky-200">وضعیت خدمات محوطه</h3>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(services).map(([id, on]) => (
                <button key={id} onClick={() => setServices((s) => ({ ...s, [id]: !s[id] }))} className={`flex items-center justify-between rounded-xl border p-2.5 text-xs transition active:scale-95 ${on ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-slate-800 bg-slate-950 text-slate-500"}`}>
                  <span>{id === "food" ? "🍽️ فودکورت" : id === "cafe" ? "☕ کافه" : id === "medical" ? "🚑 بهیاری" : id === "baby" ? "🍼 مادر و کودک" : "🚻 سرویس بهداشتی"}</span>
                  <span className={`h-2 w-2 rounded-full ${on ? "bg-emerald-400" : "bg-slate-600"}`} />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <h3 className="font-display mb-3 text-lg text-emerald-200">اشغال سالن‌ها</h3>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {HALLS.filter((h) => hallCrowd(h.id) > 0).map((h) => {
            const crowd = hallCrowd(h.id);
            const pct = Math.min(100, Math.round((crowd / 5000) * 100));
            return (
              <div key={h.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <p className="truncate text-xs font-semibold text-slate-200">{h.label}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-sky-500" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1 text-[10px] text-slate-500">{pct.toLocaleString("fa-IR")}٪ ظرفیت</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- company */

function CompanyDashboard() {
  const booth = BOOTHS[0]; // پتروپالایش کیمیا demo
  const stats = boothStats(booth);
  const [products, setProducts] = useState<string[]>(booth.products);
  const [newProd, setNewProd] = useState("");
  const [inbox, setInbox] = useState([
    { id: 1, from: "مهندس رضایی — شرکت پارس انرژی", text: "آیا کاتالیست گوگردزدایی برای واحد FCC موجود است؟", read: false },
    { id: 2, from: "بازدیدکننده ناشناس", text: "قیمت پکیج تصفیه آب ترش را لطفاً ایمیل کنید.", read: true },
  ]);

  const lineData = {
    labels: Array.from({ length: 12 }, (_, i) => `${i + 9}`),
    datasets: [{ data: stats.hourly, borderColor: "#10b981", backgroundColor: "rgba(16,185,129,0.15)", fill: true, tension: 0.4, pointRadius: 3, pointBackgroundColor: "#10b981" }],
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-3xl">{booth.logo}</span>
        <div className="flex-1">
          <h2 className="font-display text-xl text-emerald-100">{booth.company}</h2>
          <p className="text-xs text-slate-400">{booth.tagline} · سالن {hallOf(booth)?.label} · غرفه {booth.code}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-slate-950/70 px-3 py-2 text-sm">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <b className="text-amber-300">{stats.rating.toLocaleString("fa-IR")}</b>
          <span className="text-[11px] text-slate-500">از ۵</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Kpi icon={<Users className="h-4 w-4" />} tone="#10b981" value={stats.visitors} label="بازدید غرفه" />
        <Kpi icon={<MessageSquare className="h-4 w-4" />} tone="#38bdf8" value={inbox.filter((m) => !m.read).length} label="پیام خوانده‌نشده" />
        <Kpi icon={<Package className="h-4 w-4" />} tone="#f59e0b" value={products.length} label="محصول فعال" />
        <Kpi icon={<Wrench className="h-4 w-4" />} tone="#c084fc" value={stats.services.length} label="خدمات دریافتی" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="font-display mb-3 text-lg text-emerald-200">تردد ساعتی غرفه شما</h3>
          <div className="h-48"><Line data={lineData} options={chartOpts} /></div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="font-display mb-3 text-lg text-sky-200">صندوق پیام بازدیدکنندگان</h3>
          <div className="space-y-2">
            {inbox.map((m) => (
              <button key={m.id} onClick={() => setInbox((x) => x.map((i) => (i.id === m.id ? { ...i, read: true } : i)))} className={`block w-full rounded-xl border p-2.5 text-right transition ${m.read ? "border-slate-800 bg-slate-950/50 opacity-70" : "border-sky-500/40 bg-sky-500/5"}`}>
                <p className="text-xs font-semibold text-slate-200">{m.from}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{m.text}</p>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg text-amber-200">محصولات و فروش آنلاین</h3>
          <div className="flex gap-2">
            <a href={MARKETPLACES.amazon.sellerUrl} target="_blank" rel="noreferrer" className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-950" style={{ background: MARKETPLACES.amazon.color }}>
              <ShoppingBag className="mb-0.5 inline h-3 w-3" /> پنل فروشنده آمازون
            </a>
            <a href={MARKETPLACES.digikala.sellerUrl} target="_blank" rel="noreferrer" className="rounded-lg px-3 py-1.5 text-xs font-bold text-white" style={{ background: MARKETPLACES.digikala.color }}>
              <ShoppingCart className="mb-0.5 inline h-3 w-3" /> پنل فروشنده دیجی‌کالا
            </a>
          </div>
        </div>
        <div className="flex gap-2">
          <input value={newProd} onChange={(e) => setNewProd(e.target.value)} placeholder="محصول جدید…" className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-amber-500" />
          <button onClick={() => { if (newProd.trim()) { setProducts((p) => [...p, newProd.trim()]); setNewProd(""); } }} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 transition active:scale-95">افزودن</button>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {products.map((p) => (
            <li key={p} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm text-slate-200">
              <span className="flex items-center gap-2"><Package className="h-4 w-4 text-amber-400" />{p}</span>
              <span className="flex items-center gap-1.5">
                <a href={MARKETPLACES.amazon.searchUrl(p)} target="_blank" rel="noreferrer" className="text-[10px] font-bold" style={{ color: MARKETPLACES.amazon.color }}>آمازون</a>
                <span className="text-slate-700">|</span>
                <a href={MARKETPLACES.digikala.searchUrl(p)} target="_blank" rel="noreferrer" className="text-[10px] font-bold" style={{ color: MARKETPLACES.digikala.color }}>دیجی‌کالا</a>
                <button onClick={() => setProducts((x) => x.filter((i) => i !== p))} className="text-slate-600 hover:text-rose-400"><XCircle className="h-4 w-4" /></button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ----------------------------------------------------------------- member */

function MemberDashboard({ exhibitors }: { exhibitors: Exhibitor[] }) {
  const cats = useMemo(() => {
    const c = new Map<string, number>();
    for (const e of exhibitors) c.set(e.category, (c.get(e.category) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => k);
  }, [exhibitors]);
  const [interests, setInterests] = useState<string[]>(["تجهیزات صنعت نفت", "ابزار دقیق"]);
  const [saved, setSaved] = useState<string[]>([]);
  const [visited, setVisited] = useState<string[]>([]);

  const recs = useMemo(
    () => exhibitors.filter((e) => interests.includes(e.category)).slice(0, 8),
    [exhibitors, interests],
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4 lg:col-span-2">
          <h3 className="font-display mb-2 text-lg text-sky-200">علایق شما → پیشنهاد هوشمند</h3>
          <div className="flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <button key={c} onClick={() => setInterests((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]))} className={`rounded-full px-3 py-1 text-[11px] transition active:scale-95 ${interests.includes(c) ? "bg-sky-500 font-bold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
                {c}
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {recs.map((e) => (
              <div key={e.name} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sm">{e.name.charAt(0)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-100">{e.name}</p>
                  <p className="truncate text-[10px] text-slate-500">{e.hall ? `سالن ${e.hall}${e.booth ? ` · غرفه ${e.booth}` : ""}` : e.category}</p>
                </div>
                <button onClick={() => setSaved((s) => (s.includes(e.name) ? s.filter((x) => x !== e.name) : [...s, e.name]))} className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold transition active:scale-95 ${saved.includes(e.name) ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}>
                  {saved.includes(e.name) ? "✓ در برنامه" : "+ برنامه"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-center">
          <Ticket className="mx-auto h-6 w-6 text-sky-400" />
          <h3 className="font-display mt-1 text-lg text-sky-200">بلیت الکترونیکی</h3>
          <p className="text-[11px] text-slate-500">سارا محمدی · کد ۷۷۴۱</p>
          <div className="mx-auto mt-3 w-fit rounded-xl bg-white p-3"><FakeQr seed="sara-7741" /></div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-slate-950/70 p-2"><p className="text-lg font-extrabold text-emerald-300">{saved.length.toLocaleString("fa-IR")}</p><p className="text-[10px] text-slate-500">در برنامه من</p></div>
            <div className="rounded-xl bg-slate-950/70 p-2"><p className="text-lg font-extrabold text-sky-300">{visited.length.toLocaleString("fa-IR")}</p><p className="text-[10px] text-slate-500">بازدید شده</p></div>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <h3 className="font-display mb-3 text-lg text-emerald-200">برنامه بازدید من</h3>
        {saved.length === 0 ? (
          <p className="text-xs text-slate-500">هنوز شرکتی به برنامه اضافه نکرده‌اید — از پیشنهادها بالا «+ برنامه» بزنید.</p>
        ) : (
          <div className="space-y-2">
            {saved.map((name) => {
              const e = exhibitors.find((x) => x.name === name);
              const done = visited.includes(name);
              return (
                <div key={name} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <QrCode className="h-5 w-5 shrink-0 text-slate-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-100">{name}</p>
                    <p className="text-[11px] text-slate-500">{e?.hall ? `سالن ${e.hall}${e.booth ? ` · غرفه ${e.booth}` : ""}` : e?.category}</p>
                  </div>
                  <button onClick={() => setVisited((v) => (done ? v.filter((x) => x !== name) : [...v, name]))} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${done ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> {done ? "بازدید شد" : "علامت بازدید"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <h3 className="font-display mb-3 flex items-center gap-2 text-lg text-violet-200"><CalendarClock className="h-5 w-5" /> رویدادهای امروز</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ["۱۲:۰۰", "پنل بومی‌سازی کاتالیست", "سالن همایش"],
            ["۱۶:۰۰", "رونمایی مته PDC", "سالن ۴۰"],
            ["۱۷:۰۰", "دموی توربین گازی مپنا", "سالن ۴۰"],
            ["۱۷:۳۰", "تور راهنمای سالن‌های ۳۸ و ۴۱", "میدان اصلی"],
          ].map(([t, title, where]) => (
            <div key={title} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
              <span className="font-mono text-sm font-bold text-violet-300">{t}</span>
              <div><p className="text-xs font-semibold text-slate-100">{title}</p><p className="text-[10px] text-slate-500">📍 {where}</p></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ utils */

function Kpi({ icon, tone, value, label }: { icon: React.ReactNode; tone: string; value: number; label: string }) {
  return (
    <div className="card-lift relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <div className="absolute -left-6 -top-6 h-16 w-16 rounded-full opacity-15 blur-xl" style={{ background: tone }} />
      <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${tone}1f`, color: tone }}>{icon}</span>
      <p className="mt-2 text-2xl font-extrabold tabular-nums" style={{ color: tone }}>{value.toLocaleString("fa-IR")}</p>
      <p className="text-[11px] text-slate-500">{label}</p>
    </div>
  );
}

function FakeQr({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    const out: boolean[] = [];
    for (let i = 0; i < 441; i++) {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      out.push(((h >>> 0) % 100) < 46);
    }
    return out;
  }, [seed]);
  return (
    <svg viewBox="0 0 21 21" className="h-28 w-28">
      {cells.map((on, i) => on ? <rect key={i} x={i % 21} y={Math.floor(i / 21)} width="1" height="1" fill="#0f172a" /> : null)}
      {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <rect x={x} y={y} width="7" height="7" fill="#0f172a" />
          <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
          <rect x={x + 2} y={y + 2} width="3" height="3" fill="#0f172a" />
        </g>
      ))}
    </svg>
  );
}
