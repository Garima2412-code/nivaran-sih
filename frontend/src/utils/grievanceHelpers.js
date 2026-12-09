import { getLocaleCode, translate } from './i18n';

export const GRIEVANCE_LIFECYCLE = [
  {
    key: 'SUBMITTED',
    label: 'Submitted',
    plainExplanation:
      'Your complaint has been recorded in the civic ledger and indexed for departmental review.',
  },
  {
    key: 'ASSIGNED',
    label: 'Assigned',
    plainExplanation:
      'A responsible municipal department and case officer have taken ownership of this grievance.',
  },
  {
    key: 'IN_PROGRESS',
    label: 'In Progress',
    plainExplanation:
      'Field inspection or resolution work is currently underway against the department SLA window.',
  },
  {
    key: 'RESOLVED',
    label: 'Resolved',
    plainExplanation:
      'The assigned team has marked the civic issue as resolved and documented the remedial action.',
  },
  {
    key: 'CLOSED',
    label: 'Closed',
    plainExplanation:
      'The grievance lifecycle is complete and archived for transparency and audit accountability.',
  },
];

export const STATUS_META = {
  SUBMITTED: {
    label: 'Submitted',
    bg: 'bg-[#E8E3D9]',
    text: 'text-[#242725]',
    border: 'border-[#C9C1B2]',
    dot: 'bg-[#77766F]',
  },
  ASSIGNED: {
    label: 'Assigned',
    bg: 'bg-[#F2EBD9]',
    text: 'text-[#6B5427]',
    border: 'border-[#D8C59E]',
    dot: 'bg-[#A68B59]',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    bg: 'bg-[#F5E3DC]',
    text: 'text-[#8C452C]',
    border: 'border-[#DFB9AA]',
    dot: 'bg-[#B56E55]',
  },
  RESOLVED: {
    label: 'Resolved',
    bg: 'bg-[#E2ECE5]',
    text: 'text-[#2B533F]',
    border: 'border-[#B6D0BF]',
    dot: 'bg-[#3C6E54]',
  },
  CLOSED: {
    label: 'Closed',
    bg: 'bg-[#EAE7E0]',
    text: 'text-[#585751]',
    border: 'border-[#CBC5B9]',
    dot: 'bg-[#585751]',
  },
};

export function normalizePriority(priority) {
  if (!priority) return 'Medium';
  const upper = String(priority).toUpperCase();
  if (upper === 'HIGH') return 'High';
  if (upper === 'LOW') return 'Low';
  return 'Medium';
}

export const PRIORITY_META = {
  High: {
    label: 'High',
    bg: 'bg-[#F3E2E2]',
    text: 'text-[#713B3B]',
    border: 'border-[#D9B8B8]',
  },
  Medium: {
    label: 'Medium',
    bg: 'bg-[#F2EBD9]',
    text: 'text-[#7A6132]',
    border: 'border-[#D8C59E]',
  },
  Low: {
    label: 'Low',
    bg: 'bg-[#E5EDE8]',
    text: 'text-[#345946]',
    border: 'border-[#BFCFC5]',
  },
};

export function formatDate(dateString, lang = 'en') {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(getLocaleCode(lang), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString, lang = 'en') {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(getLocaleCode(lang), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getPlainStatusExplanation(status, departmentName, resolutionNote, lang = 'en') {
  const validStage = GRIEVANCE_LIFECYCLE.some((item) => item.key === status);
  const base = validStage
    ? translate(lang, `common.lifecycle.${status}.explanation`)
    : translate(lang, 'common.plainStatus.fallbackBase');
  const deptText = departmentName
    ? ` ${translate(lang, 'common.plainStatus.assignedUnit', { department: departmentName })}`
    : '';
  const noteText = resolutionNote
    ? ` ${translate(lang, 'common.plainStatus.officerNote', { note: resolutionNote })}`
    : '';
  return `${base}${deptText}${noteText}`;
}

export function deriveNotificationsFromGrievances(grievances = [], lang = 'en') {
  const events = [];
  const fallbackDept = translate(lang, 'common.pendingAssignment');

  for (const g of grievances) {
    const deptName = g.department?.name || fallbackDept;
    const history =
      Array.isArray(g.statusHistory) && g.statusHistory.length > 0
        ? g.statusHistory
        : [{ status: g.status, changedAt: g.updatedAt || g.createdAt }];

    history.forEach((entry, idx) => {
      const eventId = `${g._id}-${entry.status}-${entry.changedAt || idx}`;
      events.push({
        id: eventId,
        grievanceMongoId: g._id,
        grievanceId: g.grievanceId,
        title: g.title,
        status: entry.status || g.status,
        department: deptName,
        timestamp: entry.changedAt || g.updatedAt || g.createdAt,
        message: getPlainStatusExplanation(
          entry.status || g.status,
          deptName,
          entry.status === g.status ? g.resolutionNote : '',
          lang
        ),
        type: entry.status === 'RESOLVED' || entry.status === 'CLOSED' ? 'resolution' : 'status',
      });
    });

    if (
      typeof g.slaRiskScore === 'number' &&
      g.slaRiskScore >= 0.7 &&
      !['RESOLVED', 'CLOSED'].includes(g.status)
    ) {
      events.push({
        id: `${g._id}-sla-risk`,
        grievanceMongoId: g._id,
        grievanceId: g.grievanceId,
        title: g.title,
        status: g.status,
        department: deptName,
        timestamp: g.updatedAt || g.createdAt,
        message: translate(lang, 'citizen.notifications.slaAlertMessage', {
          pct: Math.round(g.slaRiskScore * 100),
        }),
        type: 'sla',
      });
    }
  }

  return events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}
