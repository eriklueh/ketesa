import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

// ---------------------------------------------------------------------------
// Simple localStorage-backed store with React subscription
// ---------------------------------------------------------------------------

type StoreListener = () => void;
const listeners = new Set<StoreListener>();

function emitChange() {
  listeners.forEach(l => l());
}

function subscribe(listener: StoreListener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Read a value from the app store (localStorage).
 * During the transition, also checks the legacy RaStore.* prefix.
 */
function readStoreValue<T>(key: string, defaultValue: T): T {
  // Try our key first
  const raw = localStorage.getItem(`app.${key}`);
  if (raw !== null) {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }

  // Fallback: check legacy react-admin store key
  const legacy = localStorage.getItem(`RaStore.${key}`);
  if (legacy !== null) {
    try {
      return JSON.parse(legacy) as T;
    } catch {
      return legacy as unknown as T;
    }
  }

  return defaultValue;
}

/**
 * Write a value to the app store.
 * Also writes to the legacy RaStore.* key for backward compatibility during transition.
 */
function writeStoreValue<T>(key: string, value: T) {
  const serialized = JSON.stringify(value);
  localStorage.setItem(`app.${key}`, serialized);
  // Write legacy key so react-admin components still work
  localStorage.setItem(`RaStore.${key}`, serialized);
  emitChange();
}

// ---------------------------------------------------------------------------
// React hook
// ---------------------------------------------------------------------------

/**
 * Hook to read/write values from the app store.
 * Replaces react-admin's useStore() hook.
 *
 * Usage:
 *   const [value, setValue] = useAppStore<boolean>("isMAS", false);
 */
export function useAppStore<T>(key: string, defaultValue: T): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => readStoreValue(key, defaultValue),
    () => defaultValue
  );

  const setValue = useCallback(
    (newValue: T) => {
      writeStoreValue(key, newValue);
    },
    [key]
  );

  return [value, setValue];
}

// ---------------------------------------------------------------------------
// Provider (optional, for injecting into the component tree)
// ---------------------------------------------------------------------------

const AppStoreContext = createContext<typeof useAppStore>(useAppStore);

export const AppStoreProvider = ({ children }: { children: ReactNode }) => {
  return <AppStoreContext.Provider value={useAppStore}>{children}</AppStoreContext.Provider>;
};

export const useAppStoreContext = () => useContext(AppStoreContext);
