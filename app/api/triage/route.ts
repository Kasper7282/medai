import { NextResponse } from "next/server";
import { z } from "zod";
import { runEngine, safetyCheck } from "@/lib/triage/engine";
import { aiEnabled, runLLM } from "@/lib/triage/llm";
import type { TriageRequest } from "@/lib/types";

export const runtime = "nodejs";

const AGE = z.enum(["infant", "baby", "child", "teen", "adult", "middle", "senior"]);
const RequestSchema = z.object({
  lang: z.enum(["kk", "ru"]),
  complaint: z.string().trim().min(1).max(1000),
  patient: z.object({
    who: z.enum(["self", "child", "other"]),
    age: AGE,
    sex: z.enum(["f", "m"]).optional(),
    pregnant: z.boolean().optional(),
  }),
  answers: z
    .array(
      z.object({
        questionId: z.string().max(40),
        question: z.string().max(400),
        optionIds: z.array(z.string().max(40)).max(10),
        labels: z.array(z.string().max(200)).max(10),
        danger: z.boolean().optional(),
      }),
    )
    .max(12),
  profile: z
    .object({
      bloodType: z.string().max(10).optional(),
      allergies: z.array(z.string().max(100)).max(20),
      chronic: z.array(z.string().max(100)).max(20),
      meds: z.array(z.string().max(100)).max(20),
    })
    .optional(),
  rural: z.boolean().optional(),
});

export async function POST(request: Request) {
  let body: TriageRequest;
  try {
    body = RequestSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  // 1. Красные флаги — всегда первыми, ИИ их не отменяет.
  const safe = safetyCheck(body);
  if (safe) return NextResponse.json({ type: "result", result: safe });

  // 2. ИИ, если подключён. Сессию, начатую правилами, правила и продолжают.
  const startedWithRules = body.answers.length > 0 && !body.answers[0].questionId.startsWith("ai_");
  if (aiEnabled() && !startedWithRules) {
    try {
      const res = await runLLM(body);
      return NextResponse.json(res);
    } catch (err) {
      console.error("[triage] AI failed, falling back to rules:", err instanceof Error ? err.message : err);
      if (body.answers.length > 0) {
        // Продолжаем движком правил с чистого листа, но с той же жалобой.
        return NextResponse.json(runEngine({ ...body, answers: [] }));
      }
    }
  }

  // 3. Детерминированный движок правил.
  return NextResponse.json(runEngine(body));
}
