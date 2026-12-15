/**
 * Детерминированный движок опросника. Работает без ИИ и без интернета:
 *  — как запасной вариант, когда ИИ недоступен;
 *  — как офлайн-режим в браузере;
 *  — как эталон для демо-сценариев жюри.
 *
 * Тексты и пороги — черновик продуктовой команды. До пилота их утверждает медсовет.
 */
import type { L } from "../i18n";
import type {
  AgeGroup,
  Answer,
  Lang,
  Level,
  Question,
  Specialty,
  TriageRequest,
  TriageResponse,
  TriageResult,
} from "../types";
import { maxLevel } from "../types";
import { detectRedFlag, FLAG_REASON, mentionsRural, type FlagId } from "./redflags";

type OptDef = { id: string; label: L; danger?: boolean; urgent?: boolean; none?: boolean };
type QDef = { id: string; text: L; hint?: L; options: OptDef[]; multi?: boolean; call103?: L[] };
type Picks = Record<string, string[]>;
type Ctx = { age: AgeGroup; isChild: boolean; picks: Picks; complaint: string };
type Outcome = {
  level: Level;
  verdict: L;
  reasons: L[];
  specialty: Specialty;
  warnings: L[];
  homeCare?: L[];
};
type Scenario = { id: string; match: RegExp; questions: (c: Ctx) => QDef[]; decide: (c: Ctx) => Outcome };

const o = (id: string, kk: string, ru: string, f: Partial<OptDef> = {}): OptDef => ({ id, label: { kk, ru }, ...f });
const l = (kk: string, ru: string): L => ({ kk, ru });
const NONE = o("none", "Бұлардың ешқайсысы жоқ", "Ничего из этого", { none: true });
const pick = (c: Ctx, q: string) => c.picks[q] ?? [];
const is = (c: Ctx, q: string, ...ids: string[]) => pick(c, q).some((p) => ids.includes(p));
const CHILD: AgeGroup[] = ["infant", "baby", "child", "teen"];

// ——— общие вопросы ———
const DURATION = (week = true): QDef => ({
  id: "duration",
  text: l("Қашан басталды?", "Когда началось?"),
  options: [
    o("today", "Бүгін", "Сегодня"),
    o("d1_3", "1–3 күн бұрын", "1–3 дня назад"),
    ...(week ? [o("week", "Шамамен бір апта", "Около недели")] : []),
    o("month", "Бір айдан бері немесе одан ұзақ", "Месяц и дольше"),
  ],
});
const INTENSITY: QDef = {
  id: "intensity",
  text: l("Ауырсыну қаншалықты күшті?", "Насколько сильная боль?"),
  hint: l("0 — ауырмайды, 10 — шыдатпайды", "0 — не болит, 10 — невыносимо"),
  options: [
    o("mild", "Әлсіз · 1–3", "Слабая · 1–3"),
    o("moderate", "Орташа · 4–6", "Средняя · 4–6"),
    o("strong", "Күшті · 7–8", "Сильная · 7–8"),
    o("severe", "Шыдатпайды · 9–10", "Невыносимая · 9–10"),
  ],
};

const GENERAL_WARN: L[] = [
  l("тыныс алу қиындаса", "стало трудно дышать"),
  l("есінен танса немесе қатты әлсіресе", "потеря сознания или сильная слабость"),
  l("жағдай бірнеше сағатта күрт нашарласа", "резкое ухудшение за несколько часов"),
];

