/**
 * Maps a Department's name/category to domain-specific KPI definitions
 * so a single reusable DepartmentDashboard adapts dynamically.
 */
export function getDepartmentDomainConfig(department) {
  const combined = `${department?.name || ''} ${department?.category || ''}`.toLowerCase();

  if (/waste|garbage|trash|sanitation|municipal/.test(combined)) {
    return {
      domainKey: 'waste',
      eyebrow: 'Waste Management & Sanitation Desk',
      subtitle: 'Real-time municipal solid waste, illegal dumping, and collection monitoring.',
      breakdownHeading: 'Waste & Sanitation Issue Breakdown',
      metrics: [
        {
          label: 'Total Garbage Complaints',
          match: (g) => /garbage|waste|trash|rubbish|bin|dump/i.test(`${g.title} ${g.description} ${g.category}`),
        },
        {
          label: 'Illegal Dumping',
          match: (g) => /dump|illegal/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Missed Collection',
          match: (g) => /collect|missed|not collected/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Geo-Tagged Hotspots',
          match: (g) => typeof g.location?.lat === 'number' && typeof g.location?.lng === 'number',
        },
      ],
    };
  }

  if (/water/.test(combined)) {
    return {
      domainKey: 'water',
      eyebrow: 'Water Supply Operations Desk',
      subtitle: 'Monitoring water leakage, pipeline bursts, supply interruptions, and water quality.',
      breakdownHeading: 'Water Supply Issue Breakdown',
      metrics: [
        {
          label: 'Water Leakage',
          match: (g) => /leak|pipe|burst/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Water Shortage / No Supply',
          match: (g) => /shortage|no water|interrupt|low pressure/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Pipeline Damage',
          match: (g) => /pipeline|broken pipe|main/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Contamination Reports',
          match: (g) => /contaminat|dirty|smell|pollut/i.test(`${g.title} ${g.description}`),
        },
      ],
    };
  }

  if (/electric|power|light/.test(combined)) {
    return {
      domainKey: 'electricity',
      eyebrow: 'Electricity & Power Distribution Desk',
      subtitle: 'Tracking power outages, transformer faults, live-wire hazards, and street lighting.',
      breakdownHeading: 'Power & Electrical Issue Breakdown',
      metrics: [
        {
          label: 'Power Outages / Cutoffs',
          match: (g) => /outage|cutoff|power cut|no power|no electricity|blackout/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Damaged Transformers',
          match: (g) => /transformer|feeder|voltage/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Electrical Hazards',
          match: (g) => /wire|spark|hazard|pole|line/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Streetlight Issues',
          match: (g) => /streetlight|street light|lamp/i.test(`${g.title} ${g.description}`),
        },
      ],
    };
  }

  if (/road|highway|public works|infrastructure/.test(combined)) {
    return {
      domainKey: 'roads',
      eyebrow: 'Roads & Public Works Desk',
      subtitle: 'Managing pothole repairs, road surface damage, footpath restoration, and traffic hazards.',
      breakdownHeading: 'Roads & Infrastructure Breakdown',
      metrics: [
        {
          label: 'Pothole Complaints',
          match: (g) => /pothole|pot hole/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Damaged Roads',
          match: (g) => /damag|broken|crack|road/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Footpath & Obstructions',
          match: (g) => /footpath|sidewalk|obstruct|block/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'In-Progress Repairs',
          match: (g) => g.status === 'IN_PROGRESS',
        },
      ],
    };
  }

  if (/drain|sewer|flood/.test(combined)) {
    return {
      domainKey: 'drainage',
      eyebrow: 'Drainage & Sewerage Desk',
      subtitle: 'Monitoring blocked drains, sewage overflows, open manholes, and flood-prone zones.',
      breakdownHeading: 'Drainage & Sewerage Breakdown',
      metrics: [
        {
          label: 'Blocked Drains',
          match: (g) => /block|clog|drain/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Sewage Overflow',
          match: (g) => /sewage|sewer|overflow/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Flooding / Waterlogging',
          match: (g) => /flood|waterlog|water log/i.test(`${g.title} ${g.description}`),
        },
        {
          label: 'Open Manholes',
          match: (g) => /manhole/i.test(`${g.title} ${g.description}`),
        },
      ],
    };
  }

  return {
    domainKey: 'general',
    eyebrow: `${department?.name || 'Department'} Operations Desk`,
    subtitle: 'Departmental grievance intake, SLA compliance, and field resolution tracking.',
    breakdownHeading: 'Department Issue Breakdown',
    metrics: [
      { label: 'High Priority Issues', match: (g) => g.priority === 'High' },
      { label: 'Assigned / Awaiting Action', match: (g) => g.status === 'ASSIGNED' },
      { label: 'Active Field Work', match: (g) => g.status === 'IN_PROGRESS' },
      { label: 'SLA At-Risk (≥70%)', match: (g) => !['RESOLVED', 'CLOSED'].includes(g.status) && (g.slaRiskScore || 0) >= 0.7 },
    ],
  };
}
