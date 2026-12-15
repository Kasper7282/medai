"use client";
import { motion } from "motion/react";
import { S } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { MarkFelt } from "./ui";

export function LangSwitch({ lang, onLang, id = "hdr" }: { lang: Lang; onLang: (l: Lang) => void; id?: string }) {
  return (
    <div className="ma-lang" role="group" aria-label={S.language[lang]}>
      {(["kk", "ru"] as Lang[]).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => onLang(l)} lang={l}>
          {lang === l && (
            <motion.span layoutId={`lang-pill-${id}`} className="lang-pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
          )}
          {l === "kk" ? "Қаз" : "Рус"}
        </button>
      ))}
    </div>
  );
}

/** Шапка: знак, Қаз / Рус и SOS. SOS не анимируется и ничем не перекрывается. */
export default function AppHeader({
  lang,
  onLang,
  onSos,
  onHome,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
  onSos: () => void;
  onHome?: () => void;
}) {
  return (
    <div className="ma-header">
      <button type="button" className="ma-header__mark" onClick={onHome} aria-label="MedAI">
        <MarkFelt />
        MedAI
      </button>
      <LangSwitch lang={lang} onLang={onLang} />
      <a
        className="ma-sos"
        href="tel:103"
        aria-label={S.sosAria[lang]}
        onClick={(e) => {
          // На экране SOS — крупная кнопка 103, инструкции и геолокация. Сам звонок — оттуда.
          e.preventDefault();
          onSos();
        }}
      >
        SOS
      </a>
    </div>
  );
}
