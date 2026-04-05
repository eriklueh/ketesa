import React from "react";
import { createRoot } from "react-dom/client";

import "./assets/fonts.css";
import "./styles/globals.css";
import { App } from "./App";
import { ConfigProvider } from "./Context";
import { FetchInstanceConfig, GetInstanceConfig } from "./utils/instanceConfig";
import { FetchConfig, GetConfig } from "./utils/config";
import { createI18nSetup } from "./i18n/provider";

await FetchConfig();
await FetchInstanceConfig(GetConfig().etkeccAdmin, "");

// Set base title
const icfg = GetInstanceConfig();
document.head.dataset.baseTitle = icfg.name || "Ketesa";
if (icfg.name && !document.title.includes(icfg.name)) {
  document.title = icfg.name;
}

// Initialize i18n before render — resolves in ~100ms,
// #root has inline background so no white flash during await
const supportedLocales = ["en", "de", "fa", "fr", "it", "ja", "ru", "uk", "zh"] as const;
const localeLabels = [
  { locale: "en", name: "English" },
  { locale: "de", name: "Deutsch" },
  { locale: "fr", name: "Français" },
  { locale: "it", name: "Italiano" },
  { locale: "ja", name: "日本語" },
  { locale: "fa", name: "فارسی" },
  { locale: "ru", name: "Русский" },
  { locale: "uk", name: "Українська" },
  { locale: "zh", name: "简体中文" },
];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const loaders: Record<string, () => Promise<any>> = {
  en: () => import("./i18n/en").then(m => m.default),
  de: () => import("./i18n/de").then(m => m.default),
  fa: () => import("./i18n/fa").then(m => m.default),
  fr: () => import("./i18n/fr").then(m => m.default),
  it: () => import("./i18n/it").then(m => m.default),
  ja: () => import("./i18n/ja").then(m => m.default),
  ru: () => import("./i18n/ru").then(m => m.default),
  uk: () => import("./i18n/uk").then(m => m.default),
  zh: () => import("./i18n/zh").then(m => m.default),
};

const i18nSetup = await createI18nSetup(supportedLocales, localeLabels, loaders);

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ConfigProvider>
      <App i18nSetup={i18nSetup} />
    </ConfigProvider>
  </React.StrictMode>
);
