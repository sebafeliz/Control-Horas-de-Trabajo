import React from 'react';
import { Banknote } from 'lucide-react';
import {
  calculateEarnings,
  formatCurrency,
  formatDateSpanish,
  formatMonthSpanish,
} from '../utils/timeUtils';

interface SalaryRateBoxProps {
  hourlyRate: number;
  onChangeHourlyRate: (rate: number) => void;
  dayTotalMinutes: number;
  monthTotalMinutes: number;
  selectedDate: string;
  selectedMonth: string;
}

export const SalaryRateBox: React.FC<SalaryRateBoxProps> = ({
  hourlyRate,
  onChangeHourlyRate,
  dayTotalMinutes,
  monthTotalMinutes,
  selectedDate,
  selectedMonth,
}) => {
  const dayEarnings = calculateEarnings(dayTotalMinutes, hourlyRate);
  const monthEarnings = calculateEarnings(monthTotalMinutes, hourlyRate);

  const handleInputChange = (raw: string) => {
    if (raw.trim() === '') {
      onChangeHourlyRate(0);
      return;
    }
    const normalized = raw.replace(',', '.');
    const parsed = Number(normalized);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onChangeHourlyRate(parsed);
    }
  };

  return (
    <section
      aria-label="Cálculo de sueldo acumulado por hora"
      className="bg-white border-2 border-pink-600 rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-purple-950 flex items-center gap-2.5">
            <Banknote className="w-6 h-6 text-pink-700 shrink-0" aria-hidden="true" />
            <span>Valor por hora y sueldo</span>
          </h2>
          <p className="text-base text-purple-700 mt-1">
            Ingresa cuánto ganas por hora para calcular tu sueldo acumulado.
          </p>
        </div>
      </div>

      {/* Hourly Rate Input */}
      <div className="flex flex-col gap-2">
        <label htmlFor="hourly-rate-input" className="text-lg font-extrabold text-purple-950">
          Valor de la hora trabajada
        </label>
        <div className="relative flex items-center">
          <span
            aria-hidden="true"
            className="absolute left-4 text-2xl font-mono font-bold text-pink-700 pointer-events-none"
          >
            $
          </span>
          <input
            id="hourly-rate-input"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={hourlyRate > 0 ? hourlyRate : ''}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="0"
            className="w-full h-16 pl-10 pr-24 rounded-xl border-2 border-purple-200 bg-white text-2xl font-bold font-mono text-purple-950 placeholder:text-purple-300 focus:outline-none focus:border-pink-600"
          />
          <span className="absolute right-4 text-base font-bold text-purple-700 pointer-events-none">
            / hora
          </span>
        </div>
      </div>

      {/* Accumulated Salary Readouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-pink-50 border border-pink-200 flex flex-col gap-1">
          <p className="text-sm font-bold text-pink-800">
            Sueldo del día
          </p>
          <p className="text-2xl sm:text-3xl font-mono font-bold text-purple-950 tabular-nums">
            {formatCurrency(dayEarnings)}
          </p>
          <p className="text-xs font-semibold text-purple-700 truncate">
            {formatDateSpanish(selectedDate)}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 flex flex-col gap-1">
          <p className="text-sm font-bold text-purple-800">
            Sueldo del mes
          </p>
          <p className="text-2xl sm:text-3xl font-mono font-bold text-pink-700 tabular-nums">
            {formatCurrency(monthEarnings)}
          </p>
          <p className="text-xs font-semibold text-purple-700 truncate">
            {formatMonthSpanish(selectedMonth)}
          </p>
        </div>
      </div>
    </section>
  );
};
