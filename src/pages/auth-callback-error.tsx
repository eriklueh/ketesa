import { Root } from "react-dom/client";
import React, { useEffect, useState } from "react";

import { TranslationProvider, createI18nSetup, useTranslate } from "../i18n/provider";

const supportedLocales = ["en", "de", "fa", "fr", "it", "ja", "ru", "uk", "zh"] as const;
const localeLabels = [
  { locale: "en", name: "English" },
  { locale: "de", name: "Deutsch" },
  { locale: "fr", name: "Fran\u00e7ais" },
  { locale: "it", name: "Italiano" },
  { locale: "ja", name: "\u65e5\u672c\u8a9e" },
  { locale: "fa", name: "\u0641\u0627\u0631\u0633\u06cc" },
  { locale: "ru", name: "\u0420\u0443\u0441\u0441\u043a\u0438\u0439" },
  { locale: "uk", name: "\u0423\u043a\u0440\u0430\u0457\u043d\u0441\u044c\u043a\u0430" },
  { locale: "zh", name: "\u7b80\u4f53\u4e2d\u6587" },
];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const loaders: Record<string, () => Promise<any>> = {
  en: () => import("../i18n/en").then(m => m.default),
  de: () => import("../i18n/de").then(m => m.default),
  fa: () => import("../i18n/fa").then(m => m.default),
  fr: () => import("../i18n/fr").then(m => m.default),
  it: () => import("../i18n/it").then(m => m.default),
  ja: () => import("../i18n/ja").then(m => m.default),
  ru: () => import("../i18n/ru").then(m => m.default),
  uk: () => import("../i18n/uk").then(m => m.default),
  zh: () => import("../i18n/zh").then(m => m.default),
};

const AuthCallbackErrorView = ({ message, onBack }: { message: string; onBack: () => void }): React.ReactElement => {
  const translate = useTranslate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-900">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg dark:bg-gray-800">
        <div className="mb-4 flex justify-center">
          <img src="./images/logo.webp" alt="Logo" className="h-20 w-20 rounded-full sm:h-28 sm:w-28" />
        </div>
        <div className="mb-6 text-center">
          <h2 className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
            {translate("ra.page.authentication_error")}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          {translate("ra.action.back")}
        </button>
      </div>
    </div>
  );
};

const AuthCallbackErrorApp = ({ message, onBack }: { message: string; onBack: () => void }) => {
  const [i18nSetup, setI18nSetup] = useState<Awaited<ReturnType<typeof createI18nSetup>> | null>(null);

  useEffect(() => {
    createI18nSetup(supportedLocales, localeLabels, loaders).then(setI18nSetup);
  }, []);

  if (!i18nSetup) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <TranslationProvider
      polyglot={i18nSetup.polyglot}
      locale={i18nSetup.locale}
      locales={i18nSetup.locales}
      onLocaleChange={i18nSetup.onLocaleChange}
    >
      <AuthCallbackErrorView message={message} onBack={onBack} />
    </TranslationProvider>
  );
};

export const renderAuthCallbackError = async (
  root: Root,
  { message, onBack }: { message: string; onBack: () => void }
) => {
  root.render(<AuthCallbackErrorApp message={message} onBack={onBack} />);
};
