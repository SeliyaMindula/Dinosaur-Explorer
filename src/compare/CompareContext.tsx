import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const MAX_COMPARE = 4;
const STORAGE_KEY = 'dino-explorer:compare';

interface CompareState {
  selected: string[];
  isSelected: (slug: string) => boolean;
  toggle: (slug: string) => void;
  remove: (slug: string) => void;
  set: (slugs: string[]) => void;
  clear: () => void;
  isFull: boolean;
}

const CompareContext = createContext<CompareState | null>(null);

function readStored(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string').slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selected, setSelected] = useState<string[]>(readStored);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
    } catch {
      /* storage unavailable (private mode) – selection simply isn't persisted */
    }
  }, [selected]);

  const toggle = useCallback((slug: string) => {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length >= MAX_COMPARE ? prev : [...prev, slug]
    );
  }, []);
  const remove = useCallback((slug: string) => setSelected((prev) => prev.filter((s) => s !== slug)), []);
  const set = useCallback((slugs: string[]) => setSelected(slugs.slice(0, MAX_COMPARE)), []);
  const clear = useCallback(() => setSelected([]), []);

  const value = useMemo<CompareState>(
    () => ({ selected, isSelected: (s) => selected.includes(s), toggle, remove, set, clear, isFull: selected.length >= MAX_COMPARE }),
    [selected, toggle, remove, set, clear]
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
};

export function useCompare(): CompareState {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside <CompareProvider>');
  return ctx;
}
