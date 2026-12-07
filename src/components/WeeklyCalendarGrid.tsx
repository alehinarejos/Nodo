import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, RotateCcw, Save, X } from 'lucide-react';
import { CATEGORIES } from '../data/defaultTemplate';
import { CategoryId, ScheduleItem } from '../types';
import { computeDayLayout } from '../utils/conflicts';
import { addDays, DAY_HEADERS, minutesToTime } from '../utils/date';

interface WeeklyCalendarGridProps {
  activeMonday: Date;
  isCurrentWeek: boolean;
  todayDayIndex: number;
  selectedDayIndex: number;
  targetDayIndex: number;
  targetTime: string;
  viewMode: 'week' | 'template';
  items: ScheduleItem[];
  activeFilter: CategoryId | 'conflicts' | null;
  onSelectDay: (dayIdx: number) => void;
  onSelectSlot: (dayIdx: number, hhmm: string, openModal?: boolean) => void;
  onEditItem: (item: ScheduleItem) => void;
  onToggleDoneQuick: (itemId: string) => void;
  onChangeViewMode: (mode: 'week' | 'template') => void;
  onSaveAsTemplate: () => void;
  onReloadTemplate: () => void;
}

const START_HOUR = 7;
const END_HOUR = 24; // 07:00 -> 24:00
const HOUR_HEIGHT_PX = 56;
const TOTAL_HOURS = END_HOUR - START_HOUR;

