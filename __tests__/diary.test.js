import { diaryDate, questionsFor, draftFor, isEmptyEntry, DIARY_QUESTIONS } from '../src/lib/diary';
import { SYNC_KEY_NAMES } from '../src/lib/syncKeys';

test('새벽 4시 전은 전날 일기', () => {
  expect(diaryDate(new Date(2027, 0, 1, 3, 59))).toBe('2026-12-31');
  expect(diaryDate(new Date(2027, 0, 1, 4, 0))).toBe('2027-01-01');
});

test('질문은 묶음마다 하나씩, 날마다 바뀜', () => {
  const a = questionsFor('2026-12-30');
  const b = questionsFor('2026-12-31');
  a.forEach((q, i) => {
    expect(DIARY_QUESTIONS[i]).toContain(q);
    expect(b[i]).not.toBe(q);
  });
});

test('저장된 일기가 있으면 그대로, 빈 일기는 비어 있다고 판단', () => {
  const saved = { items: [{ q: '예전 질문', a: '답' }], note: '' };
  expect(draftFor({ '2026-12-30': saved }, '2026-12-30')).toBe(saved);
  expect(isEmptyEntry(draftFor({}, '2026-12-30'))).toBe(true);
  expect(isEmptyEntry(saved)).toBe(false);
});

test('일기는 동기화·백업 대상', () => {
  expect(SYNC_KEY_NAMES).toContain('kang-deok-boo-diary');
});

test('가져오기는 기존 내용을 덮어쓰지 않고 두 번 해도 같음', () => {
  const { mergeEntries, parseImport } = require('../src/lib/diary');
  const current = { '2026-12-30': { items: [{ q: 'A', a: '앱' }], note: '', images: ['x'] } };
  const incoming = parseImport(JSON.stringify({
    type: 'kdb-diary',
    entries: { '2026-12-30': { items: [{ q: 'A', a: '채팅' }] }, '2026-12-31': { items: [{ q: 'B', a: '답' }] } },
  }));
  const once = mergeEntries(current, incoming);
  expect(once['2026-12-30']).toEqual({ items: [{ q: 'A', a: '앱' }], note: 'A 채팅', images: ['x'] });
  expect(once['2026-12-31'].items).toEqual([{ q: 'B', a: '답' }]);
  expect(mergeEntries(once, incoming)).toEqual(once);
  expect(() => parseImport('{"type":"kdb-full"}')).toThrow();
});
