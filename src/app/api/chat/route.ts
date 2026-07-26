import { NextResponse } from "next/server";
import { answer } from "@/lib/rag";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { question?: unknown };
    const question = typeof body.question === "string" ? body.question.trim() : "";

    if (!question) {
      return NextResponse.json(
        { error: "لطفاً یک سوال معتبر وارد کنید." },
        { status: 400 },
      );
    }

    const result = await answer(question);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "خطای ناشناخته" },
      { status: 500 },
    );
  }
}