// ——— сценарии ———
const fever: Scenario = {
  id: "fever",
  match: /(температур|жар|лихорад|знобит|қызу|қызуы|ыстығ|qyzu)/,
  questions: (c) => [
    {
      id: "temp",
      text: l("Қазір қызу қанша?", "Какая сейчас температура?"),
      options: [
        o("lt375", "37,5-ке дейін", "До 37,5"),
        o("375_385", "37,5–38,5", "37,5–38,5"),
        o("385_395", "38,5–39,5", "38,5–39,5"),
        o("gt395", "39,5-тен жоғары", "Выше 39,5"),
        o("unknown", "Өлшеген жоқпыз", "Не измеряли"),
      ],
      call103: [l("құрысу басталса", "начались судороги"), l("оятуға қиын болса", "трудно разбудить")],
    },
    {
      id: "duration",
      text: l("Қызу қашаннан бері?", "Сколько держится температура?"),
      options: [
        o("today", "Бүгін басталды", "Началась сегодня"),
        o("d1_3", "1–3 күн", "1–3 дня"),
        o("week", "3 күннен көп", "Больше 3 дней"),
      ],
    },
    {
      id: "danger",
      multi: true,
      text: l("Төмендегілердің бірі бар ма?", "Есть ли что-то из этого?"),
      hint: l("Барлық сәйкесін белгілеңіз", "Отметьте всё, что подходит"),
      options: [
        o("rash", "Басқанда жоғалмайтын бөртпе", "Сыпь, которая не бледнеет при надавливании", { danger: true }),
        o("seizure", "Құрысу", "Судороги", { danger: true }),
        o("lethargy", "Қатты әлсіздік, оятуға қиын", "Сильная вялость, трудно разбудить", { danger: true }),
        o("breath", "Тыныс алу қиын", "Трудно дышать", { danger: true }),
        o("neck", "Иегін кеудесіне жеткізе алмайды", "Не может прижать подбородок к груди", { danger: true }),
        NONE,
      ],
    },
    {
      id: "drink",
      text: l(
        c.isChild ? "Бала сұйықтықты жеткілікті іше ме?" : "Сұйықтықты жеткілікті ішіп жүрсіз бе?",
        c.isChild ? "Ребёнок пьёт достаточно?" : "Вы пьёте достаточно?",
      ),
      options: [
        o("ok", "Иә, әдеттегідей", "Да, как обычно"),
        o("less", "Әдеттегіден аз", "Меньше обычного"),
        o("no", "Іше алмайды, сирек кіші дәретке барады", "Почти не пьёт, редко мочится", { urgent: true }),
      ],
    },
    {
      id: "antipyretic",
      text: l("Қызу түсіретін дәрі көмектесе ме?", "Помогает ли жаропонижающее?"),
      options: [
        o("helps", "Иә, қызу түседі", "Да, температура снижается"),
        o("little", "Аз көмектеседі", "Помогает ненадолго"),
        o("no", "Көмектеспейді", "Не помогает", { urgent: true }),
        o("notgiven", "Берген жоқпыз", "Не давали"),
      ],
    },
  ],
  decide: (c) => {
    const spec: Specialty = c.isChild ? "pediatrician" : "therapist";
    const reasons: L[] = [];
    if (is(c, "duration", "today", "d1_3")) reasons.push(l("Қызу 3 күннен аз уақыт", "Температура держится меньше 3 дней"));
    if (is(c, "antipyretic", "helps")) reasons.push(l("Қызу түсіретін дәрі көмектеседі", "Жаропонижающее помогает"));
    if (is(c, "drink", "ok")) reasons.push(l("Сұйықтықты жеткілікті ішеді", "Пьёт достаточно жидкости"));
    reasons.push(l("Қауіп белгілері жоқ", "Опасных признаков нет"));

    const warnings: L[] = [
      l("басқанда жоғалмайтын бөртпе шықса", "появилась сыпь, не бледнеющая при надавливании"),
      l("құрысу немесе қатты әлсіздік болса", "судороги или сильная вялость"),
      l(c.isChild ? "бала ішпесе және 6 сағаттан көп дәретке бармаса" : "не можете пить и почти не мочитесь", c.isChild ? "ребёнок не пьёт и не мочится больше 6 часов" : "не можете пить и почти не мочитесь"),
    ];
    const homeCare: L[] = [
      l("Жиі және аз-аздан ішіңіз: су, шай, компот", "Пейте часто и понемногу: вода, чай, компот"),
      l("Жеңіл киініңіз, бөлмені желдетіңіз", "Лёгкая одежда, проветривание комнаты"),
      l("38,5 °C-тан жоғары болса — қызу түсіретін дәрі нұсқаулық бойынша", "Выше 38,5 °C — жаропонижающее строго по инструкции"),
      l("Қызуды 4–6 сағат сайын өлшеңіз", "Измеряйте температуру каждые 4–6 часов"),
    ];

    const urgent = is(c, "drink", "no") || is(c, "antipyretic", "no") || is(c, "duration", "week");
    const high = is(c, "temp", "gt395");
    const mid = is(c, "temp", "385_395");

    if (urgent || (high && c.age === "baby") || (high && c.age === "senior") || (mid && c.age === "senior")) {
      return {
        level: "today",
        verdict: c.isChild
          ? l("Баланы бүгін дәрігерге көрсетіңіз", "Покажите ребёнка врачу сегодня")
          : l("Бүгін дәрігерге қаралыңыз", "Покажитесь врачу сегодня"),
        reasons: [
          ...(is(c, "drink", "no") ? [l("Сусызданудың қаупі бар", "Есть риск обезвоживания")] : []),
          ...(is(c, "antipyretic", "no") ? [l("Қызу түсіретін дәрі көмектеспейді", "Жаропонижающее не помогает")] : []),
          ...(is(c, "duration", "week") ? [l("Қызу 3 күннен ұзақ", "Температура дольше 3 дней")] : []),
          ...(high ? [l("Қызу өте жоғары", "Очень высокая температура")] : []),
          ...(c.age === "senior" ? [l("Егде жаста шекті мәндер қатаңырақ", "В пожилом возрасте пороги строже")] : []),
          ...(c.age === "baby" ? [l("Бір жасқа дейін шекті мәндер қатаңырақ", "До года пороги строже")] : []),
        ].slice(0, 3),
        specialty: spec,
        warnings,
        homeCare,
      };
    }
    if (c.isChild && (mid || high || is(c, "temp", "375_385", "unknown"))) {
      return {
        level: "planned",
        verdict: l("Таңертең баланы педиатрға көрсетіңіз", "Утром покажите ребёнка педиатру"),
        reasons: reasons.slice(0, 3),
        specialty: "pediatrician",
        warnings,
        homeCare,
      };
    }
    if (mid || high) {
      return {
        level: "planned",
        verdict: l("1–2 күн ішінде терапевтке жазылыңыз", "Запишитесь к терапевту в ближайшие 1–2 дня"),
        reasons: reasons.slice(0, 3),
        specialty: "therapist",
        warnings,
        homeCare,
      };
    }
    return {
      level: "home",
      verdict: l("Үйде бақылаңыз: көп ішіп, демалыңыз", "Наблюдайте дома: пейте больше и отдыхайте"),
      reasons: [l("Қызу орташа", "Температура умеренная"), ...reasons].slice(0, 3),
      specialty: spec,
      warnings,
      homeCare,
    };
  },
};

