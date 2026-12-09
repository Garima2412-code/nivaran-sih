import React from 'react';
import { STATUS_META, PRIORITY_META, normalizePriority } from '../../utils/grievanceHelpers';
import { useLanguage } from '../../context/LanguageContext';

export function StatusBadge({ status }) {
  const { t } = useLanguage();
  const key = STATUS_META[status] ? status : 'SUBMITTED';
  const meta = STATUS_META[key];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] border rounded-[2px] ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-[1px] ${meta.dot}`} aria-hidden="true" />
      <span>{t(`common.status.${key}`)}</span>
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const { t } = useLanguage();
  const normalized = normalizePriority(priority);
  const meta = PRIORITY_META[normalized] || PRIORITY_META.Medium;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] border rounded-[2px] ${meta.bg} ${meta.text} ${meta.border}`}
    >
      {t(`common.priority.${normalized}`)}
    </span>
  );
}

export function SlaRiskIndicator({ score = 0 }) {
  const pct = Math.min(Math.max(Math.round((Number(score) || 0) * 100), 0), 100);
  const tone =
    pct >= 75 ? 'bg-[#713B3B]' : pct >= 45 ? 'bg-[#B56E55]' : 'bg-[#A68B59]';
  const labelColor =
    pct >= 75 ? 'text-[#713B3B]' : pct >= 45 ? 'text-[#8C452C]' : 'text-[#585751]';

  return (
    <div className="flex items-center gap-2.5">
      <div className="w-20 h-1.5 bg-[#E8E3D9] overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${tone}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-xs font-mono tabular-nums font-semibold ${labelColor}`}>
        {pct}%
      </span>
    </div>
  );
}
