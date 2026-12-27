import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatSimpleDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatSimpleDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatStatusLabel = (status) => {
  const map = {
    SUBMITTED: 'Submitted',
    ASSIGNED: 'Assigned',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
  };
  return map[status] || status || 'Submitted';
};

export function exportGrievancesListPdf(grievances = [], filterSummary = '') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.setFontSize(16);
  doc.setTextColor(36, 39, 37);
  doc.text('Nivaran – JanSahayAI | Grievance Ledger Report', 14, 16);

  doc.setFontSize(9);
  doc.setTextColor(88, 87, 81);
  doc.text(`Generated: ${formatSimpleDateTime(new Date().toISOString())}`, 14, 22);
  doc.text(
    `Total Records: ${grievances.length}${filterSummary ? `   |   Filters: ${filterSummary}` : ''}`,
    14,
    27
  );

  const rows = grievances.map((g) => {
    const slaPct = ['RESOLVED', 'CLOSED'].includes(g.status)
      ? '0%'
      : `${Math.min(Math.max(Math.round((Number(g.slaRiskScore) || 0) * 100), 0), 100)}%`;

    return [
      g.grievanceId || '—',
      `${g.title || ''}\n${(g.description || '').slice(0, 140)}${(g.description || '').length > 140 ? '...' : ''}`,
      g.citizen?.name || 'Citizen',
      g.department?.name || 'Pending Routing',
      g.priority || 'Medium',
      formatSimpleDate(g.createdAt),
      formatStatusLabel(g.status),
      slaPct,
    ];
  });

  autoTable(doc, {
    startY: 32,
    head: [
      [
        'Reference',
        'Title & Description',
        'Citizen',
        'Department',
        'Priority',
        'Submitted',
        'Status',
        'SLA Risk',
      ],
    ],
    body: rows,
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [36, 39, 37],
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [113, 59, 59],
      textColor: [250, 248, 244],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [250, 248, 244],
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 78 },
      2: { cellWidth: 28 },
      3: { cellWidth: 38 },
      4: { cellWidth: 20 },
      5: { cellWidth: 24 },
      6: { cellWidth: 24 },
      7: { cellWidth: 18 },
    },
  });

  doc.save('nivaran-grievances-report.pdf');
}

export function exportSingleGrievancePdf(grievance) {
  if (!grievance) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFontSize(16);
  doc.setTextColor(36, 39, 37);
  doc.text('Nivaran – JanSahayAI | Grievance Record', 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(113, 59, 59);
  doc.text(`Reference: ${grievance.grievanceId || '—'}`, 14, 25);

  doc.setFontSize(9);
  doc.setTextColor(88, 87, 81);
  doc.text(`Generated: ${formatSimpleDateTime(new Date().toISOString())}`, 14, 30);

  const slaPct = ['RESOLVED', 'CLOSED'].includes(grievance.status)
    ? '0%'
    : `${Math.min(Math.max(Math.round((Number(grievance.slaRiskScore) || 0) * 100), 0), 100)}%`;

  autoTable(doc, {
    startY: 36,
    head: [['Field', 'Details']],
    body: [
      ['Reference Number', grievance.grievanceId || '—'],
      ['Title', grievance.title || '—'],
      ['Citizen Name', grievance.citizen?.name || 'Citizen'],
      ['Citizen Email', grievance.citizen?.email || '—'],
      ['Department', grievance.department?.name || 'Pending Routing'],
      ['Category', grievance.category || 'Uncategorized'],
      ['Priority', grievance.priority || 'Medium'],
      ['Current Status', formatStatusLabel(grievance.status)],
      ['SLA Risk', slaPct],
      ['Submission Date', formatSimpleDateTime(grievance.createdAt)],
      ['Location', grievance.location?.address || 'Not specified'],
      ['Description', grievance.description || '—'],
      ...(grievance.aiSummary ? [['AI Summary', grievance.aiSummary]] : []),
      ...(grievance.resolutionNote ? [['Resolution Note', grievance.resolutionNote]] : []),
    ],
    styles: {
      fontSize: 9,
      cellPadding: 3,
      textColor: [36, 39, 37],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [113, 59, 59],
      textColor: [250, 248, 244],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 45, fontStyle: 'bold' },
      1: { cellWidth: 135 },
    },
  });

  if (Array.isArray(grievance.statusHistory) && grievance.statusHistory.length > 0) {
    const historyRows = grievance.statusHistory.map((h) => [
      formatStatusLabel(h.status),
      formatSimpleDateTime(h.changedAt),
    ]);

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 8,
      head: [['Status History Stage', 'Timestamp']],
      body: historyRows,
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: {
        fillColor: [36, 39, 37],
        textColor: [246, 243, 236],
      },
    });
  }

  doc.save(`nivaran-${grievance.grievanceId || 'grievance'}.pdf`);
}
