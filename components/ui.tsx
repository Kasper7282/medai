"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import type { Level } from "@/lib/types";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Кусочки войлока, как на обложке дизайн-системы. horns — орнамент «қошқар мүйіз» (только заставка). */
export function FeltBand({ horns = false, animate = true, className }: { horns?: boolean; animate?: boolean; className?: string }) {
  const pieces = [
    { x: 0, w: 360, c: "var(--primary)" },
    { x: 364, w: 176, c: "var(--today)" },
    { x: 544, w: 136, c: "var(--planned)" },
    { x: 684, w: 216, c: "var(--home)" },
  ];
  const hornXs = [36, 108, 180, 252, 324];
  return (
    <svg className={className} viewBox="0 0 960 112" aria-hidden="true" preserveAspectRatio="xMinYMin slice">
      {pieces.map((p, i) => (
        <motion.rect
          key={p.x}
          x={p.x}
          y={0}
          width={p.w}
          height={112}
          fill={p.c}
          initial={animate ? { y: -112 } : false}
          animate={{ y: 0 }}
          transition={{ type: "spring", stiffness: 140, damping: 18, delay: 0.08 + i * 0.09 }}
        />
      ))}
      <motion.circle
        cx={932}
        cy={84}
        r={24}
        fill="var(--emergency)"
        initial={animate ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0 }}
      />
      {horns && (
        <g fill="none" stroke="var(--surface-raised)" strokeWidth={1.5} strokeLinecap="round">
          {hornXs.map((x, i) => (
            <motion.path
              key={x}
              d={`M${x} 92v-28a16 16 0 0 0-16-16a8 8 0 0 0-8 8M${x} 64a16 16 0 0 1 16-16a8 8 0 0 1 8 8`}
              initial={animate ? { pathLength: 0, opacity: 0 } : false}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.55 + i * 0.12, ease: EASE_OUT }}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Орнамент для пустых состояний и подвала сводки. */
export function Ornament({ width = 160 }: { width?: number }) {
  const xs = [20, 60, 100, 140];
  return (
    <svg className="ornament" width={width} height={width * 0.3} viewBox="0 0 160 48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
        {xs.map((x, i) => (
          <motion.path
            key={x}
            d={`M${x} 44v-20a12 12 0 0 0-12-12a6 6 0 0 0-6 6M${x} 24a12 12 0 0 1 12-12a6 6 0 0 1 6 6`}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.1 + i * 0.12, ease: EASE_OUT }}
          />
        ))}
      </g>
    </svg>
  );
}

export function MarkFelt() {
  return (
    <span className="mark-felt" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function ThinkingDots({ label }: { label: string }) {
  return (
    <span className="ma-thinking" role="status" aria-live="polite">
      <span className="ma-thinking__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {label}
    </span>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" onClick={() => onChange(!on)}>
      <motion.i animate={{ x: on ? 20 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 32 }} />
    </button>
  );
}

export function Toast({ text }: { text: string | null }) {
  return (
    <div className="toast-wrap" aria-live="polite">
      <AnimatePresence>
        {text && (
          <motion.div
            key={text}
            className="toast"
            initial={{ y: 24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
          >
            <Check size={20} aria-hidden="true" />
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const LEVEL_CLASS: Record<Level, string> = {
  emergency: "emergency",
  today: "today",
  planned: "planned",
  home: "home",
};

/** Плавное появление блоков списком (stagger). */
export const listParent = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};
export const listItem = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.36, ease: EASE_OUT } },
};

export function formatDate(ts: number, lang: "kk" | "ru") {
  return new Intl.DateTimeFormat(lang === "kk" ? "kk-KZ" : "ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(ts);
}
