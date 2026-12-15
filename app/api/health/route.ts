import { NextResponse } from "next/server";
import { aiEnabled, MODEL } from "@/lib/triage/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ ok: true, ai: aiEnabled(), model: aiEnabled() ? MODEL : null });
}
