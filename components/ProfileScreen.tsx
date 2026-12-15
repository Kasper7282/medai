"use client";
import { motion } from "motion/react";
import { Sparkles, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchHealth } from "@/lib/api";
import { S } from "@/lib/i18n";
import { clearAll, type Settings } from "@/lib/store";
import type { Lang } from "@/lib/types";
import { LangSwitch } from "./AppHeader";
import { listItem, listParent, Switch } from "./ui";

export default function ProfileScreen({
  lang,
  settings,
  setSettings,
  onToast,
}: {
  lang: Lang;
  settings: Settings;
  setSettings: (fn: (s: Settings) => Settings) => void;
  onToast: (t: string) => void;
}) {
  const [ai, setAi] = useState<{ ai: boolean; model: string | null } | null>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    fetchHealth().then(setAi);
  }, []);

  return (
    <motion.div className="stack gap-xl page-narrow" variants={listParent} initial="hidden" animate="show">
      <motion.h1 variants={listItem} className="headline-md">
        {S.profileTitle[lang]}
      </motion.h1>

      <motion.section variants={listItem} className="ma-card" style={{ padding: 0 }}>
        <div className="set-row">
          <span className="label-lg">{S.language[lang]}</span>
          <LangSwitch lang={lang} onLang={(l) => setSettings((s) => ({ ...s, lang: l }))} id="profile" />
        </div>
        <div className="set-row">
          <span className="stack">
            <span className="label-lg">{S.bigText[lang]}</span>
            <span className="body-sm muted">{S.bigTextHint[lang]}</span>
          </span>
          <Switch on={settings.bigText} label={S.bigText[lang]} onChange={(v) => setSettings((s) => ({ ...s, bigText: v }))} />
        </div>
        <div className="set-row">
          <span className="stack">
            <span className="label-lg">{S.ruralMode[lang]}</span>
            <span className="body-sm muted">{S.ruralModeHint[lang]}</span>
          </span>
          <Switch on={settings.rural} label={S.ruralMode[lang]} onChange={(v) => setSettings((s) => ({ ...s, rural: v }))} />
        </div>
      </motion.section>

      <motion.section variants={listItem} className="ma-card stack gap-sm">
        <span className="body-sm muted">{S.aiStatus[lang]}</span>
        <span className="row label-lg">
          {ai?.ai ? <Sparkles size={20} className="primary-text" aria-hidden="true" /> : <ShieldCheck size={20} className="primary-text" aria-hidden="true" />}
          {ai == null ? "…" : ai.ai ? `${S.aiOn[lang]} · ${ai.model}` : S.aiOff[lang]}
        </span>
        <p className="body-sm muted">{S.aboutText[lang]}</p>
      </motion.section>

      <motion.section variants={listItem}>
        <motion.button
          type="button"
          className="ma-btn ma-btn--secondary ma-btn--block"
          style={confirm ? { color: "var(--error)", borderColor: "var(--error)" } : undefined}
          animate={confirm ? { x: [0, -4, 4, -2, 2, 0] } : { x: 0 }}
          transition={{ duration: 0.3 }}
          onClick={() => {
            if (!confirm) {
              setConfirm(true);
              setTimeout(() => setConfirm(false), 4000);
              return;
            }
            clearAll();
            onToast(S.cleared[lang]);
            setTimeout(() => window.location.reload(), 600);
          }}
        >
          <Trash2 size={20} aria-hidden="true" />
          {confirm ? S.clearConfirm[lang] : S.clearData[lang]}
        </motion.button>
      </motion.section>

      <motion.p variants={listItem} className="body-sm muted">
        MedAI · v0.1 · {S.notDiagnosis[lang]}
      </motion.p>
    </motion.div>
  );
}
