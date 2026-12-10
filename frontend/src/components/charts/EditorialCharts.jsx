import React from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { EDITORIAL_EASE } from '../../utils/motion';
import { useLanguage } from '../../context/LanguageContext';

export function HorizontalBarList({ title, subtitle, items = [], emptyLabel }) {
  const { t } = useLanguage();
  const max = Math.max(1, ...items.map((item) => item.count));
  const displayEmpty = emptyLabel ?? t('common.noRecordsAvailable');

  return (
    <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 sm:p-6 space-y-4">
      <div className="border-b border-[#E8E3D9] pb-3">
        <h3 className="font-heading text-base font-semibold text-[#242725]">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-[#585751] mt-0.5">{subtitle}</p>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[#585751] py-4">{displayEmpty}</p>
      ) : (
        <div className="space-y-3.5">
          {items.map((item, idx) => {
            const pct = Math.round((item.count / max) * 100);

            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-[#242725] truncate">
                    {item.label}
                  </span>
                  <span className="font-mono font-semibold text-[#713B3B] tabular-nums shrink-0">
                    {item.count}
                  </span>
                </div>

                <div className="w-full h-2 bg-[#E8E3D9] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{
                      duration: 0.55,
                      delay: idx * 0.05,
                      ease: EDITORIAL_EASE,
                    }}
                    className={`h-full ${item.tone || 'bg-[#713B3B]'}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SegmentedDistribution({
  title,
  subtitle,
  segments = [],
  total = 0,
}) {
  const { t } = useLanguage();

  return (
    <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 sm:p-6 space-y-5">
      <div className="border-b border-[#E8E3D9] pb-3">
        <h3 className="font-heading text-base font-semibold text-[#242725]">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-[#585751] mt-0.5">{subtitle}</p>
        )}
      </div>

      {total === 0 ? (
        <p className="text-sm text-[#585751] py-2">
          {t('common.noGrievancesRecorded')}
        </p>
      ) : (
        <>
          <div className="w-full h-3.5 bg-[#E8E3D9] flex overflow-hidden">
            {segments.map((seg) => {
              const widthPct = total > 0 ? (seg.count / total) * 100 : 0;

              if (widthPct <= 0) return null;

              return (
                <motion.div
                  key={seg.key || seg.label}
                  initial={{ width: 0 }}
                  animate={{ width: `${widthPct}%` }}
                  transition={{ duration: 0.6, ease: EDITORIAL_EASE }}
                  style={{ backgroundColor: seg.color }}
                  title={`${seg.label}: ${seg.count}`}
                  className="h-full border-r border-[#FAF8F4] last:border-r-0"
                />
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-1">
            {segments.map((seg) => {
              const pct = total > 0
                ? Math.round((seg.count / total) * 100)
                : 0;

              return (
                <div key={seg.key || seg.label} className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#585751]">
                    <span
                      className="w-2.5 h-2.5 inline-block shrink-0"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span>{seg.label}</span>
                  </div>

                  <p className="font-heading text-xl font-semibold text-[#242725] tabular-nums">
                    {seg.count}{' '}
                    <span className="text-xs font-mono font-normal text-[#585751]">
                      ({pct}%)
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const TOOLTIP_STYLE = {
  backgroundColor: '#FAF8F4',
  border: '1px solid #C9C1B2',
  borderRadius: '0px',
  fontSize: '12px',
  color: '#242725',
};

export function DepartmentBarChart({ title, subtitle, data = [] }) {
  const { t } = useLanguage();

  return (
    <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 sm:p-6 space-y-4">
      <div className="border-b border-[#E8E3D9] pb-3">
        <h3 className="font-heading text-base font-semibold text-[#242725]">{title}</h3>
        {subtitle && <p className="text-xs text-[#585751] mt-0.5">{subtitle}</p>}
      </div>

      {data.length === 0 ? (
        <p className="text-sm text-[#585751] py-8 text-center">{t('common.noRecordsAvailable')}</p>
      ) : (
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#585751' }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={48}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#585751' }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Grievances" fill="#713B3B" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function StatusPieChart({ title, subtitle, data = [] }) {
  const { t } = useLanguage();
  const nonZero = data.filter((d) => d.value > 0);

  return (
    <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 sm:p-6 space-y-4">
      <div className="border-b border-[#E8E3D9] pb-3">
        <h3 className="font-heading text-base font-semibold text-[#242725]">{title}</h3>
        {subtitle && <p className="text-xs text-[#585751] mt-0.5">{subtitle}</p>}
      </div>

      {nonZero.length === 0 ? (
        <p className="text-sm text-[#585751] py-8 text-center">{t('common.noGrievancesRecorded')}</p>
      ) : (
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={nonZero}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={2}
              >
                {nonZero.map((entry) => (
                  <Cell key={entry.key || entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function GrievanceTrendLineChart({ title, subtitle, data = [] }) {
  const { t } = useLanguage();

  return (
    <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 sm:p-6 space-y-4">
      <div className="border-b border-[#E8E3D9] pb-3">
        <h3 className="font-heading text-base font-semibold text-[#242725]">{title}</h3>
        {subtitle && <p className="text-xs text-[#585751] mt-0.5">{subtitle}</p>}
      </div>

      {data.length === 0 ? (
        <p className="text-sm text-[#585751] py-8 text-center">{t('common.noGrievancesRecorded')}</p>
      ) : (
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#585751' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#585751' }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                dataKey="lodged"
                name="Lodged"
                stroke="#713B3B"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved / Closed"
                stroke="#2E5945"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
