import Polyglot from "node-polyglot";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { merge } from "lodash";

import type { SynapseTranslationMessages } from "./types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LocaleInfo {
  locale: string;
  name: string;
}

interface TranslationContextValue {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  translate: (key: string, options?: Record<string, any>) => string;
  locale: string;
  setLocale: (locale: string) => Promise<void>;
  locales: LocaleInfo[];
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const TranslationContext = createContext<TranslationContextValue | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface TranslationProviderProps {
  children: ReactNode;
  polyglot: Polyglot;
  locale: string;
  locales: LocaleInfo[];
  onLocaleChange: (locale: string) => Promise<void>;
}

export const TranslationProvider = ({
  children,
  polyglot,
  locale,
  locales,
  onLocaleChange,
}: TranslationProviderProps) => {
  const [currentLocale, setCurrentLocale] = useState(locale);
  const polyglotRef = useRef(polyglot);
  polyglotRef.current = polyglot;

  // Force re-render counter when polyglot phrases change
  const [, setGeneration] = useState(0);

  const setLocale = useCallback(
    async (newLocale: string) => {
      await onLocaleChange(newLocale);
      setCurrentLocale(newLocale);
      setGeneration(g => g + 1);
    },
    [onLocaleChange]
  );

  const translate = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (key: string, options?: Record<string, any>) => {
      return polyglotRef.current.t(key, options);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentLocale] // re-create when locale changes
  );

  const value = useMemo<TranslationContextValue>(
    () => ({
      translate,
      locale: currentLocale,
      setLocale,
      locales,
    }),
    [translate, currentLocale, setLocale, locales]
  );

  return <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>;
};

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

function useTranslationContext(): TranslationContextValue {
  const ctx = useContext(TranslationContext);
  if (!ctx) {
    throw new Error("useTranslate must be used within a TranslationProvider");
  }
  return ctx;
}

/**
 * Returns a translate function compatible with react-admin's useTranslate().
 * Usage: const translate = useTranslate(); translate("resources.users.name", { smart_count: 2 })
 */
export const useTranslate = () => {
  return useTranslationContext().translate;
};

/**
 * Returns the current locale string (e.g. "en", "de", "fr").
 */
export const useLocale = () => {
  return useTranslationContext().locale;
};

/**
 * Returns a function to change the current locale.
 */
export const useSetLocale = () => {
  return useTranslationContext().setLocale;
};

/**
 * Returns [locale, setLocale] tuple, similar to react-admin's useLocaleState().
 */
export const useLocaleState = (): [string, (locale: string) => Promise<void>] => {
  const ctx = useTranslationContext();
  return [ctx.locale, ctx.setLocale];
};

/**
 * Returns the list of available locales with their display names.
 */
export const useLocales = () => {
  return useTranslationContext().locales;
};

// ---------------------------------------------------------------------------
// Factory: create the Polyglot instance + provider props
// ---------------------------------------------------------------------------

const LOCALE_STORAGE_KEY = "app.locale";

interface I18nSetup {
  polyglot: Polyglot;
  locale: string;
  locales: LocaleInfo[];
  onLocaleChange: (locale: string) => Promise<void>;
}

export function resolveBrowserLocale(): string {
  const full = navigator.language ?? navigator.languages?.[0] ?? "en";
  return full.split("-")[0].toLowerCase();
}

export async function createI18nSetup(
  supportedLocales: readonly string[],
  localeLabels: LocaleInfo[],
  loaders: Record<string, () => Promise<SynapseTranslationMessages>>
): Promise<I18nSetup> {
  // Resolve initial locale
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
  // Also check legacy key from react-admin's useStore
  const legacyStored = localStorage.getItem("RaStore.locale");
  let initialLocale = "en";

  if (stored && supportedLocales.includes(stored)) {
    initialLocale = stored;
  } else if (legacyStored) {
    try {
      const parsed = JSON.parse(legacyStored) as string;
      if (supportedLocales.includes(parsed)) {
        initialLocale = parsed;
        // Migrate to new key
        localStorage.setItem(LOCALE_STORAGE_KEY, parsed);
      }
    } catch {
      // ignore
    }
  } else {
    const browser = resolveBrowserLocale();
    if (supportedLocales.includes(browser)) {
      initialLocale = browser;
    }
  }

  // Load English as base + initial locale
  const enMessages = await loaders.en();
  const cache: Record<string, SynapseTranslationMessages> = { en: enMessages };

  if (initialLocale !== "en") {
    const localeMessages = await loaders[initialLocale]();
    cache[initialLocale] = merge({}, enMessages, localeMessages);
  }

  // Create Polyglot instance
  const polyglot = new Polyglot({
    locale: initialLocale,
    phrases: cache[initialLocale] || enMessages,
    allowMissing: true,
  });

  // Set HTML lang/dir
  const setHtmlLang = (locale: string) => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "fa" ? "rtl" : "ltr";
  };
  setHtmlLang(initialLocale);

  const onLocaleChange = async (newLocale: string) => {
    if (!supportedLocales.includes(newLocale)) return;

    if (!cache[newLocale]) {
      const msgs = await loaders[newLocale]();
      cache[newLocale] = merge({}, enMessages, msgs);
    }

    polyglot.locale(newLocale);
    polyglot.replace(cache[newLocale]);
    setHtmlLang(newLocale);
    localStorage.setItem(LOCALE_STORAGE_KEY, newLocale);
    // Also write to legacy key so react-admin components still work during transition
    localStorage.setItem("RaStore.locale", JSON.stringify(newLocale));
  };

  return {
    polyglot,
    locale: initialLocale,
    locales: localeLabels,
    onLocaleChange,
  };
}