const chest: Scenario = {
  id: "chest",
  match: /(груд|кеуде|сердц|жүрег|жүрек)/,
  questions: () => [
    {
      id: "danger",
      multi: true,
      text: l("Төмендегілердің бірі бар ма?", "Есть ли что-то из этого?"),
      options: [
        o("arm", "Қолға, жаққа немесе жауырынға береді", "Отдаёт в руку, челюсть или лопатку", { danger: true }),
        o("sweat", "Суық тер, әлсіздік", "Холодный пот, слабость", { danger: true }),
        o("breath", "Ентігу", "Одышка", { danger: true }),
        o("long", "15 минуттан ұзақ басылмайды", "Длится больше 15 минут и не проходит", { danger: true }),
        NONE,
      ],
      call103: [l("ауырсыну қысып тұрса", "боль давящая, сжимающая")],
    },
    {
      id: "character",
      text: l("Ауырсыну қандай?", "Какая это боль?"),
      options: [
        o("pressing", "Қысып, басып тұр", "Давящая, сжимающая", { danger: true }),
        o("breath", "Шаншып, дем алғанда күшейеді", "Колющая, сильнее при вдохе", { urgent: true }),
        o("move", "Қозғалғанда немесе басқанда күшейеді", "Сильнее при движении или нажатии"),
        o("burn", "Тамақтан кейін күйдіреді", "Жжение после еды"),
      ],
    },
    {
      id: "palp",
      text: l("Жүрек қатты соғып, үзіліп тұр ма?", "Есть сердцебиение или перебои?"),
      options: [o("yes", "Иә", "Да", { urgent: true }), o("no", "Жоқ", "Нет"), o("unknown", "Білмеймін", "Не знаю")],
    },
  ],
  decide: (c) => {
    const warnings: L[] = [
      l("ауырсыну қысып, қолға не жаққа берсе", "боль стала давящей или отдаёт в руку, челюсть"),
      l("суық тер, ентігу пайда болса", "появились холодный пот, одышка"),
      l("ауырсыну 15 минуттан ұзақ басылмаса", "боль не проходит дольше 15 минут"),
    ];
    if (is(c, "character", "move", "burn") && !is(c, "palp", "yes")) {
      return {
        level: "planned",
        verdict: l("Жақын күндері терапевтке қаралыңыз", "Покажитесь терапевту в ближайшие дни"),
        reasons: [
          is(c, "character", "move")
            ? l("Ауырсыну қозғалысқа байланысты", "Боль связана с движением")
            : l("Ауырсыну тамаққа байланысты", "Боль связана с едой"),
          l("Қауіп белгілері жоқ", "Опасных признаков нет"),
        ],
        specialty: "therapist",
        warnings,
      };
    }
    return {
      level: "today",
      verdict: l("Бүгін дәрігерге қаралыңыз, кешіктірмеңіз", "Покажитесь врачу сегодня, не откладывайте"),
      reasons: [
        l("Кеуде ауруын бүгін дәрігер тексеруі керек", "Боль в груди нужно проверить у врача в тот же день"),
        ...(is(c, "palp", "yes") ? [l("Жүрек соғысы бұзылған", "Есть сердцебиение или перебои")] : []),
      ],
      specialty: "cardiologist",
      warnings,
    };
  },
};

