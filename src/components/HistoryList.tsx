import React, { useState } from 'react';
import { Calendar, FileDown, Pencil, Trash2 } from 'lucide-react';
import { WorkRecord } from '../types/worklog';
import {
  calculateEarnings,
  calculateShiftMinutes,
  formatCurrency,
  formatDateSpanish,
  formatDurationDecimal,
  formatDurationLong,
  formatMonthSpanish,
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedRecords = [...monthRecords].sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return b.startTime.localeCompare(a.startTime);
  });

  return (
    <section
      aria-label="Historial mensual de marcaciones"
      className="bg-white border border-purple-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-purple-100">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-purple-950">
            Historial de {formatMonthSpanish(selectedMonth)}
          </h2>
          <p className="text-base text-purple-700 mt-1">
            Un turno por día · Revisa tus jornadas o pulsa{' '}
            <strong className="text-purple-950">Editar</strong> si hubo algún error.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportPdf}
          disabled={monthRecords.length === 0}
          className="min-h-[52px] px-5 py-2.5 rounded-xl bg-purple-800 hover:bg-purple-900 disabled:bg-purple-200 disabled:text-purple-500 disabled:cursor-not-allowed text-white text-base sm:text-lg font-bold flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
        >
          <FileDown className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Exportar mes en PDF</span>
        </button>
      </div>

      {/* Empty State */}
      {monthRecords.length === 0 ? (
        <div className="py-12 px-4 text-center flex flex-col items-center gap-3">
          <Calendar className="w-12 h-12 text-pink-400" aria-hidden="true" />
          <h3 className="text-xl font-bold text-purple-950">
            No hay registros en {formatMonthSpanish(selectedMonth)}
          </h3>
          <p className="text-base text-purple-700 max-w-md">
            Guarda la entrada y salida de tu día en la pestaña Registrar y pulsa Enviar al historial para verlo aquí.
          </p>
        </div>
      ) : (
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
                      <span className="ml-2 text-base font-semibold text-purple-700">
                        ({formatDurationDecimal(minutes)})
                      </span>
                      {hourlyRate > 0 && rec.endTime !== null && (
                        <span className="ml-3 text-purple-950">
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
      )}
    </section>
  );
};
