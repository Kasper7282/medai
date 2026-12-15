"use client";
import { motion } from "motion/react";
import { Languages, MapPinned, Phone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { S } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { EASE_OUT, FeltBand, listItem, listParent } from "./ui";

/** Левая панель на десктопе: бренд, три тезиса и QR, чтобы открыть приложение с телефона. */
export default function BrandPanel({ lang }: { lang: Lang }) {
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.origin), []);
  const points = [
    { icon: Phone, text: { kk: "103 әрқашан көз алдында", ru: "103 всегда на виду" } },
    { icon: Languages, text: { kk: "Қазақ және орыс тілдерінде", ru: "На казахском и русском" } },
    { icon: MapPinned, text: S.ruralTitle },
  ];
  return (
    <aside className="brand" aria-hidden="true">
      <FeltBand horns className="brand__band" />
      <motion.div className="brand__body" variants={listParent} initial="hidden" animate="show">
        <motion.h2 variants={listItem} className="brand__title">
          MedAI
        </motion.h2>
        <motion.p variants={listItem} className="body-lg" style={{ maxWidth: 420 }}>
          {S.taglineLong[lang]}
        </motion.p>
        <motion.ul variants={listItem} className="brand__list body-md">
          {points.map(({ icon: Icon, text }) => (
            <li key={text.ru}>
              <Icon size={22} className="primary-text" aria-hidden="true" />
              {text[lang]}
            </li>
          ))}
        </motion.ul>
        {url && (
          <motion.div
            className="brand__qr"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.4, ease: EASE_OUT }}
          >
            <QRCodeSVG value={url} size={96} bgColor="#fdfaf4" fgColor="#271d17" />
            <div className="stack gap-xs">
              <span className="label-lg">{S.openOnPhone[lang]}</span>
              <span className="body-sm muted">{url.replace(/^https?:\/\//, "")}</span>
            </div>
          </motion.div>
        )}
        <p className="body-sm muted">{S.notDiagnosis[lang]}</p>
      </motion.div>
    </aside>
  );
}
