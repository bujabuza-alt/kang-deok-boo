// ──────────────────────────────────────────────────────────────────────────────
// lib/categories.js
// 카테고리별 설정: 삭제(메뉴에서 빼기, 데이터는 유지)와 홈 바로가기 표시 여부.
// ──────────────────────────────────────────────────────────────────────────────

// '설정'을 지우면 복원할 길이 없으므로 삭제할 수 없습니다.
export const UNDELETABLE = ['settings'];

export const DEFAULT_CATEGORY_PREFS = { removed: [], shortcuts: {} };

export function normalizeCategoryPrefs(saved) {
  return {
    removed: Array.isArray(saved?.removed) ? saved.removed.filter((id) => !UNDELETABLE.includes(id)) : [],
    shortcuts: saved?.shortcuts && typeof saved.shortcuts === 'object' ? saved.shortcuts : {},
  };
}

// 사용자가 고른 적이 없으면 주 화면(홈/지출/타임박스)은 끔, 나머지는 켬.
export function isShortcut(prefs, id, mainIds) {
  return prefs.shortcuts[id] ?? !mainIds.includes(id);
}
