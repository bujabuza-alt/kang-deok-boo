'use client';
// ──────────────────────────────────────────────────────────────────────────────
// components/HomeDashboard.jsx
// '홈' 탭. 카테고리마다 요약 카드를 하나씩 보여주고, 누르면 해당 화면으로 이동합니다.
// '편집'을 누르면 카드 순서·표시 여부·크기(자세히/간단히)를 사용자가 직접 바꿀 수 있습니다.
// ──────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, TouchSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Wallet, CalendarClock, ChevronRight, GripVertical, Eye, EyeOff, SlidersHorizontal,
  Utensils, StickyNote, NotebookPen, ShoppingBag, Dumbbell,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useTimebox, currentSlotKey } from '@/hooks/useTimebox';
import { useHomeLayout } from '@/hooks/useHomeLayout';
import { DEFAULT_HOME_LAYOUT } from '@/lib/homeLayout';
import { fmt } from '@/expense/utils';
import { getBudgetSummary } from '@/expense/bridge';
import { Card } from './ui/Card';
import { useCategoryPrefs } from '@/hooks/useCategoryPrefs';
import { useMemos } from '@/hooks/useMemos';
import { useDiary } from '@/hooks/useDiary';
import { useWishlist } from '@/hooks/useWishlist';
import { useWorkouts } from '@/hooks/useWorkouts';
import { diaryDate } from '@/lib/diary';
import { summarize } from '@/lib/workout';
import { PRESET_MENUS, useCustomMenus } from './MealMenu';
import { CategoryManager } from './CategoryManager';

const CARD_LABELS = {
  expense: '이번달 지출',
  timebox: '오늘의 타임박스',
  meal: '식사메뉴',
  memo: '메모',
  diary: '오늘의 일기',
  wishlist: '위시리스트',
  workout: '오늘의 운동',
};

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 카드 공통 틀: compact면 한 줄 요약만, full이면 children(상세)까지 보여줍니다.
function SummaryCard({ lm, icon: Icon, iconCls, title, subtitle, onClick, compact, children }) {
  return (
    <button onClick={onClick} className="w-full text-left">
      <Card className={`transition-colors ${compact ? '!py-2.5' : ''} ${lm ? 'hover:border-indigo-200' : 'hover:border-violet-700'}`}>
        <div className="flex items-center gap-3">
          <div className={`${compact ? 'p-1.5' : 'p-2.5'} rounded-xl shrink-0 ${iconCls}`}>
            <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          </div>
          <div className={`flex-1 min-w-0 ${compact ? 'flex items-baseline gap-2' : ''}`}>
            <p className={`text-sm font-bold shrink-0 ${lm ? 'text-slate-800' : 'text-white'}`}>{title}</p>
            <p className={`text-xs truncate ${lm ? 'text-slate-400' : 'text-gray-500'}`}>{subtitle}</p>
          </div>
          <ChevronRight className={`w-4 h-4 shrink-0 ${lm ? 'text-slate-300' : 'text-gray-600'}`} />
        </div>
        {!compact && children}
      </Card>
    </button>
  );
}

// 카드 상세에 보여줄 짧은 목록
function SummaryLines({ lines, cls }) {
  if (lines.length === 0) return null;
  return (
    <ul className={`mt-2 pl-12 space-y-0.5 text-xs ${cls}`}>
      {lines.map((l) => <li key={l.id} className="truncate">{l.text}</li>)}
    </ul>
  );
}

