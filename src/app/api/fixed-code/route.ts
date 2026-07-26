import { FIXED_APP_PY, FIXED_REQUIREMENTS } from "@/lib/report";

export const dynamic = "force-static";

export async function GET(request: Request) {
  const file = new URL(request.url).searchParams.get("file");
  const isReq = file === "requirements";
  const body = isReq ? FIXED_REQUIREMENTS : FIXED_APP_PY;
  const name = isReq ? "requirements.txt" : "app.py";

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
    },
  });
}
