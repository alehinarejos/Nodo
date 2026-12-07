import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_DEV_TEMPLATE } from '../data/defaultTemplate';
import {
  clearCachedGoogleToken,
  fetchGoogleUserEmail,
  hasValidCachedToken,
  requestGoogleAccessToken,
  syncStateWithGoogleDriveAppData,
  syncWeekWithGoogleCalendar
} from '../services/googleSync';
import {
  CategoryId,
  GoogleSyncConfig,
  ItemStatus,
  PersistedAppState,
  ScheduleItem,
  TemplateItem
} from '../types';
import {
  addDays,
  formatWeekKey,
  getDayIndexFromDate,
  getMondayOfWeek,
  parseWeekKey
} from '../utils/date';

const STATE_STORAGE_KEY = 'alife_os_state_v1';
const GOOGLE_CONFIG_KEY = 'alife_os_google_config_v1';

function instantiateTemplateForWeek(
  template: TemplateItem[],
  weekKey: string
): ScheduleItem[] {
  const now = Date.now();
  return template.map((tpl, idx) => ({
    id: `wk-${weekKey}-${tpl.id}-${idx}`,
    title: tpl.title,
    subtitle: tpl.subtitle,
    category: tpl.category,
    dayIndex: tpl.dayIndex,
    startTime: tpl.startTime,
    endTime: tpl.endTime,
    isReminderOnly: tpl.isReminderOnly,
    status: 'pending',
    updatedAt: now
  }));
}

function loadInitialState(currentWeekKey: string): PersistedAppState {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed: PersistedAppState = JSON.parse(raw);
      if (parsed && parsed.weeks && Array.isArray(parsed.template)) {
        if (!parsed.weeks[currentWeekKey]) {
          parsed.weeks[currentWeekKey] = instantiateTemplateForWeek(
            parsed.template,
            currentWeekKey
          );
        }
        return {
          ...parsed,
          pendingDeletedGoogleEventIds: parsed.pendingDeletedGoogleEventIds || {}
        };
      }
    }
  } catch {
    // Fallback
  }

  const initialTemplate = DEFAULT_DEV_TEMPLATE;
  return {
    version: 1,
    updatedAt: Date.now(),
    template: initialTemplate,
    weeks: {
      [currentWeekKey]: instantiateTemplateForWeek(
        initialTemplate,
        currentWeekKey
      )
    },
    pendingDeletedGoogleEventIds: {}
  };
}

function loadGoogleConfig(): GoogleSyncConfig {
  const envClientId =
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_GOOGLE_CLIENT_ID || '';
  try {
    const raw = localStorage.getItem(GOOGLE_CONFIG_KEY);
    if (raw) {
      const parsed: GoogleSyncConfig = JSON.parse(raw);
      return {
        clientId: parsed.clientId || envClientId,
        clientSecret: parsed.clientSecret || '',
        iosClientId: parsed.iosClientId || '',
        calendarId: parsed.calendarId || 'primary',
        lastSyncedAt: parsed.lastSyncedAt,
        connectedEmail: parsed.connectedEmail
      };
    }
  } catch {
    // ignore
  }
  return {
    clientId: envClientId,
    calendarId: 'primary'
  };
}

