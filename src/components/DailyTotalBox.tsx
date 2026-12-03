import React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { DailySummary, WorkRecord } from '../types/worklog';
import {
  calculateEarnings,
  calculateShiftMinutes,
  formatCurrency,
  formatDateSpanish,
  formatDurationDecimal,
  formatDurationLong,
  formatMonthSpanish,
  formatShortDateSpanish,
  getTodayDateStr,
  groupRecordsByDay,
} from '../utils/timeUtils';

interface DailyTotalBoxProps {
  now: Date;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  selectedMonth: string;
  allRecords: WorkRecord[];
  monthRecords: WorkRecord[];
  hourlyRate: number;
}

function shiftDay(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DailyTotalBox: React.FC<DailyTotalBoxProps> = ({
  now,
  selectedDate,
  onSelectDate,
  selectedMonth,
  allRecords,
  monthRecords,
  hourlyRate,
}) => {
  const todayStr = getTodayDateStr(now);
  const isToday = selectedDate === todayStr;

  // Daily total for the selectedDate
  const dayRecords = allRecords.filter((r) => r.date === selectedDate);
  const dayTotalMinutes = dayRecords.reduce(
    (acc, r) => acc + calculateShiftMinutes(r.startTime, r.endTime, r.date, now),
    0
  );
  const dayHasActive = dayRecords.some((r) => r.endTime === null);

  // Monthly summary
  const monthDailySummaries: DailySummary[] = groupRecordsByDay(monthRecords, now);
  const monthTotalMinutes = monthRecords.reduce(
    (acc, r) => acc + calculateShiftMinutes(r.startTime, r.endTime, r.date, now),
    0
  );

  return (
    <aside
      aria-label="Resumen de horas acumuladas"
      className="flex flex-col gap-6"
    >
      {/* Featured Daily Accumulated Hours Box */}
      <div className="bg-white border-2 border-purple-700 rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-purple-950">
              Total acumulado diario
            </h2>
            <p className="text-base text-purple-700 mt-0.5">
              Horas sumadas en el día seleccionado
            </p>
          </div>

          {!isToday && (
            <button
              type="button"
              onClick={() => onSelectDate(todayStr)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-pink-700 hover:bg-pink-800 text-white text-base font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Ver Hoy
            </button>
          )}
        </div>

        {/* Date Picker Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectDate(shiftDay(selectedDate, -1))}
            aria-label="Día anterior"
            className="min-h-[48px] min-w-[48px] rounded-xl border border-purple-200 bg-purple-50 hover:bg-pink-50 text-purple-900 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-6 h-6" aria-hidden="true" />
          </button>

          <input
            type="date"
            aria-label="Seleccionar día para ver el total acumulado"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onSelectDate(e.target.value);
            }}
            className="flex-1 min-w-0 h-12 px-3 rounded-xl border border-purple-200 bg-white text-base sm:text-lg font-bold font-mono text-purple-950 text-center focus:outline-none focus:border-purple-700"
          />

          <button
            type="button"
            onClick={() => onSelectDate(shiftDay(selectedDate, 1))}
            aria-label="Día siguiente"
            className="min-h-[48px] min-w-[48px] rounded-xl border border-purple-200 bg-purple-50 hover:bg-pink-50 text-purple-900 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronRight className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        {/* Big Numeric Readout */}
        <div className="bg-purple-50 border border-purple-100 rounded-xl p-6 text-center flex flex-col items-center gap-2">
          <p className="text-base sm:text-lg font-bold text-purple-800">
            {isToday ? `Hoy · ${formatDateSpanish(selectedDate)}` : formatDateSpanish(selectedDate)}
          </p>

          <p className="text-4xl sm:text-5xl font-mono font-bold tracking-tight text-purple-950 tabular-nums mt-1">
            {formatDurationLong(dayTotalMinutes)}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 text-base font-semibold text-pink-800 mt-1">
            <span className="font-mono tabular-nums">
              {formatDurationDecimal(dayTotalMinutes)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dayRecords.length > 0
                ? `${dayRecords[0].startTime} → ${dayRecords[0].endTime ?? 'En curso'}`
                : 'Sin turno enviado al historial'}
            </span>
            {dayHasActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-purple-900 font-bold">Turno en curso</span>
              </>
            )}
          </div>
        </div>

        {/* Daily Breakdown Quick List */}
        <div className="pt-4 border-t border-purple-100 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-purple-950 flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-pink-700 shrink-0" aria-hidden="true" />
              <span>Acumulado de {formatMonthSpanish(selectedMonth)}</span>
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 py-3 border-y border-purple-100">
            <div>
              <p className="text-sm font-semibold text-purple-700">Total del mes</p>
              <p className="text-2xl font-mono font-bold text-purple-950 tabular-nums mt-0.5">
                {formatDurationLong(monthTotalMinutes)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-purple-700">Días trabajados</p>
              <p className="text-2xl font-mono font-bold text-pink-700 tabular-nums mt-0.5">
                {monthDailySummaries.length}
              </p>
            </div>
          </div>

          {monthDailySummaries.length === 0 ? (
            <p className="text-base text-purple-700 py-2">
              Sin horas registradas en {formatMonthSpanish(selectedMonth)}.
            </p>
          ) : (
            <div className="max-h-[260px] overflow-y-auto divide-y divide-purple-100 pr-1">
              {monthDailySummaries.map((day) => {
                const isSelected = day.date === selectedDate;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => onSelectDate(day.date)}
                    className={`w-full min-h-[52px] px-3 py-2.5 flex items-center justify-between gap-3 text-left rounded-lg cursor-pointer ${
                      isSelected
                        ? 'bg-purple-800 text-white'
                        : 'hover:bg-pink-50 text-purple-950'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-base font-bold truncate">
                        {formatShortDateSpanish(day.date)}
                      </p>
                      <p
                        className={`text-sm ${
                          isSelected ? 'text-pink-200' : 'text-purple-700'
                        }`}
                      >
                        {day.shiftCount} {day.shiftCount === 1 ? 'turno' : 'turnos'}
                        {day.hasActiveShift ? ' · en curso' : ''}
                      </p>
                    </div>
                    <div className="text-right whitespace-nowrap shrink-0">
                      <span className="text-lg font-mono font-bold tabular-nums block">
                        {formatDurationLong(day.totalMinutes)}
                      </span>
                      {hourlyRate > 0 && (
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums block ${
                            isSelected ? 'text-pink-200' : 'text-pink-700'
                          }`}
                        >
                          {formatCurrency(calculateEarnings(day.totalMinutes, hourlyRate))}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
