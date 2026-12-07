import React, { useEffect, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { CATEGORIES } from '../data/defaultTemplate';
import { CategoryId, ScheduleItem } from '../types';
import { DAY_FULL_NAMES, minutesToTime, timeToMinutes } from '../utils/date';

interface ItemModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  viewMode: 'week' | 'template';
  initialItem?: ScheduleItem | null;
  defaultCategory?: CategoryId;
  defaultDayIndex: number;
  defaultStartTime: string;
  onClose: () => void;
  onSave: (data: {
    title: string;
    subtitle?: string;
    category: CategoryId;
    dayIndex: number;
    startTime: string;
    endTime: string;
    isReminderOnly?: boolean;
  }) => void;
  onToggleStatus?: (itemId: string, status: 'done' | 'skipped') => void;
  onDelete?: (itemId: string) => void;
}

const ALL_CATEGORIES: CategoryId[] = [
  'workout',
  'reading',
  'entertainment',
  'tasks',
  'dev',
  'gcal'
];

export const ItemModal: React.FC<ItemModalProps> = ({
  isOpen,
  mode,
  viewMode,
  initialItem,
  defaultCategory = 'tasks',
  defaultDayIndex,
  defaultStartTime,
  onClose,
  onSave,
  onToggleStatus,
  onDelete
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<CategoryId>(defaultCategory);
  const [dayIndex, setDayIndex] = useState<number>(defaultDayIndex);
  const [startTime, setStartTime] = useState<string>(defaultStartTime);
  const [endTime, setEndTime] = useState<string>('10:00');
  const [isReminderOnly, setIsReminderOnly] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialItem) {
      setTitle(initialItem.title);
      setSubtitle(initialItem.subtitle || '');
      setCategory(initialItem.category);
      setDayIndex(initialItem.dayIndex);
      setStartTime(initialItem.startTime);
      setEndTime(initialItem.endTime);
      setIsReminderOnly(Boolean(initialItem.isReminderOnly));
    } else {
      setTitle('');
      setSubtitle('');
      setCategory(defaultCategory);
      setDayIndex(defaultDayIndex);
      setStartTime(defaultStartTime);
      setEndTime(minutesToTime(timeToMinutes(defaultStartTime) + 60));
      setIsReminderOnly(false);
    }
  }, [
    isOpen,
    mode,
    initialItem,
    defaultCategory,
    defaultDayIndex,
    defaultStartTime
  ]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const validEnd =
      timeToMinutes(endTime) > timeToMinutes(startTime)
        ? endTime
        : minutesToTime(timeToMinutes(startTime) + 30);

    onSave({
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      category,
      dayIndex,
      startTime,
      endTime: validEnd,
      isReminderOnly
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 backdrop-blur-md sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="apple-card w-full max-w-md overflow-hidden border border-white/15 bg-[#14141a] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <h3 className="text-base font-bold text-white">
            {mode === 'edit' ? 'Editar bloque' : 'Nuevo bloque o recordatorio'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Status Toggles when editing in Week View */}
        {mode === 'edit' &&
          initialItem &&
          viewMode === 'week' &&
          onToggleStatus && (
            <div className="mt-3.5 flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/40 px-3.5 py-2.5">
              <span className="text-xs font-medium text-zinc-400">
                Estado del bloque
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onToggleStatus(initialItem.id, 'done');
                    onClose();
                  }}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    initialItem.status === 'done'
                      ? 'bg-[#30D158] text-black'
                      : 'bg-white/10 text-zinc-200 hover:bg-emerald-500/25 hover:text-emerald-200'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Hecho</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleStatus(initialItem.id, 'skipped');
                    onClose();
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    initialItem.status === 'skipped'
                      ? 'bg-rose-500/30 text-rose-200 border border-rose-500/40'
                      : 'bg-white/10 text-zinc-300 hover:bg-rose-500/20 hover:text-rose-200'
                  }`}
                >
                  Saltado
                </button>
              </div>
            </div>
          )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Category Pills */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Sección
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {ALL_CATEGORIES.map((catId) => {
                const meta = CATEGORIES[catId];
                const selected = category === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setCategory(catId)}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      selected
                        ? 'border-white/30 bg-white/15 text-white'
                        : 'border-white/[0.06] bg-zinc-900/80 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="truncate">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Título
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Entreno Fuerza, Leer Clean Code, Revisar deploy..."
              className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
            />
          </div>

          {/* Notes / Subtitle */}
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Nota / Detalle (opcional)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Ej: Pecho + Tríceps · Sin notificaciones"
              className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
            />
          </div>

          {/* Day & Time Row */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Día
              </label>
              <select
                value={dayIndex}
                onChange={(e) => setDayIndex(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-black/60 px-2.5 py-2 text-xs font-semibold text-white focus:outline-none"
              >
                {DAY_FULL_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Inicio
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/60 px-2.5 py-2 text-xs font-semibold text-white tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Fin
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/60 px-2.5 py-2 text-xs font-semibold text-white tabular-nums focus:outline-none"
              />
            </div>
          </div>

          {/* Reminder-only toggle */}
          <label className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isReminderOnly}
              onChange={(e) => setIsReminderOnly(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            <span className="text-xs text-zinc-300">
              Solo recordatorio en lista «Hoy» (no ocupar bloque en cuadrícula horaria)
            </span>
          </label>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            {mode === 'edit' && initialItem && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialItem.id);
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Eliminar</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/15 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-black shadow transition hover:bg-zinc-200 active:scale-95 cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
