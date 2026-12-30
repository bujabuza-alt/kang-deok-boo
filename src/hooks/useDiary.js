'use client';
// ──────────────────────────────────────────────────────────────────────────────
// hooks/useDiary.js
// '일기' 탭의 기록({ 'YYYY-MM-DD': { items, note } })을 localStorage에 저장합니다.
// ──────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useCallback } from 'react';
import { pushKey } from '@/lib/sync';
import { useSyncListener } from '@/hooks/useSyncListener';
import { isEmptyEntry, mergeEntries } from '@/lib/diary';

const STORAGE_KEY = 'kang-deok-boo-diary';

function read() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (e) {
    console.error('Failed to load diary:', e);
    return {};
  }
}

export function useDiary() {
  const [entries, setEntries] = useState({});
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(() => setEntries(read()), []);

  useEffect(() => {
    reload();
    setLoaded(true);
  }, [reload]);

  useSyncListener(STORAGE_KEY, reload);

  // entry가 비어 있으면 그 날짜의 기록을 지웁니다.
  const persist = useCallback((next) => {
    setEntries(next);
    try {
      const json = JSON.stringify(next);
      localStorage.setItem(STORAGE_KEY, json);
      pushKey(STORAGE_KEY, json);
    } catch (e) {
      console.error('Failed to save diary:', e);
    }
  }, []);

  const saveEntry = useCallback((date, entry) => {
    const next = read();
    if (!entry || isEmptyEntry(entry)) delete next[date];
    else next[date] = entry;
    persist(next);
  }, [persist]);

  const importEntries = useCallback((incoming) => persist(mergeEntries(read(), incoming)), [persist]);

  return { entries, loaded, saveEntry, importEntries };
}
