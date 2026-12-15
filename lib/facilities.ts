/**
 * Справочник медучреждений для демо: Байзакский район Жамбылской области.
 * ВНИМАНИЕ: названия сёл реальные, но координаты примерные, а телефоны — образцы.
 * Перед пилотом справочник собирает и проверяет бэкенд-команда (BACKEND_TODO.md).
 */
import type { L } from "./i18n";
import type { Facility, Lang, Level, Specialty, Village } from "./types";

export const VILLAGES: Village[] = [
  {
    id: "kyzylzhuldyz",
    name: { kk: "Қызылжұлдыз", ru: "Кызылжулдыз" },
    lat: 43.305,
    lng: 71.655,
    district: { kk: "Бәйзақ ауданы", ru: "Байзакский район" },
  },
  {
    id: "buryl",
    name: { kk: "Бурыл", ru: "Бурыл" },
    lat: 43.071,
    lng: 71.598,
    district: { kk: "Бәйзақ ауданы", ru: "Байзакский район" },
  },
  {
    id: "zhalgyztobe",
    name: { kk: "Жалғызтөбе", ru: "Жалгызтобе" },
    lat: 43.158,
    lng: 71.432,
    district: { kk: "Бәйзақ ауданы", ru: "Байзакский район" },
  },
  {
    id: "botamoinak",
    name: { kk: "Ботамойнақ", ru: "Ботамойнак" },
    lat: 42.952,
    lng: 71.668,
    district: { kk: "Бәйзақ ауданы", ru: "Байзакский район" },
  },
];

const WEEKDAYS: L = { kk: "Дс–Жм 8:00–17:00", ru: "Пн–Пт 8:00–17:00" };
const AROUND: L = { kk: "Тәулік бойы", ru: "Круглосуточно" };

const fap = (v: Village, dLat: number, dLng: number, n: number): Facility => ({
  id: `fap-${v.id}`,
  kind: "fap",
  name: { kk: `${v.name.kk} ауылының ФАП-ы`, ru: `ФАП с. ${v.name.ru}` },
  village: v.id,
  lat: v.lat + dLat,
  lng: v.lng + dLng,
  phone: `+7 726 000 01 0${n}`,
  hours: WEEKDAYS,
  specialists: [{ specialty: "none" }],
});

export const FACILITIES: Facility[] = [
  ...VILLAGES.map((v, i) => fap(v, 0.002 * (i % 2 ? 1 : -1), 0.003, i + 1)),
  {
    id: "amb-buryl",
    kind: "ambulatory",
    name: { kk: "Бурыл дәрігерлік амбулаториясы", ru: "Врачебная амбулатория с. Бурыл" },
    village: "buryl",
    lat: 43.074,
    lng: 71.603,
    phone: "+7 726 000 02 01",
    hours: { kk: "Дс–Сб 8:00–18:00", ru: "Пн–Сб 8:00–18:00" },
    specialists: [{ specialty: "therapist" }, { specialty: "pediatrician" }],
  },
  {
    id: "crb-sarykemer",
    kind: "crb",
    name: { kk: "Бәйзақ аудандық орталық ауруханасы", ru: "Байзакская ЦРБ" },
    village: "sarykemer",
    lat: 42.998,
    lng: 71.507,
    phone: "+7 726 000 03 00",
    hours: AROUND,
    allDay: true,
    emergencyRoom: true,
    specialists: [
      { specialty: "therapist" },
      { specialty: "pediatrician" },
      { specialty: "surgeon" },
      { specialty: "traumatologist" },
      { specialty: "gynecologist" },
      { specialty: "neurologist", days: { kk: "сейсенбі мен бейсенбі", ru: "вторник и четверг" } },
      { specialty: "cardiologist", days: { kk: "дүйсенбі мен сәрсенбі", ru: "понедельник и среда" } },
      { specialty: "ent", days: { kk: "жұма", ru: "пятница" } },
    ],
  },
  {
    id: "obl-taraz",
    kind: "regional",
    name: { kk: "Облыстық көпбейінді аурухана, Тараз", ru: "Областная многопрофильная больница, Тараз" },
    village: "taraz",
    lat: 42.9,
    lng: 71.366,
    phone: "+7 726 000 04 00",
    hours: AROUND,
    allDay: true,
    emergencyRoom: true,
    specialists: (
      ["therapist", "neurologist", "surgeon", "cardiologist", "ent", "gynecologist", "dermatologist", "traumatologist"] as Specialty[]
    ).map((specialty) => ({ specialty })),
  },
  {
    id: "child-taraz",
    kind: "children",
    name: { kk: "Облыстық балалар ауруханасы, Тараз", ru: "Областная детская больница, Тараз" },
    village: "taraz",
    lat: 42.887,
    lng: 71.395,
    phone: "+7 726 000 05 00",
    hours: AROUND,
    allDay: true,
    emergencyRoom: true,
    specialists: [{ specialty: "pediatrician" }, { specialty: "surgeon" }, { specialty: "neurologist" }],
  },
  {
    id: "pharm-sarykemer",
    kind: "pharmacy",
    name: { kk: "Дәріхана, Сарыкемер", ru: "Аптека, Сарыкемер" },
    village: "sarykemer",
    lat: 42.994,
    lng: 71.512,
    phone: "+7 726 000 06 00",
    hours: { kk: "Күн сайын 8:00–22:00", ru: "Ежедневно 8:00–22:00" },
    specialists: [],
  },
];

