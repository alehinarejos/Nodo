import React from 'react';
import { CATEGORIES } from '../data/defaultTemplate';
import { CategoryId, ScheduleItem } from '../types';
import { computeWeekConflicts } from '../utils/conflicts';
import { DAY_WIDGET_INITIALS, durationHours } from '../utils/date';

interface AppleWidgetsRowProps {
  items: ScheduleItem[];
  activeFilter: CategoryId | 'conflicts' | null;
  onToggleFilter: (filter: CategoryId | 'conflicts') => void;
}

const CORE_WIDGET_CATEGORIES: CategoryId[] = [
  'workout',
  'reading',
  'entertainment',
  'tasks'
];

export const AppleWidgetsRow: React.FC<AppleWidgetsRowProps> = ({
  items,
  activeFilter,
  onToggleFilter
}) => {
  const { totalConflicts, conflictsByDay } = computeWeekConflicts(items);

  return (
    <section
      aria-label="Resumen semanal estilo widgets"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {CORE_WIDGET_CATEGORIES.map((catId) => {
        const meta = CATEGORIES[catId];
        const catItems = items.filter(
          (i) => i.category === catId && i.status !== 'skipped'
        );
        const allCatItems = items.filter((i) => i.category === catId);
        const doneCount = allCatItems.filter((i) => i.status === 'done').length;

        const rawValue =
          meta.metricMode === 'hours'
            ? Math.round(
                catItems.reduce(
                  (acc, it) => acc + durationHours(it.startTime, it.endTime),
                  0
                ) * 10
              ) / 10
            : catItems.length;

        const unitLabel =
          rawValue === 1 ? meta.unitSingular : meta.unitPlural;

        // Per-day indicator state: 'done' | 'scheduled' | 'skipped' | 'none'
        const dayStates = Array.from({ length: 7 }, (_, dayIdx) => {
          const forDay = allCatItems.filter((i) => i.dayIndex === dayIdx);
          if (forDay.length === 0) return 'none';
          if (forDay.every((i) => i.status === 'done')) return 'done';
          if (forDay.some((i) => i.status !== 'skipped')) return 'scheduled';
          return 'skipped';
        });

        const isSelected = activeFilter === catId;

        return (
          <button
            key={catId}
            type="button"
            onClick={() => onToggleFilter(catId)}
            className={`apple-card group relative flex flex-col justify-between p-4 text-left transition duration-200 hover:border-white/20 active:scale-[0.99] cursor-pointer ${
              isSelected ? 'ring-2 ring-white/40' : ''
            }`}
          >
            {/* Header row: Colored dot + Category title + done counter */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: meta.color,
                    boxShadow: `0 0 10px ${meta.color}`
                  }}
                />
                <span className="text-[13px] font-semibold tracking-tight text-zinc-200">
                  {meta.label}
                </span>
              </div>
              {allCatItems.length > 0 && (
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-400 tabular-nums">
                  {doneCount}/{allCatItems.length}
                </span>
              )}
            </div>

            {/* Huge Apple Widget Number */}
            <div className="my-3">
              <div
                className="widget-number text-[44px] sm:text-[50px] font-extrabold tracking-tight"
                style={{ color: meta.color }}
              >
                {rawValue}
              </div>
              <div className="mt-1 text-xs font-medium text-zinc-400">
                {unitLabel}
              </div>
            </div>

            {/* 7-day L M M J V S D glowing squares */}
            <div className="grid grid-cols-7 gap-1.5 pt-1">
              {DAY_WIDGET_INITIALS.map((letter, idx) => {
                const st = dayStates[idx];
                const isActive = st === 'done' || st === 'scheduled';
                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center gap-1"
                  >
                    <span
                      className="h-3 w-3 rounded-[4px] transition-all"
                      style={
                        st === 'done'
                          ? {
                              backgroundColor: meta.color,
                              boxShadow: `0 0 10px ${meta.color}99`
                            }
                          : st === 'scheduled'
                          ? {
                              backgroundColor: meta.color,
                              opacity: 0.72
                            }
                          : st === 'skipped'
                          ? {
                              backgroundColor: 'rgba(255,255,255,0.12)',
                              border: '1px dashed rgba(255,255,255,0.22)'
                            }
                          : {
                              backgroundColor: 'rgba(255, 255, 255, 0.07)'
                            }
                      }
                    />
                    <span
                      className={`text-[9px] font-semibold ${
                        isActive ? 'text-zinc-300' : 'text-zinc-600'
                      }`}
                    >
                      {letter}
                    </span>
                  </div>
                );
              })}
            </div>
          </button>
        );
      })}

      {/* 5th Apple Widget: Agenda / Choques (Clean Week Detector + Deep Work / Google Summary) */}
      <button
        type="button"
        onClick={() => onToggleFilter('conflicts')}
        className={`apple-card col-span-2 sm:col-span-1 flex flex-col justify-between p-4 text-left transition duration-200 hover:border-white/20 active:scale-[0.99] cursor-pointer ${
          activeFilter === 'conflicts' ? 'ring-2 ring-rose-400/50' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: totalConflicts > 0 ? '#FF375F' : '#52525B',
                boxShadow:
                  totalConflicts > 0 ? '0 0 10px #FF375F' : 'none'
              }}
            />
            <span className="text-[13px] font-semibold tracking-tight text-zinc-300">
              Choques
            </span>
          </div>
          <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
            Agenda
          </span>
        </div>

        <div className="my-3">
          <div
            className="widget-number text-[44px] sm:text-[50px] font-extrabold"
            style={{
              color: totalConflicts > 0 ? '#FF4D6D' : '#52525B'
            }}
          >
            {totalConflicts}
          </div>
          <div className="mt-1 text-xs font-medium text-zinc-400">
            {totalConflicts === 0
              ? 'semana limpia'
              : totalConflicts === 1
              ? 'solapamiento horario'
              : 'solapamientos horarios'}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {DAY_WIDGET_INITIALS.map((letter, idx) => {
            const hasConflict = conflictsByDay[idx] > 0;
            return (
              <div key={idx} className="flex flex-col items-center gap-1">
                <span
                  className="h-3 w-3 rounded-[4px]"
                  style={
                    hasConflict
                      ? {
                          backgroundColor: '#FF375F',
                          boxShadow: '0 0 8px rgba(255,55,95,0.75)'
                        }
                      : { backgroundColor: 'rgba(255, 255, 255, 0.05)' }
                  }
                />
                <span
                  className={`text-[9px] font-semibold ${
                    hasConflict ? 'text-rose-300' : 'text-zinc-600'
                  }`}
                >
                  {letter}
                </span>
              </div>
            );
          })}
        </div>
      </button>
    </section>
  );
};
