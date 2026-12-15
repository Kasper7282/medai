export type Lang = "kk" | "ru";

/** Четыре уровня срочности. Порядок важен: чем больше индекс, тем срочнее. */
export type Level = "home" | "planned" | "today" | "emergency";
export const LEVEL_ORDER: Level[] = ["home", "planned", "today", "emergency"];
export const maxLevel = (a: Level, b: Level): Level =>
  LEVEL_ORDER.indexOf(a) >= LEVEL_ORDER.indexOf(b) ? a : b;

export type Who = "self" | "child" | "other";
export type AgeGroup = "infant" | "baby" | "child" | "teen" | "adult" | "middle" | "senior";

export type Specialty =
  | "therapist"
  | "pediatrician"
  | "neurologist"
  | "surgeon"
  | "cardiologist"
  | "ent"
  | "gynecologist"
  | "dermatologist"
  | "traumatologist"
  | "none";

export interface Patient {
  who: Who;
  age: AgeGroup;
  sex?: "f" | "m";
  pregnant?: boolean;
}

export interface Option {
  id: string;
  label: string;
  /** Опасный признак: выбор этого варианта сразу ведёт на экран 103. */
  danger?: boolean;
  /** Вариант «ничего из этого» в списке с множественным выбором. */
  none?: boolean;
}

export interface Question {
  id: string;
  text: string;
  hint?: string;
  options: Option[];
  multi?: boolean;
  /** Признаки, при которых звонить 103, — показываются внизу экрана вопроса. */
  call103?: string[];
}

export interface Answer {
  questionId: string;
  question: string;
  optionIds: string[];
  labels: string[];
  danger?: boolean;
}

export interface HealthProfile {
  bloodType?: string;
  allergies: string[];
  chronic: string[];
  meds: string[];
}

export interface TriageRequest {
  lang: Lang;
  complaint: string;
  patient: Patient;
  answers: Answer[];
  profile?: HealthProfile;
  rural?: boolean;
}

export interface TriageResult {
  level: Level;
  verdict: string;
  reasons: string[];
  specialty: Specialty;
  warningSigns: string[];
  homeCare: string[];
  /** Откуда вывод: красный флаг в коде, правила или ИИ. */
  source: "redflag" | "rules" | "ai";
  flag?: string;
  ruralSuggested?: boolean;
  crisis?: boolean;
}

export type TriageResponse =
  | { type: "question"; question: Question; step: number; total: number; source: "rules" | "ai" }
  | { type: "result"; result: TriageResult };

export interface HistoryRecord {
  id: string;
  createdAt: number;
  lang: Lang;
  complaint: string;
  patient: Patient;
  answers: Answer[];
  result: TriageResult;
}

export type FacilityKind = "fap" | "ambulatory" | "crb" | "regional" | "children" | "pharmacy";

export interface Facility {
  id: string;
  kind: FacilityKind;
  name: { kk: string; ru: string };
  village: string;
  lat: number;
  lng: number;
  phone: string;
  hours: { kk: string; ru: string };
  allDay?: boolean;
  emergencyRoom?: boolean;
  specialists: { specialty: Specialty; days?: { kk: string; ru: string } }[];
}

export interface Village {
  id: string;
  name: { kk: string; ru: string };
  lat: number;
  lng: number;
  district: { kk: string; ru: string };
}
