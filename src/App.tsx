import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Menu,
  PlusCircle,
} from 'lucide-react';
import { ClockActionPanel } from './components/ClockActionPanel';
import { DailyTotalBox } from './components/DailyTotalBox';
import { EditRecordModal } from './components/EditRecordModal';
import { HistoryList } from './components/HistoryList';
import { SalaryRateBox } from './components/SalaryRateBox';
import { PendingDayDraft, WorkRecord } from './types/worklog';
import { exportMonthlyPdf } from './utils/pdfExport';
import {
  calculateShiftMinutes,
  formatDateSpanish,
  formatMonthSpanish,
  getCurrentMonthKey,
  getTodayDateStr,
  shiftMonthKey,
} from './utils/timeUtils';

const STORAGE_KEY = 'control_horas_records_v1';
const RATE_STORAGE_KEY = 'control_horas_hourly_rate_v1';
const DRAFTS_STORAGE_KEY = 'control_horas_drafts_v1';

type TabId = 'marcar' | 'resumen' | 'sueldo' | 'historial';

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

function loadStoredDrafts(): Record<string, PendingDayDraft> {
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, PendingDayDraft>;
  } catch {
    return {};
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

function promoteCompletedPastDrafts(
  currentRecords: WorkRecord[],
  currentDrafts: Record<string, PendingDayDraft>,
  todayStr: string
): {
  nextRecords: WorkRecord[];
  nextDrafts: Record<string, PendingDayDraft>;
  promotedDates: string[];
} {
  let nextRecords = [...currentRecords];
  const nextDrafts: Record<string, PendingDayDraft> = { ...currentDrafts };
  const promotedDates: string[] = [];
  const timestamp = new Date().toISOString();

  for (const draft of Object.values(currentDrafts)) {
    const isPastDay = draft.date < todayStr;
    const isComplete =
      Boolean(draft.startTime) &&
      Boolean(draft.endTime) &&
      draft.startTime !== draft.endTime;

    if (isPastDay && isComplete) {
      const existing = nextRecords.find((r) => r.date === draft.date);
      nextRecords = nextRecords.filter((r) => r.date !== draft.date);
      nextRecords.unshift({
        id: existing
          ? existing.id
          : `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date: draft.date,
        startTime: draft.startTime,
        endTime: draft.endTime,
        note: draft.note ?? '',
        createdAt: existing ? existing.createdAt : timestamp,
        updatedAt: timestamp,
      });

      delete nextDrafts[draft.date];
      promotedDates.push(draft.date);
    }
  }

  return { nextRecords, nextDrafts, promotedDates };
}

function loadInitialState() {
  const initialToday = getTodayDateStr();
  const storedRecords = loadStoredRecords();
  const storedDrafts = loadStoredDrafts();
  const promoted = promoteCompletedPastDrafts(storedRecords, storedDrafts, initialToday);

  return {
    initialToday,
    records: promoted.nextRecords,
    drafts: promoted.nextDrafts,
    promotedDates: promoted.promotedDates,
  };
}

export default function App() {
  const [initialState] = useState(() => loadInitialState());
  const [todayStr, setTodayStr] = useState<string>(initialState.initialToday);
  const [records, setRecords] = useState<WorkRecord[]>(initialState.records);
  const [draftsByDate, setDraftsByDate] = useState<Record<string, PendingDayDraft>>(
    initialState.drafts
  );
  const [hourlyRate, setHourlyRate] = useState<number>(() => loadStoredHourlyRate());
  const [selectedDate, setSelectedDate] = useState<string>(initialState.initialToday);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [activeTab, setActiveTab] = useState<TabId>('marcar');
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [editingRecord, setEditingRecord] = useState<WorkRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string>(() => {
    if (initialState.promotedDates.length === 1) {
      return `Turno del ${formatDateSpanish(initialState.promotedDates[0])} enviado automáticamente al historial`;
    }
    if (initialState.promotedDates.length > 1) {
      return `${initialState.promotedDates.length} turnos de días finalizados enviados automáticamente al historial`;
    }
    return '';
  });

  const menuRef = useRef<HTMLDivElement>(null);
  const todayStrRef = useRef<string>(initialState.initialToday);
  const recordsRef = useRef<WorkRecord[]>(records);
  const draftsRef = useRef<Record<string, PendingDayDraft>>(draftsByDate);

  recordsRef.current = records;
  draftsRef.current = draftsByDate;

  const now = useMemo(() => {
    const [y, m, d] = todayStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [todayStr]);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? '' : current));
    }, 4500);
  };

  // Auto-hide initial toast if set
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage('');
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Detect end of day (midnight rollover) and auto-send completed drafts to history
  useEffect(() => {
    const checkDayRollover = () => {
      const latestToday = getTodayDateStr();
      if (latestToday === todayStrRef.current) return;

      const previousToday = todayStrRef.current;
      todayStrRef.current = latestToday;
      setTodayStr(latestToday);

      const { nextRecords, nextDrafts, promotedDates } = promoteCompletedPastDrafts(
        recordsRef.current,
        draftsRef.current,
        latestToday
      );

      if (promotedDates.length > 0) {
        setRecords(nextRecords);
        setDraftsByDate(nextDrafts);
        showToast(
          promotedDates.length === 1
            ? `Día finalizado: turno del ${formatDateSpanish(promotedDates[0])} enviado automáticamente al historial`
            : `Día finalizado: ${promotedDates.length} turnos enviados automáticamente al historial`
        );
      }

      // Advance selectedDate/month if user was viewing the day that just ended
      setSelectedDate((curr) => (curr === previousToday ? latestToday : curr));
      if (previousToday.slice(0, 7) !== latestToday.slice(0, 7)) {
        setSelectedMonth((curr) =>
          curr === previousToday.slice(0, 7) ? latestToday.slice(0, 7) : curr
        );
      }
    };

    const intervalId = window.setInterval(checkDayRollover, 15000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDayRollover();
      }
    };

    window.addEventListener('focus', checkDayRollover);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkDayRollover);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Close left dropdown menu on outside click or Escape key
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  // Persist records to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [records]);

  // Persist pending drafts to localStorage (not sent to history yet)
  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(draftsByDate));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [draftsByDate]);

  // Persist hourly rate to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(hourlyRate));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [hourlyRate]);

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

  const currentDraft = draftsByDate[selectedDate];
  const existingRecordForDate = useMemo(
    () => records.find((r) => r.date === selectedDate),
    [records, selectedDate]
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
    if (todayStr.startsWith(newMonth)) {
      setSelectedDate(todayStr);
    } else {
      setSelectedDate(`${newMonth}-01`);
    }
  };

  const handleSaveDraftPart = (payload: {
    date: string;
    startTime: string;
    endTime: string;
    note: string;
    part: 'start' | 'end';
  }) => {
    const timestamp = new Date().toISOString();
    setDraftsByDate((prev) => {
      const existing = prev[payload.date];
      return {
        ...prev,
        [payload.date]: {
          date: payload.date,
          startTime: payload.part === 'start' ? payload.startTime : (existing?.startTime ?? payload.startTime),
          endTime: payload.part === 'end' ? payload.endTime : (existing?.endTime ?? payload.endTime),
          note: payload.note || existing?.note || '',
          updatedAt: timestamp,
        },
      };
    });
    setSelectedDate(payload.date);
    setSelectedMonth(payload.date.slice(0, 7));
  };

  const handleClearDraft = (date: string) => {
    setDraftsByDate((prev) => {
      if (!prev[date]) return prev;
      const next = { ...prev };
      delete next[date];
      return next;
    });
  };

  const handleSendToHistory = (payload: {
    date: string;
    startTime: string;
    endTime: string;
    note: string;
  }) => {
    const timestamp = new Date().toISOString();
    setRecords((prev) => {
      const existing = prev.find((r) => r.date === payload.date);
      // Enforce strictly one shift per day
      const filtered = prev.filter((r) => r.date !== payload.date);
      const savedRecord: WorkRecord = {
        id: existing ? existing.id : `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        note: payload.note,
        createdAt: existing ? existing.createdAt : timestamp,
        updatedAt: timestamp,
      };
      return [savedRecord, ...filtered];
    });

    handleClearDraft(payload.date);
    setSelectedDate(payload.date);
    setSelectedMonth(payload.date.slice(0, 7));
    showToast('Turno enviado al historial');
  };

  const handleSaveEditedRecord = (updated: WorkRecord) => {
    // Enforce one shift per day even if the user changed the date during editing
    setRecords((prev) => {
      const withoutConflict = prev.filter(
        (r) => r.id === updated.id || r.date !== updated.date
      );
      return withoutConflict.map((r) => (r.id === updated.id ? updated : r));
    });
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

  const tabs: { id: TabId; label: string; icon: typeof PlusCircle }[] = [
    { id: 'marcar', label: 'Registrar', icon: PlusCircle },
    { id: 'resumen', label: 'Total diario', icon: CalendarDays },
    { id: 'sueldo', label: 'Sueldo', icon: Banknote },
    {
      id: 'historial',
      label: monthRecords.length > 0 ? `Historial (${monthRecords.length})` : 'Historial',
      icon: ClipboardList,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF8FF] text-purple-950">
      {/* Clean 3-Zone Top Bar */}
      <header className="bg-white border-b border-purple-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('marcar');
            }}
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-purple-900 whitespace-nowrap shrink-0"
          >
            Control de Horas
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-base font-semibold text-purple-700"
          >
            <button
              type="button"
              onClick={() => setActiveTab('marcar')}
              className={`hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'marcar' ? 'text-purple-950 font-extrabold underline' : ''
              }`}
            >
              Registrar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('resumen')}
              className={`hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'resumen' ? 'text-purple-950 font-extrabold underline' : ''
              }`}
            >
              Total diario
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sueldo')}
              className={`hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'sueldo' ? 'text-purple-950 font-extrabold underline' : ''
              }`}
            >
              Sueldo
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('historial')}
              className={`hover:text-pink-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'historial' ? 'text-purple-950 font-extrabold underline' : ''
              }`}
            >
              Historial mensual
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="inicio" className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-6">
        {/* Top Row: Left Dropdown Menu + Right Month Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left-side Dropdown Menu */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="min-h-[56px] px-4 sm:px-5 py-3 rounded-2xl bg-purple-800 hover:bg-purple-900 text-white text-base sm:text-lg font-extrabold flex items-center gap-3 shadow-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/35"
            >
              <Menu className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{tabs.find((t) => t.id === activeTab)?.label ?? 'Menú'}</span>
              <ChevronDown
                className={`w-5 h-5 shrink-0 transition-transform ${
                  isMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                aria-label="Secciones de la aplicación"
                className="absolute left-0 top-full mt-2 w-72 sm:w-80 bg-white border-2 border-purple-200 rounded-2xl shadow-xl p-2 z-40 flex flex-col gap-1.5"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setIsMenuOpen(false);
                      }}
                      className={`w-full min-h-[56px] px-4 py-3 rounded-xl text-lg font-extrabold flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/30 ${
                        isActive
                          ? 'bg-purple-800 text-white shadow-xs'
                          : 'bg-transparent hover:bg-pink-50 text-purple-950'
                      }`}
                    >
                      <Icon className="w-6 h-6 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Month Selector */}
          <div className="flex items-center gap-2 bg-white border border-purple-200 rounded-2xl p-1.5 shrink-0">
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

        {/* Active Tab Panel */}
        <div role="tabpanel" className="w-full">
          {activeTab === 'marcar' && (
            <ClockActionPanel
              todayStr={todayStr}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              hourlyRate={hourlyRate}
              draft={currentDraft}
              existingRecordForDate={existingRecordForDate}
              onSaveDraftPart={handleSaveDraftPart}
              onClearDraft={handleClearDraft}
              onSendToHistory={handleSendToHistory}
            />
          )}

          {activeTab === 'resumen' && (
            <DailyTotalBox
              now={now}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              selectedMonth={selectedMonth}
              allRecords={records}
              monthRecords={monthRecords}
              hourlyRate={hourlyRate}
            />
          )}

          {activeTab === 'sueldo' && (
            <SalaryRateBox
              hourlyRate={hourlyRate}
              onChangeHourlyRate={setHourlyRate}
              dayTotalMinutes={dayTotalMinutes}
              monthTotalMinutes={monthTotalMinutes}
              selectedDate={selectedDate}
              selectedMonth={selectedMonth}
            />
          )}

          {activeTab === 'historial' && (
            <HistoryList
              now={now}
              selectedMonth={selectedMonth}
              monthRecords={monthRecords}
              hourlyRate={hourlyRate}
              onEditRecord={setEditingRecord}
              onDeleteRecord={handleDeleteRecord}
              onExportPdf={handleExportPdf}
            />
          )}
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-purple-200 bg-white mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-end text-sm text-purple-700">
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