const belly: Scenario = {
  id: "belly",
  match: /(живот|желуд|тошн|рвот|понос|ішім|іші ауыр|іш ауыр|асқазан|құсу|жүрегім айн)/,
  questions: () => [
    {
      id: "where",
      text: l("Қай жері қаттырақ ауырады?", "Где болит сильнее?"),
      options: [
        o("right_low", "Оң жақ төменгі бөлігі", "Справа внизу"),
        o("upper", "Жоғарғы бөлігі, қабырға астында", "Вверху, под рёбрами"),
        o("navel", "Кіндік айналасында", "Вокруг пупка"),
        o("low", "Іштің төменгі бөлігі", "Внизу живота"),
        o("all", "Бүкіл іш", "По всему животу"),
      ],
    },
    INTENSITY,
    {
      id: "danger",
      multi: true,
      text: l("Төмендегілердің бірі бар ма?", "Есть ли что-то из этого?"),
      options: [
        o("blood", "Қанмен немесе «кофе қоймалжыңымен» құсу", "Рвота кровью или «кофейной гущей»", { danger: true }),
        o("black", "Қара түсті нәжіс", "Чёрный стул", { danger: true }),
        o("hard", "Іш тақтадай қатты, ұстауға ауырады", "Живот твёрдый, больно касаться", { danger: true }),
        o("preg", "Жүктілік немесе етеккір кешігуі", "Беременность или задержка", { urgent: true }),
        o("nogas", "Нәжіс пен газ шықпайды", "Нет стула и газов", { urgent: true }),
        NONE,
      ],
    },
    {
      id: "duration",
      text: l("Қашаннан бері ауырады?", "Как долго болит?"),
      options: [
        o("hours", "Бірнеше сағат", "Несколько часов"),
        o("d1_3", "1–3 күн", "1–3 дня"),
        o("long", "Бір аптадан көп немесе жиі қайталанады", "Больше недели или часто повторяется"),
      ],
    },
  ],
  decide: (c) => {
    const warnings: L[] = [
      l("қанмен құсса немесе нәжіс қара болса", "рвота с кровью или чёрный стул"),
      l("іш қатты болып, ауырсыну күшейсе", "живот стал твёрдым, боль усиливается"),
      l("қызу көтеріліп, ауырсыну басылмаса", "поднялась температура и боль не проходит"),
    ];
    const strong = is(c, "intensity", "strong", "severe");
    if (is(c, "danger", "preg")) {
      return {
        level: "today",
        verdict: l("Бүгін гинекологқа немесе қабылдау бөліміне барыңыз", "Сегодня обратитесь к гинекологу или в приёмный покой"),
        reasons: [l("Жүктілік кезіндегі іш ауруын бүгін тексеру керек", "Боль в животе при беременности нужно проверить сегодня")],
        specialty: "gynecologist",
        warnings,
      };
    }
    if (is(c, "danger", "nogas") || (is(c, "where", "right_low") && !is(c, "intensity", "mild")) || strong) {
      return {
        level: "today",
        verdict: l("Бүгін хирургқа қаралыңыз", "Сегодня нужен осмотр хирурга"),
        reasons: [
          ...(is(c, "where", "right_low") ? [l("Оң жақ төменгі бөлігінде ауырады", "Боль справа внизу живота")] : []),
          ...(strong ? [l("Ауырсыну күшті", "Сильная боль")] : []),
          l("Мұндай ауруды бүгін дәрігер тексеруі керек", "Такую боль врач должен оценить в тот же день"),
        ].slice(0, 3),
        specialty: "surgeon",
        warnings,
      };
    }
    if (is(c, "duration", "long")) {
      return {
        level: "planned",
        verdict: l("Жақын күндері терапевтке жазылыңыз", "Запишитесь к терапевту в ближайшие дни"),
        reasons: [l("Ауырсыну ұзаққа созылды", "Боль держится давно"), l("Қауіп белгілері жоқ", "Опасных признаков нет")],
        specialty: "therapist",
        warnings,
      };
    }
    return {
      level: c.isChild ? "planned" : "home",
      verdict: c.isChild
        ? l("Жақын күндері баланы педиатрға көрсетіңіз", "Покажите ребёнка педиатру в ближайшие дни")
        : l("Үйде бақылаңыз, жеңіл тағам мен көп сұйықтық", "Наблюдайте дома: лёгкая еда и больше жидкости"),
      reasons: [l("Ауырсыну әлсіз немесе орташа", "Боль слабая или умеренная"), l("Қауіп белгілері жоқ", "Опасных признаков нет")],
      specialty: c.isChild ? "pediatrician" : "therapist",
      warnings,
      homeCare: [
        l("Аз-аздан жиі ішіңіз", "Пейте часто и понемногу"),
        l("Ауыр, майлы тағамнан бас тартыңыз", "Откажитесь от тяжёлой и жирной еды"),
        l("Ауырсынуды «басу» үшін дәрігерсіз дәрі ішпеңіз", "Не глушите боль лекарствами без врача"),
      ],
    };
  },
};

