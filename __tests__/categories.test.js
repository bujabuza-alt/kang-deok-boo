import { normalizeCategoryPrefs } from '../src/lib/categories';
import { isEmptyEntry, imageIds } from '../src/lib/diary';

test('설정 카테고리는 삭제할 수 없음', () => {
  expect(normalizeCategoryPrefs({ removed: ['settings', 'memo'] }).removed).toEqual(['memo']);
});

test('사진만 있는 일기는 비어 있지 않음', () => {
  const entry = { items: [], note: '', images: ['a'] };
  expect(isEmptyEntry(entry)).toBe(false);
  expect(imageIds({ '2026-12-30': entry, '2026-12-29': { items: [], note: 'x' } })).toEqual(['a']);
});
