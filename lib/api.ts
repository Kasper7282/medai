"use client";
import { runEngine, safetyCheck } from "./triage/engine";
import type { TriageRequest, TriageResponse } from "./types";

/**
 * Запрос к /api/triage. Если сети нет или сервер не ответил за 30 с —
 * тот же движок правил работает прямо в браузере (офлайн-режим).
 */
export async function askTriage(req: TriageRequest): Promise<{ res: TriageResponse; offline: boolean }> {
  // Красные флаги проверяем локально и мгновенно — экран 103 не ждёт сети.
  const safe = safetyCheck(req);
  if (safe) return { res: { type: "result", result: safe }, offline: false };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30_000);
  try {
    const r = await fetch("/api/triage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(String(r.status));
    return { res: (await r.json()) as TriageResponse, offline: false };
  } catch {
    const startedWithAi = req.answers[0]?.questionId.startsWith("ai_");
    return { res: runEngine(startedWithAi ? { ...req, answers: [] } : req), offline: true };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHealth(): Promise<{ ai: boolean; model: string | null } | null> {
  try {
    const r = await fetch("/api/health", { cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}
