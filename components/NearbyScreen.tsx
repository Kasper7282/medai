"use client";
import { AnimatePresence, motion } from "motion/react";
import { Clock, MapPin, Phone, Stethoscope, Video, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { buildRoute, facilitiesFor, FACILITIES, KIND_LABEL, VILLAGES, villageById } from "@/lib/facilities";
import { S, SPECIALTY } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import type { NearbyIntent } from "./App";
import { EASE_OUT, listItem, listParent } from "./ui";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-skel" /> });

export default function NearbyScreen({
  lang,
  village,
  setVillage,
  intent,
  clearIntent,
}: {
  lang: Lang;
  village: string;
  setVillage: (v: string) => void;
  intent: NearbyIntent | null;
  clearIntent: () => void;
}) {
  const v = villageById(village);
  const list = useMemo(() => facilitiesFor(v.id), [v.id]);
  const route = useMemo(
    () => buildRoute(v.id, intent?.specialty ?? "therapist", intent?.level ?? "planned", lang, intent?.isChild),
    [v.id, intent, lang],
  );
  const routeIds = route.steps.map((s) => s.facilityId).filter(Boolean) as string[];
  const [sheet, setSheet] = useState<string | null>(null);
  const sheetItem = list.find((x) => x.f.id === sheet);
  const mapFacilities = useMemo(() => FACILITIES.filter((f) => f.kind !== "fap" || f.village === v.id), [v.id]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="stack gap-lg">
      <motion.div className="stack gap-xs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <span className="label-caps primary-text">{S.ruralTitle[lang]}</span>
        <h1 className="headline-md">{S.nearbyTitle[lang]}</h1>
        <p className="body-sm muted">{v.district[lang]}, {lang === "kk" ? "Жамбыл облысы" : "Жамбылская область"}</p>
      </motion.div>

      <AnimatePresence>
        {intent && (
          <motion.div
            className="ma-card row between"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0, padding: 0 }}
            style={{ overflow: "hidden" }}
          >
            <span className="row">
              <Stethoscope size={22} className="primary-text" aria-hidden="true" />
              <span className="stack">
                <span className="body-sm muted">{S.needSpecialist[lang]}</span>
                <span className="label-lg">
                  {intent.level === "today" ? S.emergencyRoom[lang] : SPECIALTY[intent.specialty === "none" ? "therapist" : intent.specialty][lang]}
                </span>
              </span>
            </span>
            <button type="button" className="icon-btn" aria-label={S.close[lang]} onClick={clearIntent}>
              <X aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="stack gap-sm">
        <span className="label-lg">{S.yourVillage[lang]}</span>
        <div className="ma-chips" role="group" aria-label={S.yourVillage[lang]}>
          {VILLAGES.map((x) => (
            <motion.button
              key={x.id}
              type="button"
              className="ma-chip"
              aria-pressed={x.id === v.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => setVillage(x.id)}
            >
              {x.name[lang]}
            </motion.button>
          ))}
        </div>
      </div>

      <div className="nearby-grid">
        <div className="nearby-map">
          <motion.div className="map-wrap" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease: EASE_OUT }}>
            <MapView lang={lang} village={v} facilities={mapFacilities} routeIds={routeIds} selectedId={sheet} onSelect={setSheet} />
          </motion.div>
        </div>

        <div className="stack gap-xl">
          <section className="stack gap-md" aria-labelledby="route-h">
            <h2 id="route-h" className="headline-sm">
              {S.routeTitle[lang]}
            </h2>
            <ol className="ma-route" key={`${v.id}-${intent?.specialty}-${intent?.level}-${lang}`}>
              {route.steps.map((s, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.22, duration: 0.35, ease: EASE_OUT }}
                >
                  {i < route.steps.length - 1 && (
                    <motion.span
                      className="route-line"
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ delay: 0.3 + i * 0.22, duration: 0.4, ease: EASE_OUT }}
                    />
                  )}
                  <motion.span
                    className="ma-marker"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.15 + i * 0.22, type: "spring", stiffness: 500, damping: 22 }}
                  >
                    {i + 1}
                  </motion.span>
                  <div>
                    <h4 className="label-lg">{s.title}</h4>
                    <p className="body-md">{s.text}</p>
                    {s.meta && <p className="ma-meta figure-md" style={{ fontWeight: 400 }}>{s.meta}</p>}
                    {s.facilityId && (
                      <button type="button" className="ma-link body-sm" style={{ marginTop: 4 }} onClick={() => setSheet(s.facilityId!)}>
                        {S.directions[lang]}
                      </button>
                    )}
                  </div>
                </motion.li>
              ))}
            </ol>
          </section>

          {route.telemed && (
            <motion.section className="ma-card telemed" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
              <Video className="ma-icon primary-text" aria-hidden="true" />
              <div className="stack gap-xs">
                <span className="row label-lg">
                  {S.telemed[lang]} <span className="badge">{S.soon[lang]}</span>
                </span>
                <span className="body-sm muted">{S.telemedText[lang]}</span>
              </div>
            </motion.section>
          )}

          <section className="stack gap-md" aria-labelledby="fac-h">
            <h2 id="fac-h" className="headline-sm">
              {S.facilities[lang]}
            </h2>
            <motion.ul className="ma-facilities" variants={listParent} initial="hidden" animate="show" key={v.id}>
              {list.map(({ f, km, min }) => (
                <motion.li key={f.id} variants={listItem}>
                  <button type="button" className="ma-row" onClick={() => setSheet(f.id)}>
                    <span className="stack" style={{ minWidth: 0 }}>
                      <span className="label-lg">{f.name[lang]}</span>
                      <span className="ma-meta">
                        {KIND_LABEL[f.kind][lang]}
                        {f.allDay ? ` · ${S.allDay[lang]}` : ""}
                      </span>
                    </span>
                    <span className="stack" style={{ alignItems: "flex-end" }}>
                      <span className="figure-md">
                        {km} {S.km[lang]}
                      </span>
                      <span className="ma-meta figure-md" style={{ fontWeight: 400 }}>
                        ~{min} {S.min[lang]}
                      </span>
                    </span>
                  </button>
                </motion.li>
              ))}
            </motion.ul>
            <p className="body-sm muted">{S.demoData[lang]}</p>
          </section>
        </div>
      </div>

      {mounted &&
        createPortal(
      <AnimatePresence>
        {sheetItem && (
          <>
            <motion.div
              key="scrim"
              className="sheet-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheet(null)}
            />
            <motion.div
              key="sheet"
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-label={sheetItem.f.name[lang]}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 500) setSheet(null);
              }}
            >
              <div className="sheet__grab" />
              <div className="stack gap-xs">
                <span className="body-sm muted">{KIND_LABEL[sheetItem.f.kind][lang]}</span>
                <h2 className="headline-sm">{sheetItem.f.name[lang]}</h2>
              </div>
              <div className="stack gap-sm body-md">
                <span className="row">
                  <MapPin size={20} className="muted" aria-hidden="true" />
                  <span className="figure-md" style={{ fontWeight: 400 }}>
                    {sheetItem.km} {S.km[lang]} · ~{sheetItem.min} {S.min[lang]}
                  </span>
                </span>
                <span className="row">
                  <Clock size={20} className="muted" aria-hidden="true" />
                  {sheetItem.f.hours[lang]}
                  {sheetItem.f.emergencyRoom ? ` · ${S.emergencyRoom[lang]}` : ""}
                </span>
                {sheetItem.f.specialists.filter((s) => s.specialty !== "none").length > 0 && (
                  <span className="row" style={{ alignItems: "flex-start" }}>
                    <Stethoscope size={20} className="muted" aria-hidden="true" style={{ marginTop: 3 }} />
                    <span>
                      {sheetItem.f.specialists
                        .filter((s) => s.specialty !== "none")
                        .map((s) => `${SPECIALTY[s.specialty][lang]}${s.days ? ` (${s.days[lang]})` : ""}`)
                        .join(", ")}
                    </span>
                  </span>
                )}
              </div>
              <div className="stack gap-sm">
                <a className="ma-btn ma-btn--primary ma-btn--block" href={`tel:${sheetItem.f.phone.replace(/\s/g, "")}`}>
                  <Phone size={20} aria-hidden="true" />
                  {S.call[lang]} · <span className="figure-md">{sheetItem.f.phone}</span>
                </a>
                <a
                  className="ma-btn ma-btn--secondary ma-btn--block"
                  href={`https://www.openstreetmap.org/directions?route=${v.lat}%2C${v.lng}%3B${sheetItem.f.lat}%2C${sheetItem.f.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin size={20} aria-hidden="true" />
                  {lang === "kk" ? "Жол бағыты" : "Проложить маршрут"}
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
