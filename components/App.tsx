"use client";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { S } from "@/lib/i18n";
import { decodeSummary, type SummaryPayload } from "@/lib/summary";
import { useHistory, useProfile, useSettings } from "@/lib/store";
import type { HistoryRecord, Level, Specialty } from "@/lib/types";
import AppHeader from "./AppHeader";
import BrandPanel from "./BrandPanel";
import EmergencyScreen from "./EmergencyScreen";
import HistoryScreen from "./HistoryScreen";
import HomeScreen from "./HomeScreen";
import MedCardScreen from "./MedCardScreen";
import NearbyScreen from "./NearbyScreen";
import ProfileScreen from "./ProfileScreen";
import ResultScreen from "./ResultScreen";
import Splash from "./Splash";
import SummaryScreen from "./SummaryScreen";
import TabBar, { TABS, type Tab } from "./TabBar";
import TriageFlow from "./TriageFlow";
import { EASE_OUT, Toast } from "./ui";

export type Overlay =
  | { kind: "triage"; complaint: string }
  | { kind: "result"; record: HistoryRecord; fresh?: boolean }
  | { kind: "emergency"; record?: HistoryRecord }
  | { kind: "summary"; payload: SummaryPayload; readonly?: boolean };

export interface NearbyIntent {
  specialty: Specialty;
  level: Level;
  isChild: boolean;
}

