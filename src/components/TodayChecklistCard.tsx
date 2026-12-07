import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { CATEGORIES } from '../data/defaultTemplate';
import { CategoryId, ScheduleItem } from '../types';
import {
  addDays,
  DAY_FULL_NAMES,
  DAY_SHORT_INITIALS,
  timeToMinutes
} from '../utils/date';

interface TodayChecklistCardProps {
  activeMonday: Date;
  isCurrentWeek: boolean;
  todayDayIndex: number;
  selectedDayIndex: number;
  viewMode: 'week' | 'template';
  items: ScheduleItem[];
  activeFilter: CategoryId | 'conflicts' | null;
  conflictingIds: Set<string>;
  onSelectDay: (dayIdx: number) => void;
  onToggleStatus: (itemId: string, status: 'done' | 'skipped') => void;
  onEditItem: (item: ScheduleItem) => void;
  onQuickAddReminder: (title: string, category: CategoryId, startTime: string) => void;
}

export const TodayChecklistCard: React.FC<TodayChecklistCardProps> = ({
  activeMonday,
  isCurrentWeek,
  todayDayIndex,
  selectedDayIndex,
  viewMode,
  items,
  activeFilter,
  conflictingIds,
  onSelectDay,
  onToggleStatus,
  onEditItem,
  onQuickAddReminder
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCat, setQuickCat] = useState<CategoryId>('tasks');
  const [quickTime, setQuickTime] = useState('17:00');
  const [showQuickInput, setShowQuickInput] = useState(false);

  const dayItems = items
    .filter((i) => i.dayIndex === selectedDayIndex)
    .filter((i) => {
      if (!activeFilter) return true;
      if (activeFilter === 'conflicts') return conflictingIds.has(i.id);
      return i.category === activeFilter;
    })
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const doneCount = dayItems.filter((i) => i.status === 'done').length;
  const totalCount = dayItems.length;
  const progressPct = totalCount > 0 ? (doneCount / totalCount) * 100 : 0;

  const isSelectedActualToday =
    isCurrentWeek && selectedDayIndex === todayDayIndex;
  const selectedDate = addDays(activeMonday, selectedDayIndex);
  const headingLabel = isSelectedActualToday
    ? 'Hoy'
    : `${DAY_FULL_NAMES[selectedDayIndex]} ${selectedDate.getDate()}`;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddReminder(quickTitle.trim(), quickCat, quickTime);
    setQuickTitle('');
    setShowQuickInput(false);
  };

  // SVG Apple Fitness Ring values
  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (progressPct / 100) * circumference;

  return (
    <section className="apple-card p-4 sm:p-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-bold tracking-tight text-white">
            {headingLabel}
          </h2>

          {/* Compact 7-day selector pills to check or mark any day */}
          <div className="flex items-center gap-1 rounded-full bg-white/[0.04] p-0.5 border border-white/[0.06]">
            {DAY_SHORT_INITIALS.map((letter, idx) => {
              const isSelected = idx === selectedDayIndex;
              const isTodayPill = isCurrentWeek && idx === todayDayIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectDay(idx)}
                  className={`relative flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-white text-black shadow'
                      : isTodayPill
                      ? 'text-rose-400 hover:bg-white/10'
                      : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-200'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowQuickInput((v) => !v)}
            className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20 active:scale-95 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Recordatorio rápido</span>
          </button>
        </div>

        {/* Apple Fitness Progress Ring + Counter */}
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 -rotate-90" viewBox="0 0 22 22">
            <circle
              cx="11"
              cy="11"
              r={radius}
              fill="none"
              stroke="rgba(48, 209, 88, 0.2)"
              strokeWidth="2.6"
            />
            <circle
              cx="11"
              cy="11"
              r={radius}
              fill="none"
              stroke="#30D158"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300"
            />
          </svg>
          <span className="text-xs font-semibold text-zinc-300 tabular-nums">
            <span className="text-white">{doneCount}</span>/{totalCount} hechos
          </span>
        </div>
      </div>

      {/* Inline Quick Task / Reminder Creator */}
      {showQuickInput && (
        <form
          onSubmit={handleQuickSubmit}
          className="mb-3.5 flex flex-col gap-2 rounded-2xl border border-white/10 bg-black/50 p-3 sm:flex-row sm:items-center"
        >
          <select
            value={quickCat}
            onChange={(e) => setQuickCat(e.target.value as CategoryId)}
            className="rounded-xl border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 focus:outline-none"
          >
            <option value="tasks">🟢 Tarea / Recordatorio</option>
            <option value="workout">🟠 Entreno</option>
            <option value="reading">🟣 Lectura</option>
            <option value="entertainment">🟡 Entretenimiento</option>
            <option value="dev">🔵 Deep Work Dev</option>
          </select>

          <input
            type="time"
            value={quickTime}
            onChange={(e) => setQuickTime(e.target.value)}
            className="rounded-xl border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 tabular-nums focus:outline-none"
          />

          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Ej: Revisar PR de autenticación, Comprar creatina, Leer cap. 4..."
            autoFocus
            className="flex-1 rounded-xl border border-white/10 bg-zinc-900/80 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/50 focus:outline-none"
          />

          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-emerald-400 active:scale-95 cursor-pointer"
            >
              Añadir
            </button>
            <button
              type="button"
              onClick={() => setShowQuickInput(false)}
              className="rounded-xl bg-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Checklist Cards Grid (matches screenshot: 1 col mobile, 2-3 cols desktop) */}
      {dayItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-6 text-center text-xs text-zinc-500">
          No hay bloques ni recordatorios programados para este día. Usa «Añadir» o «Recordatorio rápido».
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {dayItems.map((item) => {
            const cat = CATEGORIES[item.category] || CATEGORIES.tasks;
            const isDone = item.status === 'done';
            const isSkipped = item.status === 'skipped';

            return (
              <div
                key={item.id}
                className={`group flex items-center justify-between gap-2.5 rounded-[15px] border px-3.5 py-2.5 transition ${
                  isDone
                    ? 'border-emerald-500/30 bg-emerald-500/[0.07]'
                    : isSkipped
                    ? 'border-white/[0.05] bg-white/[0.02] opacity-60'
                    : 'border-white/[0.07] bg-[#18181f]/90 hover:border-white/15'
                }`}
              >
                {/* Left info (clickable to edit) */}
                <button
                  type="button"
                  onClick={() => onEditItem(item)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: cat.color,
                      boxShadow: `0 0 8px ${cat.color}`
                    }}
                  />
                  <span className="shrink-0 text-xs font-medium text-zinc-400 tabular-nums">
                    {item.startTime}
                  </span>
                  <span
                    className={`truncate text-xs font-semibold ${
                      isSkipped
                        ? 'line-through text-zinc-500'
                        : isDone
                        ? 'text-emerald-200'
                        : 'text-zinc-100'
                    }`}
                    title={item.title}
                  >
                    {item.title}
                  </span>
                </button>

                {/* Right Buttons: Hecho / Saltado */}
                {viewMode === 'week' ? (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(item.id, 'done')}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 cursor-pointer ${
                        isDone
                          ? 'bg-[#30D158] text-black shadow-sm shadow-emerald-500/30'
                          : 'bg-white/[0.06] text-zinc-300 hover:bg-emerald-500/20 hover:text-emerald-300'
                      }`}
                    >
                      <Check className="h-3 w-3 stroke-[2.5]" />
                      <span>Hecho</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleStatus(item.id, 'skipped')}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 cursor-pointer ${
                        isSkipped
                          ? 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                          : 'bg-white/[0.05] text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300'
                      }`}
                    >
                      Saltado
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] font-medium text-zinc-500">
                    Plantilla
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