const back: Scenario = {
  id: "back",
  match: /(спин|поясниц|немеет|онеме|радикулит|арқа|белім|бел ауыр|ұйы)/,
  questions: () => [
    DURATION(),
    {
      id: "progress",
      text: l("Ұю уақыт өте күшейе ме?", "Онемение усиливается со временем?"),
      options: [
        o("worse", "Иә, күн сайын", "Да, с каждым днём", { urgent: false }),
        o("stable", "Жоқ, өзгермейді", "Нет, не меняется"),
        o("noNumb", "Ұю жоқ", "Онемения нет"),
        o("unknown", "Білмеймін", "Не знаю"),
      ],
      call103: [l("сөйлеу бұзылса", "нарушилась речь"), l("беттің бір жағы қисайса", "перекосило лицо")],
    },
    {
      id: "danger",
      multi: true,
      text: l("Төмендегілердің бірі бар ма?", "Есть ли что-то из этого?"),
      options: [
        o("bladder", "Зәр немесе нәжісті ұстай алмаймын", "Не могу удержать мочу или стул", { danger: true }),
        o("groin", "Шап аймағы ұйиды", "Онемение в паху", { danger: true }),
        o("weak", "Аяқ кенет әлсіреді, бүгіліп кетеді", "Нога внезапно ослабла, подкашивается", { urgent: true }),
        o("trauma", "Құлағаннан немесе соққыдан кейін", "После падения или удара", { urgent: true }),
        NONE,
      ],
    },
    INTENSITY,
  ],
  decide: (c) => {
    const warnings: L[] = [
      l("зәр немесе нәжісті ұстай алмасаңыз", "не можете удержать мочу или стул"),
      l("аяқ кенет әлсіреп қалса", "нога внезапно ослабла"),
      l("сөйлеу бұзылса немесе бет қисайса", "нарушилась речь или перекосило лицо"),
    ];
    if (is(c, "danger", "trauma")) {
      return {
        level: "today",
        verdict: l("Бүгін травматологқа қаралыңыз", "Сегодня покажитесь травматологу"),
        reasons: [l("Ауырсыну жарақаттан кейін басталды", "Боль началась после травмы")],
        specialty: "traumatologist",
        warnings,
      };
    }
    if (is(c, "danger", "weak") || is(c, "intensity", "severe")) {
      return {
        level: "today",
        verdict: l("Бүгін қабылдау бөліміне немесе неврологқа барыңыз", "Сегодня обратитесь в приёмный покой или к неврологу"),
        reasons: [
          ...(is(c, "danger", "weak") ? [l("Аяқтағы әлсіздік күшейді", "Появилась слабость в ноге")] : []),
          ...(is(c, "intensity", "severe") ? [l("Ауырсыну шыдатпайды", "Боль невыносимая")] : []),
        ],
        specialty: "neurologist",
        warnings,
      };
    }
    if (is(c, "duration", "week", "month") || is(c, "progress", "worse", "stable")) {
      return {
        level: "planned",
        verdict: l("Жақын күндері неврологқа жазылыңыз", "Запишитесь к неврологу в ближайшие дни"),
        reasons: [
          is(c, "progress", "worse")
            ? l("Ұю біртіндеп күшейіп келеді", "Онемение постепенно нарастает")
            : l("Ұю көптен бері бар, қауіп белгілері жоқ", "Онемение держится давно, признаков опасности нет"),
          l("Невролог аяқтың ұюының себебін анықтайды", "Невролог проверит причину онемения"),
        ],
        specialty: "neurologist",
        warnings,
      };
    }
    return {
      level: "home",
      verdict: l("Үйде бақылаңыз: жеңіл қозғалыс, ауыр көтермеңіз", "Наблюдайте дома: щадящий режим, не поднимайте тяжёлое"),
      reasons: [l("Ауырсыну жақында басталды", "Боль появилась недавно"), l("Қауіп белгілері жоқ", "Опасных признаков нет")],
      specialty: "therapist",
      warnings,
      homeCare: [
        l("Ұзақ жатпаңыз — жеңіл жүріс пайдалы", "Не лежите долго — помогает спокойная ходьба"),
        l("Ауыр көтермеңіз, кенет бұрылмаңыз", "Не поднимайте тяжёлое, не делайте резких поворотов"),
        l("3–5 күнде жақсармаса — терапевтке", "Нет улучшения за 3–5 дней — к терапевту"),
      ],
    };
  },
};

