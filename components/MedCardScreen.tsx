"use client";
import { AnimatePresence, motion } from "motion/react";
import { FileText, X } from "lucide-react";
import { useState } from "react";
import { S, type L } from "@/lib/i18n";
import type { HealthProfile, Lang } from "@/lib/types";
import { listItem, listParent, Ornament } from "./ui";

const BLOOD = ["O(I)", "A(II)", "B(III)", "AB(IV)"];
type ListKey = "allergies" | "chronic" | "meds";

const SUGGEST: Record<ListKey, L[]> = {
  allergies: [
    { kk: "Пенициллин", ru: "Пенициллин" },
    { kk: "Шаң-тозаң", ru: "Пыльца" },
    { kk: "Жаңғақ", ru: "Орехи" },
  ],
  chronic: [
    { kk: "Гипертония", ru: "Гипертония" },
    { kk: "Қант диабеті, 2 тип", ru: "Диабет 2 типа" },
    { kk: "Демікпе", ru: "Астма" },
  ],
  meds: [
    { kk: "Метформин 500 мг", ru: "Метформин 500 мг" },
    { kk: "Лизиноприл 10 мг", ru: "Лизиноприл 10 мг" },
  ],
};

export default function MedCardScreen({
  lang,
  profile,
  setProfile,
  onSummary,
}: {
  lang: Lang;
  profile: HealthProfile;
  setProfile: (p: HealthProfile | ((p: HealthProfile) => HealthProfile)) => void;
  onSummary: () => void;
}) {
  const empty = !profile.bloodType && !profile.allergies.length && !profile.chronic.length && !profile.meds.length;
  const rh = profile.bloodType?.endsWith("−") ? "−" : profile.bloodType?.endsWith("+") ? "+" : null;
  const group = profile.bloodType?.replace(/[+−]$/, "");

  const setBlood = (g: string | undefined, sign: string | null) =>
    setProfile((p) => ({ ...p, bloodType: g ? `${g}${sign ?? ""}` : undefined }));

  return (
    <motion.div className="stack gap-xl page-card" variants={listParent} initial="hidden" animate="show">
      <motion.div variants={listItem} className="stack gap-xs">
        <h1 className="headline-md">{S.cardTitle[lang]}</h1>
        <p className="body-sm muted">{S.cardLead[lang]}</p>
      </motion.div>

      {empty && (
        <motion.div variants={listItem} className="empty" style={{ padding: "8px 16px 0" }}>
          <Ornament width={140} />
        </motion.div>
      )}

      <motion.section variants={listItem} className="ma-card stack gap-md">
        <h2 className="label-lg">{S.bloodType[lang]}</h2>
        <div className="seg" role="group" aria-label={S.bloodType[lang]}>
          {BLOOD.map((b) => (
            <motion.button
              key={b}
              type="button"
              className="ma-chip"
              aria-pressed={group === b}
              whileTap={{ scale: 0.94 }}
              onClick={() => setBlood(group === b ? undefined : b, rh)}
            >
              {b}
            </motion.button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Rh">
          {["+", "−"].map((s) => (
            <motion.button
              key={s}
              type="button"
              className="ma-chip figure-md"
              aria-pressed={rh === s}
              disabled={!group}
              whileTap={{ scale: 0.94 }}
              onClick={() => setBlood(group, rh === s ? null : s)}
              style={{ minWidth: 64, justifyContent: "center", opacity: group ? 1 : 0.5 }}
            >
              Rh{s}
            </motion.button>
          ))}
        </div>
      </motion.section>

      <ListEditor lang={lang} k="allergies" title={S.allergies[lang]} profile={profile} setProfile={setProfile} />
      <ListEditor lang={lang} k="chronic" title={S.chronic[lang]} profile={profile} setProfile={setProfile} />
      <ListEditor lang={lang} k="meds" title={S.meds[lang]} profile={profile} setProfile={setProfile} />

      <motion.div variants={listItem} className="page-card__cta">
        <button type="button" className="ma-btn ma-btn--primary ma-btn--block" onClick={onSummary}>
          <FileText size={20} aria-hidden="true" />
          {S.doctorSummary[lang]}
        </button>
      </motion.div>
    </motion.div>
  );
}

function ListEditor({
  lang,
  k,
  title,
  profile,
  setProfile,
}: {
  lang: Lang;
  k: ListKey;
  title: string;
  profile: HealthProfile;
  setProfile: (fn: (p: HealthProfile) => HealthProfile) => void;
}) {
  const [text, setText] = useState("");
  const items = profile[k];
  const add = (v: string) => {
    const t = v.trim();
    if (!t || items.includes(t)) return;
    setProfile((p) => ({ ...p, [k]: [...p[k], t] }));
    setText("");
  };
  const suggestions = SUGGEST[k].map((s) => s[lang]).filter((s) => !items.includes(s));

  return (
    <motion.section variants={listItem} className="ma-card stack gap-md">
      <h2 className="label-lg">{title}</h2>
      <motion.ul className="tags list-plain" layout>
        <AnimatePresence initial={false}>
          {items.map((it) => (
            <motion.li
              key={it}
              className="tag"
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
              {it}
              <button type="button" aria-label={`${S.deleteRecord[lang]}: ${it}`} onClick={() => setProfile((p) => ({ ...p, [k]: p[k].filter((x) => x !== it) }))}>
                <X size={16} aria-hidden="true" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {!items.length && <li className="body-sm muted">{S.noneYet[lang]}</li>}
      </motion.ul>
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault();
          add(text);
        }}
      >
        <div className="ma-input">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={S.addPh[lang]} aria-label={title} />
        </div>
        <button type="submit" className="ma-btn ma-btn--secondary" disabled={!text.trim()}>
          {S.add[lang]}
        </button>
      </form>
      {suggestions.length > 0 && (
        <div className="ma-chips">
          {suggestions.map((s) => (
            <motion.button key={s} type="button" className="ma-chip" whileTap={{ scale: 0.94 }} onClick={() => add(s)}>
              + {s}
            </motion.button>
          ))}
        </div>
      )}
    </motion.section>
  );
}
