import { useCallback, useEffect, useState } from "react";
import type { AppState } from "@/lib/types";
import { normalizeState } from "@/lib/automation";
import { seedState } from "@/lib/seed";

const STORAGE_KEY = "life-os-state-v1";

function loadState(): AppState {
  if (typeof window === "undefined") return seedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    // If persisted data was empty/malformed, fall back to seed.
    if (normalized.lanes.length === 0) return seedState();
    return normalized;
  } catch {
    return seedState();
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
      // storage full or unavailable; ignore
    }
  }, [state, ready]);

  const update = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => normalizeState(updater(prev)));
    },
    []
  );

  const replace = useCallback((next: unknown) => {
    setState(normalizeState(next));
  }, []);

  const reset = useCallback(() => {
    setState(seedState());
  }, []);

  return { state, setState: update, replace, reset, ready };
}