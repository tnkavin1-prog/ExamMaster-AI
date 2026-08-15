'use client';

import type { QuestionStatus } from '@/lib/types';

export interface PaletteItem {
  index: number;
  status: QuestionStatus;
}

interface QuestionPaletteProps {
  items: PaletteItem[];
  currentIndex: number;
  onSelect: (index: number) => void;
  summary?: Record<QuestionStatus, number>;
}

export default function QuestionPalette({ items, currentIndex, onSelect, summary }: QuestionPaletteProps) {

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
      <h3 className="mb-3 text-sm font-bold text-slate-200">Question Palette</h3>

      <div className="mb-3 grid grid-cols-2 gap-1 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-green-500" />
          <span className="text-slate-400">Answered ({summary?.ANSWERED ?? 0})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-purple-500" />
          <span className="text-slate-400">Marked ({summary?.MARKED_FOR_REVIEW ?? 0})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-purple-500 text-[8px] text-green-300 flex items-center justify-center font-bold">✓</span>
          <span className="text-slate-400">Ans+Mark ({summary?.ANSWERED_AND_MARKED ?? 0})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-red-500" />
          <span className="text-slate-400">Not Ans ({summary?.NOT_ANSWERED ?? 0})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-slate-600" />
          <span className="text-slate-400">Not Visited ({summary?.NOT_VISITED ?? 0})</span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {items.map((item) => {
          const isActive = item.index === currentIndex;
          const colorClass =
            item.status === 'ANSWERED_AND_MARKED'
              ? 'bg-purple-500 text-green-300'
              : item.status === 'ANSWERED'
              ? 'bg-green-500 text-white'
              : item.status === 'MARKED_FOR_REVIEW'
              ? 'bg-purple-500 text-white'
              : item.status === 'NOT_ANSWERED'
              ? 'bg-red-500 text-white'
              : 'bg-slate-600 text-slate-300';

          return (
            <button
              key={item.index}
              onClick={() => onSelect(item.index)}
              className={`flex h-9 w-full items-center justify-center rounded text-xs font-bold transition ${
                isActive ? 'ring-2 ring-indigo-400 ring-offset-1 ring-offset-slate-900' : ''
              } ${colorClass}`}
            >
              {item.index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
