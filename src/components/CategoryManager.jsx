'use client';
// ──────────────────────────────────────────────────────────────────────────────
// components/CategoryManager.jsx
// 카테고리마다 홈 바로가기를 켜고 끄고, 삭제·복원합니다.
// ──────────────────────────────────────────────────────────────────────────────
import { useState } from 'react';
import { Trash2, RotateCcw } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useCategoryPrefs } from '@/hooks/useCategoryPrefs';
import { UNDELETABLE, isShortcut } from '@/lib/categories';
import { NAV_ITEMS, MAIN_TABS } from './navItems';
import { IconButton } from './ui/IconButton';
import { ConfirmDialog } from './ui/ConfirmDialog';

const MAIN_IDS = MAIN_TABS.map((t) => t.id);

export function CategoryManager() {
  const { theme } = useTheme();
  const lm = theme === 'light';
  const { prefs, savePrefs } = useCategoryPrefs();
  const [confirm, setConfirm] = useState(null);

  const items = NAV_ITEMS.filter((t) => t.id !== 'home');
  const active = items.filter((t) => !prefs.removed.includes(t.id));
  const removed = items.filter((t) => prefs.removed.includes(t.id));
  const row = `flex items-center gap-2 px-3 py-1.5 min-h-11 rounded-xl ${lm ? 'bg-slate-50 border border-slate-100' : 'bg-gray-800'}`;
  const name = `flex-1 text-sm font-medium ${lm ? 'text-slate-700' : 'text-gray-200'}`;

  return (
    <div className="space-y-2">
      <p className={`text-xs ${lm ? 'text-slate-400' : 'text-gray-500'}`}>
        카테고리마다 홈 바로가기를 고르거나 삭제하세요. 삭제해도 기록은 남고, 언제든 복원할 수 있어요.
      </p>
      <ul className="space-y-2">
        {active.map(({ id, label, icon: Icon }) => {
          const on = isShortcut(prefs, id, MAIN_IDS);
          return (
            <li key={id} className={row}>
              <Icon className={`w-4 h-4 ${lm ? 'text-indigo-600' : 'text-violet-400'}`} />
              <span className={name}>{label}</span>
              <label className={`flex items-center gap-1.5 text-xs ${lm ? 'text-slate-500' : 'text-gray-400'}`}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => savePrefs({ ...prefs, shortcuts: { ...prefs.shortcuts, [id]: !on } })}
                  aria-label={`${label} 바로가기`}
                />
                바로가기
              </label>
              {UNDELETABLE.includes(id)
                ? <span className="w-8" />
                : <IconButton icon={Trash2} tone="danger" label={`${label} 삭제`} onClick={() => setConfirm({ id, label })} />}
            </li>
          );
        })}
      </ul>
      {removed.length > 0 && (
        <>
          <p className={`text-xs font-bold pt-2 ${lm ? 'text-slate-500' : 'text-gray-400'}`}>삭제한 카테고리</p>
          <ul className="space-y-2">
            {removed.map(({ id, label }) => (
              <li key={id} className={row}>
                <span className={name}>{label}</span>
                <IconButton
                  icon={RotateCcw}
                  label={`${label} 복원`}
                  onClick={() => savePrefs({ ...prefs, removed: prefs.removed.filter((r) => r !== id) })}
                />
              </li>
            ))}
          </ul>
        </>
      )}
      <ConfirmDialog
        open={!!confirm}
        title="카테고리 삭제"
        message={confirm ? `'${confirm.label}' 카테고리를 메뉴에서 삭제할까요? 기록은 남고, 여기서 복원할 수 있어요.` : ''}
        onConfirm={() => { savePrefs({ ...prefs, removed: [...prefs.removed, confirm.id] }); setConfirm(null); }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
