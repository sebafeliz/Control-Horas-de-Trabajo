import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DailySummary, WorkRecord } from '../types/worklog';
import {
  calculateShiftMinutes,
  formatDateSpanish,
  formatDurationDecimal,
  formatDurationLong,
  formatMonthSpanish,
  groupRecordsByDay,
  isOvernightShift,
} from './timeUtils';

interface JsPDFWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

export function exportMonthlyPdf(monthKey: string, monthRecords: WorkRecord[]): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  }) as JsPDFWithAutoTable;

  const monthLabel = formatMonthSpanish(monthKey);
  const completedRecords = monthRecords.filter((r) => r.endTime !== null);
  const dailySummaries: DailySummary[] = groupRecordsByDay(completedRecords);

  const totalMonthMinutes = completedRecords.reduce(
    (acc, rec) => acc + calculateShiftMinutes(rec.startTime, rec.endTime),
    0
  );
  const totalDaysWorked = dailySummaries.length;
  const avgMinutesPerDay = totalDaysWorked > 0 ? Math.round(totalMonthMinutes / totalDaysWorked) : 0;

  // Header block
  doc.setFillColor(88, 28, 135); // purple-900
  doc.rect(0, 0, 210, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Historial Mensual de Horas Trabajadas', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(251, 207, 232); // pink-200
  doc.text(`Período: ${monthLabel}`, 14, 23);

  const emittedDate = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  doc.text(`Emitido el ${emittedDate}`, 196, 23, { align: 'right' });

  // Summary box
  doc.setFillColor(253, 242, 248); // pink-50
  doc.setDrawColor(233, 213, 255); // purple-200
  doc.roundedRect(14, 41, 182, 26, 2, 2, 'FD');

  const summaryCols = [
    { label: 'TOTAL DEL MES', value: formatDurationLong(totalMonthMinutes), sub: formatDurationDecimal(totalMonthMinutes) },
    { label: 'DÍAS TRABAJADOS', value: String(totalDaysWorked), sub: totalDaysWorked === 1 ? 'día registrado' : 'días registrados' },
    { label: 'TURNOS COMPLETADOS', value: String(completedRecords.length), sub: 'marcaciones cerradas' },
    { label: 'PROMEDIO DIARIO', value: formatDurationLong(avgMinutesPerDay), sub: 'por día trabajado' },
  ];

  summaryCols.forEach((col, idx) => {
    const x = 20 + idx * 45;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(126, 34, 206); // purple-700
    doc.text(col.label, x, 48);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(59, 7, 100); // purple-950
    doc.text(col.value, x, 56);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(157, 23, 77); // pink-800
    doc.text(col.sub, x, 62);
  });

  // Table 1: Daily accumulated summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(59, 7, 100);
  doc.text('Total acumulado por día', 14, 78);

  const dailyRows = [...dailySummaries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => [
      formatDateSpanish(day.date),
      String(day.shiftCount),
      formatDurationLong(day.totalMinutes),
      formatDurationDecimal(day.totalMinutes),
    ]);

  if (dailyRows.length === 0) {
    dailyRows.push(['Sin marcaciones completadas en este mes', '-', '0 h 00 min', '0,00 h']);
  }

  autoTable(doc, {
    startY: 82,
    head: [['Fecha', 'Turnos', 'Total diario', 'Decimal']],
    body: dailyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: 3.5,
      textColor: [59, 7, 100],
      lineColor: [233, 213, 255],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: [250, 245, 255],
      textColor: [88, 28, 135],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right' },
    },
  });

  const nextY = (doc.lastAutoTable?.finalY ?? 100) + 12;

  // Table 2: Detailed individual clock-in / clock-out records
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(59, 7, 100);
  doc.text('Detalle de marcaciones (Entrada y Salida)', 14, nextY);

  const sortedRecords = [...monthRecords].sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;
    return a.startTime.localeCompare(b.startTime);
  });

  const detailRows = sortedRecords.map((rec) => {
    const overnight = isOvernightShift(rec.startTime, rec.endTime);
    const exitLabel = rec.endTime
      ? `${rec.endTime}${overnight ? ' (+1 día)' : ''}`
      : 'En curso';
    const durationLabel = rec.endTime
      ? formatDurationLong(calculateShiftMinutes(rec.startTime, rec.endTime))
      : 'Pendiente';

    return [
      formatDateSpanish(rec.date),
      rec.startTime,
      exitLabel,
      durationLabel,
      rec.note?.trim() ? rec.note.trim() : '—',
    ];
  });

  if (detailRows.length === 0) {
    detailRows.push(['No hay registros en este mes', '—', '—', '—', '—']);
  }

  autoTable(doc, {
    startY: nextY + 4,
    head: [['Fecha', 'Entrada', 'Salida', 'Horas', 'Nota']],
    body: detailRows,
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3,
      textColor: [59, 7, 100],
    },
    headStyles: {
      fillColor: [107, 33, 168],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Control de Horas · ${monthLabel} · Página ${i} de ${totalPages}`,
      105,
      289,
      { align: 'center' }
    );
  }

  doc.save(`historial-horas-${monthKey}.pdf`);
}
