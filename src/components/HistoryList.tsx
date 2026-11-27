import React, { useState } from 'react';
import { Calendar, FileDown, Pencil, Trash2 } from 'lucide-react';
import { DailySummary, WorkRecord } from '../types/worklog';
import {
  calculateEarnings,
  calculateShiftMinutes,
  formatCurrency,
  formatDateSpanish,
  formatDurationDecimal,
  formatDurationLong,
  formatMonthSpanish,
  groupRecordsByDay,
  isOvernightShift,
} from '../utils/timeUtils';

interface HistoryListProps {
  now: Date;
  selectedMonth: string;
  monthRecords: WorkRecord[];
  hourlyRate: number;
  onEditRecord: (record: WorkRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onExportPdf: () => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({
  now,
  selectedMonth,
  monthRecords,
  hourlyRate,
  onEditRecord,
  onDeleteRecord,
  onExportPdf,
}) => {
  const [viewMode, setViewMode] = useState<'shifts' | 'daily'>('shifts');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedRecords = [...monthRecords].sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return b.startTime.localeCompare(a.startTime);
  });

  const dailySummaries: DailySummary[] = groupRecordsByDay(monthRecords, now);

  return (
    <section
      aria-label="Historial mensual de marcaciones"
      className="bg-white border border-purple-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
    >
      {/* Header & View Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-purple-100">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-purple-950">
            Historial de {formatMonthSpanish(selectedMonth)}
          </h2>
          <p className="text-base text-purple-700 mt-1">
            Revisa tus marcaciones o pulsa <strong className="text-purple-950">Editar</strong> si hubo algún error.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive View Tabs */}
          <div
            role="tablist"
            aria-label="Modo de visualización del historial"
            className="inline-flex items-center p-1 bg-purple-50 rounded-xl border border-purple-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'shifts'}
              onClick={() => setViewMode('shifts')}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-base font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'shifts'
                  ? 'bg-white text-purple-950 shadow-xs'
                  : 'text-purple-700 hover:text-purple-950'
              }`}
            >
              Por turnos ({monthRecords.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'daily'}
              onClick={() => setViewMode('daily')}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-base font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'daily'
                  ? 'bg-white text-purple-950 shadow-xs'
                  : 'text-purple-700 hover:text-purple-950'
              }`}
            >
              Por día ({dailySummaries.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onExportPdf}
            disabled={monthRecords.length === 0}
            className="min-h-[52px] px-5 py-2.5 rounded-xl bg-purple-800 hover:bg-purple-900 disabled:bg-purple-200 disabled:text-purple-500 disabled:cursor-not-allowed text-white text-base sm:text-lg font-bold flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Exportar mes en PDF</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {monthRecords.length === 0 ? (
        <div className="py-12 px-4 text-center flex flex-col items-center gap-3">
          <Calendar className="w-12 h-12 text-pink-400" aria-hidden="true" />
          <h3 className="text-xl font-bold text-purple-950">
            No hay registros en {formatMonthSpanish(selectedMonth)}
          </h3>
          <p className="text-base text-purple-700 max-w-md">
            Cuando agregues un turno manual con entrada y salida, aparecerá aquí listo para editar o exportar en PDF.
          </p>
        </div>
      ) : viewMode === 'shifts' ? (
        /* Individual Shifts List (easy big edit/delete buttons) */
        <div className="divide-y divide-purple-100">
          {sortedRecords.map((rec) => {
            const minutes = calculateShiftMinutes(rec.startTime, rec.endTime, rec.date, now);
            const overnight = isOvernightShift(rec.startTime, rec.endTime);
            const isDeleting = confirmDeleteId === rec.id;

            return (
              <div
                key={rec.id}
                className="py-5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-base font-bold text-purple-700">
                    <span>{formatDateSpanish(rec.date)}</span>
                    {rec.endTime === null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-pink-700 font-extrabold">Turno en curso</span>
                      </>
                    )}
                    {overnight && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-pink-700 font-semibold">Cierra al día siguiente</span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                    <p className="text-2xl font-mono font-bold text-purple-950 tabular-nums">
                      {rec.startTime}{' '}
                      <span className="text-pink-400 font-sans font-normal mx-1">→</span>{' '}
                      {rec.endTime ?? 'En curso'}
                    </p>
                    <p className="text-xl font-mono font-bold text-pink-700 tabular-nums">
                      {formatDurationLong(minutes)}
                      {hourlyRate > 0 && rec.endTime !== null && (
                        <span className="ml-3 text-purple-900">
                          · {formatCurrency(calculateEarnings(minutes, hourlyRate))}
                        </span>
                      )}
                    </p>
                  </div>

                  {rec.note && (
                    <p className="text-base text-purple-700 break-words">Nota: {rec.note}</p>
                  )}
                </div>

                {/* Big Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditRecord(rec)}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 text-purple-950 text-base font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-5 h-5 shrink-0 text-purple-700" aria-hidden="true" />
                    <span>Editar</span>
                  </button>

                  {isDeleting ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRecord(rec.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[48px] px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-base font-bold cursor-pointer whitespace-nowrap"
                      >
                        Sí, borrar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[48px] px-4 py-2.5 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 text-purple-900 text-base font-bold cursor-pointer whitespace-nowrap"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(rec.id)}
                      aria-label={`Borrar marcación del ${formatDateSpanish(rec.date)}`}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-900 text-base font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-5 h-5 shrink-0 text-pink-700" aria-hidden="true" />
                      <span>Borrar</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Grouped Daily Summary View */
        <div className="divide-y divide-purple-100">
          {dailySummaries.map((day) => (
            <div key={day.date} className="py-5 first:pt-1 last:pb-1 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-extrabold text-purple-950">
                    {formatDateSpanish(day.date)}
                  </h3>
                  <p className="text-base text-purple-700">
                    {day.shiftCount} {day.shiftCount === 1 ? 'turno' : 'turnos'}
                    {day.hasActiveShift ? ' · Turno activo en curso' : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-mono font-bold text-purple-950 tabular-nums">
                    {formatDurationLong(day.totalMinutes)}
                  </p>
                  <p className="text-sm font-mono font-semibold text-pink-700 tabular-nums">
                    {formatDurationDecimal(day.totalMinutes)}
                    {hourlyRate > 0 && (
                      <span className="ml-2 font-bold text-purple-900">
                        · {formatCurrency(calculateEarnings(day.totalMinutes, hourlyRate))}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 pl-0 sm:pl-4">
                {day.records.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-4 rounded-xl bg-purple-50/70 border border-purple-100"
                  >
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="text-lg font-mono font-bold text-purple-950 tabular-nums">
                        {rec.startTime} → {rec.endTime ?? 'En curso'}
                      </span>
                      <span className="text-base font-mono font-bold text-pink-700 tabular-nums">
                        {formatDurationLong(
                          calculateShiftMinutes(rec.startTime, rec.endTime, rec.date, now)
                        )}
                      </span>
                      {rec.note && (
                        <span className="text-base text-purple-700">· {rec.note}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditRecord(rec)}
                      className="min-h-[44px] px-4 py-2 rounded-lg border border-purple-200 bg-white hover:bg-pink-50 text-purple-950 text-base font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Pencil className="w-4 h-4 shrink-0 text-purple-700" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
