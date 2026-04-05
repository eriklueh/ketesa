import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type Theme = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  /** The user-chosen theme preference (may be "system"). */
  theme: Theme;
  /** Update the persisted theme preference. */
  setTheme: (theme: Theme) => void;
  /** The concrete theme after resolving "system" via the OS media query. */
  resolvedTheme: ResolvedTheme;
}

const STORAGE_KEY = "app.theme";

function getSystemPreference(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "system";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  return "system";
}

function _resolve(theme: Theme): ResolvedTheme {
  return theme === "system" ? getSystemPreference() : theme;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  setTheme: () => {},
  resolvedTheme: "light",
});

interface ThemeProviderProps {
  children: React.ReactNode;
  /** Theme to use when nothing is stored in localStorage. Defaults to "system". */
  defaultTheme?: Theme;
}

export function ThemeProvider({ children, defaultTheme = "system" }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = readStoredTheme();
    // If nothing was persisted yet, honour the caller-supplied default
    return stored === "system" && !localStorage.getItem(STORAGE_KEY) ? defaultTheme : stored;
  });

  const [systemPreference, setSystemPreference] = useState<ResolvedTheme>(getSystemPreference);

  const resolvedTheme: ResolvedTheme = theme === "system" ? systemPreference : theme;

  // Persist to localStorage and update state
  const setTheme = useCallback((next: Theme) => {
    localStorage.setItem(STORAGE_KEY, next);
    setThemeState(next);
  }, []);

  // Apply / remove the "dark" class on <html> whenever the resolved theme changes
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("no-transitions");
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove("no-transitions");
      });
    });
  }, [resolvedTheme]);

  // Listen for OS-level colour-scheme changes so "system" stays in sync
  useEffect(() => {
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      setSystemPreference(e.matches ? "dark" : "light");
    };
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme, resolvedTheme }),
    [theme, setTheme, resolvedTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Access the current theme and the setter from any descendant component. */
export const useTheme = () => useContext(ThemeContext);
