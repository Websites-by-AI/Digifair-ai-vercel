import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { chunks, queries, type Chunk } from "@/db/schema";
import { CORPUS } from "@/lib/corpus";
import { cosine, embed, keywordScore, splitText, tokenize } from "@/lib/embed";
import {
  BOOTHS,
  HALLS,
  mapHallId,
  resolvePlaces,
  routeTo,
  toLatLon,
  type Place,
} from "@/lib/venue";

/* ------------------------------------------------ real exhibitor dataset */

export type Exhibitor = {
  name: string;
  website: string;
  activity: string;
  category: string;
  hall: string;
  booth: string;
};

let _exhibitors: Exhibitor[] | null = null;
export function loadExhibitors(): Exhibitor[] {
  if (_exhibitors) return _exhibitors;
  try {
    const raw = readFileSync(join(process.cwd(), "public/data/exhibitors.json"), "utf-8");
    _exhibitors = JSON.parse(raw) as Exhibitor[];
  } catch {
    _exhibitors = [];
  }
  return _exhibitors;
}

export type Retrieved = {
  id: number;
  title: string;
  source: string;
  content: string;
  score: number;
  metadata: Record<string, string>;
};

export async function ensureSchema(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS chunks (
      id serial PRIMARY KEY,
      source text NOT NULL,
      title text NOT NULL,
      content text NOT NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      embedding jsonb NOT NULL,
      token_count integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS chunks_source_idx ON chunks (source)`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS queries (
      id serial PRIMARY KEY,
      question text NOT NULL,
      answer text NOT NULL,
      engine text NOT NULL,
      latency_ms integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

export async function countChunks(): Promise<number> {
  await ensureSchema();
  const rows = await db.select({ n: sql<number>`count(*)::int` }).from(chunks);
  return rows[0]?.n ?? 0;
}

/** Build (or rebuild) the vector index from the bundled corpus. */
export async function buildIndex(force = false): Promise<{ chunks: number; rebuilt: boolean }> {
  await ensureSchema();
  const existing = await countChunks();
  if (existing > 0 && !force) return { chunks: existing, rebuilt: false };

  await db.execute(sql`TRUNCATE TABLE chunks RESTART IDENTITY`);

  const rows = CORPUS.flatMap((doc) =>
    splitText(doc.text).map((piece) => ({
      source: doc.source,
      title: doc.title,
      content: piece,
      metadata: doc.metadata ?? {},
      embedding: embed(`${doc.title}\n${piece}`),
      tokenCount: tokenize(piece).length,
    })),
  );

  for (const ex of loadExhibitors()) {
    const where = [
      ex.hall ? `سالن ${ex.hall}` : "",
      ex.booth ? `غرفه ${ex.booth}` : "",
    ].filter(Boolean).join(" ");
    rows.push({
      source: "exhibition-excel",
      title: ex.name,
      content: `${ex.name} — ${ex.category}. ${ex.activity} ${where}. ${ex.website}`.trim(),
      metadata: { hall: ex.hall, booth: ex.booth, category: ex.category },
      embedding: embed(`${ex.name} ${ex.category} ${ex.activity}`),
      tokenCount: tokenize(`${ex.name} ${ex.activity}`).length,
    });
  }

  if (rows.length > 0) await db.insert(chunks).values(rows);
  return { chunks: rows.length, rebuilt: true };
}

export async function retrieve(question: string, k = 4): Promise<Retrieved[]> {
  const total = await countChunks();
  if (total === 0) await buildIndex();

  const rows: Chunk[] = await db.select().from(chunks);
  const qVec = embed(question);

  return rows
    .map((row) => {
      const vector = cosine(qVec, row.embedding ?? []);
      const lexical = keywordScore(question, `${row.title} ${row.content}`);
      return {
        id: row.id,
        title: row.title,
        source: row.source,
        content: row.content,
        metadata: row.metadata ?? {},
        score: Number((0.55 * vector + 0.45 * lexical).toFixed(4)),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .filter((r) => r.score > 0.02);
}

const SYSTEM_PROMPT =
  "شما یک دستیار هوشمند فارسی‌زبان برای راهنمایی بازدیدکنندگان نمایشگاه نفت و گاز هستید. " +
  "فقط بر اساس «متن مرتبط» پاسخ بده، پاسخ را کوتاه، دقیق و فارسی بنویس و اگر اطلاعات موجود نبود صادقانه بگو نمی‌دانم.";

async function callHuggingFace(question: string, context: string): Promise<string | null> {
  const token = process.env.HF_TOKEN;
  if (!token) return null;

  const model = process.env.HF_MODEL || "meta-llama/Llama-3.1-8B-Instruct";
  try {
    const res = await fetch("https://router.huggingface.co/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 512,
        temperature: 0.3,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `سوال: ${question}\n\nمتن مرتبط:\n${context}` },
        ],
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text && text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

/** Deterministic extractive answer used when no LLM token is configured. */
function extractiveAnswer(question: string, docs: Retrieved[]): string {
  if (docs.length === 0) {
    return "در منابع نمایشگاه پاسخی برای این پرسش پیدا نکردم. لطفاً سوال را دقیق‌تر بپرسید (مثلاً نام شرکت، شماره غرفه یا حوزه فعالیت).";
  }
  const qTokens = new Set(tokenize(question));
  const sentences = docs
    .flatMap((doc) =>
      doc.content
        .split(/\n|(?<=[.!؟?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15)
        .map((s) => ({ doc, s, score: keywordScore([...qTokens].join(" "), s) })),
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const best = sentences.filter((s) => s.score > 0);
  const chosen = best.length > 0 ? best : sentences.slice(0, 2);
  const body = chosen.map((s) => `• ${s.s}`).join("\n");
  return `بر اساس اسناد نمایشگاه:\n${body}`;
}

export type LocatedPlace = Place & {
  gate: string;
  gateDesc: string;
  meters: number;
  minutes: number;
};

export async function answer(question: string): Promise<{
  answer: string;
  engine: "huggingface" | "extractive";
  sources: Retrieved[];
  places: LocatedPlace[];
  latencyMs: number;
}> {
  const started = Date.now();
  const docs = await retrieve(question, 4);
  const context = docs.map((d) => `[${d.title}]\n${d.content}`).join("\n\n");

  const llm = docs.length > 0 ? await callHuggingFace(question, context) : null;
  const engine = llm ? ("huggingface" as const) : ("extractive" as const);
  const text = llm ?? extractiveAnswer(question, docs);

  // ---- link the RAG output to concrete points on the exhibition map ----
  const qLower = question.toLowerCase();
  const qMentionsFeatured = BOOTHS.some(
    (b) => qLower.includes(b.company.toLowerCase()) || (b.code && qLower.includes(b.code.toLowerCase())),
  );

  let places: LocatedPlace[] = resolvePlaces(
    question,
    text,
    docs
      .map((d) => `${d.title} ${d.content} ${Object.values(d.metadata ?? {}).join(" ")}`)
      .join(" \n "),
  )
    // answer-only mentions of featured booths are noise — require the question to name them
    .filter((p) => p.kind !== "booth" || qMentionsFeatured)
    .map((p) => {
      const r = routeTo(p);
      return {
        ...p,
        gate: r.gate.name,
        gateDesc: r.gate.desc,
        meters: r.meters,
        minutes: r.minutes,
      };
    });

  // match against the real 1730-company XLSX dataset — the question first,
  // the generated answer only as a fallback
  const pick = (hay: string) =>
    loadExhibitors()
      .filter((ex) => ex.name.length >= 5 && hay.includes(ex.name.toLowerCase()))
      .sort((a, b) => b.name.length - a.name.length)[0];
  const exhHit = pick(qLower) ?? pick(`${qLower} ${text.toLowerCase()}`);

  const isFeatured = (name: string) => BOOTHS.some((b) => b.company === name);

  if (
    exhHit &&
    !isFeatured(exhHit.name) &&
    (!qMentionsFeatured || qLower.includes(exhHit.name.toLowerCase()))
  ) {
    const mapped = mapHallId(exhHit.hall);
    const hall = mapped ? HALLS.find((h) => h.id === mapped) : undefined;
    const anchor = hall ?? { x: 0, y: 0, label: exhHit.hall ? `سالن ${exhHit.hall}` : "محوطه نمایشگاه" };
    const geo = toLatLon(anchor.x, anchor.y);
    const r = routeTo(anchor);
    const exhPlace: LocatedPlace = {
      id: `hall:${mapped ?? "square"}`,
      kind: "hall",
      label: `${exhHit.name}${exhHit.booth ? ` — غرفه ${exhHit.booth}` : ""}`,
      sub: `${exhHit.category}${exhHit.hall ? ` · سالن ${exhHit.hall}` : " · فضای باز"}`,
      x: anchor.x,
      y: anchor.y,
      lat: geo.lat,
      lon: geo.lon,
      gate: r.gate.name,
      gateDesc: r.gate.desc,
      meters: r.meters,
      minutes: r.minutes,
    };
    places = places.some((p) => p.id === exhPlace.id) ? places : [exhPlace, ...places].slice(0, 4);
  }

  const latencyMs = Date.now() - started;

  try {
    await db.insert(queries).values({ question, answer: text, engine, latencyMs });
  } catch {
    /* logging must never break the answer */
  }

  return { answer: text, engine, sources: docs, places, latencyMs };
}