export const KIND_LABEL: Record<Facility["kind"], L> = {
  fap: { kk: "ФАП · фельдшер", ru: "ФАП · фельдшер" },
  ambulatory: { kk: "Дәрігерлік амбулатория", ru: "Врачебная амбулатория" },
  crb: { kk: "ОАА · аудан орталығы", ru: "ЦРБ · райцентр" },
  regional: { kk: "Облыстық аурухана", ru: "Областная больница" },
  children: { kk: "Балалар ауруханасы", ru: "Детская больница" },
  pharmacy: { kk: "Дәріхана", ru: "Аптека" },
};

/** Расстояние по прямой, км. */
export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Примерное расстояние по дороге и время в пути (коэффициент извилистости 1,25, 55 км/ч). */
export function roadEstimate(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const km = Math.max(1, Math.round(haversine(a, b) * 1.25));
  const min = Math.max(5, Math.round(((km / 55) * 60) / 5) * 5);
  return { km, min };
}

export const villageById = (id: string) => VILLAGES.find((v) => v.id === id) ?? VILLAGES[0];

export function facilitiesFor(villageId: string) {
  const v = villageById(villageId);
  return FACILITIES.filter((f) => f.kind !== "fap" || f.village === v.id)
    .map((f) => ({ f, ...roadEstimate(v, f) }))
    .sort((a, b) => a.km - b.km);
}

export interface RouteStep {
  title: string;
  text: string;
  meta?: string;
  facilityId?: string;
}

const hasSpec = (f: Facility, s: Specialty) => f.specialists.some((x) => x.specialty === s);

