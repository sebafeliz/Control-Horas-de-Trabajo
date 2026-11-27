import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { WorkRecord } from '../types/worklog';
import {
  calculateShiftMinutes,
  formatDurationLong,
  isOvernightShift,
} from '../utils/timeUtils';

interface EditRecordModalProps {
  record: WorkRecord | null;
  onClose: () => void;
  onSave: (updated: WorkRecord) => void;
}

export const EditRecordModal: React.FC<EditRecordModalProps> = ({
  record,
  onClose,
  onSave,
}) => {
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (record) {
      setDate(record.date);
      setStartTime(record.startTime);
      setEndTime(record.endTime ?? '17:00');
      setNote(record.note ?? '');
      setError('');
    }
  }, [record]);

  useEffect(() => {
    if (!record) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  const previewMinutes =
    startTime && endTime ? calculateShiftMinutes(startTime, endTime) : 0;
  const overnight = startTime && endTime && isOvernightShift(startTime, endTime);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!date || !startTime || !endTime) {
      setError('La fecha, la hora de entrada y la hora de salida son obligatorias.');
      return;
    }

    if (startTime === endTime) {
      setError('La hora de entrada y salida no pueden ser iguales.');
      return;
    }

    onSave({
      ...record,
      date,
      startTime,
      endTime,
      note: note.trim(),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-purple-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-purple-200 rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col gap-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-purple-100">
          <div>
            <h2 id="edit-modal-title" className="text-2xl font-extrabold text-purple-950">
              Editar marcación
            </h2>
            <p className="text-base text-purple-700 mt-1">
              Corrige manualmente la fecha, hora de entrada o hora de salida.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-purple-50 hover:bg-pink-50 text-purple-800 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="edit-date" className="text-base font-bold text-purple-950">
              Fecha del turno
            </label>
            <input
              id="edit-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-14 px-4 rounded-xl border-2 border-purple-200 bg-white text-lg font-bold font-mono text-purple-950 focus:outline-none focus:border-purple-700"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="flex flex-col gap-2 min-w-0">
              <label htmlFor="edit-start" className="text-sm sm:text-base font-bold text-purple-950 truncate">
                Hora de entrada
              </label>
              <input
                id="edit-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-w-0 h-14 px-2.5 sm:px-4 rounded-xl border-2 border-purple-200 bg-white text-lg sm:text-xl font-bold font-mono text-purple-950 focus:outline-none focus:border-purple-700"
                required
              />
            </div>

            <div className="flex flex-col gap-2 min-w-0">
              <label htmlFor="edit-end" className="text-sm sm:text-base font-bold text-purple-950 truncate">
                Hora de salida
              </label>
              <input
                id="edit-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-w-0 h-14 px-2.5 sm:px-4 rounded-xl border-2 border-purple-200 bg-white text-lg sm:text-xl font-bold font-mono text-purple-950 focus:outline-none focus:border-purple-700"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="edit-note" className="text-base font-bold text-purple-950">
              Nota (opcional)
            </label>
            <input
              id="edit-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej: Corrección de marcación, turno extendido..."
              maxLength={120}
              className="h-14 px-4 rounded-xl border-2 border-purple-200 bg-white text-lg text-purple-950 placeholder:text-purple-400 focus:outline-none focus:border-purple-700"
            />
          </div>

          <div className="p-4 rounded-xl bg-pink-50 border border-pink-200 flex items-center justify-between gap-3">
            <span className="text-base font-bold text-purple-900">
              Nuevo total del turno:
            </span>
            <span className="text-2xl font-mono font-bold text-purple-950 tabular-nums">
              {formatDurationLong(previewMinutes)}
              {overnight && (
                <span className="text-sm font-sans font-semibold text-pink-800 ml-2">
                  (+1 día)
                </span>
              )}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-base font-semibold"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[56px] px-6 py-3 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 text-purple-950 text-lg font-bold cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="min-h-[56px] px-6 py-3 rounded-xl bg-pink-700 hover:bg-pink-800 text-white text-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>Guardar cambios</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