export const WeeklyCalendarGrid: React.FC<WeeklyCalendarGridProps> = ({
  activeMonday,
  isCurrentWeek,
  todayDayIndex,
  selectedDayIndex,
  targetDayIndex,
  targetTime,
  viewMode,
  items,
  activeFilter,
  onSelectDay,
  onSelectSlot,
  onEditItem,
  onToggleDoneQuick,
  onChangeViewMode,
  onSaveAsTemplate,
  onReloadTemplate
}) => {
  const [mobileSingleDay, setMobileSingleDay] = useState<boolean>(false);
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  const hours = Array.from(
    { length: TOTAL_HOURS },
    (_, idx) => START_HOUR + idx
  );

  const visibleDays = mobileSingleDay
    ? [selectedDayIndex]
    : [0, 1, 2, 3, 4, 5, 6];

  const nowOffsetPx =
    ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT_PX;
  const showNowLine =
    isCurrentWeek &&
    viewMode === 'week' &&
    nowMinutes >= START_HOUR * 60 &&
    nowMinutes <= END_HOUR * 60;

  return (
    <section className="apple-card relative overflow-hidden pb-16">
      {/* Mobile View Switcher (7 días vs Día enfocado para iPhone) */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5 md:hidden">
        <span className="text-xs font-semibold text-zinc-400">
          Vista de agenda
        </span>
        <div className="flex rounded-full border border-white/10 bg-black/50 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMobileSingleDay(false)}
            className={`rounded-full px-3 py-1 transition ${
              !mobileSingleDay ? 'bg-white text-black' : 'text-zinc-400'
            }`}
          >
            7 Días
          </button>
          <button
            type="button"
            onClick={() => setMobileSingleDay(true)}
            className={`rounded-full px-3 py-1 transition ${
              mobileSingleDay ? 'bg-white text-black' : 'text-zinc-400'
            }`}
          >
            1 Día
          </button>
        </div>
      </div>

      {/* Scrollable Calendar Container */}
      <div className="overflow-x-auto">
        <div
          className={
            mobileSingleDay ? 'min-w-full' : 'min-w-[820px] lg:min-w-full'
          }
        >
          {/* Sticky Day Headers */}
          <div
            className="grid border-b border-white/[0.07] bg-[#121217]/95"
            style={{
              gridTemplateColumns: `54px repeat(${visibleDays.length}, minmax(0, 1fr))`
            }}
          >
            <div className="py-3 text-center text-[10px] font-medium text-zinc-600">
              GMT
            </div>

            {visibleDays.map((dayIdx) => {
              const date = addDays(activeMonday, dayIdx);
              const isTodayCol =
                isCurrentWeek && dayIdx === todayDayIndex && viewMode === 'week';
              const isSelectedCol = dayIdx === selectedDayIndex;

              return (
                <button
                  key={dayIdx}
                  type="button"
                  onClick={() => onSelectDay(dayIdx)}
                  className={`flex items-baseline justify-center gap-1.5 border-l border-white/[0.05] py-3 transition cursor-pointer ${
                    isTodayCol
                      ? 'bg-rose-500/[0.08]'
                      : isSelectedCol
                      ? 'bg-white/[0.03]'
                      : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <span
                    className={`text-[11px] font-bold tracking-wider ${
                      isTodayCol
                        ? 'text-[#FF4D6D]'
                        : isSelectedCol
                        ? 'text-zinc-200'
                        : 'text-zinc-400'
                    }`}
                  >
                    {DAY_HEADERS[dayIdx]}
                  </span>
                  {viewMode === 'week' && (
                    <span
                      className={`text-sm font-extrabold tabular-nums ${
                        isTodayCol
                          ? 'text-[#FF4D6D]'
                          : isSelectedCol
                          ? 'text-white'
                          : 'text-zinc-200'
                      }`}
                    >
                      {date.getDate()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Hourly Grid Body */}
          <div
            className="calendar-grid-bg relative grid"
            style={{
              gridTemplateColumns: `54px repeat(${visibleDays.length}, minmax(0, 1fr))`,
              height: `${TOTAL_HOURS * HOUR_HEIGHT_PX}px`
            }}
          >
            {/* Left Hour Labels Column */}
            <div className="relative border-r border-white/[0.06] bg-[#0e0e12]/80">
              {hours.map((hour, idx) => (
                <div
                  key={hour}
                  style={{
                    top: `${idx * HOUR_HEIGHT_PX}px`,
                    height: `${HOUR_HEIGHT_PX}px`
                  }}
                  className="absolute inset-x-0 flex items-start justify-end pr-2 pt-1 text-[10px] font-medium text-zinc-500 tabular-nums select-none"
                >
                  {hour}:00
                </div>
              ))}
            </div>

            {/* Day Columns */}
            {visibleDays.map((dayIdx) => {
              const isTodayCol =
                isCurrentWeek && dayIdx === todayDayIndex && viewMode === 'week';
              const dayItems = items.filter((i) => i.dayIndex === dayIdx);
              const { positioned } = computeDayLayout(dayItems);

              return (
                <div
                  key={dayIdx}
                  className={`relative border-l border-white/[0.05] ${
                    isTodayCol ? 'bg-rose-500/[0.035]' : ''
                  }`}
                >
                  {/* Clickable Hour Cells */}
                  {hours.map((hour, idx) => {
                    const slotHHMM = `${String(hour).padStart(2, '0')}:00`;
                    const isTargetSlot =
                      targetDayIndex === dayIdx && targetTime === slotHHMM;
                    return (
                      <div
                        key={hour}
                        onClick={() => onSelectSlot(dayIdx, slotHHMM, false)}
                        onDoubleClick={() => onSelectSlot(dayIdx, slotHHMM, true)}
                        title={`Seleccionar ${DAY_HEADERS[dayIdx]} ${slotHHMM} (doble clic para crear bloque)`}
                        style={{
                          top: `${idx * HOUR_HEIGHT_PX}px`,
                          height: `${HOUR_HEIGHT_PX}px`
                        }}
                        className={`absolute inset-x-0 border-b border-white/[0.045] transition-colors cursor-pointer ${
                          isTargetSlot
                            ? 'bg-white/[0.05]'
                            : 'hover:bg-white/[0.025]'
                        }`}
                      />
                    );
                  })}

                  {/* Current Time Indicator Line (Apple Calendar red needle) */}
                  {showNowLine && isTodayCol && (
                    <div
                      style={{ top: `${nowOffsetPx}px` }}
                      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                    >
                      <span className="-ml-1 h-2 w-2 rounded-full bg-[#FF375F] shadow-[0_0_8px_#FF375F]" />
                      <div className="h-[1.5px] flex-1 bg-[#FF375F]/80" />
                    </div>
                  )}

                  {/* Positioned Schedule Blocks */}
                  {positioned.map((pos) => {
                    const { item, startMin, endMin, column, totalColumns, hasConflict } =
                      pos;
                    const cat = CATEGORIES[item.category] || CATEGORIES.tasks;

                    const clampedStart = Math.max(START_HOUR * 60, startMin);
                    const clampedEnd = Math.min(END_HOUR * 60, endMin);
                    if (clampedEnd <= START_HOUR * 60 || clampedStart >= END_HOUR * 60) {
                      return null;
                    }

                    const topPx =
                      ((clampedStart - START_HOUR * 60) / 60) * HOUR_HEIGHT_PX + 1;
                    const heightPx = Math.max(
                      24,
                      ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT_PX - 2
                    );

                    const widthPct = 100 / totalColumns;
                    const leftPct = column * widthPct;

                    const isDimmedByFilter =
                      activeFilter !== null &&
                      (activeFilter === 'conflicts'
                        ? !hasConflict
                        : item.category !== activeFilter);

                    const isDone = item.status === 'done';
                    const isSkipped = item.status === 'skipped';
                    const isCompact = heightPx < 42;

                    return (
                      <div
                        key={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditItem(item);
                        }}
                        style={{
                          top: `${topPx}px`,
                          height: `${heightPx}px`,
                          left: `calc(${leftPct}% + 3px)`,
                          width: `calc(${widthPct}% - 6px)`,
                          backgroundColor: isSkipped
                            ? 'rgba(39, 39, 46, 0.55)'
                            : cat.bgSoft,
                          borderColor: hasConflict
                            ? '#FF375F'
                            : isDone
                            ? 'rgba(48, 209, 88, 0.65)'
                            : isSkipped
                            ? 'rgba(255, 255, 255, 0.1)'
                            : cat.borderSoft
                        }}
                        className={`group absolute z-10 overflow-hidden rounded-[10px] border px-2 py-1 backdrop-blur-md transition hover:z-30 hover:brightness-110 cursor-pointer ${
                          isDimmedByFilter ? 'opacity-20' : ''
                        } ${isSkipped ? 'opacity-55' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0 flex-1">
                            {!isCompact && (
                              <div className="flex items-center gap-1">
                                <span
                                  className="truncate text-[9px] font-bold uppercase tracking-wider"
                                  style={{ color: cat.textAccent }}
                                >
                                  {item.isExternalGoogleEvent
                                    ? 'GOOGLE CAL'
                                    : cat.shortLabel}
                                </span>
                                {item.googleEventId && !item.isExternalGoogleEvent && (
                                  <span className="rounded bg-white/10 px-1 text-[8px] font-bold text-zinc-300">
                                    G
                                  </span>
                                )}
                              </div>
                            )}

                            <div
                              className={`truncate text-[11px] font-bold leading-tight ${
                                isSkipped
                                  ? 'line-through text-zinc-400'
                                  : 'text-white'
                              }`}
                            >
                              {item.title}
                            </div>

                            {heightPx >= 54 && (
                              <div className="mt-0.5 truncate text-[10px] font-medium text-zinc-300/80 tabular-nums">
                                {item.startTime}–{item.endTime}
                              </div>
                            )}
                          </div>

                          {/* Status / Conflict Quick Badge */}
                          {viewMode === 'week' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleDoneQuick(item.id);
                              }}
                              title={
                                isDone
                                  ? 'Marcado Hecho (clic para desmarcar)'
                                  : 'Marcar como Hecho'
                              }
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition ${
                                isDone
                                  ? 'bg-[#30D158] text-black shadow-sm'
                                  : isSkipped
                                  ? 'bg-rose-500/40 text-rose-200'
                                  : hasConflict
                                  ? 'bg-rose-500 text-white'
                                  : 'border border-white/25 bg-black/30 text-transparent group-hover:text-white/70'
                              }`}
                            >
                              {isDone ? (
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              ) : isSkipped ? (
                                <X className="h-2.5 w-2.5 stroke-[2.5]" />
                              ) : hasConflict ? (
                                <AlertTriangle className="h-2.5 w-2.5" />
                              ) : (
                                <Check className="h-2.5 w-2.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Glassmorphic Bottom Toolbar (Semana | Plantilla | Guardar | Recargar plantilla) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3">
        <div className="apple-pill-glass pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-full p-1.5">
          <button
            type="button"
            onClick={() => onChangeViewMode('week')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'week'
                ? 'bg-white/15 text-white shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Semana
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('template')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'template'
                ? 'bg-amber-400/20 text-amber-200 border border-amber-400/30'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Plantilla
          </button>

          <div className="mx-1 h-4 w-[1px] bg-white/10" />

          <button
            type="button"
            onClick={onSaveAsTemplate}
            title="Guardar los bloques actuales como tu Plantilla semanal base"
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Guardar plantilla</span>
          </button>

          <button
            type="button"
            onClick={onReloadTemplate}
            title="Aplicar tu Plantilla base a la semana actual"
            className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-zinc-400" />
            <span>Recargar plantilla</span>
          </button>
        </div>
      </div>
    </section>
  );
};
