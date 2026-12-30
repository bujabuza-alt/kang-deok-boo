// ──────────────────────────────────────────────────────────────────────────────
// lib/diary.js
// '일기' 탭의 날짜 계산과 오늘의 질문. 질문은 '있었던 일 / 기분 / 남기는 말'
// 세 묶음에서 하나씩, 날짜에 따라 돌아가며 고릅니다.
// ──────────────────────────────────────────────────────────────────────────────

export const DIARY_QUESTIONS = [
  [
    '오늘 가장 기억에 남는 장면은?',
    '오늘 가게에서 있었던 일 하나는?',
    '오늘 평소와 달랐던 점은?',
    '오늘 누구와 어떤 이야기를 나눴나?',
    '오늘 먹은 것 중 떠오르는 것은?',
  ],
  [
    '오늘 기분을 한마디로 하면?',
    '오늘 가장 좋았던 순간은?',
    '오늘 가장 지쳤던 순간은?',
    '오늘 마음이 편했던 때는?',
  ],
  [
    '오늘의 나에게 한마디 한다면?',
    '내일 해보고 싶은 작은 일은?',
    '오늘 잘 넘긴 일이 있다면?',
    '나중에 다시 읽을 나에게 남길 말은?',
  ],
];

export const MAX_PHOTOS = 6;

// 자정을 넘겨 쓰는 경우가 많으므로, 새벽 4시 전까지는 전날 일기로 봅니다.
const DAY_STARTS_AT_HOUR = 4;

export function diaryDate(now = new Date()) {
  const d = new Date(now.getTime() - DAY_STARTS_AT_HOUR * 60 * 60 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function questionsFor(date) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
  return DIARY_QUESTIONS.map((group) => group[day % group.length]);
}

// 저장된 일기가 있으면 그때의 질문을 그대로 쓰고, 없으면 오늘의 질문으로 빈 칸을 만듭니다.
export function draftFor(entries, date) {
  const saved = entries[date];
  if (saved) return saved;
  return { items: questionsFor(date).map((q) => ({ q, a: '' })), note: '', images: [] };
}

export function imageIds(entries) {
  return Object.values(entries || {}).flatMap((e) => e.images || []);
}

// 가져온 일기를 기존 일기에 합칩니다. 기존 내용은 덮어쓰지 않고, 같은 내용은 한 번만 넣습니다.
export function mergeEntries(current, incoming) {
  const next = { ...current };
  for (const [date, entry] of Object.entries(incoming)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const base = next[date] || { items: [], note: '', images: [] };
    const items = base.items.map((i) => ({ ...i }));
    let note = base.note;
    const addNote = (text) => {
      if (text && !note.includes(text)) note = note ? `${note}\n${text}` : text;
    };
    for (const { q, a } of entry.items || []) {
      if (typeof q !== 'string' || typeof a !== 'string' || !a.trim()) continue;
      const same = items.find((i) => i.q === q);
      if (!same) items.push({ q, a });
      else if (!same.a.trim()) same.a = a;
      else if (same.a !== a) addNote(`${q} ${a}`);
    }
    addNote(typeof entry.note === 'string' ? entry.note : '');
    const merged = { ...base, items, note };
    if (!isEmptyEntry(merged)) next[date] = merged;
  }
  return next;
}

// 가져오기 파일({ type: 'kdb-diary', entries })을 읽습니다. 형식이 다르면 오류.
export function parseImport(text) {
  const json = JSON.parse(text);
  if (json?.type !== 'kdb-diary' || !json.entries || typeof json.entries !== 'object') {
    throw new Error('not a diary import file');
  }
  return json.entries;
}

export function isEmptyEntry(entry) {
  return !entry.note.trim() && !entry.images?.length && entry.items.every((i) => !i.a.trim());
}
