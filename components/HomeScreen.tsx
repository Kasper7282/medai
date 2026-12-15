"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronRight, Mic, Route } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { DEMO_SCENARIOS, LEVEL_KICKER, QUICK_CHIPS, S } from "@/lib/i18n";
import { useSpeech } from "@/lib/speech";
import type { HistoryRecord, Lang } from "@/lib/types";
import { EASE_OUT, formatDate, listItem, listParent } from "./ui";

export default function HomeScreen({
  lang,
  draft,
  setDraft,
  last,
  onStart,
  onDemo,
  onRural,
  onOpenRecord,
}: {
  lang: Lang;
  draft: string;
  setDraft: (s: string) => void;
  last?: HistoryRecord;
  onStart: (complaint: string) => void;
  onDemo: (text: string, lang: Lang) => void;
  onRural: () => void;
  onOpenRecord: (r: HistoryRecord) => void;
}) {
  const [night, setNight] = useState(false);
  useEffect(() => {
    const h = new Date().getHours();
    setNight(h >= 22 || h < 5);
  }, []);
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.origin), []);
  const speech = useSpeech(lang, setDraft);
  const canStart = draft.trim().length > 1;

  return (
    <motion.div className="stack gap-xl home" variants={listParent} initial="hidden" animate="show">
      <div className="felt-strip" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <motion.i
            key={i}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, delay: 0.05 + i * 0.08, ease: EASE_OUT }}
          />
        ))}
      </div>

      <div className="home-cols">
        <div className="home-main">
          <motion.section variants={listItem} className="o-1 stack gap-md" aria-labelledby="ask">
            <div className="stack gap-xs">
              <p className="body-md muted">{night ? S.helloNight[lang] : S.hello[lang]}</p>
              <h1 id="ask" className="hero-title">
                {S.whatWorries[lang]}
              </h1>
            </div>

            <form
              className="stack gap-md"
              onSubmit={(e) => {
                e.preventDefault();
                if (canStart) onStart(draft.trim());
              }}
            >
              <div className="symptom-box">
                <label htmlFor="complaint" className="sr-only">
                  {S.whatWorries[lang]}
                </label>
                <textarea
                  id="complaint"
                  rows={3}
                  value={draft}
                  placeholder={speech.listening ? S.listening[lang] : S.describePh[lang]}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (canStart) onStart(draft.trim());
                    }
                  }}
                />
                {speech.supported && (
                  <motion.button
                    type="button"
                    className="ma-mic"
                    aria-label={speech.listening ? S.listening[lang] : S.mic[lang]}
                    aria-pressed={speech.listening}
                    onClick={() => (speech.listening ? speech.stop() : speech.start())}
                    whileTap={{ scale: 0.9 }}
                  >
                    {speech.listening ? <MicWave /> : <Mic className="ma-icon" aria-hidden="true" />}
                  </motion.button>
                )}
              </div>

              <div className="ma-chips" role="list" aria-label={S.quick[lang]}>
                {QUICK_CHIPS.map((c, i) => (
                  <motion.button
                    key={c.id}
                    type="button"
                    role="listitem"
                    className="ma-chip"
                    aria-pressed={draft === c.text[lang]}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.05, duration: 0.3, ease: EASE_OUT }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setDraft(c.text[lang])}
                  >
                    {c.label[lang]}
                  </motion.button>
                ))}
              </div>

              <motion.button
                type="submit"
                className="ma-btn ma-btn--primary ma-btn--block"
                disabled={!canStart}
                whileTap={canStart ? { scale: 0.98 } : undefined}
              >
                {S.check[lang]}
                <AnimatePresence>
                  {canStart && (
                    <motion.span initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}>
                      <ArrowRight size={20} aria-hidden="true" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </form>
          </motion.section>
          <motion.section variants={listItem} className="o-5 stack gap-sm">
            <div className="section-title">
              <h2 className="headline-sm">{lang === "kk" ? "Қазылар алқасына арналған демо" : "Демо для жюри"}</h2>
              <span className="body-sm muted">3 × 1 {lang === "kk" ? "мин" : "мин"}</span>
            </div>
            <div className="ma-card" style={{ padding: 0 }}>
              {DEMO_SCENARIOS.map((d) => (
                <motion.button key={d.id} type="button" className="demo-row" whileTap={{ scale: 0.99 }} onClick={() => onDemo(d.text, d.lang)}>
                  <span className="lang-tag">{d.lang === "kk" ? "ҚАЗ" : "РУС"}</span>
                  <span className="stack">
                    <span className="label-lg" lang={d.lang}>
                      «{d.text}»
                    </span>
                  </span>
                  <ChevronRight className="muted" aria-hidden="true" />
                </motion.button>
              ))}
            </div>
          </motion.section>
          <motion.p variants={listItem} className="o-6 body-sm muted">
            {S.notDiagnosis[lang]}
          </motion.p>
        </div>
        <div className="home-side">
          {last && (
            <motion.section variants={listItem} className="o-2 stack gap-sm">
              <h2 className="headline-sm">{S.lastCheck[lang]}</h2>
              <motion.button type="button" className="last-card" onClick={() => onOpenRecord(last)} whileTap={{ scale: 0.99 }}>
                <span className={`last-card__band band-${last.result.level}`} />
                <span className="last-card__body">
                  <span className={`label-caps ink-${last.result.level}`}>{LEVEL_KICKER[last.result.level][lang]}</span>
                  <span className="label-lg">{last.result.verdict}</span>
                  <span className="body-sm muted">
                    {last.complaint} · {formatDate(last.createdAt, lang)}
                  </span>
                </span>
                <span className="hist-row__go">
                  <ChevronRight aria-hidden="true" />
                </span>
              </motion.button>
            </motion.section>
          )}
          <motion.section variants={listItem} className="o-3">
            <motion.button type="button" className="rural-card" onClick={onRural} whileTap={{ scale: 0.99 }} whileHover={{ y: -2 }}>
              <span className="rural-card__felt">
                <Route size={28} aria-hidden="true" />
              </span>
              <span className="rural-card__body">
                <span className="headline-sm">{S.ruralTitle[lang]}</span>
                <span className="body-sm muted">{S.ruralText[lang]}</span>
              </span>
              <span className="rural-card__go">
                <ChevronRight aria-hidden="true" />
              </span>
            </motion.button>
          </motion.section>
          <motion.section variants={listItem} className="o-4 stack gap-md">
            <h2 className="headline-sm">{S.howItWorks[lang]}</h2>
            <div className="steps3">
              {[
                [S.step1, S.step1d],
                [S.step2, S.step2d],
                [S.step3, S.step3d],
              ].map(([t, d], i) => (
                <div key={i}>
                  <span className="figure-md">0{i + 1}</span>
                  <span className="label-lg">{t[lang]}</span>
                  <span className="body-sm muted">{d[lang]}</span>
                </div>
              ))}
            </div>
          </motion.section>
          <motion.section variants={listItem} className="phone-qr desk-only">
            {url && <QRCodeSVG value={url} size={88} bgColor="#fdfaf4" fgColor="#271d17" />}
            <span className="stack gap-xs">
              <span className="label-lg">{S.openOnPhone[lang]}</span>
              <span className="body-sm muted">{lang === "kk" ? "Камераны QR-кодқа бағыттаңыз" : "Наведите камеру на QR-код"}</span>
            </span>
          </motion.section>
        </div>
      </div>
    </motion.div>
  );
}

function MicWave() {
  return (
    <span className="mic-wave" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <motion.i
          key={i}
          animate={{ height: [6, 20, 8, 16, 6] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}