function SortableLayoutRow({ card, lm, onToggleVisible, onToggleSize }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });
  const chip = (active) =>
    `text-[11px] px-2 py-1 rounded-lg font-semibold ${
      active
        ? lm ? 'bg-indigo-50 text-indigo-600' : 'bg-violet-900/30 text-violet-400'
        : lm ? 'bg-slate-100 text-slate-500' : 'bg-gray-800 text-gray-400'
    }`;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}
      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border ${lm ? 'bg-white border-slate-100' : 'bg-gray-900 border-gray-800'} ${isDragging ? 'shadow-lg' : ''}`}
    >
      <button
        {...attributes}
        {...listeners}
        className={`p-1 touch-none cursor-grab active:cursor-grabbing ${lm ? 'text-slate-300' : 'text-gray-600'}`}
        aria-label="드래그하여 순서 변경"
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <span className={`flex-1 text-sm font-medium ${card.visible ? (lm ? 'text-slate-700' : 'text-gray-200') : lm ? 'text-slate-300' : 'text-gray-600'}`}>
        {CARD_LABELS[card.id]}
      </span>
      <button onClick={onToggleSize} className={chip(card.size === 'full')} aria-label="카드 크기 변경">
        {card.size === 'full' ? '자세히' : '간단히'}
      </button>
      <button
        onClick={onToggleVisible}
        className={`p-1.5 ${card.visible ? (lm ? 'text-indigo-600' : 'text-violet-400') : lm ? 'text-slate-400' : 'text-gray-500'}`}
        aria-label={card.visible ? `${CARD_LABELS[card.id]} 숨기기` : `${CARD_LABELS[card.id]} 표시`}
      >
        {card.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
      </button>
    </li>
  );
}

function LayoutEditor({ lm, layout, removed, onChange }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const ids = layout.cards.map((c) => c.id);
  // 삭제한 카테고리의 카드는 홈에 나오지 않으므로 목록에서도 뺍니다.
  const cards = layout.cards.filter((c) => !removed.includes(c.id));
  const patch = (id, fn) => onChange({ ...layout, cards: layout.cards.map((c) => (c.id === id ? fn(c) : c)) });

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    onChange({ ...layout, cards: arrayMove(layout.cards, ids.indexOf(active.id), ids.indexOf(over.id)) });
  };

  return (
    <div className="space-y-2">
      <p className={`text-xs ${lm ? 'text-slate-400' : 'text-gray-500'}`}>
        드래그로 순서를 바꾸고, 크기(자세히/간단히)와 표시 여부를 고르세요.
      </p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {cards.map((card) => (
              <SortableLayoutRow
                key={card.id}
                card={card}
                lm={lm}
                onToggleVisible={() => patch(card.id, (c) => ({ ...c, visible: !c.visible }))}
                onToggleSize={() => patch(card.id, (c) => ({ ...c, size: c.size === 'full' ? 'compact' : 'full' }))}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <button
        onClick={() => onChange(DEFAULT_HOME_LAYOUT)}
        className={`w-full text-xs py-2 rounded-xl ${lm ? 'bg-slate-100 text-slate-500' : 'bg-gray-800 text-gray-400'}`}
      >
        기본값으로
      </button>
    </div>
  );
}

export function HomeDashboard({ onGoExpense, onGoTimebox, onOpenMore }) {
  const { theme } = useTheme();
  const lm = theme === 'light';
  const { getDay } = useTimebox();
  const { layout, saveLayout } = useHomeLayout();
  const [editing, setEditing] = useState(false);
  const { prefs } = useCategoryPrefs();
  const { memos } = useMemos();
  const { entries } = useDiary();
  const { items: wishes } = useWishlist();
  const { logs } = useWorkouts();
  const { custom: customMenus } = useCustomMenus();

  const today = todayStr();
  const muted = lm ? 'text-slate-400' : 'text-gray-500';
  const body = lm ? 'text-slate-600' : 'text-gray-300';

  // localStorage 값이라 서버 렌더와 어긋나지 않도록 마운트 후에 읽습니다.
  const [budget, setBudget] = useState(null);
  useEffect(() => { setBudget(getBudgetSummary(today)); }, [today]);
  const overBudget = budget && budget.effective > 0 && budget.spent > budget.effective;

  const timebox = getDay(today);
  const topItems = timebox.top3
    .map((id) => timebox.brainDump.find((i) => i.id === id))
    .filter(Boolean);
  const nowBlock = timebox.blocks[currentSlotKey()];

  const renderCard = ({ id, size }) => {
    const compact = size === 'compact';
    switch (id) {
      case 'expense':
        if (!budget) return null;
        return (
          <SummaryCard
            key={id} lm={lm} compact={compact} onClick={onGoExpense}
            icon={Wallet} iconCls={lm ? 'bg-emerald-50 text-emerald-600' : 'bg-emerald-950/30 text-emerald-400'}
            title="이번달 지출"
            subtitle={compact ? `오늘 ₩${fmt(budget.perDay)} 사용 가능` : `₩${fmt(budget.spent)} / ₩${fmt(budget.effective)}`}
          >
            <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${lm ? 'bg-slate-100' : 'bg-gray-800'}`}>
              <div
                className={`h-full rounded-full transition-all ${overBudget ? 'bg-rose-500' : lm ? 'bg-indigo-500' : 'bg-violet-500'}`}
                style={{ width: `${budget.effective > 0 ? Math.min(100, (budget.spent / budget.effective) * 100) : 0}%` }}
              />
            </div>
            <div className={`mt-2 flex justify-between text-xs ${muted}`}>
              <span>
                오늘 쓸 수 있는 금액 <b className={lm ? 'text-indigo-600' : 'text-violet-400'}>₩{fmt(budget.perDay)}</b>
              </span>
              <span>남은 {budget.daysLeft}일</span>
            </div>
          </SummaryCard>
        );
      case 'timebox':
        return (
          <SummaryCard
            key={id} lm={lm} compact={compact} onClick={onGoTimebox}
            icon={CalendarClock} iconCls={lm ? 'bg-amber-50 text-amber-600' : 'bg-amber-950/30 text-amber-400'}
            title="오늘의 타임박스"
            subtitle={
              compact
                ? nowBlock ? `지금: ${nowBlock.text}` : `Top 3 ${topItems.filter((i) => i.done).length}/${topItems.length} 완료`
                : topItems.length === 0 ? 'Top 3를 정해보세요' : `Top 3 ${topItems.filter((i) => i.done).length}/${topItems.length} 완료`
            }
          >
            {topItems.length > 0 && (
              <ol className={`mt-2 pl-12 space-y-0.5 text-xs ${body}`}>
                {topItems.map((i, idx) => (
                  <li key={i.id} className={`truncate ${i.done ? `line-through ${muted}` : ''}`}>{idx + 1}. {i.text}</li>
                ))}
              </ol>
            )}
            {nowBlock && (
              <p className={`mt-2 pl-12 text-xs font-semibold ${lm ? 'text-amber-700' : 'text-amber-300'}`}>
                지금 {currentSlotKey()} · {nowBlock.text}
              </p>
            )}
          </SummaryCard>
        );
      case 'meal': {
        const menus = [...PRESET_MENUS, ...customMenus];
        const pick = menus[Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000) % menus.length];
        return (
          <SummaryCard
            key={id} lm={lm} compact={compact} onClick={() => onOpenMore(id)}
            icon={Utensils} iconCls={lm ? 'bg-orange-50 text-orange-600' : 'bg-orange-950/30 text-orange-400'}
            title={CARD_LABELS[id]}
            subtitle={compact ? `오늘은 ${pick} 어때요?` : `메뉴 ${menus.length}개`}
          >
            <p className={`mt-2 pl-12 text-xs ${body}`}>오늘은 <b>{pick}</b> 어때요?</p>
          </SummaryCard>
        );
      }
      case 'memo': {
        const top = [...memos]
          .sort((a, b) => (!!b.pinned - !!a.pinned) || new Date(b.updatedAt) - new Date(a.updatedAt))
          .slice(0, 3);
        return (
          <SummaryCard
            key={id} lm={lm} compact={compact} onClick={() => onOpenMore(id)}
            icon={StickyNote} iconCls={lm ? 'bg-yellow-50 text-yellow-600' : 'bg-yellow-950/30 text-yellow-400'}
            title={CARD_LABELS[id]}
            subtitle={memos.length === 0 ? '아직 등록된 메모가 없어요' : `메모 ${memos.length}개`}
          >
            <SummaryLines cls={body} lines={top.map((m) => ({ id: m.id, text: m.title || m.body || '(제목 없음)' }))} />
          </SummaryCard>
        );
      }
      case 'diary': {
        const entry = entries[diaryDate()];
        const lines = entry
          ? [...entry.items.map((i) => i.a), entry.note].filter((t) => t.trim()).slice(0, 3)
          : [];
        return (
          <SummaryCard
            key={id} lm={lm} compact={compact} onClick={() => onOpenMore(id)}
            icon={NotebookPen} iconCls={lm ? 'bg-sky-50 text-sky-600' : 'bg-sky-950/30 text-sky-400'}
            title={CARD_LABELS[id]}
            subtitle={entry ? '오늘 일기를 썼어요' : '오늘 일기를 아직 안 썼어요'}
          >
            <SummaryLines cls={body} lines={lines.map((text, idx) => ({ id: idx, text }))} />
          </SummaryCard>
        );
      }
      case 'wishlist': {
        const pending = wishes.filter((w) => !w.purchased);
        return (
          <SummaryCard
            key={id} lm={lm} compact={compact} onClick={() => onOpenMore(id)}
            icon={ShoppingBag} iconCls={lm ? 'bg-pink-50 text-pink-600' : 'bg-pink-950/30 text-pink-400'}
            title={CARD_LABELS[id]}
            subtitle={
              pending.length === 0
                ? '사고 싶은 걸 담아보세요'
                : `미구매 ${pending.length}개 · 예상 ₩${fmt(pending.reduce((s, w) => s + (w.price || 0), 0))}`
            }
          >
            <SummaryLines
              cls={body}
              lines={pending.slice(0, 3).map((w) => ({ id: w.id, text: w.price != null ? `${w.name} · ₩${fmt(w.price)}` : w.name }))}
            />
          </SummaryCard>
        );
      }
      case 'workout': {
        const done = summarize(logs, today);
        return (
          <SummaryCard
            key={id} lm={lm} compact={compact} onClick={() => onOpenMore(id)}
            icon={Dumbbell} iconCls={lm ? 'bg-indigo-50 text-indigo-600' : 'bg-violet-950/30 text-violet-400'}
            title={CARD_LABELS[id]}
            subtitle={done.length === 0 ? '오늘 기록이 아직 없어요' : `오늘 ${done.reduce((s, e) => s + e.sets, 0)}세트`}
          >
            <SummaryLines cls={body} lines={done.slice(0, 3).map((e) => ({ id: e.exerciseId, text: `${e.name} ${e.sets}세트` }))} />
          </SummaryCard>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-3">
      <div className="flex justify-end -mt-2">
        <button
          onClick={() => setEditing((v) => !v)}
          className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg ${
            editing
              ? lm ? 'bg-indigo-600 text-white' : 'bg-violet-600 text-white'
              : lm ? 'text-slate-500 hover:bg-slate-100' : 'text-gray-400 hover:bg-gray-800'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {editing ? '완료' : '편집'}
        </button>
      </div>

      {editing ? (
        <>
          <LayoutEditor lm={lm} layout={layout} removed={prefs.removed} onChange={saveLayout} />
          <CategoryManager />
        </>
      ) : (
        layout.cards.filter((c) => c.visible && !prefs.removed.includes(c.id)).map(renderCard)
      )}
    </div>
  );
}
