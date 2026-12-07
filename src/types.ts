export type CategoryId =
  | 'workout'
  | 'reading'
  | 'entertainment'
  | 'tasks'
  | 'dev'
  | 'gcal';

export type ItemStatus = 'pending' | 'done' | 'skipped';

export interface ScheduleItem {
  id: string;
  title: string;
  subtitle?: string;
  category: CategoryId;
  /** 0 = Lunes ... 6 = Domingo */
  dayIndex: number;
  /** HH:mm (24h), e.g. "09:30" */
  startTime: string;
  /** HH:mm (24h), e.g. "11:00" */
  endTime: string;
  /** True for task reminders that don't occupy a big calendar block unless desired */
  isReminderOnly?: boolean;
  status: ItemStatus;
  googleEventId?: string;
  isExternalGoogleEvent?: boolean;
  updatedAt: number;
}

export interface TemplateItem {
  id: string;
  title: string;
  subtitle?: string;
  category: CategoryId;
  dayIndex: number;
  startTime: string;
  endTime: string;
  isReminderOnly?: boolean;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  unitSingular: string;
  unitPlural: string;
  metricMode: 'count' | 'hours';
  color: string;
  bgSoft: string;
  borderSoft: string;
  textAccent: string;
  googleColorId: string;
}

export interface QuickPresetVariant {
  label: string;
  title: string;
  subtitle?: string;
  durationMinutes: number;
  defaultStart?: string;
  isReminderOnly?: boolean;
}

export interface QuickPreset {
  id: string;
  label: string;
  category: CategoryId;
  dotColor: string;
  variants: QuickPresetVariant[];
}

export interface GoogleSyncConfig {
  clientId: string;
  clientSecret?: string;
  iosClientId?: string;
  calendarId: string;
  lastSyncedAt?: number;
  connectedEmail?: string;
  pushOnlyCoreCategories?: boolean;
}

export interface PersistedAppState {
  version: number;
  updatedAt: number;
  /** Map from ISO week Monday YYYY-MM-DD -> ScheduleItem[] */
  weeks: Record<string, ScheduleItem[]>;
  /** Reusable weekly developer template */
  template: TemplateItem[];
  /** Deleted Google Event IDs waiting to be removed on next sync */
  pendingDeletedGoogleEventIds: Record<string, string[]>;
}
