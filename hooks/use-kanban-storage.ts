"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { kanbanSeed, STORAGE_KEY } from "@/lib/kanban-seed";
import type { BoardState } from "@/lib/kanban-types";

function readInitial(): BoardState {
  if (typeof window === "undefined") return kanbanSeed;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return kanbanSeed;
    const parsed = JSON.parse(raw) as BoardState;
    if (!parsed.columns || !parsed.cards || !parsed.columnOrder) {
      return kanbanSeed;
    }
    return parsed;
  } catch (e) {
    console.warn("[kanban] corrupted storage, using seed", e);
    return kanbanSeed;
  }
}

export function useKanbanStorage() {
  const [state, setState] = useState<BoardState>(kanbanSeed);
  const [hydrated, setHydrated] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate from localStorage after mount (avoids SSR mismatch)
  useEffect(() => {
    setState(readInitial());
    setHydrated(true);
  }, []);

  // Persist with debounce
  useEffect(() => {
    if (!hydrated) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        console.warn("[kanban] failed to persist", e);
      }
    }, 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [state, hydrated]);

  const reset = useCallback(() => setState(kanbanSeed), []);

  return { state, setState, hydrated, reset };
}
