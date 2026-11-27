import React, { useEffect, useState } from 'react';
import { Clock, PlusCircle } from 'lucide-react';
import {
  calculateEarnings,
  calculateShiftMinutes,
  formatCurrency,
  formatDateSpanish,
  formatDurationDecimal,
  formatDurationLong,
  getTodayDateStr,
  isOvernightShift,
} from '../utils/timeUtils';

interface ClockActionPanelProps {
  selectedDate: string;
  hourlyRate: number;
  onAddManualRecord: (payload: {
    date: string;
    startTime: string;
    endTime: string;
    note: string;
  }) => void;
}

export const ClockActionPanel: React.FC<ClockActionPanelProps> = ({
  selectedDate,
  hourlyRate,
  onAddManualRecord,
}) => {
  const todayStr = getTodayDateStr();
  const [date, setDate] = useState<string>(selectedDate || todayStr);
  const [startTime, setStartTime] = useState<string>('08:00');
  const [endTime, setEndTime] = useState<string>('17:00');
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string>('');

  useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  const previewMinutes =
    startTime && endTime ? calculateShiftMinutes(startTime, endTime) : 0;
  const previewOvernight = isOvernightShift(startTime, endTime);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavedNotice('');

    if (!date || !startTime || !endTime) {
      setFormError('Completa la fecha, la hora de entrada y la hora de salida.');
      return;
    }

    if (startTime === endTime) {
      setFormError('La hora de entrada y la hora de salida no pueden ser iguales.');
      return;
    }

    onAddManualRecord({
      date,
      startTime,
      endTime,
      note: note.trim(),
    });

    setNote('');
    setSavedNotice(
      `Turno guardado (${formatDateSpanish(date)}): ${formatDurationLong(
        calculateShiftMinutes(startTime, endTime)
      )}`
    );
    window.setTimeout(() => setSavedNotice(''), 4000);
  };

  return (
    <section
      aria-label="Registro manual de entrada y salida"
      className="bg-white border border-purple-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-purple-100">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-purple-950">
            Registrar horario manual
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setDate(todayStr)}
          className="min-h-[48px] px-4 py-2 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-purple-900 text-base font-bold self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          Fecha de hoy
        </button>
      </div>

      <form onSubmit={handleManualSubmit} className="flex flex-col gap-6">
        {/* Date Input */}
        <div className="flex flex-col gap-2">
          <label htmlFor="manual-date" className="text-lg font-extrabold text-purple-950">
            1. Fecha del turno
          </label>
          <input
            id="manual-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-16 px-4 rounded-xl border-2 border-purple-200 bg-white text-xl font-bold font-mono text-purple-950 focus:outline-none focus:border-purple-700"
            required
          />
        </div>

        {/* Start and End Time Inputs */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <div className="flex flex-col gap-2 min-w-0">
            <label htmlFor="manual-start" className="text-sm sm:text-lg font-extrabold text-purple-950 truncate">
              2. Hora de entrada
            </label>
            <input
              id="manual-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full min-w-0 h-14 sm:h-16 px-2.5 sm:px-4 rounded-xl border-2 border-purple-200 bg-white text-lg sm:text-2xl font-bold font-mono text-purple-950 focus:outline-none focus:border-purple-700"
              required
            />
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <label htmlFor="manual-end" className="text-sm sm:text-lg font-extrabold text-purple-950 truncate">
              3. Hora de salida
            </label>
            <input
              id="manual-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full min-w-0 h-14 sm:h-16 px-2.5 sm:px-4 rounded-xl border-2 border-purple-200 bg-white text-lg sm:text-2xl font-bold font-mono text-purple-950 focus:outline-none focus:border-purple-700"
              required
            />
          </div>
        </div>

        {/* Optional Note */}
        <div className="flex flex-col gap-2">
          <label htmlFor="manual-note" className="text-lg font-extrabold text-purple-950">
            4. Nota o detalle (opcional)
          </label>
          <input
            id="manual-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej: Turno mañana, horas extra, guardia..."
            maxLength={120}
            className="h-14 px-4 rounded-xl border-2 border-purple-200 bg-white text-lg text-purple-950 placeholder:text-purple-400 focus:outline-none focus:border-purple-700"
          />
        </div>

        {/* Live Calculation Summary Box */}
        <div className="p-5 rounded-xl bg-pink-50 border border-pink-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5 text-purple-900">
            <Clock className="w-6 h-6 text-pink-700 shrink-0" aria-hidden="true" />
            <span className="text-lg font-bold">Horas calculadas de este turno</span>
          </div>

          <div className="sm:text-right">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-purple-950 tabular-nums">
              {formatDurationLong(previewMinutes)}
            </p>
            <p className="text-sm font-mono font-semibold text-pink-800 tabular-nums">
              {formatDurationDecimal(previewMinutes)}
              {hourlyRate > 0 && (
                <span className="ml-2 font-bold text-purple-900">
                  · {formatCurrency(calculateEarnings(previewMinutes, hourlyRate))}
                </span>
              )}
              {previewOvernight && (
                <span className="font-sans font-bold text-purple-800 ml-2">
                  · Finaliza al día siguiente
                </span>
              )}
            </p>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-base font-bold"
          >
            {formError}
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-base font-bold"
          >
            {savedNotice}
          </div>
        )}

        {/* Giant Primary Submit Button */}
        <button
          type="submit"
          className="w-full min-h-[72px] px-7 py-4 rounded-xl bg-pink-700 hover:bg-pink-800 active:scale-[0.99] text-white text-xl sm:text-2xl font-extrabold flex items-center justify-center gap-3 shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pink-500/35"
        >
          <PlusCircle className="w-7 h-7 shrink-0" aria-hidden="true" />
          <span>Guardar turno</span>
        </button>
      </form>
    </section>
  );
};
