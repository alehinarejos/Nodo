import { ScheduleItem, TemplateItem } from '../types';
import { timeToMinutes } from './date';

export interface PositionedBlock<T extends ScheduleItem | TemplateItem> {
  item: T;
  startMin: number;
  endMin: number;
  column: number;
  totalColumns: number;
  hasConflict: boolean;
}

/**
 * Finds overlapping timed blocks within each day and assigns side-by-side columns.
 * Skipped items or reminder-only badges do not trigger schedule conflict alerts.
 */
export function computeDayLayout<T extends ScheduleItem | TemplateItem>(
  dayItems: T[]
): {
  positioned: PositionedBlock<T>[];
  conflictPairsCount: number;
  conflictingIds: Set<string>;
} {
  const timed = dayItems
    .filter((it) => !it.isReminderOnly)
    .map((item) => {
      const startMin = timeToMinutes(item.startTime);
      const rawEnd = timeToMinutes(item.endTime);
      const endMin = Math.max(startMin + 20, rawEnd);
      return { item, startMin, endMin };
    })
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  const conflictingIds = new Set<string>();
  let conflictPairsCount = 0;

  // Detect real conflicts (ignore items explicitly marked 'skipped')
  const activeTimed = timed.filter(
    (entry) => !('status' in entry.item) || entry.item.status !== 'skipped'
  );

  for (let i = 0; i < activeTimed.length; i++) {
    for (let j = i + 1; j < activeTimed.length; j++) {
      const a = activeTimed[i];
      const b = activeTimed[j];
      if (b.startMin < a.endMin && a.startMin < b.endMin) {
        conflictPairsCount++;
        conflictingIds.add(a.item.id);
        conflictingIds.add(b.item.id);
      }
    }
  }

  // Group into overlapping clusters to assign clean columns
  const positioned: PositionedBlock<T>[] = [];
  let cluster: typeof timed = [];
  let clusterMaxEnd = -1;

  const flushCluster = (group: typeof timed) => {
    if (group.length === 0) return;
    const columnsEnd: number[] = [];
    const colAssigned: number[] = [];

    for (const entry of group) {
      let placedCol = -1;
      for (let c = 0; c < columnsEnd.length; c++) {
        if (columnsEnd[c] <= entry.startMin) {
          placedCol = c;
          columnsEnd[c] = entry.endMin;
          break;
        }
      }
      if (placedCol === -1) {
        placedCol = columnsEnd.length;
        columnsEnd.push(entry.endMin);
      }
      colAssigned.push(placedCol);
    }

    const totalColumns = columnsEnd.length;
    group.forEach((entry, idx) => {
      positioned.push({
        item: entry.item,
        startMin: entry.startMin,
        endMin: entry.endMin,
        column: colAssigned[idx],
        totalColumns,
        hasConflict: conflictingIds.has(entry.item.id)
      });
    });
  };

  for (const entry of timed) {
    if (cluster.length === 0) {
      cluster.push(entry);
      clusterMaxEnd = entry.endMin;
    } else if (entry.startMin < clusterMaxEnd) {
      cluster.push(entry);
      clusterMaxEnd = Math.max(clusterMaxEnd, entry.endMin);
    } else {
      flushCluster(cluster);
      cluster = [entry];
      clusterMaxEnd = entry.endMin;
    }
  }
  flushCluster(cluster);

  return { positioned, conflictPairsCount, conflictingIds };
}

export function computeWeekConflicts<T extends ScheduleItem | TemplateItem>(
  items: T[]
): {
  totalConflicts: number;
  conflictingIds: Set<string>;
  conflictsByDay: number[];
} {
  let totalConflicts = 0;
  const allConflicting = new Set<string>();
  const conflictsByDay = [0, 0, 0, 0, 0, 0, 0];

  for (let d = 0; d < 7; d++) {
    const dayItems = items.filter((i) => i.dayIndex === d);
    const { conflictPairsCount, conflictingIds } = computeDayLayout(dayItems);
    totalConflicts += conflictPairsCount;
    conflictsByDay[d] = conflictPairsCount;
    conflictingIds.forEach((id) => allConflicting.add(id));
  }

  return {
    totalConflicts,
    conflictingIds: allConflicting,
    conflictsByDay
  };
}
