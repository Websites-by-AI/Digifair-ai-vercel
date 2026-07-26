import { NextResponse } from "next/server";
import { buildIndex, countChunks } from "@/lib/rag";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const total = await countChunks();
    return NextResponse.json({
      chunks: total,
      llm: process.env.HF_TOKEN ? "huggingface" : "extractive",
      model: process.env.HF_MODEL || "meta-llama/Llama-3.1-8B-Instruct",
    });
  } catch (error) {
    return NextResponse.json(
      { chunks: 0, error: error instanceof Error ? error.message : "db error" },
      { status: 500 },
    );
  }
}

export async function POST() {
  try {
    const result = await buildIndex(true);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "db error" },
      { status: 500 },
    );
  }
}
