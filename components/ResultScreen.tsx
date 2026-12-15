"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CalendarDays, ChevronDown, Clock, FileText, House, Info, RotateCcw, Route, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";
import { useRef, useState } from "react";
import { CHILD_AGES, LEVEL_KICKER, S, SPECIALTY } from "@/lib/i18n";
import type { HistoryRecord, Lang } from "@/lib/types";
import type { NearbyIntent } from "./App";
import AppHeader from "./AppHeader";
import { Call103Block } from "./TriageFlow";
import { EASE_OUT, formatDate, listItem, listParent } from "./ui";

const LEVEL_ICON = { today: Clock, planned: CalendarDays, home: House } as const;

/**
 * Результат: вердикт → «почему» → «звоните 103, если» → действия → дисклеймер.
 * Карточка вердикта НЕ анимируется (правило дизайн-системы), остальное появляется по очереди ниже неё.
 */
export default function ResultScreen({
  lang,
  record,
  rural,
  onClose,
  onRoute,
  onSummary,
  onNew,
  onLang,
  onSos,
}: {
  lang: Lang;
  record: HistoryRecord;
  rural: boolean;
  onClose: () => void;
  onRoute: (i: NearbyIntent) => void;
  onSummary: () => void;
  onNew: () => void;
  onLang: (l: Lang) => void;
  onSos: () => void;
}) {
  const r = record.result;
  const level = r.level === "emergency" ? "today" : r.level; // экстренный уровень показывается отдельным экраном
  const Icon = LEVEL_ICON[level];
  const isChild = CHILD_AGES.includes(record.patient.age);
  const [homeOpen, setHomeOpen] = useState(false);
  const homeRef = useRef<HTMLDivElement>(null);
  const intent: NearbyIntent = { specialty: r.specialty, level: r.level, isChild };
  const showRural = rural || r.ruralSuggested;

  const primary =
    level === "home"
      ? {
          label: S.whatToDoHome[lang],
          onClick: () => {
            setHomeOpen(true);
            setTimeout(() => homeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
          },
        }
      : level === "today"
        ? { label: lang === "kk" ? "Жақын қабылдау бөлімін табу" : "Найти приёмный покой рядом", onClick: () => onRoute(intent) }
        : { label: showRural ? S.routeToDoctor[lang] : lang === "kk" ? "Жақын дәрігерді табу" : "Найти врача рядом", onClick: () => onRoute(intent) };

  return (
    <motion.div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={LEVEL_KICKER[r.level][lang]}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.2 }}
    >
      <div className="overlay__col">
        <div className="app-head">
          <AppHeader lang={lang} onLang={onLang} onSos={onSos} />
        </div>
        <div className="topbar">
          <button type="button" className="icon-btn" onClick={onClose} aria-label={S.back[lang]}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <span className="topbar__title body-sm muted">{formatDate(record.createdAt, lang)}</span>
        </div>

        <div className="flow-body" style={{ gap: "var(--spacing-xl)" }}>
          {/* 1. Вердикт — первым и без анимации */}
          <section className={`ma-verdict ma-verdict--${level}`} aria-live="polite">
            <div className="ma-verdict__body">
              <Icon className="ma-icon" aria-hidden="true" />
              <span className="label-caps">{LEVEL_KICKER[level][lang]}</span>
              <h1 className="headline-lg ma-verdict__title">{r.verdict}</h1>
              <button type="button" className="ma-btn ma-btn--primary ma-btn--block" onClick={primary.onClick}>
                {primary.label}
              </button>
            </div>
          </section>

          <motion.div className="stack gap-xl" variants={listParent} initial="hidden" animate="show">
            {/* 2. Почему так */}
            <motion.section variants={listItem} className="result-sec">
              <h2 className="headline-sm">{S.why[lang]}</h2>
              <ul className="bullets body-md">
                {r.reasons.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </motion.section>

            {/* 3. Звоните 103, если… */}
            {r.warningSigns.length > 0 && (
              <motion.section variants={listItem}>
                <Call103Block lang={lang} items={r.warningSigns} />
              </motion.section>
            )}

            {/* 4. К какому врачу */}
            {r.specialty !== "none" && (
              <motion.section variants={listItem} className="ma-card doctor-card">
                <Stethoscope className="ma-icon primary-text" aria-hidden="true" />
                <div className="stack gap-xs">
                  <span className="body-sm muted">{S.whichDoctor[lang]}</span>
                  <span className="label-lg">{SPECIALTY[r.specialty][lang]}</span>
                  {!["therapist", "pediatrician"].includes(r.specialty) && level !== "today" && (
                    <span className="body-sm muted">
                      {lang === "kk"
                        ? "Тар маманға тегін — емханадағы терапевт немесе ЖПД жолдамасымен."
                        : "К узкому специалисту бесплатно — по направлению терапевта или ВОП в вашей поликлинике."}
                    </span>
                  )}
                </div>
              </motion.section>
            )}

            {/* Сельский помощник */}
            {showRural && level !== "home" && (
              <motion.section variants={listItem}>
                <motion.button type="button" className="rural-card" onClick={() => onRoute(intent)} whileTap={{ scale: 0.99 }}>
                  <span className="rural-card__felt">
                    <Route size={28} aria-hidden="true" />
                  </span>
                  <span className="rural-card__body">
                    <span className="headline-sm">{S.ruralTitle[lang]}</span>
                    <span className="body-sm muted">
                      {lang === "kk" ? "ФАП → ОАА: картадағы бағыт пен қадамдар" : "ФАП → ЦРБ: маршрут на карте по шагам"}
                    </span>
                  </span>
                  <span className="rural-card__go">
                    <ChevronDown style={{ transform: "rotate(-90deg)" }} aria-hidden="true" />
                  </span>
                </motion.button>
              </motion.section>
            )}

            {/* Что делать дома */}
            {r.homeCare.length > 0 && (
              <motion.section variants={listItem} className="disclosure" ref={homeRef}>
                <button type="button" aria-expanded={homeOpen} onClick={() => setHomeOpen((o) => !o)}>
                  {S.whatToDoHome[lang]}
                  <motion.span animate={{ rotate: homeOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown aria-hidden="true" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {homeOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.26, ease: EASE_OUT }}
                      style={{ overflow: "hidden" }}
                    >
                      <ul className="bullets body-md disclosure__body" style={{ paddingLeft: 36 }}>
                        {r.homeCare.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            )}

            {/* 5. Второстепенные действия */}
            <motion.section variants={listItem} className="stack gap-sm">
              <button type="button" className="ma-btn ma-btn--secondary ma-btn--block" onClick={onSummary}>
                <FileText size={20} aria-hidden="true" />
                {S.doctorSummary[lang]}
              </button>
              <button type="button" className="ma-btn ma-btn--secondary ma-btn--block" onClick={onNew}>
                <RotateCcw size={20} aria-hidden="true" />
                {S.newCheck[lang]}
              </button>
            </motion.section>

            {/* 6. Источник и дисклеймер */}
            <motion.section variants={listItem} className="stack gap-sm">
              <span className="source-line">
                {r.source === "ai" ? <Sparkles size={18} aria-hidden="true" /> : <ShieldCheck size={18} aria-hidden="true" />}
                {r.source === "ai" ? S.sourceAi[lang] : r.source === "redflag" ? S.sourceFlag[lang] : S.sourceRules[lang]}
              </span>
              <span className="source-line">
                <Info size={18} aria-hidden="true" />
                {S.notDiagnosis[lang]}
              </span>
            </motion.section>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
