import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND_CONFIG } from '@/config/brand';
import { formatDateTimeID } from '@/utils/format';

export interface ExportColumn {
  header: string;
  key: string;
  isCurrency?: boolean;
}

export interface ExportPayload {
  title: string;
  filename: string;
  periodLabel: string;
  columns: ExportColumn[];
  rows: Record<string, string | number>[];
  summaryRows?: { label: string; value: string }[];
}

export function exportToCSV(payload: ExportPayload): void {
  const headers = payload.columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
  const lines = payload.rows.map((row) =>
    payload.columns
      .map((col) => {
        const val = row[col.key] ?? '';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      })
      .join(',')
  );

  // UTF-8 BOM for Excel Indonesian character compatibility
  const csvContent = '\uFEFF' + [headers, ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${payload.filename}.csv`);
}

export function exportToXLSX(payload: ExportPayload): void {
  const sheetData = payload.rows.map((row) => {
    const obj: Record<string, string | number> = {};
    for (const col of payload.columns) {
      obj[col.header] = row[col.key] ?? '';
    }
    return obj;
  });

  const worksheet = XLSX.utils.json_to_sheet(sheetData);

  // Auto column width
  const colWidths = payload.columns.map((col) => {
    const headerLen = col.header.length;
    const maxDataLen = payload.rows.reduce((max, row) => {
      const len = String(row[col.key] ?? '').length;
      return Math.max(max, len);
    }, 0);
    return { wch: Math.min(Math.max(headerLen, maxDataLen) + 4, 42) };
  });
  worksheet['!cols'] = colWidths;

  // Apply currency number format on numeric currency cells
  const range = XLSX.utils.decode_range(worksheet['!ref'] ?? 'A1');
  payload.columns.forEach((col, cIdx) => {
    if (!col.isCurrency) return;
    for (let r = 1; r <= range.e.r; r++) {
      const cellAddr = XLSX.utils.encode_cell({ r, c: cIdx });
      const cell = worksheet[cellAddr];
      if (cell && typeof cell.v === 'number') {
        cell.z = '#,##0';
      }
    }
  });

  const workbook = XLSX.utils.book_new();
  const safeSheetName = payload.title.slice(0, 28).replace(/[\\/*?:[\]]/g, '');
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName || 'Laporan');

  if (payload.summaryRows && payload.summaryRows.length > 0) {
    const summarySheet = XLSX.utils.json_to_sheet(
      payload.summaryRows.map((s) => ({ Ringkasan: s.label, Nilai: s.value }))
    );
    summarySheet['!cols'] = [{ wch: 32 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan');
  }

  XLSX.writeFile(workbook, `${payload.filename}.xlsx`);
}

export function exportToPDF(payload: ExportPayload): void {
  const doc = new jsPDF({
    orientation: payload.columns.length > 6 ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFontSize(15);
  doc.setTextColor(45, 74, 54);
  doc.text(BRAND_CONFIG.name, 14, 16);

  doc.setFontSize(12);
  doc.setTextColor(28, 34, 30);
  doc.text(payload.title, 14, 23);

  doc.setFontSize(9);
  doc.setTextColor(91, 101, 94);
  doc.text(`Periode: ${payload.periodLabel}`, 14, 29);
  doc.text(`Dibuat pada: ${formatDateTimeID(new Date().toISOString())}`, 14, 34);

  const head = [payload.columns.map((c) => c.header)];
  const body = payload.rows.map((row) =>
    payload.columns.map((c) => {
      const val = row[c.key];
      if (c.isCurrency && typeof val === 'number') {
        return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(val))}`;
      }
      return String(val ?? '-');
    })
  );

  autoTable(doc, {
    startY: 39,
    head,
    body,
    theme: 'grid',
    headStyles: {
      fillColor: [78, 114, 87],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [28, 34, 30],
    },
    alternateRowStyles: {
      fillColor: [248, 246, 241],
    },
    margin: { left: 14, right: 14 },
  });

  if (payload.summaryRows && payload.summaryRows.length > 0) {
    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 45;
    let y = finalY + 8;
    if (y > doc.internal.pageSize.getHeight() - 30) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(10);
    doc.setTextColor(28, 34, 30);
    doc.text('Ringkasan Laporan:', 14, y);
    y += 5;
    doc.setFontSize(9);
    for (const s of payload.summaryRows) {
      doc.text(`${s.label}: ${s.value}`, 14, y);
      y += 5;
    }
  }

  doc.save(`${payload.filename}.pdf`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
