import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, FileDown } from 'lucide-react';
import { ClockActionPanel } from './components/ClockActionPanel';
import { DailyTotalBox } from './components/DailyTotalBox';
import { EditRecordModal } from './components/EditRecordModal';
import { HistoryList } from './components/HistoryList';
import { SalaryRateBox } from './components/SalaryRateBox';
import { WorkRecord } from './types/worklog';
import { exportMonthlyPdf } from './utils/pdfExport';
import {
  calculateShiftMinutes,
  formatMonthSpanish,
  getCurrentMonthKey,
  getTodayDateStr,
  shiftMonthKey,
} from './utils/timeUtils';

const STORAGE_KEY = 'control_horas_records_v1';
const RATE_STORAGE_KEY = 'control_horas_hourly_rate_v1';

function loadStoredRecords(): WorkRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WorkRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.date === 'string' &&
        typeof item.startTime === 'string'
    );
  } catch {
    return [];
  }
}

function loadStoredHourlyRate(): number {
  try {
    const raw = window.localStorage.getItem(RATE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [now] = useState<Date>(() => new Date());
  const [records, setRecords] = useState<WorkRecord[]>(() => loadStoredRecords());
  const [hourlyRate, setHourlyRate] = useState<number>(() => loadStoredHourlyRate());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateStr());
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [editingRecord, setEditingRecord] = useState<WorkRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Persist records to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [records]);

  // Persist hourly rate to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(hourlyRate));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [hourlyRate]);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? '' : current));
    }, 3500);
  };

  const monthRecords = useMemo(
    () => records.filter((r) => r.date.startsWith(selectedMonth)),
    [records, selectedMonth]
  );

  const dayTotalMinutes = useMemo(
    () =>
      records
        .filter((r) => r.date === selectedDate)
        .reduce(
          (acc, r) => acc + calculateShiftMinutes(r.startTime, r.endTime, r.date, now),
          0
        ),
    [records, selectedDate, now]
  );

  const monthTotalMinutes = useMemo(
    () =>
      monthRecords.reduce(
        (acc, r) => acc + calculateShiftMinutes(r.startTime, r.endTime, r.date, now),
        0
      ),
    [monthRecords, now]
  );

  const handleSelectDate = (newDate: string) => {
    setSelectedDate(newDate);
    const monthPart = newDate.slice(0, 7);
    if (monthPart && monthPart !== selectedMonth) {
      setSelectedMonth(monthPart);
    }
  };

  const handleChangeMonth = (newMonth: string) => {
    setSelectedMonth(newMonth);
    const today = getTodayDateStr(now);
    if (today.startsWith(newMonth)) {
      setSelectedDate(today);
    } else {
      setSelectedDate(`${newMonth}-01`);
    }
  };

  const handleAddManualRecord = (payload: {
    date: string;
    startTime: string;
    endTime: string;
    note: string;
  }) => {
    const timestamp = new Date().toISOString();
    const newRecord: WorkRecord = {
      id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      note: payload.note,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    setRecords((prev) => [newRecord, ...prev]);
    setSelectedDate(payload.date);
    setSelectedMonth(payload.date.slice(0, 7));
  };

  const handleSaveEditedRecord = (updated: WorkRecord) => {
    setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setEditingRecord(null);
    setSelectedDate(updated.date);
    setSelectedMonth(updated.date.slice(0, 7));
    showToast('Marcación actualizada correctamente');
  };

  const handleDeleteRecord = (recordId: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
    showToast('Registro eliminado');
  };

  const handleExportPdf = () => {
    exportMonthlyPdf(selectedMonth, monthRecords, hourlyRate);
    showToast(`PDF de ${formatMonthSpanish(selectedMonth)} descargado`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF8FF] text-purple-950">
      {/* Clean 3-Zone Top Bar */}
      <header className="bg-white border-b border-purple-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-purple-900 whitespace-nowrap shrink-0"
          >
            Control de Horas
          </a>

          <nav
            aria-label="Secciones principales"
            className="hidden md:flex items-center gap-6 text-base font-semibold text-purple-700"
          >
            <a
              href="#marcar"
              className="hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Marcar horario
            </a>
            <a
              href="#resumen-diario"
              className="hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Total diario
            </a>
            <a
              href="#sueldo"
              className="hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Sueldo
            </a>
            <a
              href="#historial"
              className="hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Historial mensual
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              className="min-h-[46px] px-4 sm:px-5 py-2.5 rounded-xl bg-purple-800 hover:bg-purple-900 text-white text-sm sm:text-base font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/30"
            >
              <FileDown className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="inicio" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Page Heading + Month Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-purple-950 text-balance">
              Calculadora de horas trabajadas
            </h1>
          </div>

          {/* Month Selector */}
          <div className="flex items-center gap-2 bg-white border border-purple-200 rounded-2xl p-1.5 shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => handleChangeMonth(shiftMonthKey(selectedMonth, -1))}
              aria-label="Mes anterior"
              className="min-h-[48px] min-w-[48px] rounded-xl hover:bg-pink-50 text-purple-900 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </button>

            <span className="px-3 text-lg sm:text-xl font-extrabold text-purple-950 min-w-[170px] text-center whitespace-nowrap">
              {formatMonthSpanish(selectedMonth)}
            </span>

            <button
              type="button"
              onClick={() => handleChangeMonth(shiftMonthKey(selectedMonth, 1))}
              aria-label="Mes siguiente"
              className="min-h-[48px] min-w-[48px] rounded-xl hover:bg-pink-50 text-purple-900 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronRight className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-xl bg-purple-900 text-white text-base sm:text-lg font-bold text-center shadow-sm"
          >
            {toastMessage}
          </div>
        )}

        {/* Primary 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div id="marcar" className="lg:col-span-7 scroll-mt-24">
            <ClockActionPanel
              onAddManualRecord={handleAddManualRecord}
              selectedDate={selectedDate}
              hourlyRate={hourlyRate}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-6">
            <div id="sueldo" className="scroll-mt-24">
              <SalaryRateBox
                hourlyRate={hourlyRate}
                onChangeHourlyRate={setHourlyRate}
                dayTotalMinutes={dayTotalMinutes}
                monthTotalMinutes={monthTotalMinutes}
                selectedDate={selectedDate}
                selectedMonth={selectedMonth}
              />
            </div>

            <div id="resumen-diario" className="scroll-mt-24">
              <DailyTotalBox
                now={now}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                selectedMonth={selectedMonth}
                allRecords={records}
                monthRecords={monthRecords}
                hourlyRate={hourlyRate}
              />
            </div>
          </div>
        </div>

        {/* Monthly History + Edit + PDF */}
        <div id="historial" className="scroll-mt-24">
          <HistoryList
            now={now}
            selectedMonth={selectedMonth}
            monthRecords={monthRecords}
            hourlyRate={hourlyRate}
            onEditRecord={setEditingRecord}
            onDeleteRecord={handleDeleteRecord}
            onExportPdf={handleExportPdf}
          />
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-purple-200 bg-white mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-purple-700">
          <p>Control de Horas · Tus registros se guardan automáticamente en este dispositivo.</p>
          <button
            type="button"
            onClick={handleExportPdf}
            className="font-bold text-pink-700 hover:text-purple-900 hover:underline underline-offset-4 cursor-pointer"
          >
            Descargar reporte PDF de {formatMonthSpanish(selectedMonth)}
          </button>
        </div>
      </footer>

      {/* Edit Modal */}
      <EditRecordModal
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSave={handleSaveEditedRecord}
      />
    </div>
  );
}
