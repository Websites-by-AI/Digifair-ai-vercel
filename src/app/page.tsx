"use client";

import { Copy, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ExpoMap, { MiniPlan } from "@/components/ExpoMap";
import CompanionDashboard from "@/components/CompanionDashboard";
import PlaceCard, { type LocatedPlace } from "@/components/PlaceCard";
import { FIXED_APP_PY, FIXED_REQUIREMENTS, ISSUES, type Issue } from "@/lib/report";
import {
  BOOTHS,
  HALLS,
  boothId,
  boothStats,
  telegramShare,
  whatsappShare,
} from "@/lib/venue";

type Source = {
  id: number;
  title: string;
  source: string;
  content: string;
  score: number;
  metadata: Record<string, string>;
};

type Message = {
  role: "user" | "assistant";
  text: string;
  engine?: string;
  latencyMs?: number;
  sources?: Source[];
  places?: LocatedPlace[];
};


type Status = { chunks: number; llm: string; model: string };

const SAMPLES = [
  "شرکت پتروپالایش کیمیا در کدام غرفه است؟",
  "چه شرکتی در حوزه حفاری فعالیت می‌کند؟",
  "ساعت بازدید نمایشگاه چه زمانی است؟",
  "غرفه C21 کجاست؟",
  "شرکت تناوب در کدام سالن است؟",
  "شرکت تناوب در کدام سالن است؟",
  "چطور با مترو به نمایشگاه بین‌المللی تهران برویم؟",
  "مسجد نمایشگاه کجاست؟",
  "درباره انرژی تجدیدپذیر و کربن‌زدایی چه شرکتی حضور دارد؟",
];

const SEVERITY: Record<Issue["severity"], string> = {
  fatal: "bg-red-500/15 text-red-300 border-red-500/40",
  error: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  warning: "bg-sky-500/15 text-sky-300 border-sky-500/40",
};

export default function Home() {
  const [tab, setTab] = useState<"chat" | "map" | "companion" | "errors" | "code">("chat");
  const [pinned, setPinned] = useState<string[]>([]);
  const [status, setStatus] = useState<Status | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "سلام! من دستیار نمایشگاه نفت و گاز هستم. درباره شرکت‌ها، غرفه‌ها یا برنامه نمایشگاه بپرسید.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const refresh = () => {
    fetch("/api/index")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  };

  useEffect(refresh, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      const sources = (data.sources ?? []) as Source[];
      const places = (res.ok ? data.places ?? [] : []) as LocatedPlace[];
      if (places.length > 0) setPinned(places.map((p) => p.id));
      setMessages((m) => [
        ...m,
        res.ok
          ? {
              role: "assistant",
              text: data.answer as string,
              engine: data.engine as string,
              latencyMs: data.latencyMs as number,
              sources,
              places,
            }
          : { role: "assistant", text: `خطا: ${data.error ?? "ناموفق"}` },
      ]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "خطا در ارتباط با سرور." }]);
    } finally {
      setLoading(false);
      refresh();
    }
  }

  async function rebuild() {
    setLoading(true);
    await fetch("/api/index", { method: "POST" }).catch(() => null);
    setLoading(false);
    refresh();
  }

  const fatal = ISSUES.filter((i) => i.severity === "fatal").length;

  return (
    <div className="app-bg relative min-h-screen">
      <div className="app-grid pointer-events-none absolute inset-0" />
      <main className="relative mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-4 py-8">
      <header className="card-lift relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <Link
          href="/panel"
          className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20 active:scale-95"
        >
          <LayoutGrid className="h-3.5 w-3.5" /> پنل دمو
        </Link>
        <div className="float-slow pointer-events-none absolute -top-10 left-6 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />
        <p className="text-xs tracking-widest text-emerald-400">
          FIXED BUILD · EXHIBITION CONNECTOR RAG
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold text-emerald-50 sm:text-4xl">
          دستیار هوشمند نمایشگاه نفت و گاز
        </h1>
        <p className="mt-2 text-sm leading-7 text-slate-400">
          Space اصلی با خطای <span className="font-mono text-red-300">Build error</span> متوقف
          شده بود. این نسخه، همان خط لوله RAG (بارگذاری سند ← تکه‌کردن ← تعبیه‌سازی ← بازیابی ←
          پاسخ‌دهی) را به‌صورت اجراشدنی روی Next.js + PostgreSQL پیاده کرده و {ISSUES.length} خطای
          کد پایتون (شامل {fatal} خطای مرگبار) را مستند و اصلاح می‌کند.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <Badge label="تکه‌های ایندکس‌شده" value={String(status?.chunks ?? "…")} />
          <Badge
            label="موتور پاسخ"
            value={status?.llm === "huggingface" ? "HF Inference" : "استخراجی (بدون توکن)"}
          />
          <Badge label="پایگاه برداری" value="PostgreSQL + cosine" />
          <Badge label="نقشه" value={`${BOOTHS.filter(b=>b.code).length} غرفه · ${BOOTHS.length} شرکت · ${HALLS.length} سالن`} />
        </div>
      </header>

      <nav className="flex gap-2">
        {(
          [
            ["chat", "گفت‌وگو"],
            ["map", "🗺️ نقشه نمایشگاه"],
            ["companion", "🎒 همراه نمایشگاه"],
            ["errors", `🛠️ خطاها (${ISSUES.length})`],
            ["code", "📄 کد اصلاح‌شده"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`card-lift rounded-lg px-4 py-2 text-sm ${
              tab === key
                ? "bg-emerald-500 font-semibold text-slate-950"
                : "bg-slate-900/80 text-slate-300 hover:bg-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "chat" && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-emerald-500 hover:text-emerald-300"
              >
                {s}
              </button>
            ))}
            <button
              onClick={rebuild}
              className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:text-white"
            >
              بازسازی ایندکس
            </button>
          </div>

          <div className="flex max-h-[520px] flex-col gap-4 overflow-y-auto p-1">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-2 ${m.role === "user" ? "flex-row" : "flex-row-reverse"}`}
              >
                <div
                  className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${
                    m.role === "user" ? "bg-emerald-500/20" : "bg-slate-800"
                  }`}
                >
                  {m.role === "user" ? "🧑" : "🤖"}
                </div>

                <div className={`max-w-[88%] ${m.role === "user" ? "" : "w-full"}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-7 whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-800 text-slate-100"
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.role === "assistant" && m.engine && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                      <span className="rounded-full bg-slate-900 px-2 py-0.5">
                        {m.engine === "huggingface" ? "🧠 مدل زبانی" : "📑 پاسخ استخراجی"}
                      </span>
                      <span className="rounded-full bg-slate-900 px-2 py-0.5">⚡ {m.latencyMs}ms</span>
                      {m.sources && (
                        <span className="rounded-full bg-slate-900 px-2 py-0.5">
                          📚 {m.sources.length} سند
                        </span>
                      )}
                      <a
                        href={whatsappShare(m.text)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#25D366]/40 bg-[#25D366]/10 px-2 py-0.5 text-[#25D366] transition hover:bg-[#25D366]/20 active:scale-95"
                      >
                        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm5.5 12.4c-.3.7-1.5 1.3-2 1.3-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-2.9-1.3-4.8-4.2-5-4.4-.1-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5s.8 1.9.8 2c.1.1.1.3 0 .5-.3.6-.7.9-.5 1.2.7 1.2 1.6 2 2.8 2.6.3.2.5.1.7-.1l.8-1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.2 1.6z"/></svg>
                        واتس‌اپ
                      </a>
                      <a
                        href={telegramShare("https://iranfair.com/map", m.text)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#29A9EB]/40 bg-[#29A9EB]/10 px-2 py-0.5 text-[#29A9EB] transition hover:bg-[#29A9EB]/20 active:scale-95"
                      >
                        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M21.9 4.3 18.7 19c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.3-.1-.5-.6-.2L6.2 12.7l-4.8-1.5c-1-.3-1-1 .2-1.5l18.9-7.3c.9-.3 1.6.2 1.4 1.9z"/></svg>
                        تلگرام
                      </a>
                      <button
                        onClick={() => navigator.clipboard?.writeText(m.text)}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 transition hover:bg-slate-700 active:scale-95"
                      >
                        <Copy className="h-3 w-3" /> کپی
                      </button>
                    </div>
                  )}

                  {m.places && m.places.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-rose-300">
                          📍 مکان‌یابی شده روی نقشه نمایشگاه ({m.places.length})
                        </span>
                        <button
                          onClick={() => {
                            setPinned(m.places!.map((x) => x.id));
                            setTab("map");
                          }}
                          className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-slate-700"
                        >
                          همه روی نقشه 🛰️
                        </button>
                      </div>
                      {m.places.map((p) => (
                        <PlaceCard
                          key={p.id}
                          place={p}
                          onShowOnMap={(id) => {
                            setPinned([id]);
                            setTab("map");
                          }}
                        />
                      ))}
                      <MiniPlan ids={m.places.map((p) => p.id)} />
                    </div>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <details className="mt-2 rounded-xl border border-slate-800 bg-slate-900/50 p-2 text-xs text-slate-400">
                      <summary className="cursor-pointer text-[11px]">
                        📚 منابع بازیابی‌شده ({m.sources.length})
                      </summary>
                      <ul className="mt-2 space-y-2">
                        {m.sources.map((s) => (
                          <li key={s.id} className="rounded-lg bg-slate-950/70 p-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-emerald-400">{s.title}</span>
                              <span className="shrink-0 rounded bg-slate-800 px-1.5 font-mono text-[10px]">
                                {s.source} · {s.score}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-3 text-slate-500">{s.content}</p>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex flex-row-reverse gap-2">
                <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-sm">
                  🤖
                </div>
                <div className="flex items-center gap-1 rounded-2xl bg-slate-800 px-4 py-4">
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500"
                      style={{ animationDelay: `${d * 150}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="mt-4 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="سوال خود را اینجا وارد کنید..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 disabled:opacity-50"
            >
              ارسال
            </button>
          </form>
        </section>
      )}

      {tab === "map" && (
        <ExpoMap
          selected={pinned}
          onSelect={(code) =>
            setPinned((p) => (p.length === 1 && p[0] === code ? [] : [code]))
          }
        />
      )}

      {tab === "companion" && (
        <CompanionDashboard
          onPin={(ids) => {
            setPinned(ids);
            setTab("map");
          }}
        />
      )}

      {tab === "errors" && (
        <section className="space-y-3">
          {ISSUES.map((issue) => (
            <article
              key={issue.id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] uppercase ${SEVERITY[issue.severity]}`}
                >
                  {issue.severity}
                </span>
                <code className="font-mono text-xs text-slate-400" dir="ltr">
                  {issue.where}
                </code>
              </div>
              <p className="mt-2 text-sm text-slate-200">{issue.problem}</p>
              <pre
                dir="ltr"
                className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-red-300"
              >
                {issue.error}
              </pre>
              <p className="mt-2 text-sm text-emerald-300">✔ {issue.fix}</p>
            </article>
          ))}
        </section>
      )}

      {tab === "code" && (
        <section className="space-y-4">
          <CodeCard title="app.py (اصلاح‌شده)" href="/api/fixed-code?file=app" code={FIXED_APP_PY} />
          <CodeCard
            title="requirements.txt (اصلاح‌شده)"
            href="/api/fixed-code?file=requirements"
            code={FIXED_REQUIREMENTS}
          />
        </section>
      )}

      <footer className="pb-6 text-center text-xs text-slate-600">
        برای فعال‌سازی پاسخ‌دهی با مدل زبانی، متغیر محیطی <code>HF_TOKEN</code> را ست کنید؛
        در غیر این‌صورت پاسخ استخراجی از اسناد بازگردانده می‌شود.
      </footer>
      </main>
    </div>
  );
}

function Badge({ label, value }: { label: string; value: string }) {
  return (
    <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5">
      <span className="text-slate-500">{label}: </span>
      <span className="font-semibold text-emerald-300">{value}</span>
    </span>
  );
}

function CodeCard({ title, href, code }: { title: string; href: string; code: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <a
          href={href}
          className="rounded-lg bg-slate-800 px-3 py-1 text-xs text-emerald-300 hover:bg-slate-700"
        >
          دانلود
        </a>
      </div>
      <pre
        dir="ltr"
        className="max-h-[520px] overflow-auto p-4 text-xs leading-6 text-slate-300"
      >
        {code}
      </pre>
    </div>
  );
}