/** Маршрут «по ступенькам»: ФАП → ЦРБ / амбулатория → что взять с собой. */
export function buildRoute(villageId: string, specialty: Specialty, level: Level, lang: Lang, isChild = false): {
  steps: RouteStep[];
  target?: Facility;
  telemed: boolean;
} {
  const v = villageById(villageId);
  const list = facilitiesFor(villageId);
  const k = (x: L) => x[lang];
  const fapItem = list.find((x) => x.f.kind === "fap");
  const bring: RouteStep = {
    title: k({ kk: "Өзіңізбен алыңыз", ru: "Что взять с собой" }),
    text: k({
      kk: "Жеке куәлік, жолдама, дәрілер тізімі, бұрынғы анықтамалар, MedAI қорытындысы",
      ru: "Удостоверение, направление, список лекарств, выписки, сводка MedAI",
    }),
  };

  if (level === "today" || level === "emergency") {
    const er = list.find((x) => x.f.emergencyRoom && (!isChild || x.f.kind !== "regional"));
    const steps: RouteStep[] = [];
    if (er) {
      steps.push({
        title: k({ kk: `Қабылдау бөлімі: ${er.f.name.kk}`, ru: `Приёмный покой: ${er.f.name.ru}` }),
        text: k({ kk: "Бүгін барыңыз, кезек күтпей қабылдайды", ru: "Поезжайте сегодня, там примут без записи" }),
        meta: `${er.km} ${k({ kk: "км", ru: "км" })} · ~${er.min} ${k({ kk: "мин", ru: "мин" })} · ${er.f.phone}`,
        facilityId: er.f.id,
      });
    }
    steps.push({
      title: k({ kk: "Жолда нашарласа — 103", ru: "Если в дороге хуже — 103" }),
      text: k({ kk: "Жедел жәрдем сізді жолда қарсы алады", ru: "Скорая может встретить вас по пути" }),
    });
    steps.push(bring);
    return { steps, target: er?.f, telemed: false };
  }

  const wanted: Specialty = specialty === "none" ? (isChild ? "pediatrician" : "therapist") : specialty;
  const target = list.find((x) => x.f.kind !== "fap" && x.f.kind !== "pharmacy" && hasSpec(x.f, wanted));
  const steps: RouteStep[] = [];
  if (fapItem) {
    steps.push({
      title: k({ kk: "ФАП-тағы фельдшер", ru: "Фельдшер в ФАП" }),
      text: k({
        kk: `${v.name.kk} ауылында: тексеріп, қан қысымын өлшейді, қажет болса жолдама береді`,
        ru: `В вашем селе: осмотрит, измерит давление, при необходимости даст направление`,
      }),
      meta: `${fapItem.km} ${k({ kk: "км", ru: "км" })} · ${k(fapItem.f.hours)}`,
      facilityId: fapItem.f.id,
    });
  }
  if (target) {
    const days = target.f.specialists.find((s) => s.specialty === wanted)?.days;
    const specName = SPEC_SHORT[wanted][lang];
    steps.push({
      title: k({ kk: `${specName}: ${target.f.name.kk}`, ru: `${specName}: ${target.f.name.ru}` }),
      text: days
        ? k({ kk: `Маман ${days.kk} күндері қабылдайды — алдын ала қоңырау шалыңыз`, ru: `Специалист принимает: ${days.ru} — позвоните заранее` })
        : k({ kk: "Тіркеу бөліміне алдын ала қоңырау шалыңыз", ru: "Заранее позвоните в регистратуру" }),
      meta: `${target.km} ${k({ kk: "км", ru: "км" })} · ~${target.min} ${k({ kk: "мин", ru: "мин" })} · ${target.f.phone}`,
      facilityId: target.f.id,
    });
  }
  steps.push(bring);
  return { steps, target: target?.f, telemed: !!target && target.km > 25 };
}

const SPEC_SHORT: Record<Specialty, L> = {
  therapist: { kk: "Терапевт", ru: "Терапевт" },
  pediatrician: { kk: "Педиатр", ru: "Педиатр" },
  neurologist: { kk: "Невролог", ru: "Невролог" },
  surgeon: { kk: "Хирург", ru: "Хирург" },
  cardiologist: { kk: "Кардиолог", ru: "Кардиолог" },
  ent: { kk: "ЛОР", ru: "ЛОР" },
  gynecologist: { kk: "Гинеколог", ru: "Гинеколог" },
  dermatologist: { kk: "Дерматолог", ru: "Дерматолог" },
  traumatologist: { kk: "Травматолог", ru: "Травматолог" },
  none: { kk: "Дәрігер", ru: "Врач" },
};
