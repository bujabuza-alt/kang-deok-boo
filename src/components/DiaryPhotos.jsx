'use client';
// ──────────────────────────────────────────────────────────────────────────────
// components/DiaryPhotos.jsx
// 일기에 붙인 사진 목록과 추가·삭제·크게 보기.
// ──────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { compressImage, addImage, getImage } from '@/lib/diaryImages';
import { MAX_PHOTOS } from '@/lib/diary';

function Photo({ id, lm, onOpen, onRemove }) {
  const [src, setSrc] = useState(undefined); // undefined: 불러오는 중, null: 없음

  useEffect(() => {
    let cancelled = false;
    getImage(id)
      .then((data) => { if (!cancelled) setSrc(data); })
      .catch(() => { if (!cancelled) setSrc(null); });
    return () => { cancelled = true; };
  }, [id]);

  return (
    <div className={`relative aspect-square rounded-xl overflow-hidden ${lm ? 'bg-slate-100' : 'bg-gray-800'}`}>
      {src ? (
        <button onClick={() => onOpen(src)} className="w-full h-full" aria-label="사진 크게 보기">
          <img src={src} alt="일기 사진" className="w-full h-full object-cover" />
        </button>
      ) : (
        <p className={`h-full flex items-center justify-center text-[11px] text-center px-2 ${lm ? 'text-slate-400' : 'text-gray-500'}`}>
          {src === null ? '사진을 불러올 수 없어요' : '불러오는 중'}
        </p>
      )}
      <button onClick={onRemove} aria-label="사진 삭제" className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function DiaryPhotos({ ids, lm, onAdd, onRemove }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState(null);

  const pick = async (e) => {
    const files = [...e.target.files].slice(0, MAX_PHOTOS - ids.length);
    e.target.value = '';
    setError('');
    setBusy(true);
    for (const file of files) {
      try {
        onAdd(await addImage(await compressImage(file)));
      } catch (err) {
        console.error('사진 추가 실패:', err);
        setError('사진을 추가하지 못했어요. 다른 사진으로 시도해 주세요.');
      }
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {ids.map((id) => <Photo key={id} id={id} lm={lm} onOpen={setViewing} onRemove={() => onRemove(id)} />)}
        {ids.length < MAX_PHOTOS && (
          <label className={`aspect-square rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 cursor-pointer text-xs ${lm ? 'border-slate-300 text-slate-400' : 'border-gray-700 text-gray-500'}`}>
            <ImagePlus className="w-5 h-5" />
            {busy ? '추가 중' : '사진 추가'}
            <input type="file" accept="image/*" multiple onChange={pick} disabled={busy} className="sr-only" />
          </label>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-rose-500">{error}</p>}
      {viewing && (
        <button onClick={() => setViewing(null)} className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" aria-label="닫기">
          <img src={viewing} alt="일기 사진" className="max-w-full max-h-full object-contain" />
        </button>
      )}
    </div>
  );
}
