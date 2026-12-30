'use client';
// ──────────────────────────────────────────────────────────────────────────────
// components/DiaryApp.jsx
// '일기' 탭. 오늘의 질문에 답하고, 지난 일기를 날짜별로 다시 보고 고칩니다.
// 입력 칸을 벗어날 때마다 자동 저장합니다.
// ──────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useDiary } from '@/hooks/useDiary';
import { diaryDate, draftFor, parseImport } from '@/lib/diary';
import { IconButton } from './ui/IconButton';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { DiaryPhotos } from './DiaryPhotos';
import { deleteImage, uploadPendingImages } from '@/lib/diaryImages';

function DiaryEditor({ date, initial, lm, onSave }) {
  const [draft, setDraft] = useState(initial);
  const [dirty, setDirty] = useState(false);

  // 다른 기기에서 갱신된 내용은, 여기서 쓰는 중이 아닐 때만 반영합니다.
  const incoming = JSON.stringify(initial);
  useEffect(() => {
    if (!dirty) setDraft(JSON.parse(incoming));
  }, [incoming, dirty]);

  // 사진은 처리에 시간이 걸리므로, 그 사이의 최신 입력을 ref로 따라갑니다.
  const latest = useRef(draft);
  latest.current = draft;
  const saveImages = (images) => {
    const next = { ...latest.current, images };
    latest.current = next;
    setDraft(next);
    onSave(date, next);
    setDirty(false);
  };

  const change = (next) => { setDraft(next); setDirty(true); };
  const commit = () => {
    if (!dirty) return;
    onSave(date, draft);
    setDirty(false);
  };

  const field = `w-full rounded-xl px-3 py-2 text-sm focus:outline-none resize-none ${
    lm ? 'bg-slate-100 text-slate-700 placeholder:text-slate-400' : 'bg-gray-800 text-gray-100 placeholder:text-gray-500'
  }`;
  const label = `block text-sm font-bold mb-1.5 ${lm ? 'text-slate-800' : 'text-gray-100'}`;

  return (
    <div className="space-y-4">
      {draft.items.map((item, i) => (
        <label key={item.q} className="block">
          <span className={label}>{item.q}</span>
          <textarea
            rows={2}
            value={item.a}
            onChange={(e) => change({ ...draft, items: draft.items.map((it, j) => (j === i ? { ...it, a: e.target.value } : it)) })}
            onBlur={commit}
            className={field}
          />
        </label>
      ))}
      <label className="block">
        <span className={label}>자유롭게</span>
        <textarea
          rows={4}
          value={draft.note}
          onChange={(e) => change({ ...draft, note: e.target.value })}
          onBlur={commit}
          className={field}
        />
      </label>
      <div>
        <span className={label}>사진</span>
        <DiaryPhotos
          ids={draft.images || []}
          lm={lm}
          onAdd={(id) => saveImages([...(latest.current.images || []), id])}
          onRemove={(id) => {
            saveImages(latest.current.images.filter((i) => i !== id));
            deleteImage(id).catch((e) => console.warn(e));
          }}
        />
      </div>
      <button
        onClick={commit}
        disabled={!dirty}
        className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-medium text-sm disabled:opacity-40"
      >
        {dirty ? '저장' : '저장됨'}
      </button>
    </div>
  );
}

export function DiaryApp() {
  const { theme } = useTheme();
  const lm = theme === 'light';
  const { entries, loaded, saveEntry, importEntries } = useDiary();
  const [importMsg, setImportMsg] = useState('');
  const [today] = useState(() => diaryDate());
  const [date, setDate] = useState(today);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [version, setVersion] = useState(0); // 삭제 후 입력 칸을 새로 만듭니다.

  // 오프라인 등으로 올라가지 못한 사진을 다시 올립니다.
  useEffect(() => { uploadPendingImages().catch(() => {}); }, []);

  const importFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const incoming = parseImport(await file.text());
      importEntries(incoming);
      setVersion((v) => v + 1);
      setImportMsg(`${Object.keys(incoming).length}일치를 가져왔어요.`);
    } catch {
      setImportMsg('일기 가져오기 파일이 아니에요.');
    }
  };

  if (!loaded) return null;

  const dates = Object.keys(entries).sort().reverse();

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-6">
      <div className="flex items-center gap-2 mb-5">
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          aria-label="일기 날짜"
          className={`rounded-xl px-3 py-2 text-sm ${lm ? 'bg-slate-100 text-slate-700' : 'bg-gray-800 text-gray-100 [color-scheme:dark]'}`}
        />
        {date !== today && (
          <button onClick={() => setDate(today)} className={`text-sm font-medium ${lm ? 'text-indigo-600' : 'text-violet-400'}`}>
            오늘
          </button>
        )}
        <div className="ml-auto">
          {entries[date] && <IconButton icon={Trash2} tone="danger" label="일기 삭제" onClick={() => setDeleteConfirm(true)} />}
        </div>
      </div>

      <DiaryEditor key={`${date}-${version}`} date={date} initial={draftFor(entries, date)} lm={lm} onSave={saveEntry} />

      {dates.length > 0 && (
        <div className="mt-8">
          <h3 className={`text-sm font-bold mb-2 ${lm ? 'text-slate-800' : 'text-white'}`}>지난 일기 {dates.length}개</h3>
          <ul className="space-y-2">
            {dates.map((d) => (
              <li key={d}>
                <button
                  onClick={() => { setDate(d); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className={`w-full text-left p-3 rounded-2xl border ${lm ? 'bg-white border-slate-100' : 'bg-gray-900 border-gray-800'}`}
                >
                  <p className={`text-xs font-bold ${lm ? 'text-slate-700' : 'text-gray-200'}`}>{d}</p>
                  <p className={`text-xs truncate ${lm ? 'text-slate-500' : 'text-gray-400'}`}>
                    {entries[d].items.find((i) => i.a.trim())?.a || entries[d].note || '사진'}
                    {entries[d].images?.length ? ` · 사진 ${entries[d].images.length}장` : ''}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <label className={`mt-6 block text-center py-2.5 rounded-xl text-xs font-bold cursor-pointer ${lm ? 'bg-slate-100 text-slate-600' : 'bg-gray-800 text-gray-400'}`}>
        일기 가져오기
        <input type="file" accept=".json,application/json" onChange={importFile} className="sr-only" />
      </label>
      {importMsg && <p className={`mt-2 text-xs text-center ${lm ? 'text-slate-500' : 'text-gray-400'}`}>{importMsg}</p>}

      <ConfirmDialog
        open={deleteConfirm}
        title="일기 삭제"
        message={`${date} 일기를 삭제할까요? 되돌릴 수 없어요.`}
        onConfirm={() => { (entries[date]?.images || []).forEach((id) => deleteImage(id).catch(() => {})); saveEntry(date, null); setVersion((v) => v + 1); setDeleteConfirm(false); }}
        onCancel={() => setDeleteConfirm(false)}
      />
    </div>
  );
}
