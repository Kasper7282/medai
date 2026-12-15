/**
 * ИИ-слой опросника (только сервер). Отвечает строго в JSON по схеме.
 * Красные флаги проверяются ДО вызова этой функции (engine.safetyCheck) и после неё.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { TriageRequest, TriageResponse } from "../types";
import { mentionsRural } from "./redflags";

export const MODEL = process.env.MEDAI_MODEL || "claude-opus-5-5";
const MAX_QUESTIONS = 6;

export function aiEnabled() {
  if (process.env.MEDAI_USE_AI === "0") return false;
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.MEDAI_USE_AI === "1");
}

const SPECIALTIES = [
  "therapist",
  "pediatrician",
  "neurologist",
  "surgeon",
  "cardiologist",
  "ent",
  "gynecologist",
  "dermatologist",
  "traumatologist",
  "none",
] as const;

const OutputSchema = z.object({
  kind: z.enum(["question", "result"]),
  question: z
    .object({
      text: z.string(),
      hint: z.string(),
      multi: z.boolean(),
      options: z.array(z.object({ label: z.string(), danger: z.boolean() })),
      call_103_if: z.array(z.string()),
    })
    .nullable(),
  result: z
    .object({
      level: z.enum(["emergency", "today", "planned", "home"]),
      verdict: z.string(),
      reasons: z.array(z.string()),
      specialty: z.enum(SPECIALTIES),
      warning_signs: z.array(z.string()),
      home_care: z.array(z.string()),
    })
    .nullable(),
});

// Системный промпт неизменен между запросами — его можно кэшировать.
const SYSTEM = `Ты — медицинский навигатор MedAI для жителей Казахстана. Ты НЕ ставишь диагноз и НЕ назначаешь лечение. Твоя задача — оценить срочность и подсказать следующий шаг: позвонить 103, обратиться к врачу сегодня, записаться на плановый приём или наблюдать дома.

Как ты работаешь:
- Задаёшь уточняющие вопросы по одному. Каждый вопрос — короткий, простыми словами, 2–5 вариантов ответа кнопками. Для списков признаков используй multi=true и добавь вариант «Ничего из этого».
- Помечай danger=true у вариантов, которые означают угрозу жизни (давящая боль в груди, удушье, нарушение речи, судороги, потеря сознания, сильное кровотечение, сыпь, не бледнеющая при надавливании, и т. п.). Выбор такого варианта сразу ведёт на экран «Звоните 103».
- Всего не больше ${MAX_QUESTIONS} вопросов. Когда данных достаточно — возвращай результат. Обычно хватает 3–5 вопросов.
- Учитывай возраст: до 1 года, беременность и 65+ — пороги строже. При сомнении выбирай более высокий уровень срочности.

Результат:
- level: emergency (угроза жизни, звонить 103), today (осмотр врача в ближайшие часы), planned (приём в ближайшие дни), home (наблюдение дома).
- verdict: одно предложение от человека человеку, начинается с действия. Например: «Покажите ребёнка педиатру утром».
- reasons: 2–3 коротких пункта «почему так».
- specialty: к какому врачу. В Казахстане к узкому специалисту бесплатно попадают по направлению терапевта или ВОП поликлиники прикрепления.
- warning_signs: 2–4 признака, при которых срочно звонить 103.
- home_care: 2–4 общих совета для дома. Без названий лекарств и доз; допустимо «жаропонижающее по инструкции».

Запрещено: называть диагноз как факт («у вас точно…»), называть препараты и дозировки, советовать не обращаться к врачу, пугать. Тон спокойный и тёплый.

Язык: отвечай ТОЛЬКО на языке, указанном в поле lang (kk — казахский, кириллица; ru — русский). Пользователь может писать вперемешку на двух языках или латиницей — это нормально.

Отвечай строго по JSON-схеме: kind="question" и заполненный question (result=null) либо kind="result" и заполненный result (question=null). В вопросе hint — короткая подсказка или пустая строка; call_103_if — 0–2 признака опасности для этого вопроса.`;

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ maxRetries: 1, timeout: 25_000 }));

export async function runLLM(req: TriageRequest): Promise<TriageResponse> {
  const asked = req.answers.length;
  const mustFinish = asked >= MAX_QUESTIONS;
  const payload = {
    lang: req.lang,
    complaint: req.complaint,
    patient: req.patient,
    health_profile: req.profile ?? null,
    answers_so_far: req.answers.map((a) => ({ question: a.question, answer: a.labels })),
    questions_asked: asked,
    instruction: mustFinish
      ? "Вопросов достаточно. Верни kind=result."
      : asked === 0
        ? "Задай первый уточняющий вопрос."
        : "Задай следующий вопрос или, если данных достаточно, верни результат.",
  };

  const response = await getClient().messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(OutputSchema) },
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: JSON.stringify(payload) }],
  });

  if (response.stop_reason === "refusal") throw new Error("refusal");
  const out = response.parsed_output;
  if (!out) throw new Error("unparsed");

  if (out.kind === "question" && out.question && !mustFinish && out.question.options.length >= 2) {
    const q = out.question;
    const step = asked + 1;
    return {
      type: "question",
      source: "ai",
      step,
      total: Math.max(step + 1, 5),
      question: {
        id: `ai_${step}`,
        text: q.text,
        hint: q.hint || undefined,
        multi: q.multi,
        options: q.options.slice(0, 6).map((op, i) => ({
          id: `o${i}`,
          label: op.label,
          danger: op.danger,
          none: /ничего из этого|ешқайсысы/i.test(op.label),
        })),
        call103: q.call_103_if.slice(0, 2),
      },
    };
  }

  const r = out.result;
  if (!r) throw new Error("no result");
  return {
    type: "result",
    result: {
      level: r.level,
      verdict: r.verdict,
      reasons: r.reasons.slice(0, 3),
      specialty: r.specialty,
      warningSigns: r.warning_signs.slice(0, 4),
      homeCare: r.home_care.slice(0, 4),
      source: "ai",
      ruralSuggested: (req.rural || mentionsRural(req.complaint)) && r.level !== "home",
    },
  };
}
