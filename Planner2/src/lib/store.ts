import { useCallback, useEffect, useState } from "react";
import type { AppState } from "@/lib/types";
import { createInitialState, SEED_VERSION } from "@/lib/seed";

const STORAGE_KEY = "life-os-state";

function loadState(): AppState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || parsed.seedVersion !== SEED_VERSION) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable */
    }
  }, [state, ready]);

  const update = useCallback(
    (fn: (s: AppState) => AppState) => {
      setState((prev) => fn(prev));
    },
    []
  );

  const replace = useCallback((next: AppState) => {
    setState(next);
  }, []);

  return { state, update, replace, ready };
}

export function clearStorage() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}