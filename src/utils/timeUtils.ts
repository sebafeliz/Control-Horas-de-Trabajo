import { DailySummary, WorkRecord } from '../types/worklog';

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAYS_ES = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function getTodayDateStr(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const day = pad2(now.getDate());
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function formatCurrentTimeHHMM(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function formatCurrentTimeHHMMSS(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [hoursStr, minutesStr] = timeStr.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 0;
  }
  return hours * 60 + minutes;
}

export function isOvernightShift(startTime: string, endTime: string | null): boolean {
  if (!endTime) return false;
  return parseTimeToMinutes(endTime) < parseTimeToMinutes(startTime);
}

export function calculateShiftMinutes(
  startTime: string,
  endTime: string | null,
  recordDate?: string,
  liveNow?: Date
): number {
  if (!startTime) return 0;

  if (!endTime) {
    if (!liveNow || !recordDate) return 0;
    const [y, m, d] = recordDate.split('-').map(Number);
    const [sh, sm] = startTime.split(':').map(Number);
    if ([y, m, d, sh, sm].some(Number.isNaN)) return 0;
    const startDate = new Date(y, m - 1, d, sh, sm, 0, 0);
    const diffMs = liveNow.getTime() - startDate.getTime();
    return Math.max(0, Math.floor(diffMs / 60000));
  }

  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  if (endMin >= startMin) {
    return endMin - startMin;
  }
  // Overnight shift (crosses midnight)
  return 1440 - startMin + endMin;
}

export function formatDurationLong(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;
  return `${hours} h ${pad2(minutes)} min`;
}

export function formatDurationDecimal(totalMinutes: number): string {
  const safeMinutes = Math.max(0, totalMinutes);
  const decimal = (safeMinutes / 60).toFixed(2).replace('.', ',');
  return `${decimal} h`;
}

export function formatDateSpanish(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if ([y, m, d].some(Number.isNaN)) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  const weekday = WEEKDAYS_ES[dateObj.getDay()];
  const monthName = MONTHS_ES[m - 1]?.toLowerCase() ?? '';
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${d} de ${monthName}`;
}

export function formatShortDateSpanish(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if ([y, m, d].some(Number.isNaN)) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  const weekday = WEEKDAYS_ES[dateObj.getDay()]?.slice(0, 3) ?? '';
  const monthName = MONTHS_ES[m - 1]?.slice(0, 3).toLowerCase() ?? '';
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${pad2(d)} ${monthName}`;
}

export function formatMonthSpanish(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  const monthName = MONTHS_ES[monthIdx] ?? monthStr;
  return `${monthName} ${yearStr}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1 + delta, 1);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function groupRecordsByDay(records: WorkRecord[], liveNow?: Date): DailySummary[] {
  const map = new Map<string, WorkRecord[]>();

  for (const record of records) {
    const existing = map.get(record.date);
    if (existing) {
      existing.push(record);
    } else {
      map.set(record.date, [record]);
    }
  }

  const summaries: DailySummary[] = [];

  for (const [date, dayRecords] of map.entries()) {
    const sorted = [...dayRecords].sort((a, b) => a.startTime.localeCompare(b.startTime));
    let totalMinutes = 0;
    let hasActiveShift = false;

    for (const rec of sorted) {
      if (rec.endTime === null) {
        hasActiveShift = true;
      }
      totalMinutes += calculateShiftMinutes(rec.startTime, rec.endTime, rec.date, liveNow);
    }

    summaries.push({
      date,
      totalMinutes,
      shiftCount: sorted.length,
      hasActiveShift,
      records: sorted,
    });
  }

  return summaries.sort((a, b) => b.date.localeCompare(a.date));
}

export function calculateEarnings(totalMinutes: number, hourlyRate: number): number {
  if (!Number.isFinite(hourlyRate) || hourlyRate <= 0 || totalMinutes <= 0) {
    return 0;
  }
  return (totalMinutes / 60) * hourlyRate;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const hasDecimals = Math.abs(safe - Math.round(safe)) >= 0.005;
  return `$${safe.toLocaleString('es-ES', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

