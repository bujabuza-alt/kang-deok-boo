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