const headache: Scenario = {
  id: "headache",
  match: /(голов|мигрен|басым|бас ауыр|басы ауыр)/,
  questions: () => [
    {
      id: "onset",
      text: l("Ауырсыну қалай басталды?", "Как началась боль?"),
      options: [
        o("sudden", "Кенет, соққыдай — өмірдегі ең күшті", "Внезапно, как удар — самая сильная в жизни", { danger: true }),
        o("gradual", "Біртіндеп күшейді", "Постепенно нарастала"),
        o("usual", "Әдеттегідей, бұрын да болған", "Как обычно, такое уже бывало"),
      ],
      call103: [l("сөйлеу немесе көру бұзылса", "нарушилась речь или зрение"), l("қол-аяқ әлсіресе", "ослабла рука или нога")],
    },
    {
      id: "danger",
      multi: true,
      text: l("Төмендегілердің бірі бар ма?", "Есть ли что-то из этого?"),
      options: [
        o("neck", "Қызу және мойын қатып қалған", "Температура и напряжённая шея", { danger: true }),
        o("weak", "Қол немесе аяқ әлсіреді, ұйыды", "Слабость или онемение в руке, ноге", { danger: true }),
        o("speech", "Көру не сөйлеу бұзылды", "Нарушились зрение или речь", { danger: true }),
        o("hit", "Басты соғып алғаннан кейін", "После удара головой", { urgent: true }),
        NONE,
      ],
    },
    INTENSITY,
    {
      id: "pressure",
      text: l("Қан қысымын өлшедіңіз бе?", "Измеряли давление?"),
      options: [
        o("normal", "Иә, қалыпты", "Да, обычное"),
        o("high", "Иә, 160/100-ден жоғары", "Да, выше 160/100", { urgent: true }),
        o("no", "Өлшеген жоқпын", "Не измерял(а)"),
      ],
    },
    DURATION(),
  ],
  decide: (c) => {
    const warnings: L[] = [
      l("ауырсыну кенет және өте қатты болса", "боль внезапная и очень сильная"),
      l("сөйлеу, көру бұзылса, қол-аяқ әлсіресе", "нарушились речь, зрение, ослабла рука или нога"),
      l("қызумен бірге мойын қатса", "температура и напряжённая шея"),
    ];
    if (is(c, "danger", "hit") || is(c, "pressure", "high") || is(c, "intensity", "severe")) {
      return {
        level: "today",
        verdict: l("Бүгін дәрігерге қаралыңыз", "Покажитесь врачу сегодня"),
        reasons: [
          ...(is(c, "pressure", "high") ? [l("Қан қысымы жоғары", "Высокое давление")] : []),
          ...(is(c, "danger", "hit") ? [l("Басты соғып алғаннан кейін", "Боль после удара головой")] : []),
          ...(is(c, "intensity", "severe") ? [l("Ауырсыну шыдатпайды", "Боль невыносимая")] : []),
        ],
        specialty: is(c, "danger", "hit") ? "traumatologist" : "therapist",
        warnings,
      };
    }
    if (is(c, "duration", "week", "month")) {
      return {
        level: "planned",
        verdict: l("Жақын күндері терапевтке жазылыңыз", "Запишитесь к терапевту в ближайшие дни"),
        reasons: [l("Бас ауруы жиі қайталанады", "Головная боль повторяется давно"), l("Қауіп белгілері жоқ", "Опасных признаков нет")],
        specialty: "therapist",
        warnings,
      };
    }
    return {
      level: "home",
      verdict: l("Үйде бақылаңыз: демалыс, су, тыныштық", "Наблюдайте дома: отдых, вода, тишина"),
      reasons: [l("Ауырсыну әдеттегідей басталды", "Боль началась обычно"), l("Қауіп белгілері жоқ", "Опасных признаков нет")],
      specialty: "therapist",
      warnings,
      homeCare: [
        l("Қараңғы, тыныш бөлмеде демалыңыз", "Отдохните в тёмной тихой комнате"),
        l("Су ішіңіз, тамақты өткізбеңіз", "Пейте воду, не пропускайте еду"),
        l("Мүмкін болса, қан қысымын өлшеңіз", "По возможности измерьте давление"),
      ],
    };
  },
};

const cough: Scenario = {
  id: "cough",
  match: /(кашл|кашель|горл|насморк|жөтел|тамағ|мұрын)/,
  questions: () => [
    {
      id: "duration",
      text: l("Жөтел қашаннан бері?", "Сколько длится кашель?"),
      options: [
        o("d1_3", "1–3 күн", "1–3 дня"),
        o("week", "Шамамен бір апта", "Около недели"),
        o("w3", "3 аптадан көп", "Больше 3 недель"),
      ],
    },
    {
      id: "temp",
      text: l("Қызу бар ма?", "Есть температура?"),
      options: [o("none", "Жоқ", "Нет"), o("low", "38,5-ке дейін", "До 38,5"), o("high", "38,5-тен жоғары", "Выше 38,5")],
    },
    {
      id: "danger",
      multi: true,
      text: l("Төмендегілердің бірі бар ма?", "Есть ли что-то из этого?"),
      options: [
        o("breath", "Тыныштықта ентігу, ауа жетпейді", "Одышка в покое, не хватает воздуха", { danger: true }),
        o("blood", "Қақырықта қан бар", "Кровь в мокроте", { urgent: true }),
        o("pain", "Дем алғанда кеуде ауырады", "Боль в груди при дыхании", { urgent: true }),
        o("wheeze", "Дем алғанда ысқырық естіледі", "Свист при дыхании", { urgent: true }),
        NONE,
      ],
    },
  ],
  decide: (c) => {
    const spec: Specialty = c.isChild ? "pediatrician" : "therapist";
    const warnings: L[] = [
      l("тыныштықта ентігу пайда болса", "одышка в покое"),
      l("ерін немесе саусақ ұштары көгерсе", "посинели губы или кончики пальцев"),
      l("қызу 3 күннен артық түспесе", "температура не снижается больше 3 дней"),
    ];
    if (is(c, "danger", "blood", "pain", "wheeze") || (is(c, "temp", "high") && is(c, "duration", "week", "w3"))) {
      return {
        level: "today",
        verdict: c.isChild ? l("Баланы бүгін педиатрға көрсетіңіз", "Покажите ребёнка педиатру сегодня") : l("Бүгін терапевтке қаралыңыз", "Покажитесь терапевту сегодня"),
        reasons: [
          ...(is(c, "danger", "blood") ? [l("Қақырықта қан бар", "Кровь в мокроте")] : []),
          ...(is(c, "danger", "pain", "wheeze") ? [l("Тыныс алу кезінде белгілер бар", "Есть симптомы при дыхании")] : []),
          ...(is(c, "temp", "high") ? [l("Жоғары қызу ұзаққа созылды", "Высокая температура держится долго")] : []),
        ].slice(0, 3),
        specialty: spec,
        warnings,
      };
    }
    if (is(c, "duration", "w3") || is(c, "temp", "high")) {
      return {
        level: "planned",
        verdict: l("Жақын күндері дәрігерге жазылыңыз", "Запишитесь к врачу в ближайшие дни"),
        reasons: [
          is(c, "duration", "w3") ? l("Жөтел 3 аптадан ұзақ", "Кашель дольше 3 недель") : l("Қызу жоғары", "Высокая температура"),
          l("Қауіп белгілері жоқ", "Опасных признаков нет"),
        ],
        specialty: spec,
        warnings,
      };
    }
    return {
      level: "home",
      verdict: l("Үйде бақылаңыз: жылы сусын, ылғалды ауа", "Наблюдайте дома: тёплое питьё, влажный воздух"),
      reasons: [l("Жөтел жақында басталды", "Кашель начался недавно"), l("Қауіп белгілері жоқ", "Опасных признаков нет")],
      specialty: spec,
      warnings,
      homeCare: [
        l("Жылы сусынды жиі ішіңіз", "Чаще пейте тёплое"),
        l("Бөлмені желдетіп, ауаны ылғалдандырыңыз", "Проветривайте и увлажняйте воздух"),
        l("Бір аптада жақсармаса — дәрігерге", "Нет улучшения за неделю — к врачу"),
      ],
    };
  },
};

