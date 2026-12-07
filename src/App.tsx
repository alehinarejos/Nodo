import React, { useEffect, useMemo, useState } from 'react';
import { AppleWidgetsRow } from './components/AppleWidgetsRow';
import { GoogleSettingsModal } from './components/GoogleSettingsModal';
import { ItemModal } from './components/ItemModal';
import { QuickAddBar } from './components/QuickAddBar';
import { TodayChecklistCard } from './components/TodayChecklistCard';
import { TopHeader } from './components/TopHeader';
import { WeeklyCalendarGrid } from './components/WeeklyCalendarGrid';
import { useAlifeStore } from './hooks/useAlifeStore';
import {
  checkForGitHubUpdate,
  loadUpdaterConfig,
  ReleaseUpdateInfo,
  saveUpdaterConfig,
  UpdaterConfig
} from './services/updater';
import { CategoryId, ScheduleItem } from './types';
import { computeWeekConflicts } from './utils/conflicts';
import { minutesToTime, timeToMinutes } from './utils/date';

export function App() {
  const {
    activeMonday,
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
  } = useAlifeStore();

  const [targetDayIndex, setTargetDayIndex] = useState<number>(todayDayIndex);
  const [targetTime, setTargetTime] = useState<string>('18:00');

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemModalMode, setItemModalMode] = useState<'create' | 'edit'>('create');
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [modalDefaultCat, setModalDefaultCat] = useState<CategoryId>('tasks');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'google' | 'updates'>('google');

  // Auto-updater configuration & detected release state
  const [updaterConfig, setUpdaterConfig] = useState<UpdaterConfig>(() =>
    loadUpdaterConfig()
  );
  const [detectedUpdate, setDetectedUpdate] =
    useState<ReleaseUpdateInfo | null>(null);

  const handleUpdateConfigChange = (next: UpdaterConfig) => {
    setUpdaterConfig(next);
    saveUpdaterConfig(next);
  };

  // Silent startup update check if user configured their GitHub repo
  useEffect(() => {
    if (!updaterConfig.autoCheckOnStartup) return;
    if (!updaterConfig.githubRepo.trim().includes('/')) return;

    checkForGitHubUpdate(updaterConfig)
      .then((info) => {
        if (info.hasUpdate) {
          setDetectedUpdate(info);
        }
      })
      .catch(() => {
        // Silent fail when offline
      });
  }, []);

  useEffect(() => {
    setTargetDayIndex(selectedDayIndex);
  }, [selectedDayIndex]);

  const { conflictingIds } = useMemo(
    () => computeWeekConflicts(weekItems),
    [weekItems]
  );

  const handleToggleFilter = (filter: CategoryId | 'conflicts') => {
    setActiveFilter((prev) => (prev === filter ? null : filter));
  };

  const handleOpenSettings = (tab: 'google' | 'updates' = 'google') => {
    setSyncError(null);
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const handleGoogleSyncButton = async () => {
    if (
      !googleConfig.clientId.trim() &&
      !(googleConfig.iosClientId || '').trim()
    ) {
      handleOpenSettings('google');
      return;
    }
    const ok = await syncNowWithGoogle();
    if (!ok) {
      handleOpenSettings('google');
    }
  };

  const handleOpenCreateModal = (cat: CategoryId = 'tasks') => {
    setEditingItem(null);
    setModalDefaultCat(cat);
    setItemModalMode('create');
    setItemModalOpen(true);
  };

  const handleOpenEditModal = (item: ScheduleItem) => {
    setEditingItem(item);
    setItemModalMode('edit');
    setItemModalOpen(true);
  };

  const handleSelectCalendarSlot = (
    dayIdx: number,
    hhmm: string,
    openModal = false
  ) => {
    setSelectedDayIndex(dayIdx);
    setTargetDayIndex(dayIdx);
    setTargetTime(hhmm);
    if (openModal) {
      setEditingItem(null);
      setModalDefaultCat('tasks');
      setItemModalMode('create');
      setItemModalOpen(true);
    }
  };

  const handleQuickAddReminder = (
    title: string,
    category: CategoryId,
    startTime: string
  ) => {
    const endTime = minutesToTime(timeToMinutes(startTime) + 30);
    addItem({
      title,
      category,
      dayIndex: selectedDayIndex,
      startTime,
      endTime,
      isReminderOnly: category === 'tasks'
    });
  };

  const handleSaveModalItem = (data: {
    title: string;
    subtitle?: string;
    category: CategoryId;
    dayIndex: number;
    startTime: string;
    endTime: string;
    isReminderOnly?: boolean;
  }) => {
    if (itemModalMode === 'edit' && editingItem) {
      updateItem(editingItem.id, data);
    } else {
      addItem(data);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white safe-bottom">
      <div className="mx-auto max-w-[1440px] space-y-3.5 px-3 py-2 sm:px-5 sm:py-3">
        {/* Top OS Bar */}
        <TopHeader
          activeMonday={activeMonday}
          isCurrentWeek={isCurrentWeek}
          viewMode={viewMode}
          isSyncing={isSyncing}
          lastSyncedAt={googleConfig.lastSyncedAt}
          connectedEmail={googleConfig.connectedEmail}
          availableUpdateVersion={
            detectedUpdate?.hasUpdate ? detectedUpdate.latestVersion : null
          }
          onPrevWeek={() => navigateWeek(-1)}
          onNextWeek={() => navigateWeek(1)}
          onGoToday={goToCurrentWeek}
          onSyncGoogle={handleGoogleSyncButton}
          onOpenSettings={handleOpenSettings}
        />

        {/* Toast feedback banner */}
        {(syncMessage || activeFilter) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {syncMessage ? (
              <div className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
                {syncMessage}
              </div>
            ) : (
              <div />
            )}

            {activeFilter && (
              <button
                type="button"
                onClick={() => setActiveFilter(null)}
                className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-white/20 cursor-pointer"
              >
                Filtro activo · Mostrar todo ✕
              </button>
            )}
          </div>
        )}

        {/* Row 1: Apple-Style Metric Widgets */}
        <AppleWidgetsRow
          items={weekItems}
          activeFilter={activeFilter}
          onToggleFilter={handleToggleFilter}
        />

        {/* Row 2: Today Checklist with Hecho / Saltado */}
        <TodayChecklistCard
          activeMonday={activeMonday}
          isCurrentWeek={isCurrentWeek}
          todayDayIndex={todayDayIndex}
          selectedDayIndex={selectedDayIndex}
          viewMode={viewMode}
          items={weekItems}
          activeFilter={activeFilter}
          conflictingIds={conflictingIds}
          onSelectDay={setSelectedDayIndex}
          onToggleStatus={toggleItemStatus}
          onEditItem={handleOpenEditModal}
          onQuickAddReminder={handleQuickAddReminder}
        />

        {/* Row 3: Quick-Add Presets Bar */}
        <QuickAddBar
          targetDayIndex={targetDayIndex}
          targetTime={targetTime}
          onChangeTargetDay={setTargetDayIndex}
          onChangeTargetTime={setTargetTime}
          onAddPresetItem={addItem}
          onOpenCustomModal={handleOpenCreateModal}
        />

        {/* Row 4: Full Weekly Agenda Grid + Floating Template Toolbar */}
        <WeeklyCalendarGrid
          activeMonday={activeMonday}
          isCurrentWeek={isCurrentWeek}
          todayDayIndex={todayDayIndex}
          selectedDayIndex={selectedDayIndex}
          targetDayIndex={targetDayIndex}
          targetTime={targetTime}
          viewMode={viewMode}
          items={weekItems}
          activeFilter={activeFilter}
          onSelectDay={setSelectedDayIndex}
          onSelectSlot={handleSelectCalendarSlot}
          onEditItem={handleOpenEditModal}
          onToggleDoneQuick={(id) => toggleItemStatus(id, 'done')}
          onChangeViewMode={setViewMode}
          onSaveAsTemplate={saveCurrentWeekAsTemplate}
          onReloadTemplate={reloadTemplateIntoCurrentWeek}
        />
      </div>

      {/* Create / Edit Item Modal */}
      <ItemModal
        isOpen={itemModalOpen}
        mode={itemModalMode}
        viewMode={viewMode}
        initialItem={editingItem}
        defaultCategory={modalDefaultCat}
        defaultDayIndex={targetDayIndex}
        defaultStartTime={targetTime}
        onClose={() => setItemModalOpen(false)}
        onSave={handleSaveModalItem}
        onToggleStatus={toggleItemStatus}
        onDelete={deleteItem}
      />

      {/* Settings Modal: Google Calendar + Auto-Updater */}
      <GoogleSettingsModal
        isOpen={settingsOpen}
        initialTab={settingsTab}
        config={googleConfig}
        isSyncing={isSyncing}
        syncError={syncError}
        updaterConfig={updaterConfig}
        detectedUpdate={detectedUpdate}
        onUpdateConfigChange={handleUpdateConfigChange}
        onDetectedUpdateChange={setDetectedUpdate}
        onClose={() => setSettingsOpen(false)}
        onSaveConfig={updateGoogleSettings}
        onConnectAndSync={syncNowWithGoogle}
        onDisconnect={disconnectGoogle}
        onExportBackup={exportBackupJson}
        onImportBackup={importBackupJson}
      />
    </div>
  );
}

export default App;
