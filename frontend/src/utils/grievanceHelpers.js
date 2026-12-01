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

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getPlainStatusExplanation(status, departmentName, resolutionNote) {
  const stage = GRIEVANCE_LIFECYCLE.find((item) => item.key === status);
  const base = stage ? stage.plainExplanation : 'Status update recorded in the grievance ledger.';
  const deptText = departmentName ? ` Assigned unit: ${departmentName}.` : '';
  const noteText = resolutionNote ? ` Officer note: "${resolutionNote}"` : '';
  return `${base}${deptText}${noteText}`;
}

// Local pre-submission analyzer used purely to structure a readable pre-flight preview
// before the official Node.js -> FastAPI AI pipeline executes on POST /api/grievances.
export function buildPreSubmissionPreview(description, departments = [], address = '') {
  const text = (description || '').trim();
  const lower = text.toLowerCase();

  let suggestedCategory = 'General Civic Issue';
  let suggestedPriority = 'Medium';
  let keywordMatch = [];

  if (/garbage|waste|trash|dump|sanitation|sweeping|bin|drain|sewage|कचरा/.test(lower)) {
    suggestedCategory = 'Waste Management';
    suggestedPriority = /5 days|week|health|smell|overflow|hospital|school/.test(lower) ? 'High' : 'Medium';
    keywordMatch = ['waste', 'sanitation'];
  } else if (/water|pipe|leak|drinking|supply|tap|borewell|contamination|पानी/.test(lower)) {
    suggestedCategory = 'Water Supply';
    suggestedPriority = /burst|continuous|days|flood|contaminated|no water/.test(lower) ? 'High' : 'Medium';
    keywordMatch = ['water', 'supply'];
  } else if (/pothole|road|footpath|asphalt|bridge|highway|traffic|accident|सड़क|गड्ढा/.test(lower)) {
    suggestedCategory = 'Roads';
    suggestedPriority = /accident|dangerous|highway|school|injured|deep/.test(lower) ? 'High' : 'Medium';
    keywordMatch = ['road', 'infrastructure'];
  } else if (/light|street\s?light|lamp|dark|electricity|wire|pole|transformer|बिजली/.test(lower)) {
    suggestedCategory = 'Street Lighting';
    suggestedPriority = /spark|live wire|dark|unsafe|hospital/.test(lower) ? 'High' : 'Medium';
    keywordMatch = ['street', 'light', 'electric'];
  }

  const matchedDept =
    departments.find((d) => {
      const hay = `${d.name} ${d.category}`.toLowerCase();
      return (
        d.category?.toLowerCase() === suggestedCategory.toLowerCase() ||
        keywordMatch.some((kw) => hay.includes(kw))
      );
    }) || null;

  const durationMatch = text.match(/(\b\d+\s*(?:day|days|week|weeks|hour|hours|month|months)\b|\bsince\s+[a-z0-9\s]+)/i);
  const locationMatch = text.match(/(?:near|at|on|in|outside|opposite)\s+([A-Za-z0-9\s,.-]{4,45})/i);

  const firstSentence = text.split(/[.!?\n]/)[0]?.trim() || '';
  const suggestedTitle =
    firstSentence.length > 8
      ? firstSentence.slice(0, 72) + (firstSentence.length > 72 ? '...' : '')
      : `${suggestedCategory} concern`;

  return {
    suggestedTitle,
    suggestedCategory,
    suggestedDepartment: matchedDept ? matchedDept.name : 'Pending automated backend routing',
    suggestedSlaHours: matchedDept?.slaHours || 72,
    suggestedPriority,
    extractedLocation: address.trim() || (locationMatch ? locationMatch[1].trim() : 'Not explicitly detected'),
    extractedDuration: durationMatch ? durationMatch[0].trim() : 'Not specified in text',
  };
}

export function deriveNotificationsFromGrievances(grievances = []) {
  const events = [];

  for (const g of grievances) {
    const deptName = g.department?.name || 'Assigned Department';
    const history = Array.isArray(g.statusHistory) && g.statusHistory.length > 0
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
          entry.status === g.status ? g.resolutionNote : ''
        ),
        type: entry.status === 'RESOLVED' || entry.status === 'CLOSED' ? 'resolution' : 'status',
      });
    });

    if (typeof g.slaRiskScore === 'number' && g.slaRiskScore >= 0.7 && !['RESOLVED', 'CLOSED'].includes(g.status)) {
      events.push({
        id: `${g._id}-sla-risk`,
        grievanceMongoId: g._id,
        grievanceId: g.grievanceId,
        title: g.title,
        status: g.status,
        department: deptName,
        timestamp: g.updatedAt || g.createdAt,
        message: `SLA escalation attention flagged (${Math.round(g.slaRiskScore * 100)}% SLA window elapsed).`,
        type: 'sla',
      });
    }
  }

  return events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}
