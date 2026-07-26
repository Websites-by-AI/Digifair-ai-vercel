import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * One retrievable chunk of the knowledge base (exhibition companies, wiki text, ...).
 * The embedding is stored as a plain float array in JSONB so the app works on a
 * stock PostgreSQL instance (no pgvector extension required).
 */
export const chunks = pgTable(
  "chunks",
  {
    id: serial("id").primaryKey(),
    source: text("source").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    metadata: jsonb("metadata").$type<Record<string, string>>().default({}).notNull(),
    embedding: jsonb("embedding").$type<number[]>().notNull(),
    tokenCount: integer("token_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("chunks_source_idx").on(table.source)],
);

export const queries = pgTable("queries", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  engine: text("engine").notNull(),
  latencyMs: integer("latency_ms").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Chunk = typeof chunks.$inferSelect;
export type NewChunk = typeof chunks.$inferInsert;
export type QueryLog = typeof queries.$inferSelect;
