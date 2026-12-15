"use client";
import { AnimatePresence, motion, useAnimation, type PanInfo } from "motion/react";
import { ChevronRight, Trash2 } from "lucide-react";
import { LEVEL_KICKER, S } from "@/lib/i18n";
import type { HistoryRecord, Lang } from "@/lib/types";
import { EASE_OUT, formatDate, Ornament } from "./ui";

export default function HistoryScreen({
  lang,
  history,
  onOpen,
  onDelete,
  onStart,
}: {
  lang: Lang;
  history: HistoryRecord[];
  onOpen: (r: HistoryRecord) => void;
  onDelete: (id: string) => void;
  onStart: () => void;
}) {
  return (
    <div className="stack gap-lg page-narrow">
      <div className="stack gap-xs">
        <h1 className="headline-md">{S.historyTitle[lang]}</h1>
        {history.length > 0 && (
          <p className="body-sm muted">{lang === "kk" ? "Жою үшін солға сырғытыңыз" : "Смахните влево, чтобы удалить"}</p>
        )}
      </div>

      {history.length === 0 ? (
        <div className="empty">
          <Ornament />
          <h2 className="headline-sm">{S.historyEmpty[lang]}</h2>
          <p className="body-md muted">{S.historyEmptyText[lang]}</p>
          <button type="button" className="ma-btn ma-btn--primary" onClick={onStart}>
            {S.checkSymptoms[lang]}
          </button>
        </div>
      ) : (
        <motion.ul className="list-plain stack gap-sm" layout>
          <AnimatePresence initial={false}>
            {history.map((r, i) => (
              <HistoryRow key={r.id} i={i} r={r} lang={lang} onOpen={() => onOpen(r)} onDelete={() => onDelete(r.id)} />
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}

function HistoryRow({ r, i, lang, onOpen, onDelete }: { r: HistoryRecord; i: number; lang: Lang; onOpen: () => void; onDelete: () => void }) {
  const controls = useAnimation();
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -110 || info.velocity.x < -600) {
      controls.start({ x: "-100%", transition: { duration: 0.2 } }).then(onDelete);
    } else controls.start({ x: 0, transition: { type: "spring", stiffness: 500, damping: 35 } });
  };
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.04, duration: 0.3, ease: EASE_OUT } }}
      exit={{ opacity: 0, height: 0, marginTop: 0, transition: { duration: 0.22 } }}
      className="hist-item"
    >
      <div className="hist-del" aria-hidden="true">
        <Trash2 size={20} />
        {S.deleteRecord[lang]}
      </div>
      <motion.button
        type="button"
        className="hist-row"
        drag="x"
        dragConstraints={{ left: -160, right: 0 }}
        dragElastic={{ left: 0.4, right: 0 }}
        dragDirectionLock
        animate={controls}
        onDragEnd={onDragEnd}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Delete" || e.key === "Backspace") onDelete();
        }}
      >
        <span className={`band-${r.result.level}`} />
        <span className="hist-row__body">
          <span className={`label-caps ink-${r.result.level}`}>{LEVEL_KICKER[r.result.level][lang]}</span>
          <span className="label-lg">{r.result.verdict}</span>
          <span className="body-sm muted">
            «{r.complaint}» · {formatDate(r.createdAt, lang)}
          </span>
        </span>
        <span className="hist-row__go">
          <ChevronRight aria-hidden="true" />
        </span>
      </motion.button>
    </motion.li>
  );
}
