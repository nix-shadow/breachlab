"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { DifficultyTier } from "@/lib/levels";

export type LevelFilter = "all" | DifficultyTier;

interface LevelContextValue {
  selectedLevel: LevelFilter;
  setSelectedLevel: (level: LevelFilter) => void;
}

const STORAGE_KEY = "breachlab_selected_level";

const LevelContext = createContext<LevelContextValue>({
  selectedLevel: "all",
  setSelectedLevel: () => {},
});

export function LevelProvider({ children }: { children: ReactNode }) {
  const [selectedLevel, setSelectedLevelState] = useState<LevelFilter>("all");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as LevelFilter | null;
      if (
        saved &&
        [
          "all",
          "newbie",
          "basic",
          "intermediate",
          "advanced",
          "insane",
        ].includes(saved)
      ) {
        // Defer via microtask to satisfy React 19 set-state-in-effect rule
        queueMicrotask(() => setSelectedLevelState(saved));
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  function setSelectedLevel(level: LevelFilter) {
    setSelectedLevelState(level);
    try {
      window.localStorage.setItem(STORAGE_KEY, level);
    } catch {
      // Ignore storage access issues
    }
  }

  return (
    <LevelContext.Provider value={{ selectedLevel, setSelectedLevel }}>
      {children}
    </LevelContext.Provider>
  );
}

export function useLevel(): LevelContextValue {
  return useContext(LevelContext);
}
