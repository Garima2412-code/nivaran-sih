import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { LoadingState } from '../../components/common/LoadingState';
import {
  StatusPieChart,
  GrievanceTrendLineChart,
  HorizontalBarList,
  SegmentedDistribution,
} from '../../components/charts/EditorialCharts';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getAllGrievances } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { formatDate, normalizePriority } from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

export default function DepartmentAnalyticsPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAllGrievances()
      .then((list) => {
        if (active) {
          setGrievances(Array.isArray(list) ? list : []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load analytics.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const statusDistribution = useMemo(() => {
    const counts = { SUBMITTED: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 };
    grievances.forEach((g) => {
      if (counts[g.status] !== undefined) counts[g.status] += 1;
    });
    return [
      { key: 'SUBMITTED', name: t('common.status.SUBMITTED'), value: counts.SUBMITTED, color: '#77766F' },
      { key: 'ASSIGNED', name: t('common.status.ASSIGNED'), value: counts.ASSIGNED, color: '#A68B59' },
      { key: 'IN_PROGRESS', name: t('common.status.IN_PROGRESS'), value: counts.IN_PROGRESS, color: '#B56E55' },
      { key: 'RESOLVED', name: t('common.status.RESOLVED'), value: counts.RESOLVED, color: '#2E5945' },
      { key: 'CLOSED', name: t('common.status.CLOSED'), value: counts.CLOSED, color: '#242725' },
    ];
  }, [grievances, t]);

  const trendSeries = useMemo(() => {
    const buckets = new Map();
    grievances.forEach((g) => {
      if (!g.createdAt) return;
      const d = new Date(g.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = d.toISOString().slice(0, 10);
      const entry = buckets.get(key) || { rawDate: key, lodged: 0, resolved: 0 };
      entry.lodged += 1;
      if (['RESOLVED', 'CLOSED'].includes(g.status)) entry.resolved += 1;
      buckets.set(key, entry);
    });
    return Array.from(buckets.values())
      .sort((a, b) => a.rawDate.localeCompare(b.rawDate))
      .map((item) => ({
        date: formatDate(item.rawDate, language),
        lodged: item.lodged,
        resolved: item.resolved,
      }));
  }, [grievances, language]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map();
    grievances.forEach((g) => {
      const cat = g.category || 'Uncategorized';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count, tone: 'bg-[#713B3B]' }))
      .sort((a, b) => b.count - a.count);
  }, [grievances]);

  const prioritySegments = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    grievances.forEach((g) => {
      const p = normalizePriority(g.priority);
      if (p === 'High') high += 1;
      else if (p === 'Low') low += 1;
      else medium += 1;
    });
    return [
      { key: 'High', label: 'High', count: high, color: '#713B3B' },
      { key: 'Medium', label: 'Medium', count: medium, color: '#A68B59' },
      { key: 'Low', label: 'Low', count: low, color: '#3B5E4C' },
    ];
  }, [grievances]);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          {user?.department?.name || 'Department'} Intelligence
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          Department Analytics
        </h1>
        <p className="text-sm text-[#585751] mt-1">
          Resolution velocity, status distribution, and priority mix scoped exclusively to your department.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Computing department analytics..." rows={5} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6">
              <h2 className="font-heading text-base font-semibold text-[#242725] mb-4">
                Status Lifecycle Distribution
              </h2>
              <StatusPieChart data={statusDistribution} />
            </div>

            <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6">
              <h2 className="font-heading text-base font-semibold text-[#242725] mb-4">
                Intake vs Resolution Trend
              </h2>
              <GrievanceTrendLineChart data={trendSeries} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-4">
              <h2 className="font-heading text-base font-semibold text-[#242725]">
                Priority Mix
              </h2>
              <SegmentedDistribution segments={prioritySegments} />
            </div>

            <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-4">
              <h2 className="font-heading text-base font-semibold text-[#242725]">
                Category Breakdown
              </h2>
              <HorizontalBarList items={categoryBreakdown} />
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
