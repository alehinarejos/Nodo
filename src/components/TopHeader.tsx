import React from 'react';
import {
  ArrowUpCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Settings
} from 'lucide-react';
import { CURRENT_BUNDLE_VERSION } from '../services/updater';
import {
  formatShortTimestamp,
  formatWeekRangeLabel,
  getISOWeekNumber
} from '../utils/date';

interface TopHeaderProps {
  activeMonday: Date;
  isCurrentWeek: boolean;
  viewMode: 'week' | 'template';
  isSyncing: boolean;
  lastSyncedAt?: number;
  connectedEmail?: string;
  availableUpdateVersion?: string | null;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onGoToday: () => void;
  onSyncGoogle: () => void;
  onOpenSettings: (initialTab?: 'google' | 'updates') => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeMonday,
  isCurrentWeek,
  viewMode,
  isSyncing,
  lastSyncedAt,
  connectedEmail,
  availableUpdateVersion,
  onPrevWeek,
  onNextWeek,
  onGoToday,
  onSyncGoogle,
  onOpenSettings
}) => {
  const weekNumber = getISOWeekNumber(activeMonday);
  const rangeLabel = formatWeekRangeLabel(activeMonday);
  const isElectronMac =
    typeof window !== 'undefined' &&
    window.alifeNative?.isElectron &&
    window.alifeNative?.platform === 'darwin';
  const isElectronWin =
    typeof window !== 'undefined' &&
    window.alifeNative?.isElectron &&
    window.alifeNative?.platform === 'win32';

  return (
    <div className="space-y-1">
      {/* Dedicated Native Desktop Titlebar Drag Strip */}
      {(isElectronMac || isElectronWin) && (
        <div className="app-drag-region flex h-7 w-full items-center justify-center">
          <span className="text-[11px] font-medium tracking-wide text-zinc-600">
            ALIFE OS · v{CURRENT_BUNDLE_VERSION}
          </span>
        </div>
      )}

      <header
        className={`${
          isElectronMac || isElectronWin ? '' : 'safe-top'
        } flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between`}
      >
        {/* Left Brand */}
        <div className="flex items-center justify-between sm:justify-start sm:gap-3.5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] shadow-lg"
              style={{
                background:
                  'linear-gradient(145deg, #ff4d79 0%, #ff2a5f 55%, #b81442 100%)',
                boxShadow: '0 6px 20px -4px rgba(255, 45, 95, 0.55)'
              }}
            >
              <span className="text-sm font-black tracking-tighter text-white">
                A·OS
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white leading-none">
                  ALIFE OS
                </h1>
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-400 tabular-nums">
                  v{CURRENT_BUNDLE_VERSION}
                </span>
                {viewMode === 'template' && (
                  <span className="rounded-full bg-amber-500/20 border border-amber-400/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Modo Plantilla
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                Planificación semanal · Dev Life
              </p>
            </div>
          </div>

          {/* Mobile Settings button */}
          <div className="flex items-center gap-1.5 sm:hidden app-no-drag">
            {availableUpdateVersion && (
              <button
                onClick={() => onOpenSettings('updates')}
                className="flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/20 px-2.5 py-1 text-[11px] font-semibold text-sky-200"
              >
                <ArrowUpCircle className="h-3.5 w-3.5" />
                <span>v{availableUpdateVersion}</span>
              </button>
            )}
            <button
              onClick={() => onOpenSettings('google')}
              title="Ajustes y Actualizaciones"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-zinc-900/90 text-zinc-300 active:scale-95"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Center Week Navigator Pill */}
        <div className="app-no-drag flex items-center justify-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#121217] px-2 py-1.5 shadow-inner">
            <button
              onClick={onPrevWeek}
              aria-label="Semana anterior"
              className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5 px-2.5 select-none">
              <span className="text-sm font-bold text-[#FF4D6D] tabular-nums">
                {weekNumber}
              </span>
              <span className="text-xs font-semibold tracking-wider text-zinc-200 uppercase tabular-nums">
                {rangeLabel}
              </span>
            </div>

            <button
              onClick={onNextWeek}
              aria-label="Semana siguiente"
              className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!isCurrentWeek && (
            <button
              onClick={onGoToday}
              className="rounded-full border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800 active:scale-95 cursor-pointer"
            >
              Hoy
            </button>
          )}
        </div>

        {/* Right Sync Status & Google Update Button */}
        <div className="app-no-drag flex items-center justify-between gap-3 sm:justify-end">
          {availableUpdateVersion && (
            <button
              onClick={() => onOpenSettings('updates')}
              className="hidden sm:flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-95 cursor-pointer"
            >
              <ArrowUpCircle className="h-3.5 w-3.5 text-sky-300" />
              <span>Actualizar a v{availableUpdateVersion}</span>
            </button>
          )}

          <div className="flex flex-col items-start sm:items-end text-[11px] leading-tight">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Guardado en disco
            </span>
            <button
              onClick={() => onOpenSettings('google')}
              className="mt-0.5 flex items-center gap-1.5 text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  lastSyncedAt ? 'bg-emerald-400' : 'bg-zinc-500'
                }`}
              />
              {lastSyncedAt
                ? `En Google · ${formatShortTimestamp(lastSyncedAt)}`
                : connectedEmail
                ? `Google · ${connectedEmail}`
                : 'Conectar Google Calendar'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenSettings('google')}
              title="Ajustes, Google Calendar y Actualizaciones"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-zinc-900/90 text-zinc-300 transition hover:bg-zinc-800 hover:text-white active:scale-95 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              onClick={onSyncGoogle}
              disabled={isSyncing}
              className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-60 cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, #ff3b6b 0%, #e11d48 100%)',
                boxShadow: '0 6px 20px -4px rgba(244, 63, 94, 0.55)'
              }}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
              />
              <span>
                {isSyncing ? 'Sincronizando...' : 'Actualizar en Google'}
              </span>
            </button>
          </div>
        </div>
      </header>
    </div>
  );
};
