import React from 'react';

interface Time24InputProps {
  id: string;
  label: string;
  value: string; // "HH:MM" or ""
  onChange: (value: string) => void;
  size?: 'large' | 'medium';
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export const Time24Input: React.FC<Time24InputProps> = ({
  id,
  label,
  value,
  onChange,
  size = 'large',
}) => {
  const [hourPart, minutePart] = value && value.includes(':') ? value.split(':') : ['', ''];

  const handleHourChange = (newHour: string) => {
    if (!newHour) {
      onChange('');
      return;
    }
    const nextMinute = minutePart || '00';
    onChange(`${newHour}:${nextMinute}`);
  };

  const handleMinuteChange = (newMinute: string) => {
    if (!newMinute) {
      onChange('');
      return;
    }
    const nextHour = hourPart || '00';
    onChange(`${nextHour}:${newMinute}`);
  };

  const heightClasses =
    size === 'large' ? 'h-20 sm:h-24' : 'h-16 sm:h-20';
  const textClasses =
    size === 'large'
      ? 'text-2xl sm:text-4xl'
      : 'text-xl sm:text-3xl';

  return (
    <div
      className={`w-full min-w-0 ${heightClasses} px-1.5 sm:px-3 rounded-2xl border-2 border-purple-300 bg-white focus-within:border-purple-700 focus-within:ring-4 focus-within:ring-purple-500/20 flex items-center justify-center gap-0.5 sm:gap-1.5`}
    >
      <select
        id={id}
        aria-label={`${label} - hora (formato 24 horas)`}
        value={hourPart}
        onChange={(e) => handleHourChange(e.target.value)}
        className={`flex-1 min-w-0 h-full bg-transparent text-center font-mono font-extrabold ${textClasses} text-purple-950 appearance-none cursor-pointer focus:outline-none tabular-nums`}
      >
        <option value="">--</option>
        {HOURS_24.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>

      <span
        aria-hidden="true"
        className={`font-mono font-extrabold ${textClasses} text-pink-600 select-none shrink-0 pb-0.5`}
      >
        :
      </span>

      <select
        id={`${id}-min`}
        aria-label={`${label} - minutos`}
        value={minutePart}
        onChange={(e) => handleMinuteChange(e.target.value)}
        className={`flex-1 min-w-0 h-full bg-transparent text-center font-mono font-extrabold ${textClasses} text-purple-950 appearance-none cursor-pointer focus:outline-none tabular-nums`}
      >
        <option value="">--</option>
        {MINUTES_60.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </div>
  );
};