export default function App() {
  const [settings, setSettings, sReady] = useSettings();
  const [history, setHistory, hReady] = useHistory();
  const [profile, setProfile, pReady] = useProfile();
  const ready = sReady && hReady && pReady;

  const [tab, setTab] = useState<Tab>("home");
  const [dir, setDir] = useState(1);
  const [overlay, setOverlayState] = useState<Overlay | null>(null);
  const [nearbyIntent, setNearbyIntent] = useState<NearbyIntent | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lang = settings.lang;

  // Сводка, открытая врачом по QR-коду: ?s=...
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("s");
    if (s) {
      const payload = decodeSummary(s);
      if (payload) setOverlayState({ kind: "summary", payload, readonly: true });
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "kk" ? "kk" : "ru";
    document.documentElement.dataset.bigtext = String(settings.bigText);
  }, [lang, settings.bigText]);

  // Тонкая линия под шапкой появляется при прокрутке.
  useEffect(() => {
    const onScroll = () => document.documentElement.style.setProperty("--head-line", window.scrollY > 4 ? "1" : "0");
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Кнопка «назад» в браузере / на Android закрывает оверлей.
  useEffect(() => {
    const onPop = () => setOverlayState(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const openOverlay = useCallback((o: Overlay) => {
    if (!window.history.state?.medaiOverlay) window.history.pushState({ medaiOverlay: true }, "");
    setOverlayState(o);
  }, []);
  const closeOverlay = useCallback(() => {
    if (window.history.state?.medaiOverlay) window.history.back();
    else setOverlayState(null);
    if (window.location.search.includes("s=")) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const goTab = useCallback(
    (t: Tab) => {
      setDir(TABS.indexOf(t) >= TABS.indexOf(tab) ? 1 : -1);
      setTab(t);
      window.scrollTo({ top: 0 });
    },
    [tab],
  );

  const startTriage = (complaint: string) => openOverlay({ kind: "triage", complaint });

  const onTriageDone = (record: HistoryRecord) => {
    setHistory((h) => [record, ...h].slice(0, 50));
    setDraft("");
    if (record.result.level === "emergency") setOverlayState({ kind: "emergency", record });
    else {
      setOverlayState({ kind: "result", record, fresh: true });
      showToast(S.savedToHistory[lang]);
    }
  };

  const openRoute = (intent: NearbyIntent) => {
    setNearbyIntent(intent);
    closeOverlay();
    setTimeout(() => goTab("nearby"), 0);
  };

  if (!ready) return <div className="shell" aria-busy="true" />;

  const wide = tab === "nearby";

  return (
    <MotionConfig reducedMotion="user">
      <div className="shell" data-wide={wide}>
        <BrandPanel lang={lang} />
        <motion.div className="app-col" data-wide={wide} layout="size" transition={{ duration: 0.4, ease: EASE_OUT }}>
          <header className="app-head">
            <AppHeader
              lang={lang}
              onLang={(l) => setSettings((s) => ({ ...s, lang: l }))}
              onSos={() => openOverlay({ kind: "emergency" })}
              onHome={() => goTab("home")}
            />
          </header>

          <main className="app-main">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div
                key={tab}
                custom={dir}
                initial={{ opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -24 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
              >
                {tab === "home" && (
                  <HomeScreen
                    lang={lang}
                    draft={draft}
                    setDraft={setDraft}
                    last={history[0]}
                    onStart={startTriage}
                    onDemo={(text, l) => {
                      if (l !== lang) setSettings((s) => ({ ...s, lang: l }));
                      startTriage(text);
                    }}
                    onRural={() => {
                      setNearbyIntent(null);
                      goTab("nearby");
                    }}
                    onOpenRecord={(r) => openOverlay({ kind: "result", record: r })}
                  />
                )}
                {tab === "history" && (
                  <HistoryScreen
                    lang={lang}
                    history={history}
                    onOpen={(r) => openOverlay(r.result.level === "emergency" ? { kind: "emergency", record: r } : { kind: "result", record: r })}
                    onDelete={(id) => setHistory((h) => h.filter((r) => r.id !== id))}
                    onStart={() => goTab("home")}
                  />
                )}
                {tab === "card" && (
                  <MedCardScreen
                    lang={lang}
                    profile={profile}
                    setProfile={setProfile}
                    onSummary={() => openOverlay({ kind: "summary", payload: { v: 1, profile, record: history[0] } })}
                  />
                )}
                {tab === "nearby" && (
                  <NearbyScreen
                    lang={lang}
                    village={settings.village}
                    setVillage={(v) => setSettings((s) => ({ ...s, village: v }))}
                    intent={nearbyIntent}
                    clearIntent={() => setNearbyIntent(null)}
                  />
                )}
                {tab === "profile" && (
                  <ProfileScreen lang={lang} settings={settings} setSettings={setSettings} onToast={showToast} />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <nav className="app-tabs" aria-label="MedAI">
            <TabBar lang={lang} tab={tab} onTab={goTab} />
          </nav>
        </motion.div>
      </div>

      <AnimatePresence>
        {overlay?.kind === "triage" && (
          <TriageFlow
            key="triage"
            lang={lang}
            complaint={overlay.complaint}
            profile={profile}
            rural={settings.rural}
            onClose={closeOverlay}
            onDone={onTriageDone}
            onLang={(l) => setSettings((s) => ({ ...s, lang: l }))}
            onSos={() => setOverlayState({ kind: "emergency" })}
          />
        )}
        {overlay?.kind === "result" && (
          <ResultScreen
            key={`result-${overlay.record.id}`}
            lang={lang}
            record={overlay.record}
            rural={settings.rural}
            onClose={closeOverlay}
            onRoute={openRoute}
            onSummary={() => setOverlayState({ kind: "summary", payload: { v: 1, profile, record: overlay.record } })}
            onNew={() => {
              closeOverlay();
              setTimeout(() => goTab("home"), 0);
            }}
            onLang={(l) => setSettings((s) => ({ ...s, lang: l }))}
            onSos={() => setOverlayState({ kind: "emergency" })}
          />
        )}
        {overlay?.kind === "summary" && (
          <SummaryScreen
            key="summary"
            lang={lang}
            payload={overlay.payload}
            readonly={overlay.readonly}
            onClose={closeOverlay}
            onToast={showToast}
            onLang={(l) => setSettings((s) => ({ ...s, lang: l }))}
            onSos={() => setOverlayState({ kind: "emergency" })}
          />
        )}
      </AnimatePresence>

      {/* Экстренный экран не анимируется: появляется в том же кадре, что и нажатие. */}
      {overlay?.kind === "emergency" && <EmergencyScreen lang={lang} record={overlay.record} onClose={closeOverlay} />}

      <AnimatePresence>
        {!settings.onboarded && overlay?.kind !== "summary" && (
          <Splash
            key="splash"
            lang={lang}
            onLang={(l) => setSettings((s) => ({ ...s, lang: l }))}
            onDone={() => setSettings((s) => ({ ...s, onboarded: true }))}
          />
        )}
      </AnimatePresence>

      <Toast text={toast} />
    </MotionConfig>
  );
}