const generic: Scenario = {
  id: "generic",
  match: /.*/,
  questions: () => [
    DURATION(),
    {
      id: "intensity",
      text: l("Өзіңізді қалай сезінесіз?", "Насколько вам плохо?"),
      options: [
        o("mild", "Аздап мазалайды", "Немного беспокоит"),
        o("moderate", "Әдеттегі істерге кедергі", "Мешает обычным делам"),
        o("strong", "Қатты, жатуға мәжбүрмін", "Сильно, приходится лежать"),
        o("severe", "Өте нашар", "Очень плохо", { urgent: true }),
      ],
    },
    {
      id: "danger",
      multi: true,
      text: l("Төмендегілердің бірі бар ма?", "Есть ли что-то из этого?"),
      options: [
        o("breath", "Тыныс алу қиын", "Трудно дышать", { danger: true }),
        o("weak", "Қатты әлсіздік, тұра алмаймын", "Сильная слабость, не могу встать", { urgent: true }),
        o("fever", "Қызу 39-дан жоғары", "Температура выше 39", { urgent: true }),
        o("rash", "Бет, ерін ісінді немесе бөртпе тез таралуда", "Отёк лица, губ или быстро растущая сыпь", { danger: true }),
        NONE,
      ],
    },
    {
      id: "trend",
      text: l("Жағдай қалай өзгеріп жатыр?", "Как меняется состояние?"),
      options: [o("better", "Жақсарып келеді", "Становится лучше"), o("same", "Өзгермейді", "Не меняется"), o("worse", "Нашарлап барады", "Становится хуже")],
    },
  ],
  decide: (c) => {
    const spec: Specialty = c.isChild ? "pediatrician" : "therapist";
    if (is(c, "danger", "weak", "fever") || is(c, "intensity", "severe")) {
      return {
        level: "today",
        verdict: l("Бүгін дәрігерге қаралыңыз", "Покажитесь врачу сегодня"),
        reasons: [
          ...(is(c, "danger", "weak") ? [l("Қатты әлсіздік", "Сильная слабость")] : []),
          ...(is(c, "danger", "fever") ? [l("Жоғары қызу", "Высокая температура")] : []),
          ...(is(c, "intensity", "severe") ? [l("Жағдай өте нашар", "Очень плохое самочувствие")] : []),
        ],
        specialty: spec,
        warnings: GENERAL_WARN,
      };
    }
    if (is(c, "trend", "worse") || is(c, "duration", "week", "month") || is(c, "intensity", "strong")) {
      return {
        level: "planned",
        verdict: l("Жақын күндері терапевтке жазылыңыз", "Запишитесь к терапевту в ближайшие дни"),
        reasons: [
          is(c, "trend", "worse") ? l("Жағдай нашарлап барады", "Состояние ухудшается") : l("Белгілер ұзаққа созылды", "Симптомы держатся давно"),
          l("Қауіп белгілері жоқ", "Опасных признаков нет"),
        ],
        specialty: spec,
        warnings: GENERAL_WARN,
      };
    }
    return {
      level: "home",
      verdict: l("Үйде бақылаңыз, ертең жағдайды қайта тексеріңіз", "Наблюдайте дома и проверьте самочувствие завтра"),
      reasons: [l("Жағдай тұрақты немесе жақсарып келеді", "Состояние стабильно или улучшается"), l("Қауіп белгілері жоқ", "Опасных признаков нет")],
      specialty: spec,
      warnings: GENERAL_WARN,
      homeCare: [
        l("Демалыңыз, жеткілікті су ішіңіз", "Отдыхайте и пейте достаточно воды"),
        l("Ертең белгілерді қайта тексеріңіз", "Завтра проверьте симптомы ещё раз"),
      ],
    };
  },
};

const SCENARIOS: Scenario[] = [chest, fever, belly, back, headache, cough, generic];

export function pickScenario(complaint: string): Scenario {
  const t = complaint.toLowerCase().replace(/ё/g, "е");
  return SCENARIOS.find((s) => s.match.test(t)) ?? generic;
}