export function useAlifeStore() {
  const today = useMemo(() => new Date(), []);
  const currentWeekMonday = useMemo(() => getMondayOfWeek(today), [today]);
  const currentWeekKey = useMemo(
    () => formatWeekKey(currentWeekMonday),
    [currentWeekMonday]
  );
  const todayDayIndex = useMemo(() => getDayIndexFromDate(today), [today]);

  const [activeWeekKey, setActiveWeekKey] = useState<string>(currentWeekKey);
  const [selectedDayIndex, setSelectedDayIndex] =
    useState<number>(todayDayIndex);
  const [viewMode, setViewMode] = useState<'week' | 'template'>('week');
  const [activeFilter, setActiveFilter] = useState<
    CategoryId | 'conflicts' | null
  >(null);

  const [appState, setAppState] = useState<PersistedAppState>(() =>
    loadInitialState(currentWeekKey)
  );
  const [googleConfig, setGoogleConfig] = useState<GoogleSyncConfig>(() =>
    loadGoogleConfig()
  );

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Hydrate from native OS disk storage when running inside Electron (.app / .exe)
  useEffect(() => {
    if (!window.alifeNative?.isElectron) return;
    window.alifeNative
      .readState()
      .then((diskState) => {
        if (
          diskState &&
          diskState.weeks &&
          Array.isArray(diskState.template)
        ) {
          setAppState((prev) => {
            if ((diskState.updatedAt || 0) >= (prev.updatedAt || 0)) {
              const ensuredWeeks = { ...diskState.weeks };
              if (!ensuredWeeks[currentWeekKey]) {
                ensuredWeeks[currentWeekKey] = instantiateTemplateForWeek(
                  diskState.template,
                  currentWeekKey
                );
              }
              return {
                ...diskState,
                weeks: ensuredWeeks,
                pendingDeletedGoogleEventIds:
                  diskState.pendingDeletedGoogleEventIds || {}
              };
            }
            return prev;
          });
        }
      })
      .catch(() => {});
  }, [currentWeekKey]);

  // Persist to both localStorage and native OS disk storage on every change
  useEffect(() => {
    try {
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(appState));
    } catch {
      // ignore
    }
    if (window.alifeNative?.isElectron) {
      window.alifeNative.writeState(appState).catch(() => {});
    }
  }, [appState]);

  useEffect(() => {
    try {
      localStorage.setItem(GOOGLE_CONFIG_KEY, JSON.stringify(googleConfig));
    } catch {
      // ignore
    }
  }, [googleConfig]);

  useEffect(() => {
    setAppState((prev) => {
      if (prev.weeks[activeWeekKey]) return prev;
      return {
        ...prev,
        updatedAt: Date.now(),
        weeks: {
          ...prev.weeks,
          [activeWeekKey]: instantiateTemplateForWeek(
            prev.template,
            activeWeekKey
          )
        }
      };
    });
  }, [activeWeekKey]);

  const activeMonday = useMemo(
    () => parseWeekKey(activeWeekKey),
    [activeWeekKey]
  );
  const isCurrentWeek = activeWeekKey === currentWeekKey;

  const weekItems: ScheduleItem[] = useMemo(() => {
    if (viewMode === 'template') {
      return appState.template.map((tpl) => ({
        ...tpl,
        status: 'pending' as ItemStatus,
        updatedAt: appState.updatedAt
      }));
    }
    return appState.weeks[activeWeekKey] || [];
  }, [appState, activeWeekKey, viewMode]);

  const navigateWeek = useCallback(
    (deltaWeeks: number) => {
      const nextMonday = addDays(parseWeekKey(activeWeekKey), deltaWeeks * 7);
      const nextKey = formatWeekKey(nextMonday);
      setActiveWeekKey(nextKey);
      if (nextKey === currentWeekKey) {
        setSelectedDayIndex(todayDayIndex);
      } else {
        setSelectedDayIndex(0);
      }
    },
    [activeWeekKey, currentWeekKey, todayDayIndex]
  );

  const goToCurrentWeek = useCallback(() => {
    setActiveWeekKey(currentWeekKey);
    setSelectedDayIndex(todayDayIndex);
  }, [currentWeekKey, todayDayIndex]);

  const toggleItemStatus = useCallback(
    (itemId: string, targetStatus: 'done' | 'skipped') => {
      if (viewMode === 'template') return;
      setAppState((prev) => {
        const list = prev.weeks[activeWeekKey] || [];
        const updatedList = list.map((item) => {
          if (item.id !== itemId) return item;
          const nextStatus: ItemStatus =
            item.status === targetStatus ? 'pending' : targetStatus;
          return {
            ...item,
            status: nextStatus,
            updatedAt: Date.now()
          };
        });
        return {
          ...prev,
          updatedAt: Date.now(),
          weeks: {
            ...prev.weeks,
            [activeWeekKey]: updatedList
          }
        };
      });
    },
    [activeWeekKey, viewMode]
  );

  const addItem = useCallback(
    (newItem: Omit<ScheduleItem, 'id' | 'status' | 'updatedAt'>) => {
      const now = Date.now();
      const id = `item-${now}-${Math.random().toString(36).slice(2, 7)}`;

      if (viewMode === 'template') {
        const tplItem: TemplateItem = {
          id: `tpl-${now}-${Math.random().toString(36).slice(2, 6)}`,
          title: newItem.title,
          subtitle: newItem.subtitle,
          category: newItem.category,
          dayIndex: newItem.dayIndex,
          startTime: newItem.startTime,
          endTime: newItem.endTime,
          isReminderOnly: newItem.isReminderOnly
        };
        setAppState((prev) => ({
          ...prev,
          updatedAt: now,
          template: [...prev.template, tplItem]
        }));
        return;
      }

      const fullItem: ScheduleItem = {
        ...newItem,
        id,
        status: 'pending',
        updatedAt: now
      };

      setAppState((prev) => ({
        ...prev,
        updatedAt: now,
        weeks: {
          ...prev.weeks,
          [activeWeekKey]: [...(prev.weeks[activeWeekKey] || []), fullItem]
        }
      }));
    },
    [activeWeekKey, viewMode]
  );

  const updateItem = useCallback(
    (itemId: string, patch: Partial<ScheduleItem>) => {
      const now = Date.now();
      if (viewMode === 'template') {
        setAppState((prev) => ({
          ...prev,
          updatedAt: now,
          template: prev.template.map((t) =>
            t.id === itemId
              ? {
                  ...t,
                  title: patch.title ?? t.title,
                  subtitle: patch.subtitle ?? t.subtitle,
                  category: patch.category ?? t.category,
                  dayIndex: patch.dayIndex ?? t.dayIndex,
                  startTime: patch.startTime ?? t.startTime,
                  endTime: patch.endTime ?? t.endTime,
                  isReminderOnly: patch.isReminderOnly ?? t.isReminderOnly
                }
              : t
          )
        }));
        return;
      }

      setAppState((prev) => ({
        ...prev,
        updatedAt: now,
        weeks: {
          ...prev.weeks,
          [activeWeekKey]: (prev.weeks[activeWeekKey] || []).map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  ...patch,
                  updatedAt: now
                }
              : item
          )
        }
      }));
    },
    [activeWeekKey, viewMode]
  );

  const deleteItem = useCallback(
    (itemId: string) => {
      const now = Date.now();
      if (viewMode === 'template') {
        setAppState((prev) => ({
          ...prev,
          updatedAt: now,
          template: prev.template.filter((t) => t.id !== itemId)
        }));
        return;
      }

      setAppState((prev) => {
        const list = prev.weeks[activeWeekKey] || [];
        const target = list.find((i) => i.id === itemId);
        const pendingDeleted = { ...prev.pendingDeletedGoogleEventIds };

        if (target?.googleEventId && !target.isExternalGoogleEvent) {
          pendingDeleted[activeWeekKey] = [
            ...(pendingDeleted[activeWeekKey] || []),
            target.googleEventId
          ];
        }

        return {
          ...prev,
          updatedAt: now,
          pendingDeletedGoogleEventIds: pendingDeleted,
          weeks: {
            ...prev.weeks,
            [activeWeekKey]: list.filter((i) => i.id !== itemId)
          }
        };
      });
    },
    [activeWeekKey, viewMode]
  );

  const reloadTemplateIntoCurrentWeek = useCallback(() => {
    setAppState((prev) => {
      const currentList = prev.weeks[activeWeekKey] || [];
      const externals = currentList.filter((i) => i.isExternalGoogleEvent);
      const oldNativeGoogleIds = currentList
        .filter((i) => !i.isExternalGoogleEvent && i.googleEventId)
        .map((i) => i.googleEventId!);

      const freshFromTemplate = instantiateTemplateForWeek(
        prev.template,
        activeWeekKey
      );

      const pendingDeleted = { ...prev.pendingDeletedGoogleEventIds };
      if (oldNativeGoogleIds.length > 0) {
        pendingDeleted[activeWeekKey] = [
          ...(pendingDeleted[activeWeekKey] || []),
          ...oldNativeGoogleIds
        ];
      }

      return {
        ...prev,
        updatedAt: Date.now(),
        pendingDeletedGoogleEventIds: pendingDeleted,
        weeks: {
          ...prev.weeks,
          [activeWeekKey]: [...freshFromTemplate, ...externals]
        }
      };
    });
    setViewMode('week');
    setSyncMessage('Plantilla recargada en esta semana');
    setTimeout(() => setSyncMessage(null), 3200);
  }, [activeWeekKey]);

  const saveCurrentWeekAsTemplate = useCallback(() => {
    setAppState((prev) => {
      const currentList = (prev.weeks[activeWeekKey] || []).filter(
        (i) => !i.isExternalGoogleEvent
      );
      const newTemplate: TemplateItem[] = currentList.map((item, idx) => ({
        id: `tpl-saved-${idx}-${Date.now()}`,
        title: item.title,
        subtitle: item.subtitle,
        category: item.category,
        dayIndex: item.dayIndex,
        startTime: item.startTime,
        endTime: item.endTime,
        isReminderOnly: item.isReminderOnly
      }));
      return {
        ...prev,
        updatedAt: Date.now(),
        template: newTemplate
      };
    });
    setSyncMessage('Semana guardada como nueva Plantilla base');
    setTimeout(() => setSyncMessage(null), 3200);
  }, [activeWeekKey]);

  const updateGoogleSettings = useCallback(
    (patch: Partial<GoogleSyncConfig>) => {
      setGoogleConfig((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const disconnectGoogle = useCallback(async () => {
    await clearCachedGoogleToken();
    setGoogleConfig((prev) => ({
      ...prev,
      connectedEmail: undefined
    }));
    setSyncMessage('Cuenta de Google desconectada');
    setTimeout(() => setSyncMessage(null), 3000);
  }, []);

  const syncNowWithGoogle = useCallback(
    async (
      overridePatch?: Partial<GoogleSyncConfig>,
      forceConsent = false
    ): Promise<boolean> => {
      const mergedCfg: GoogleSyncConfig = {
        ...googleConfig,
        ...(overridePatch || {})
      };

      if (!mergedCfg.clientId.trim() && !(mergedCfg.iosClientId || '').trim()) {
        setSyncError('Configura primero tu Google Client ID en Ajustes');
        return false;
      }

      setIsSyncing(true);
      setSyncError(null);
      setSyncMessage('Sincronizando con Google Calendar...');

      try {
        const accessToken = await requestGoogleAccessToken(
          mergedCfg,
          forceConsent
        );

        const email =
          mergedCfg.connectedEmail || (await fetchGoogleUserEmail(accessToken));

        const localWeekItems = appState.weeks[activeWeekKey] || [];
        const deletedIds =
          appState.pendingDeletedGoogleEventIds[activeWeekKey] || [];

        const calResult = await syncWeekWithGoogleCalendar({
          accessToken,
          config: mergedCfg,
          weekKey: activeWeekKey,
          localItems: localWeekItems,
          deletedGoogleIds: deletedIds
        });

        const nextPendingDeleted = { ...appState.pendingDeletedGoogleEventIds };
        delete nextPendingDeleted[activeWeekKey];

        const stateAfterCal: PersistedAppState = {
          ...appState,
          updatedAt: Date.now(),
          pendingDeletedGoogleEventIds: nextPendingDeleted,
          weeks: {
            ...appState.weeks,
            [activeWeekKey]: calResult.syncedItems
          }
        };

        let finalState = stateAfterCal;
        try {
          finalState = await syncStateWithGoogleDriveAppData(
            accessToken,
            stateAfterCal
          );
        } catch {
          // Calendar sync still succeeds even if Drive API isn't enabled yet
        }

        const now = Date.now();
        setAppState(finalState);
        setGoogleConfig({
          ...mergedCfg,
          connectedEmail: email || mergedCfg.connectedEmail,
          lastSyncedAt: now
        });

        setSyncMessage(
          `Sincronizado con Google (${calResult.pushedCount} bloques actualizados · ${calResult.importedCount} eventos de agenda)`
        );
        setTimeout(() => setSyncMessage(null), 4500);
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Error al sincronizar con Google';
        setSyncError(msg);
        setSyncMessage(null);
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [activeWeekKey, appState, googleConfig]
  );

  const exportBackupJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alife-os-backup-${activeWeekKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeWeekKey, appState]);

  const importBackupJson = useCallback((jsonText: string) => {
    const parsed = JSON.parse(jsonText) as PersistedAppState;
    if (!parsed || !parsed.weeks || !Array.isArray(parsed.template)) {
      throw new Error('Archivo de respaldo no válido');
    }
    setAppState({
      ...parsed,
      updatedAt: Date.now(),
      pendingDeletedGoogleEventIds: parsed.pendingDeletedGoogleEventIds || {}
    });
    setSyncMessage('Copia de seguridad restaurada');
    setTimeout(() => setSyncMessage(null), 3200);
  }, []);

  return {
    activeWeekKey,
    activeMonday,
    currentWeekKey,
    isCurrentWeek,
    todayDayIndex,
    selectedDayIndex,
    setSelectedDayIndex,
    viewMode,
    setViewMode,
    activeFilter,
    setActiveFilter,
    weekItems,
    googleConfig,
    isGoogleConnected: Boolean(
      (googleConfig.clientId || googleConfig.iosClientId) &&
        (googleConfig.connectedEmail || hasValidCachedToken())
    ),
    isSyncing,
    syncMessage,
    syncError,
    setSyncError,
    navigateWeek,
    goToCurrentWeek,
    toggleItemStatus,
    addItem,
    updateItem,
    deleteItem,
    reloadTemplateIntoCurrentWeek,
    saveCurrentWeekAsTemplate,
    updateGoogleSettings,
    disconnectGoogle,
    syncNowWithGoogle,
    exportBackupJson,
    importBackupJson
  };
}
