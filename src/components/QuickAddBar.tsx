import React, { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { QUICK_PRESETS } from '../data/defaultTemplate';
import { CategoryId, QuickPresetVariant } from '../types';
import { DAY_FULL_NAMES, minutesToTime, timeToMinutes } from '../utils/date';

interface QuickAddBarProps {
  targetDayIndex: number;
  targetTime: string;
  onChangeTargetDay: (dayIdx: number) => void;
  onChangeTargetTime: (time: string) => void;
  onAddPresetItem: (params: {
    title: string;
    subtitle?: string;
    category: CategoryId;
    dayIndex: number;
    startTime: string;
    endTime: string;
    isReminderOnly?: boolean;
  }) => void;
  onOpenCustomModal: (category: CategoryId) => void;
}

export const QuickAddBar: React.FC<QuickAddBarProps> = ({
  targetDayIndex,
  targetTime,
  onChangeTargetDay,
  onChangeTargetTime,
  onAddPresetItem,
  onOpenCustomModal
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    QUICK_PRESETS[0].id
  );

  const activePreset =
    QUICK_PRESETS.find((p) => p.id === selectedPresetId) || QUICK_PRESETS[0];

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const found = QUICK_PRESETS.find((p) => p.id === presetId);
    if (found?.variants[0]?.defaultStart) {
      onChangeTargetTime(found.variants[0].defaultStart);
    }
  };

  const handleQuickInsertVariant = (variant: QuickPresetVariant) => {
    const startMin = timeToMinutes(targetTime);
    const endTime = minutesToTime(startMin + variant.durationMinutes);
    onAddPresetItem({
      title: variant.title,
      subtitle: variant.subtitle,
      category: activePreset.category,
      dayIndex: targetDayIndex,
      startTime: targetTime,
      endTime,
      isReminderOnly: variant.isReminderOnly
    });
  };

  return (
    <section className="apple-card p-4 sm:px-5 sm:py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Title + Category Pills */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between lg:justify-start lg:gap-3">
            <h2 className="text-sm font-bold tracking-tight text-white">
              Añadir
            </h2>
            <span className="text-[11px] text-zinc-500">
              Elige categoría y pulsa un bloque rápido (o toca una hora en el calendario)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_PRESETS.map((preset) => {
              const isSelected = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'border-white/25 bg-white/[0.13] text-white shadow-sm'
                      : 'border-white/[0.07] bg-[#18181f] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: preset.dotColor,
                      boxShadow: isSelected
                        ? `0 0 8px ${preset.dotColor}`
                        : 'none'
                    }}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onOpenCustomModal(activePreset.category)}
              className="flex items-center gap-1 rounded-full border border-dashed border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/30 hover:bg-white/[0.05] active:scale-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Personalizado</span>
            </button>
          </div>
        </div>

        {/* Right: Target Slot (Day · Time) + 1-Tap Variant Buttons */}
        <div className="flex flex-col items-start gap-2 border-t border-white/[0.06] pt-3 lg:items-end lg:border-t-0 lg:pt-0">
          {/* Day & Time Selector */}
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="h-3.5 w-3.5 text-zinc-500" />
            <select
              value={targetDayIndex}
              onChange={(e) => onChangeTargetDay(Number(e.target.value))}
              aria-label="Día destino"
              className="rounded-lg border border-white/10 bg-[#17171e] px-2 py-1 text-xs font-semibold text-zinc-200 focus:outline-none cursor-pointer"
            >
              {DAY_FULL_NAMES.map((name, idx) => (
                <option key={name} value={idx}>
                  {name}
                </option>
              ))}
            </select>
            <span className="text-zinc-500">·</span>
            <input
              type="time"
              value={targetTime}
              onChange={(e) => onChangeTargetTime(e.target.value)}
              aria-label="Hora destino"
              className="rounded-lg border border-white/10 bg-[#17171e] px-2 py-1 text-xs font-semibold text-zinc-200 tabular-nums focus:outline-none cursor-pointer"
            />
          </div>

          {/* 1-Tap Quick Variant Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activePreset.variants.map((variant) => (
              <button
                key={variant.label}
                type="button"
                onClick={() => handleQuickInsertVariant(variant)}
                title={`Añadir "${variant.title}" el ${DAY_FULL_NAMES[targetDayIndex]} a las ${targetTime}`}
                className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-white/25 hover:bg-white/[0.14] active:scale-95 cursor-pointer"
              >
                <Plus className="h-3 w-3 text-zinc-400" />
                <span>{variant.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
