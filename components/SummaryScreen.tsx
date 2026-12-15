"use client";
import { motion } from "motion/react";
import { ArrowLeft, Printer, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { AGE, LEVEL_KICKER, S, SPECIALTY, WHO } from "@/lib/i18n";
import { encodeSummary, type SummaryPayload } from "@/lib/summary";
import type { Lang } from "@/lib/types";
import AppHeader from "./AppHeader";
import { EASE_OUT, formatDate, Ornament } from "./ui";

/** Сводка для врача: одна страница, печать, QR-код со ссылкой. Шрифт и порядок рассчитаны на A4. */
export default function SummaryScreen({
  lang,
  payload,
  readonly,
  onClose,
  onToast,
  onLang,
  onSos,
}: {
  lang: Lang;
  payload: SummaryPayload;
  readonly?: boolean;
  onClose: () => void;
  onToast: (t: string) => void;
  onLang: (l: Lang) => void;
  onSos: () => void;
}) {
  const [link, setLink] = useState("");
  useEffect(() => {
    setLink(`${window.location.origin}/?s=${encodeSummary(payload)}`);
  }, [payload]);
  const { record, profile } = payload;
  const dash = "—";
  const join = (a: string[]) => (a.length ? a.join(", ") : dash);

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: S.summaryTitle[lang], url: link });
      else {
        await navigator.clipboard.writeText(link);
        onToast(S.copied[lang]);
      }
    } catch {
      /* отменено пользователем */
    }
  }

  return (
    <motion.div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={S.summaryTitle[lang]}
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
    >
      <div className="overlay__col">
        <div className="app-head no-print">
          <AppHeader lang={lang} onLang={onLang} onSos={onSos} />
        </div>
        <div className="topbar no-print">
          <button type="button" className="icon-btn" onClick={onClose} aria-label={S.back[lang]}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <span className="topbar__title label-lg">{S.summaryTitle[lang]}</span>
        </div>

        <div className="flow-body">
          <article className="summary-doc print-area">
            <header className="row between">
              <h1 className="headline-md">{S.summaryTitle[lang]}</h1>
              <span className="row headline-sm">MedAI</span>
            </header>

            <dl className="body-md">
              <dt>{S.date[lang]}</dt>
              <dd className="figure-md" style={{ fontWeight: 400 }}>
                {formatDate(record?.createdAt ?? Date.now(), lang)}
              </dd>
              {record && (
                <>
                  <dt>{S.patient[lang]}</dt>
                  <dd>
                    {WHO[record.patient.who][lang]}, {AGE[record.patient.age][lang].toLowerCase()}
                  </dd>
                  <dt>{S.complaint[lang]}</dt>
                  <dd>«{record.complaint}»</dd>
                </>
              )}
              <dt>{S.bloodType[lang]}</dt>
              <dd>{profile.bloodType ?? dash}</dd>
              <dt>{S.allergies[lang]}</dt>
              <dd>{join(profile.allergies)}</dd>
              <dt>{S.chronic[lang]}</dt>
              <dd>{join(profile.chronic)}</dd>
              <dt>{S.meds[lang]}</dt>
              <dd>{join(profile.meds)}</dd>
            </dl>

            {record && record.answers.length > 0 && (
              <>
                <hr className="hairline" />
                <section className="stack gap-sm">
                  <h2 className="label-lg">{S.answers[lang]}</h2>
                  <dl className="body-md">
                    {record.answers.map((a) => (
                      <div key={a.questionId} style={{ display: "contents" }}>
                        <dt>{a.question}</dt>
                        <dd>{a.labels.join(", ")}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </>
            )}

            {record && (
              <>
                <hr className="hairline" />
                <section className="stack gap-xs">
                  <h2 className="label-lg">{S.mcResult[lang]}</h2>
                  <p className={`label-caps ink-${record.result.level}`}>{LEVEL_KICKER[record.result.level][lang]}</p>
                  <p className="body-md">{record.result.verdict}</p>
                  {record.result.specialty !== "none" && (
                    <p className="body-sm muted">
                      {S.whichDoctor[lang]}: {SPECIALTY[record.result.specialty][lang]}
                    </p>
                  )}
                  <ul className="bullets body-sm">
                    {record.result.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </section>
              </>
            )}

            {link && !readonly && (
              <>
                <hr className="hairline" />
                <div className="summary-qr">
                  <QRCodeSVG value={link} size={112} bgColor="#fdfaf4" fgColor="#271d17" level="L" />
                  <p className="body-sm muted">{S.scanForDoctor[lang]}</p>
                </div>
              </>
            )}

            <footer className="stack gap-xs" style={{ alignItems: "center", textAlign: "center" }}>
              <Ornament width={120} />
              <p className="body-sm muted">{S.notDiagnosis[lang]}</p>
            </footer>
          </article>

          <div className="stack gap-sm no-print">
            <button type="button" className="ma-btn ma-btn--primary ma-btn--block" onClick={() => window.print()}>
              <Printer size={20} aria-hidden="true" />
              {S.print[lang]}
            </button>
            {!readonly && (
              <button type="button" className="ma-btn ma-btn--secondary ma-btn--block" onClick={share}>
                <Share2 size={20} aria-hidden="true" />
                {S.share[lang]}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
