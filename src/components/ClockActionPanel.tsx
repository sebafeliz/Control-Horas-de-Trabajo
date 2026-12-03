import React, { useEffect, useState } from 'react';
import { Check, Clock, RotateCcw, Send } from 'lucide-react';
import { PendingDayDraft, WorkRecord } from '../types/worklog';
import { Time24Input } from './Time24Input';
import {
  calculateEarnings,
  calculateShiftMinutes,
  formatCurrency,
  formatDateSpanish,
  formatDurationDecimal,
  formatDurationLong,
  isOvernightShift,
} from '../utils/timeUtils';

interface ClockActionPanelProps {
  todayStr: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  hourlyRate: number;
  draft: PendingDayDraft | undefined;
  existingRecordForDate: WorkRecord | undefined;
  onSaveDraftPart: (payload: {
    date: string;
    startTime: string;
    endTime: string;
    note: string;
    part: 'start' | 'end';
  }) => void;
  onClearDraft: (date: string) => void;
  onSendToHistory: (payload: {
    date: string;
    startTime: string;
    endTime: string;
    note: string;
  }) => void;
}

export const ClockActionPanel: React.FC<ClockActionPanelProps> = ({
  todayStr,
  selectedDate,
  onSelectDate,
  hourlyRate,
  draft,
  existingRecordForDate,
  onSaveDraftPart,
  onClearDraft,
  onSendToHistory,
}) => {
  const [startTime, setStartTime] = useState<string>(draft?.startTime ?? '');
  const [endTime, setEndTime] = useState<string>(draft?.endTime ?? '');
  const [note, setNote] = useState<string>(draft?.note ?? '');
  const [formError, setFormError] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string>('');

  // Sync local inputs whenever the selected date or its stored draft changes
  useEffect(() => {
    setStartTime(draft?.startTime ?? '');
    setEndTime(draft?.endTime ?? '');
    setNote(draft?.note ?? '');
    setFormError('');
  }, [selectedDate, draft?.startTime, draft?.endTime, draft?.note]);

  const hasBothTimes = Boolean(startTime && endTime && startTime !== endTime);
  const previewMinutes = hasBothTimes ? calculateShiftMinutes(startTime, endTime) : 0;
  const previewOvernight = hasBothTimes && isOvernightShift(startTime, endTime);

  const isStartSaved = Boolean(draft?.startTime && draft.startTime === startTime);
  const isEndSaved = Boolean(draft?.endTime && draft.endTime === endTime);

  const showNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => {
      setSavedNotice((current) => (current === msg ? '' : current));
    }, 4000);
  };

  const handleSaveStart = () => {
    setFormError('');
    setSavedNotice('');

    if (!selectedDate) {
      setFormError('Selecciona primero una fecha.');
      return;
    }
    if (!startTime) {
      setFormError('Escribe la hora de entrada antes de guardarla.');
      return;
    }

    onSaveDraftPart({
      date: selectedDate,
      startTime,
      endTime,
      note: note.trim(),
      part: 'start',
    });

    showNotice(
      `Entrada guardada (${startTime}) para el ${formatDateSpanish(selectedDate)}. Aún no se ha enviado al historial.`
    );
  };

  const handleSaveEnd = () => {
    setFormError('');
    setSavedNotice('');

    if (!selectedDate) {
      setFormError('Selecciona primero una fecha.');
      return;
    }
    if (!endTime) {
      setFormError('Escribe la hora de salida antes de guardarla.');
      return;
    }

    onSaveDraftPart({
      date: selectedDate,
      startTime,
      endTime,
      note: note.trim(),
      part: 'end',
    });

    showNotice(
      `Salida guardada (${endTime}) para el ${formatDateSpanish(selectedDate)}. Aún no se ha enviado al historial.`
    );
  };

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavedNotice('');

    if (!selectedDate || !startTime || !endTime) {
      setFormError('Completa la fecha, la hora de entrada y la hora de salida para enviar al historial.');
      return;
    }

    if (startTime === endTime) {
      setFormError('La hora de entrada y la hora de salida no pueden ser iguales.');
      return;
    }

    const totalMins = calculateShiftMinutes(startTime, endTime);
    onSendToHistory({
      date: selectedDate,
      startTime,
      endTime,
      note: note.trim(),
    });

    setStartTime('');
    setEndTime('');
    setNote('');
    showNotice(
      `Turno enviado al historial (${formatDateSpanish(selectedDate)}): ${formatDurationLong(totalMins)}`
    );
  };

  return (
    <section
      aria-label="Registro manual de entrada y salida"
      className="bg-white border border-purple-200 rounded-2xl p-4 sm:p-8 flex flex-col gap-6"
    >
      <div className="flex items-center justify-between gap-1.5 sm:gap-3 pb-5 border-b border-purple-100">
        <div className="min-w-0">
          <h2 className="text-[13px] sm:text-2xl font-extrabold text-purple-950 leading-tight sm:whitespace-nowrap">
            Registrar horario
          </h2>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <input
            id="manual-date"
            form="manual-shift-form"
            aria-label="Fecha del turno"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onSelectDate(e.target.value);
            }}
            className="w-[118px] sm:w-auto h-11 sm:h-12 px-1.5 sm:px-3 rounded-xl border-2 border-purple-200 bg-white text-xs sm:text-lg font-bold font-mono text-purple-950 focus:outline-none focus:border-purple-700"
            required
          />

          <button
            type="button"
            onClick={() => onSelectDate(todayStr)}
            className="min-h-[44px] sm:min-h-[48px] px-2.5 sm:px-4 py-2 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-purple-900 text-xs sm:text-base font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fecha de hoy
          </button>
        </div>
      </div>

      <form id="manual-shift-form" onSubmit={handleSendSubmit} className="flex flex-col gap-6">
        {(draft || existingRecordForDate) && (
          <div className="flex flex-col gap-2">
            {draft && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClearDraft(selectedDate);
                    setStartTime('');
                    setEndTime('');
                    setNote('');
                    setFormError('');
                    setSavedNotice('');
                  }}
                  className="text-sm font-bold text-pink-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Limpiar borrador</span>
                </button>
              </div>
            )}
            {existingRecordForDate && (
              <p className="text-sm sm:text-base font-semibold text-purple-800 bg-purple-50 border border-purple-200 rounded-xl px-4 py-2.5">
                Ya existe un turno en el historial para este día:{' '}
                <span className="font-mono font-bold">
                  {existingRecordForDate.startTime} → {existingRecordForDate.endTime ?? 'En curso'}
                </span>
                . Al enviar uno nuevo se actualizará el día.
              </p>
            )}
          </div>
        )}

        {/* Start and End Time Inputs (Side by Side on Mobile + Desktop, 24h format) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          {/* Entry Time Column */}
          <div className="flex flex-col gap-2.5 min-w-0">
            <div className="flex items-baseline justify-between gap-1">
              <label htmlFor="manual-start" className="text-base sm:text-xl font-extrabold text-purple-950 truncate">
                Entrada
              </label>
            </div>
            <Time24Input
              id="manual-start"
              label="Entrada"
              value={startTime}
              onChange={setStartTime}
              size="large"
            />
            <button
              type="button"
              onClick={handleSaveStart}
              className={`w-full min-h-[52px] px-2.5 sm:px-4 py-2.5 rounded-xl text-sm sm:text-base font-extrabold flex items-center justify-center gap-1.5 cursor-pointer border-2 ${
                isStartSaved
                  ? 'bg-purple-100 border-purple-600 text-purple-950'
                  : 'bg-purple-800 hover:bg-purple-900 border-purple-800 text-white'
              }`}
            >
              {isStartSaved && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span className="truncate">
                {isStartSaved ? `Guardada (${draft?.startTime})` : 'Guardar entrada'}
              </span>
            </button>
          </div>

          {/* Exit Time Column */}
          <div className="flex flex-col gap-2.5 min-w-0">
            <div className="flex items-baseline justify-between gap-1">
              <label htmlFor="manual-end" className="text-base sm:text-xl font-extrabold text-purple-950 truncate">
                Salida
              </label>
            </div>
            <Time24Input
              id="manual-end"
              label="Salida"
              value={endTime}
              onChange={setEndTime}
              size="large"
            />
            <button
              type="button"
              onClick={handleSaveEnd}
              className={`w-full min-h-[52px] px-2.5 sm:px-4 py-2.5 rounded-xl text-sm sm:text-base font-extrabold flex items-center justify-center gap-1.5 cursor-pointer border-2 ${
                isEndSaved
                  ? 'bg-pink-100 border-pink-600 text-purple-950'
                  : 'bg-pink-700 hover:bg-pink-800 border-pink-700 text-white'
              }`}
            >
              {isEndSaved && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span className="truncate">
                {isEndSaved ? `Guardada (${draft?.endTime})` : 'Guardar salida'}
              </span>
            </button>
          </div>
        </div>

        {/* Live Calculation Summary Box */}
        <div className="px-3.5 py-2.5 rounded-xl bg-pink-50 border border-pink-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-purple-900 min-w-0">
            <Clock className="w-4 h-4 text-pink-700 shrink-0" aria-hidden="true" />
            <span className="text-sm sm:text-base font-bold truncate">Horas calculadas</span>
          </div>

          <div className="text-right shrink-0">
            <p className="text-lg sm:text-xl font-mono font-bold text-purple-950 tabular-nums leading-tight">
              {hasBothTimes ? formatDurationLong(previewMinutes) : 'Pendiente'}
            </p>
            {hasBothTimes && (
              <p className="text-xs font-mono font-semibold text-pink-800 tabular-nums">
                {formatDurationDecimal(previewMinutes)}
                {hourlyRate > 0 && (
                  <span className="ml-1.5 font-bold text-purple-900">
                    · {formatCurrency(calculateEarnings(previewMinutes, hourlyRate))}
                  </span>
                )}
                {previewOvernight && (
                  <span className="font-sans font-bold text-purple-800 ml-1.5">
                    · +1 día
                  </span>
                )}
              </p>
            )}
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

        {/* Giant Primary Submit Button to Send to History */}
        <button
          type="submit"
          className="w-full min-h-[72px] px-7 py-4 rounded-xl bg-purple-900 hover:bg-purple-950 active:scale-[0.99] text-white text-xl sm:text-2xl font-extrabold flex items-center justify-center gap-3 shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/35"
        >
          <Send className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>Enviar al historial</span>
        </button>
      </form>
    </section>
  );
};
