import type { HealthProfile, HistoryRecord } from "./types";

/**
 * Сводка для врача кодируется прямо в ссылку (?s=...), чтобы врач открыл её по QR без сервера.
 * TODO(бэкенд): заменить на временную ссылку на 24 часа (POST /api/summaries), см. BACKEND_TODO.md.
 */
export interface SummaryPayload {
  v: 1;
  record?: Pick<HistoryRecord, "createdAt" | "lang" | "complaint" | "patient" | "answers" | "result">;
  profile: HealthProfile;
}

const toB64Url = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64Url = (str: string) => {
  const s = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

export function encodeSummary(p: SummaryPayload): string {
  // Сжимаем: в ссылку не идут длинные тексты рекомендаций для дома.
  const slim: SummaryPayload = p.record
    ? {
        ...p,
        record: {
          ...p.record,
          answers: p.record.answers.map((a) => ({ ...a, optionIds: [] })),
          result: { ...p.record.result, homeCare: [], warningSigns: p.record.result.warningSigns.slice(0, 2) },
        },
      }
    : p;
  return toB64Url(new TextEncoder().encode(JSON.stringify(slim)));
}

export function decodeSummary(s: string): SummaryPayload | null {
  try {
    const v = JSON.parse(new TextDecoder().decode(fromB64Url(s)));
    return v && v.v === 1 ? (v as SummaryPayload) : null;
  } catch {
    return null;
  }
}