const tx = (v: L, lang: Lang) => v[lang];

function localizeQ(q: QDef, lang: Lang): Question {
  return {
    id: q.id,
    text: tx(q.text, lang),
    hint: q.hint ? tx(q.hint, lang) : undefined,
    multi: q.multi,
    options: q.options.map((op) => ({ id: op.id, label: tx(op.label, lang), danger: op.danger, none: op.none })),
    call103: q.call103?.map((c) => tx(c, lang)),
  };
}

export function emergencyResult(flag: FlagId, lang: Lang, extra: string[] = []): TriageResult {
  const crisis = flag === "crisis";
  return {
    level: "emergency",
    verdict: crisis
      ? lang === "kk"
        ? "Қазір 103 немесе 112-ге қоңырау шалыңыз"
        : "Позвоните 103 или 112 прямо сейчас"
      : lang === "kk"
        ? "Қазір 103-ке қоңырау шалыңыз"
        : "Звоните 103 прямо сейчас",
    reasons: [FLAG_REASON[flag][lang], ...extra].slice(0, 3),
    specialty: "none",
    warningSigns: [],
    homeCare: [],
    source: "redflag",
    flag,
    crisis,
  };
}

/** Проверки безопасности, общие для движка правил и для ИИ. Вызываются ДО любого вывода. */
export function safetyCheck(req: TriageRequest): TriageResult | null {
  const allText = [req.complaint, ...req.answers.flatMap((a) => a.labels)];
  const flag = detectRedFlag(...allText);
  if (flag) return emergencyResult(flag, req.lang);

  const danger = req.answers.filter((a) => a.danger);
  if (danger.length) {
    return emergencyResult(
      "danger_answer",
      req.lang,
      danger.flatMap((a) => a.labels).slice(0, 2),
    );
  }

  // До 3 месяцев любая температура от 37,5 — экстренно.
  const temp = req.answers.find((a) => a.questionId === "temp");
  if (req.patient.age === "infant" && temp && temp.optionIds.some((id) => id !== "lt375")) {
    if (!temp.optionIds.includes("unknown")) return emergencyResult("infant_fever", req.lang);
  }
  return null;
}

/** Повышение уровня для групп риска: до года и 65+. */
function ageFloor(level: Level, age: AgeGroup): Level {
  if ((age === "infant" || age === "baby") && level === "home") return "planned";
  if (age === "senior" && level === "home") return "planned";
  return level;
}

export function runEngine(req: TriageRequest): TriageResponse {
  const safe = safetyCheck(req);
  if (safe) return { type: "result", result: safe };

  const scenario = pickScenario(req.complaint);
  const picks: Picks = Object.fromEntries(req.answers.map((a: Answer) => [a.questionId, a.optionIds]));
  const ctx: Ctx = {
    age: req.patient.age,
    isChild: CHILD.includes(req.patient.age),
    picks,
    complaint: req.complaint,
  };
  const qs = scenario.questions(ctx);
  const next = qs.find((q) => !(q.id in picks));
  if (next) {
    return {
      type: "question",
      question: localizeQ(next, req.lang),
      step: qs.indexOf(next) + 1,
      total: qs.length,
      source: "rules",
    };
  }

  // «urgent»-варианты поднимают уровень минимум до «сегодня».
  const urgentPicked = qs.some((q) => q.options.some((op) => op.urgent && pick(ctx, q.id).includes(op.id)));
  const out = scenario.decide(ctx);
  let level = ageFloor(out.level, ctx.age);
  if (urgentPicked) level = maxLevel(level, "today");

  // Если уровень подняли правила безопасности, вердикт должен совпадать с уровнем.
  let verdict = out.verdict;
  let reasons = out.reasons;
  if (level !== out.level) {
    verdict =
      level === "today"
        ? l("Бүгін дәрігерге қаралыңыз", "Покажитесь врачу сегодня")
        : ctx.isChild
          ? l("Жақын күндері баланы педиатрға көрсетіңіз", "Покажите ребёнка педиатру в ближайшие дни")
          : l("Жақын күндері дәрігерге қаралыңыз", "Покажитесь врачу в ближайшие дни");
    reasons = [
      ctx.age === "senior"
        ? l("65 жастан кейін шекті мәндер қатаңырақ", "После 65 лет пороги срочности строже")
        : ctx.age === "infant" || ctx.age === "baby"
          ? l("Бір жасқа дейін шекті мәндер қатаңырақ", "До года пороги срочности строже")
          : l("Белгіленген белгі бүгін тексеруді қажет етеді", "Отмеченный признак требует осмотра сегодня"),
      ...out.reasons,
    ].slice(0, 3);
  }

  return {
    type: "result",
    result: {
      level,
      verdict: tx(verdict, req.lang),
      reasons: reasons.map((r) => tx(r, req.lang)),
      specialty: out.specialty,
      warningSigns: out.warnings.map((w) => tx(w, req.lang)),
      homeCare: (out.homeCare ?? []).map((h) => tx(h, req.lang)),
      source: "rules",
      ruralSuggested: (req.rural || mentionsRural(req.complaint)) && level !== "home",
    },
  };
}
