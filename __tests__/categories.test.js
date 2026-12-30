import { normalizeCategoryPrefs, isShortcut } from '../src/lib/categories';
import { isEmptyEntry, imageIds } from '../src/lib/diary';

test('설정 카테고리는 삭제할 수 없음', () => {
  expect(normalizeCategoryPrefs({ removed: ['settings', 'memo'] }).removed).toEqual(['memo']);
});

test('바로가기 기본값과 개별 설정', () => {
  const prefs = normalizeCategoryPrefs({ shortcuts: { memo: false, expense: true } });
  const main = ['home', 'expense', 'timebox'];
  expect(isShortcut(prefs, 'memo', main)).toBe(false);
  expect(isShortcut(prefs, 'expense', main)).toBe(true);
  expect(isShortcut(prefs, 'timebox', main)).toBe(false);
  expect(isShortcut(prefs, 'diary', main)).toBe(true);
});

test('사진만 있는 일기는 비어 있지 않음', () => {
  const entry = { items: [], note: '', images: ['a'] };
  expect(isEmptyEntry(entry)).toBe(false);
  expect(imageIds({ '2026-12-30': entry, '2026-12-29': { items: [], note: 'x' } })).toEqual(['a']);
});
