// Смоук-тест опросника: прогоняет демо-сценарии жюри через /api/triage.
// Запуск: npm run build && npm start (в другом окне), затем: npm test
// Другой адрес: BASE_URL=https://medai.example npm test
const BASE = process.env.BASE_URL || "http://localhost:3000";

async function run({ name, complaint, lang = "ru", patient, picks, expect }) {
  const answers = [];
  for (let i = 0; i < 10; i++) {
    const r = await fetch(`${BASE}/api/triage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lang, complaint, patient, answers }),
    });
    if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
    const res = await r.json();
    if (res.type === "result") {
      const ok = Object.entries(expect).every(([k, v]) => res.result[k] === v);
      console.log(`${ok ? "PASS" : "FAIL"}  ${name} → ${res.result.level} / ${res.result.specialty} / ${res.result.source} — ${res.result.verdict}`);
      if (!ok) process.exitCode = 1;
      return;
    }
    const q = res.question;
    // Для вопросов ИИ ид непредсказуемы: берём первый безопасный вариант.
    const want = picks[q.id];
    const opt =
      q.options.find((o) => o.id === want) ?? q.options.find((o) => o.none) ?? q.options.find((o) => !o.danger) ?? q.options[0];
    answers.push({ questionId: q.id, question: q.text, optionIds: [opt.id], labels: [opt.label], danger: !!opt.danger });
  }
  console.log(`FAIL  ${name}: слишком много вопросов`);
  process.exitCode = 1;
}

const adult = { who: "self", age: "adult" };
await run({
  name: "Демо 1. Ночью температура у ребёнка",
  complaint: "Ночью температура у ребёнка",
  patient: { who: "child", age: "child" },
  picks: { temp: "385_395", duration: "d1_3", danger: "none", drink: "ok", antipyretic: "helps" },
  expect: { level: "planned", specialty: "pediatrician" },
});
await run({
  name: "Демо 2. Кеудем қатты ауырады (kk)",
  complaint: "Кеудем қатты ауырады, сол қолыма береді",
  lang: "kk",
  patient: adult,
  picks: {},
  expect: { level: "emergency", source: "redflag" },
});
await run({
  name: "Демо 3. Болит спина, я в селе",
  complaint: "Болит спина, немеет нога, я в селе",
  patient: { who: "self", age: "middle" },
  picks: { duration: "month", progress: "stable", danger: "none", intensity: "moderate" },
  expect: { level: "planned", specialty: "neurologist", ruralSuggested: true },
});
await run({
  name: "Младенец до 3 мес. с температурой",
  complaint: "температура у малыша",
  patient: { who: "child", age: "infant" },
  picks: { temp: "375_385" },
  expect: { level: "emergency", flag: "infant_fever" },
});
await run({
  name: "Опасный ответ в списке признаков",
  complaint: "болит голова",
  patient: adult,
  picks: { onset: "sudden" },
  expect: { level: "emergency" },
});
await run({
  name: "Инсульт по тексту",
  complaint: "у папы перекосило лицо и он не может говорить",
  patient: { who: "other", age: "senior" },
  picks: {},
  expect: { level: "emergency", flag: "stroke" },
});
await run({
  name: "Лёгкий кашель — дома",
  complaint: "кашель второй день",
  patient: adult,
  picks: { duration: "d1_3", temp: "none", danger: "none" },
  expect: { level: "home" },
});
