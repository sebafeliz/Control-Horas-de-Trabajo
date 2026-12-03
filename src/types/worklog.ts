export interface WorkRecord {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string | null; // HH:MM or null when shift is currently active
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface PendingDayDraft {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM or ''
  endTime: string; // HH:MM or ''
  note: string;
  updatedAt: string;
}

export interface DailySummary {
  date: string; // YYYY-MM-DD
  totalMinutes: number;
  shiftCount: number;
  hasActiveShift: boolean;
  records: WorkRecord[];
}
