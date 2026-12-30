// ──────────────────────────────────────────────────────────────────────────────
// lib/categories.js
// 카테고리별 설정: 삭제(메뉴에서 빼기, 데이터는 유지).
// ──────────────────────────────────────────────────────────────────────────────

// '설정'을 지우면 복원할 길이 없으므로 삭제할 수 없습니다.
export const UNDELETABLE = ['settings'];

export const DEFAULT_CATEGORY_PREFS = { removed: [] };

export function normalizeCategoryPrefs(saved) {
  return {
    removed: Array.isArray(saved?.removed) ? saved.removed.filter((id) => !UNDELETABLE.includes(id)) : [],
  };
}
