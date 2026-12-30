'use client';
// ──────────────────────────────────────────────────────────────────────────────
// hooks/useCategoryPrefs.js
// 카테고리 설정을 localStorage에 저장하고 동기화합니다.
// ──────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useCallback } from 'react';
import { pushKey, SYNC_EVENT } from '@/lib/sync';
import { useSyncListener } from '@/hooks/useSyncListener';
import { DEFAULT_CATEGORY_PREFS, normalizeCategoryPrefs } from '@/lib/categories';

const KEY = 'kang-deok-boo-categories';

export function useCategoryPrefs() {
  const [prefs, setPrefs] = useState(DEFAULT_CATEGORY_PREFS);

  const reload = useCallback(() => {
    try {
      const stored = localStorage.getItem(KEY);
      setPrefs(normalizeCategoryPrefs(stored ? JSON.parse(stored) : null));
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);
  useSyncListener(KEY, reload);

  const savePrefs = useCallback((next) => {
    setPrefs(next);
    try {
      const json = JSON.stringify(next);
      localStorage.setItem(KEY, json);
      pushKey(KEY, json);
      // 같은 화면의 다른 훅 인스턴스(하단 탭바 등)도 바로 다시 읽도록 합니다.
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key: KEY } }));
    } catch (e) {
      console.error('Failed to save categories:', e);
    }
  }, []);

  return { prefs, savePrefs };
}
