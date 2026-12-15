"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useState } from "react";
import { S } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { EASE_OUT, FeltBand } from "./ui";

/** Заставка и онбординг: язык (первым, до всего) → дисклеймер и согласие. */
export default function Splash({ lang, onLang, onDone }: { lang: Lang; onLang: (l: Lang) => void; onDone: () => void }) {
  const [step, setStep] = useState<0 | 1>(0);
  const [agree, setAgree] = useState(false);

  return (
    <motion.div className="splash" exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.35, ease: EASE_OUT }}>
      <div className="splash__col">
        <FeltBand horns className="splash__band" />
        <div className="splash__body">
          <motion.div
            className="stack gap-sm"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35, ease: EASE_OUT }}
          >
            <h1 className="splash__title">MedAI</h1>
            <p className="body-lg">{S.tagline[lang]}</p>
            <p className="body-sm muted">{S.taglineLong[lang]}</p>
          </motion.div>

          <AnimatePresence mode="wait" initial={false}>
            {step === 0 ? (
              <motion.div
                key="lang"
                className="stack gap-md"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0, transition: { delay: 0.55, duration: 0.3, ease: EASE_OUT } }}
                exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
              >
                <p className="label-lg">
                  <span lang="kk">Тілді таңдаңыз</span> · <span lang="ru">Выберите язык</span>
                </p>
                <div className="lang-choice">
                  {(
                    [
                      ["kk", "Қазақша", "Kazakh"],
                      ["ru", "Русский", "Russian"],
                    ] as const
                  ).map(([l, name, sub]) => (
                    <motion.button
                      key={l}
                      type="button"
                      lang={l}
                      className="ma-tile"
                      aria-pressed={lang === l}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        onLang(l);
                        setStep(1);
                      }}
                    >
                      <span className="headline-sm">{name}</span>
                      <span className="body-sm muted">{sub}</span>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="consent"
                className="stack gap-md"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
              >
                <h2 className="headline-md">{S.disclaimerTitle[lang]}</h2>
                <p className="body-md">{S.disclaimerText[lang]}</p>
                <div
                  className="check-row"
                  role="checkbox"
                  aria-checked={agree}
                  tabIndex={0}
                  data-on={agree}
                  onClick={() => setAgree((a) => !a)}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault();
                      setAgree((a) => !a);
                    }
                  }}
                >
                  <span className="check-box">
                    <AnimatePresence>
                      {agree && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 26 }}>
                          <Check size={18} strokeWidth={3} aria-hidden="true" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <span className="body-md">{S.disclaimerAgree[lang]}</span>
                </div>
                <div className="row gap-sm">
                  <button type="button" className="ma-btn ma-btn--secondary" onClick={() => setStep(0)}>
                    {S.back[lang]}
                  </button>
                  <motion.button
                    type="button"
                    className="ma-btn ma-btn--primary"
                    style={{ flex: 1 }}
                    disabled={!agree}
                    onClick={onDone}
                    whileTap={agree ? { scale: 0.98 } : undefined}
                  >
                    {S.start[lang]}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
