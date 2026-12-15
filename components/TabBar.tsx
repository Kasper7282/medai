"use client";
import { motion } from "motion/react";
import { Activity, ClipboardList, History, MapPin, UserRound } from "lucide-react";
import { S } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export type Tab = "home" | "history" | "card" | "nearby" | "profile";
export const TABS: Tab[] = ["home", "history", "card", "nearby", "profile"];

const META = {
  home: { icon: Activity, label: S.tabSymptoms },
  history: { icon: History, label: S.tabHistory },
  card: { icon: ClipboardList, label: S.tabCard },
  nearby: { icon: MapPin, label: S.tabNearby },
  profile: { icon: UserRound, label: S.tabProfile },
} as const;

export default function TabBar({ lang, tab, onTab }: { lang: Lang; tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <div className="ma-tabbar">
      {TABS.map((t) => {
        const { icon: Icon, label } = META[t];
        const active = t === tab;
        return (
          <motion.button
            key={t}
            type="button"
            className="ma-tab"
            aria-current={active ? "page" : undefined}
            onClick={() => onTab(t)}
            whileTap={{ scale: 0.92 }}
          >
            {active && <motion.span layoutId="tab-ind" className="tab-ind" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
            <motion.span animate={{ y: active ? -1 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}>
              <Icon className="ma-icon" strokeWidth={2} aria-hidden="true" />
            </motion.span>
            <span>{label[lang]}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

/** Горизонтальная навигация в шапке — только на десктопе (≥1024px). */
export function DeskNav({ lang, tab, onTab }: { lang: Lang; tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="desk-nav" aria-label="MedAI">
      {TABS.map((t) => {
        const { icon: Icon, label } = META[t];
        const active = t === tab;
        return (
          <button key={t} type="button" className="desk-tab" aria-current={active ? "page" : undefined} onClick={() => onTab(t)}>
            {active && <motion.span layoutId="desk-ind" className="desk-ind" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
            <span>{label[lang]}</span>
          </button>
        );
      })}
    </nav>
  );
}
