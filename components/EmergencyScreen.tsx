"use client";
import { ChevronRight, MapPin, Phone, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { S } from "@/lib/i18n";
import { FIRST_AID, type FlagId } from "@/lib/triage/redflags";
import type { HistoryRecord, Lang } from "@/lib/types";

/**
 * Экстренный экран. По правилам дизайн-системы — без анимаций: появляется в том же кадре, что и нажатие.
 * Всё содержимое работает офлайн.
 */
export default function EmergencyScreen({ lang, record, onClose }: { lang: Lang; record?: HistoryRecord; onClose: () => void }) {
  const flag = (record?.result.flag ?? "general") as FlagId | "general";
  const steps = FIRST_AID[flag] ?? FIRST_AID.general;
  const other: Lang = lang === "kk" ? "ru" : "kk";
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const callRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    callRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  async function sendGeo() {
    const base = lang === "kk" ? "Маған шұғыл көмек керек. Мен осындамын:" : "Мне нужна срочная помощь. Я здесь:";
    const share = async (text: string) => {
      if (navigator.share) {
        try {
          await navigator.share({ text });
          return;
        } catch {
          /* пользователь закрыл меню — откроем SMS */
        }
      }
      window.location.href = `sms:?&body=${encodeURIComponent(text)}`;
    };
    if (!navigator.geolocation) return share(base);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const { latitude: la, longitude: lo } = p.coords;
        const text = `${base} https://maps.google.com/?q=${la.toFixed(5)},${lo.toFixed(5)} (${la.toFixed(5)}, ${lo.toFixed(5)})`;
        setGeoMsg(S.geoSent[lang]);
        share(text);
      },
      () => share(base),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="emergency-overlay" role="alertdialog" aria-modal="true" aria-labelledby="em-title">
      <div className="ma-emergency">
        <div className="em-top">
          <span className="label-caps">{lang === "kk" ? "Шұғыл" : "Экстренно"}</span>
          <button type="button" className="em-close" onClick={onClose} aria-label={S.close[lang]}>
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="stack gap-sm">
          <h1 id="em-title" className="display">
            {record?.result.crisis ? record.result.verdict : S.call103Now[lang]}
          </h1>
          <p className="body-md em-sub" lang={other}>
            {S.call103Now[other]}
          </p>
        </div>

        <a ref={callRef} className="ma-call" href="tel:103" aria-label={`${S.call[lang]} 103`}>
          <Phone className="ma-icon" style={{ width: 40, height: 40 }} aria-hidden="true" />
          <span className="figure-xl">103</span>
          <span className="label-lg">{S.ambulance[lang]}</span>
        </a>

        <div className="ma-emergency__rows">
          <a href="tel:112">
            <span>{S.rescue112[lang]}</span>
            <Phone size={22} aria-hidden="true" />
          </a>
          <button type="button" onClick={sendGeo}>
            <span>{S.sendGeo[lang]}</span>
            <MapPin size={22} aria-hidden="true" />
          </button>
          {geoMsg && <p className="body-sm em-sub">{geoMsg}</p>}
        </div>

        {record && record.result.reasons.length > 0 && (
          <div className="em-panel">
            <h2 className="headline-sm">{S.why[lang]}</h2>
            <ul className="bullets body-md">
              {record.result.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="em-panel">
          <h2 className="headline-sm">{S.whileWaiting[lang]}</h2>
          <ol className="body-md">
            {steps.map((s) => (
              <li key={s.ru}>{s[lang]}</li>
            ))}
          </ol>
        </div>

        <div className="em-panel">
          <h2 className="headline-sm">{S.tellDispatcher[lang]}</h2>
          <p className="body-md">{S.dispatcherList[lang]}</p>
        </div>

        <button type="button" className="ma-btn ma-btn--block em-exit" onClick={onClose}>
          {S.iAmSafe[lang]}
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
