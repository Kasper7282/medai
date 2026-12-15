"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, TriangleAlert, WifiOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { askTriage } from "@/lib/api";
import { ADULT_AGES, AGE, CHILD_AGES, S, WHO } from "@/lib/i18n";
import { mentionsRural } from "@/lib/triage/redflags";
import { uid } from "@/lib/store";
import type { AgeGroup, Answer, HealthProfile, HistoryRecord, Lang, Patient, Question, Who } from "@/lib/types";
import AppHeader from "./AppHeader";
import { EASE_OUT, ThinkingDots } from "./ui";

type Asked = { question: Question; step: number; total: number };
type Phase = "who" | "age" | "q" | "loading";

const PRE_STEPS = 2;

export default function TriageFlow({
  lang,
  complaint,
  profile,
  rural,
  onClose,
  onDone,
  onLang,
  onSos,
}: {
  lang: Lang;
  complaint: string;
  profile: HealthProfile;
  rural: boolean;
  onClose: () => void;
  onDone: (r: HistoryRecord) => void;
  onLang: (l: Lang) => void;
  onSos: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("who");
  const [dir, setDir] = useState(1);
  const [who, setWho] = useState<Who | null>(null);
  const [age, setAge] = useState<AgeGroup | null>(null);
  const [stack, setStack] = useState<Asked[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [offline, setOffline] = useState(false);
  const busy = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);

  const current = stack[stack.length - 1];
  const total = PRE_STEPS + (current?.total ?? 4);
  const done =
    phase === "who" ? 0 : phase === "age" ? 1 : PRE_STEPS + Math.max(0, (current?.step ?? 1) - 1) + (phase === "loading" ? 1 : 0);
  const progress = Math.min(1, done / total);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase, stack.length]);

  async function fetchNext(nextAnswers: Answer[], patient: Patient) {
    if (busy.current) return;
    busy.current = true;
    setPhase("loading");
    const { res, offline: off } = await askTriage({
      lang,
      complaint,
      patient,
      answers: nextAnswers,
      profile,
      rural: rural || mentionsRural(complaint),
    });
    busy.current = false;
    setOffline(off);
    if (res.type === "result") {
      onDone({ id: uid(), createdAt: Date.now(), lang, complaint, patient, answers: nextAnswers, result: res.result });
      return;
    }
    // ИИ отвалился посреди опроса — правила начинают свои вопросы с чистого листа.
    const restarted = res.source === "rules" && nextAnswers[0]?.questionId.startsWith("ai_");
    if (restarted) {
      setAnswers([]);
      setStack([{ question: res.question, step: res.step, total: res.total }]);
    } else {
      setAnswers(nextAnswers);
      setStack((s) => [...s, { question: res.question, step: res.step, total: res.total }]);
    }
    setSelected([]);
    setPhase("q");
  }

  const patientNow = (a: AgeGroup = age!): Patient => ({ who: who ?? "self", age: a });

  function chooseWho(w: Who) {
    setWho(w);
    setDir(1);
    setTimeout(() => setPhase("age"), 160);
  }
  function chooseAge(a: AgeGroup) {
    setAge(a);
    setDir(1);
    setTimeout(() => fetchNext([], patientNow(a)), 160);
  }

  function submit(ids: string[]) {
    if (!current || !ids.length) return;
    const q = current.question;
    const opts = q.options.filter((o) => ids.includes(o.id));
    const ans: Answer = {
      questionId: q.id,
      question: q.text,
      optionIds: ids,
      labels: opts.map((o) => o.label),
      danger: opts.some((o) => o.danger),
    };
    setDir(1);
    fetchNext([...answers, ans], patientNow());
  }

  function pickOption(id: string) {
    if (!current || phase !== "q") return;
    const q = current.question;
    if (q.multi) {
      const opt = q.options.find((o) => o.id === id);
      setSelected((sel) => {
        if (opt?.none) return sel.includes(id) ? [] : [id];
        const noneIds = q.options.filter((o) => o.none).map((o) => o.id);
        const base = sel.filter((x) => !noneIds.includes(x));
        return base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
      });
    } else {
      setSelected([id]);
      setTimeout(() => submit([id]), 200);
    }
  }

  function back() {
    setDir(-1);
    if (phase === "loading") return;
    if (phase === "q" && stack.length > 1) {
      const prevAnswer = answers[answers.length - 1];
      setStack((s) => s.slice(0, -1));
      setAnswers((a) => a.slice(0, -1));
      setSelected(prevAnswer?.optionIds ?? []);
      return;
    }
    if (phase === "q") {
      setStack([]);
      setAnswers([]);
      setSelected([]);
      setPhase("age");
      return;
    }
    if (phase === "age") return setPhase("who");
    onClose();
  }

  const call103 =
    current?.question.call103?.length && phase === "q"
      ? current.question.call103
      : [
          lang === "kk" ? "тыныс алу қиындаса" : "стало трудно дышать",
          lang === "kk" ? "есінен танса немесе құрысу басталса" : "потеря сознания или судороги",
        ];

  const stepKey = phase === "q" ? `q-${current?.question.id}-${stack.length}` : phase;
  const ageOptions = who === "child" ? CHILD_AGES : ADULT_AGES;

  return (
    <motion.div
      className="overlay"
      ref={scroller}
      role="dialog"
      aria-modal="true"
      aria-label={S.whatWorries[lang]}
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
    >
      <div className="overlay__col">
        <div className="app-head">
          <AppHeader lang={lang} onLang={onLang} onSos={onSos} />
        </div>
        <div className="topbar">
          <button type="button" className="icon-btn" onClick={back} aria-label={S.back[lang]}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <div className="topbar__title">
            <div className="ma-progress" aria-label={`${Math.round(progress * 100)}%`}>
              <div className="ma-progress__track">
                <motion.div
                  className="ma-progress__fill"
                  initial={false}
                  animate={{ scaleX: Math.max(0.04, progress) }}
                  transition={{ type: "spring", stiffness: 120, damping: 20 }}
                />
              </div>
              <span className="ma-progress__count figure-md" style={{ fontWeight: 400, fontSize: 15 }}>
                {Math.min(done + 1, total)} / {total}
              </span>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={S.close[lang]}>
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="flow-body">
          <p className="body-sm muted" style={{ marginTop: -4 }}>
            «{complaint}»
          </p>
          {offline && (
            <motion.div className="offline-note" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}>
              <WifiOff size={18} aria-hidden="true" />
              {S.offlineNote[lang]}
            </motion.div>
          )}

          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={stepKey}
              className="flow-q"
              custom={dir}
              initial={{ opacity: 0, x: dir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -24 }}
              transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
            >
              {phase === "who" && (
                <QuestionBlock title={S.whoFor[lang]} hint={S.whoHint[lang]}>
                  {(Object.keys(WHO) as Who[]).map((w, i) => (
                    <Tile key={w} i={i} pressed={who === w} onClick={() => chooseWho(w)}>
                      {WHO[w][lang]}
                    </Tile>
                  ))}
                </QuestionBlock>
              )}

              {phase === "age" && (
                <QuestionBlock title={who === "child" ? S.childAgeQ[lang] : S.ageQ[lang]}>
                  {ageOptions.map((a, i) => (
                    <Tile key={a} i={i} pressed={age === a} onClick={() => chooseAge(a)}>
                      {AGE[a][lang]}
                    </Tile>
                  ))}
                </QuestionBlock>
              )}

              {phase === "loading" && (
                <div className="stack gap-lg" aria-busy="true">
                  <ThinkingDots label={S.thinking[lang]} />
                  <div className="ma-tiles">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="ma-tile"
                        style={{ cursor: "default" }}
                        animate={{ opacity: [0.45, 0.9, 0.45] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }}
                      >
                        <span style={{ display: "block", height: 12, width: `${60 - i * 12}%`, background: "var(--border)", borderRadius: 3 }} />
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {phase === "q" && current && (
                <QuestionBlock title={current.question.text} hint={current.question.hint}>
                  {current.question.options.map((o, i) => (
                    <Tile key={o.id} i={i} pressed={selected.includes(o.id)} onClick={() => pickOption(o.id)}>
                      {o.label}
                    </Tile>
                  ))}
                </QuestionBlock>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flow-foot">
          <AnimatePresence>
            {phase === "q" && current?.question.multi && (
              <motion.button
                type="button"
                className="ma-btn ma-btn--primary ma-btn--block"
                disabled={!selected.length}
                onClick={() => submit(selected)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                whileTap={{ scale: 0.98 }}
              >
                {S.next[lang]}
              </motion.button>
            )}
          </AnimatePresence>
          <Call103Block lang={lang} items={call103} />
        </div>
      </div>
    </motion.div>
  );
}

function QuestionBlock({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <>
      <div className="stack gap-sm">
        <h2 className="headline-md">{title}</h2>
        {hint && <p className="body-sm muted">{hint}</p>}
      </div>
      <div className="ma-tiles">{children}</div>
    </>
  );
}

function Tile({ i, pressed, onClick, children }: { i: number; pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      className="ma-tile"
      aria-pressed={pressed}
      onClick={onClick}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.04 * i + 0.05, duration: 0.24, ease: EASE_OUT }}
      whileTap={{ scale: 0.985 }}
    >
      <span>{children}</span>
      <AnimatePresence>
        {pressed && (
          <motion.span
            className="tile-check"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
          >
            <Check className="tile-check" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export function Call103Block({ lang, items }: { lang: Lang; items: string[] }) {
  return (
    <div className="ma-criteria" role="note">
      <p className="ma-criteria__head label-lg">
        <TriangleAlert className="ma-icon" aria-hidden="true" />
        {S.call103If[lang]}
      </p>
      <ul className="body-md">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="body-sm" style={{ marginTop: 8 }}>
        <a href="tel:103">{lang === "kk" ? "103-ке қоңырау шалу" : "Позвонить 103"}</a>
      </p>
    </div>
  );
}
