import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Literata } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";

// Обе гарнитуры проходят казахскую проверку (Ә Ғ Қ Ң Ө Ұ Ү Һ І) — нужен подмножество cyrillic-ext.
const literata = Literata({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: "variable",
  axes: ["opsz"],
  display: "swap",
  variable: "--font-literata",
});
const plex = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-plex",
});

export const metadata: Metadata = {
  title: "MedAI — что делать и куда идти",
  description:
    "ИИ-навигатор по срочности симптомов на казахском и русском. Не ставит диагноз — помогает сориентироваться. Работает в браузере, без установки.",
  applicationName: "MedAI",
  appleWebApp: { capable: true, title: "MedAI", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f2e9",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${literata.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
