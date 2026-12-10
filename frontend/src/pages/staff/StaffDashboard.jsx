import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Layers,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { PriorityBadge, SlaRiskIndicator, StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import {
  HorizontalBarList,
  SegmentedDistribution,
  DepartmentBarChart,
  StatusPieChart,
  GrievanceTrendLineChart,
} from '../../components/charts/EditorialCharts';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getAllGrievances } from '../../services/grievanceService';
import { getAtRiskGrievances, recalculateSlaRisk } from '../../services/slaService';
import { extractApiError } from '../../services/api';
import { formatDate, normalizePriority } from '../../utils/grievanceHelpers';
import { translateApiError } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function StaffDashboard() {
  const { user, isAdmin } = useAuth();
  const { language, t } = useLanguage();
  const [grievances, setGrievances] = useState([]);
  const [atRiskData, setAtRiskData] = useState({ threshold: 0.7, count: 0, grievances: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [recalculating, setRecalculating] = useState(false);
  const [recalcStats, setRecalcStats] = useState(null);
  const [dateRange, setDateRange] = useState('all'); // 'all' | '7d' | '30d' | '90d'
  const [nowTimestamp] = useState(() => Date.now());

  const loadDashboard = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const [allList, slaRes] = await Promise.all([
        getAllGrievances(),
        getAtRiskGrievances(0.7),
      ]);
      setGrievances(Array.isArray(allList) ? allList : []);
      setAtRiskData(slaRes || { threshold: 0.7, count: 0, grievances: [] });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load command center data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getAllGrievances(), getAtRiskGrievances(0.7)])
      .then(([allList, slaRes]) => {
        if (!active) return;
        setGrievances(Array.isArray(allList) ? allList : []);
        setAtRiskData(slaRes || { threshold: 0.7, count: 0, grievances: [] });
        setError('');
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load command center data.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRecalculateSla = async () => {
    setRecalculating(true);
    setRecalcStats(null);
    try {
      const res = await recalculateSlaRisk();
      setRecalcStats({
        checked: res.checked,
        updated: res.updated,
        escalated: res.escalated,
      });
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Failed to recalculate SLA risk.'));
    } finally {
      setRecalculating(false);
    }
  };

  const filteredGrievances = useMemo(() => {
    if (dateRange === 'all') return grievances;
    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
    const cutoff = nowTimestamp - days * 24 * 60 * 60 * 1000;
    return grievances.filter((g) => {
      const ts = new Date(g.createdAt).getTime();
      return !Number.isNaN(ts) && ts >= cutoff;
    });
  }, [grievances, dateRange, nowTimestamp]);

  const metrics = useMemo(() => {
    const total = filteredGrievances.length;
    const pending = filteredGrievances.filter((g) => ['SUBMITTED', 'ASSIGNED'].includes(g.status)).length;
    const inProgress = filteredGrievances.filter((g) => g.status === 'IN_PROGRESS').length;
    const resolved = filteredGrievances.filter((g) => ['RESOLVED', 'CLOSED'].includes(g.status)).length;
    const overdue = filteredGrievances.filter(
      (g) => !['RESOLVED', 'CLOSED'].includes(g.status) && (g.slaRiskScore || 0) >= 1
    ).length;
    const withinSlaRate = total > 0 ? Math.round(((total - overdue) / total) * 100) : 100;
    const avgSlaRisk =
      total > 0
        ? Math.round(
            (filteredGrievances.reduce((acc, g) => acc + (Number(g.slaRiskScore) || 0), 0) / total) *
              100
          )
        : 0;
    return { total, pending, inProgress, resolved, overdue, withinSlaRate, avgSlaRisk };
  }, [filteredGrievances]);

  const departmentBreakdown = useMemo(() => {
    const counts = new Map();
    const fallbackName = t('common.unassignedPending');
    filteredGrievances.forEach((g) => {
      const name = g.department?.name || fallbackName;
      counts.set(name, (counts.get(name) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, name: label, count, tone: 'bg-[#713B3B]' }))
      .sort((a, b) => b.count - a.count);
  }, [filteredGrievances, t]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map();
    const fallbackCat = t('common.uncategorized');
    filteredGrievances.forEach((g) => {
      const cat = g.category || fallbackCat;
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count, tone: 'bg-[#B56E55]' }))
      .sort((a, b) => b.count - a.count);
  }, [filteredGrievances, t]);

  const statusDistribution = useMemo(() => {
    const counts = {
      SUBMITTED: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CLOSED: 0,
    };
    filteredGrievances.forEach((g) => {
      if (counts[g.status] !== undefined) counts[g.status] += 1;
    });
    return [
      { key: 'SUBMITTED', name: t('common.status.SUBMITTED'), value: counts.SUBMITTED, color: '#77766F' },
      { key: 'ASSIGNED', name: t('common.status.ASSIGNED'), value: counts.ASSIGNED, color: '#A68B59' },
      { key: 'IN_PROGRESS', name: t('common.status.IN_PROGRESS'), value: counts.IN_PROGRESS, color: '#B56E55' },
      { key: 'RESOLVED', name: t('common.status.RESOLVED'), value: counts.RESOLVED, color: '#2E5945' },
      { key: 'CLOSED', name: t('common.status.CLOSED'), value: counts.CLOSED, color: '#242725' },
    ];
  }, [filteredGrievances, t]);

  const trendSeries = useMemo(() => {
    const buckets = new Map();
    filteredGrievances.forEach((g) => {
      if (!g.createdAt) return;
      const d = new Date(g.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = d.toISOString().slice(0, 10);
      const entry = buckets.get(key) || { rawDate: key, lodged: 0, resolved: 0 };
      entry.lodged += 1;
      if (['RESOLVED', 'CLOSED'].includes(g.status)) {
        entry.resolved += 1;
      }
      buckets.set(key, entry);
    });
    return Array.from(buckets.values())
      .sort((a, b) => a.rawDate.localeCompare(b.rawDate))
      .map((item) => ({
        date: formatDate(item.rawDate, language),
        lodged: item.lodged,
        resolved: item.resolved,
      }));
  }, [filteredGrievances, language]);

  const prioritySegments = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    filteredGrievances.forEach((g) => {
      const p = normalizePriority(g.priority);
      if (p === 'High') high += 1;
      else if (p === 'Low') low += 1;
      else medium += 1;
    });
    return [
      { key: 'High', label: t('common.priority.High'), count: high, color: '#713B3B' },
      { key: 'Medium', label: t('common.priority.Medium'), count: medium, color: '#A68B59' },
      { key: 'Low', label: t('common.priority.Low'), count: low, color: '#3B5E4C' },
    ];
  }, [filteredGrievances, t]);

  const duplicateClusters = useMemo(() => {
    return grievances.filter(
      (g) => Array.isArray(g.duplicateOf) && g.duplicateOf.length > 0
    );
  }, [grievances]);

  const recentActivity = grievances.slice(0, 6);
  const translatedError = translateApiError(error, language);
  const roleLabel = user?.role ? t(`common.roles.${user.role}`) : '';
  const thresholdPct = Math.round((atRiskData.threshold || 0.7) * 100);

  return (
    <motion.div {...pageTransition} className="space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CFC2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            {isAdmin ? t('staff.dashboard.adminEyebrow') : t('staff.dashboard.officerEyebrow')}
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            {t('staff.dashboard.heading')}
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            {t('staff.dashboard.subtitle', { name: user?.name || '', role: roleLabel })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              loading={recalculating}
              onClick={handleRecalculateSla}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${recalculating ? 'animate-spin' : ''}`} />
              <span>
                {recalculating
                  ? t('staff.dashboard.recalculatingBtn')
                  : t('staff.dashboard.recalcBtn')}
              </span>
            </Button>
          )}
          <Link to="/staff/grievances">
            <Button variant="primary" size="sm">
              <span>{t('staff.dashboard.manageQueueBtn')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {recalcStats && (
        <div className="border border-[#B6D0BF] bg-[#E2ECE5]/55 px-4 py-3 text-sm text-[#2B533F] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t('staff.dashboard.recalcSummary', recalcStats)}</span>
        </div>
      )}

      {translatedError && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{translatedError}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label={t('staff.dashboard.loading')} rows={5} />
      ) : (
        <>
          {/* 5-Metric Typographic Ledger */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-y border-[#D6CFC2] bg-[#FAF8F4] divide-y lg:divide-y-0 lg:divide-x divide-[#D6CFC2]">
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#585751] font-semibold">
                {t('staff.dashboard.statTotal')}
              </p>
              <p className="font-heading text-3xl font-semibold text-[#242725] tabular-nums mt-2">
                {metrics.total}
              </p>
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#585751] font-semibold">
                {t('staff.dashboard.statPending')}
              </p>
              <p className="font-heading text-3xl font-semibold text-[#A68B59] tabular-nums mt-2">
                {metrics.pending}
              </p>
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#585751] font-semibold">
                {t('staff.dashboard.statInProgress')}
              </p>
              <p className="font-heading text-3xl font-semibold text-[#B56E55] tabular-nums mt-2">
                {metrics.inProgress}
              </p>
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#585751] font-semibold">
                {t('staff.dashboard.statResolved')}
              </p>
              <p className="font-heading text-3xl font-semibold text-[#2E5945] tabular-nums mt-2">
                {metrics.resolved}
              </p>
            </div>
            <div className="p-5 col-span-2 sm:col-span-1">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#713B3B] font-semibold">
                {t('staff.dashboard.statOverdue')}
              </p>
              <p className="font-heading text-3xl font-semibold text-[#713B3B] tabular-nums mt-2">
                {metrics.overdue}
              </p>
              <p className="text-[11px] text-[#585751] mt-0.5">
                {t('staff.dashboard.aboveRiskCount', {
                  count: atRiskData.count,
                  pct: thresholdPct,
                })}
              </p>
            </div>
          </div>

          {/* Date Filter & SLA Performance Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#D6CFC2] bg-[#FAF8F4] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#585751] mr-1">
                {t('staff.dashboard.periodLabel')}
              </span>
              {[
                { key: 'all', label: t('staff.dashboard.periodAll') },
                { key: '7d', label: t('staff.dashboard.period7d') },
                { key: '30d', label: t('staff.dashboard.period30d') },
                { key: '90d', label: t('staff.dashboard.period90d') },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDateRange(opt.key)}
                  className={`px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                    dateRange === opt.key
                      ? 'bg-[#242725] text-[#F6F3EC] border-[#242725]'
                      : 'bg-[#FFFFFF] text-[#242725] border-[#C9C1B2] hover:border-[#242725]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#585751]">
              <span>
                {t('staff.dashboard.withinSlaLabel')}{' '}
                <strong className="text-[#2E5945]">{metrics.withinSlaRate}%</strong>
              </span>
              <span>
                {t('staff.dashboard.avgSlaRiskLabel')}{' '}
                <strong className="text-[#713B3B]">{metrics.avgSlaRisk}%</strong>
              </span>
            </div>
          </div>

          {/* Charts Row 1: Department Bar + Status Doughnut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <DepartmentBarChart
                title={t('staff.dashboard.deptChartTitle')}
                subtitle={t('staff.dashboard.deptChartSubtitle')}
                data={departmentBreakdown}
              />
            </div>
            <div className="lg:col-span-5">
              <StatusPieChart
                title={t('staff.dashboard.statusChartTitle')}
                subtitle={t('staff.dashboard.statusChartSubtitle')}
                data={statusDistribution}
              />
            </div>
          </div>

          {/* Charts Row 2: Trends Line Chart + Issue Types & Priority */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <GrievanceTrendLineChart
                title={t('staff.dashboard.trendChartTitle')}
                subtitle={t('staff.dashboard.trendChartSubtitle')}
                data={trendSeries}
              />
            </div>
            <div className="lg:col-span-5 space-y-6">
              <HorizontalBarList
                title={t('staff.dashboard.catChartTitle')}
                subtitle={t('staff.dashboard.catChartSubtitle')}
                items={categoryBreakdown}
              />
              <SegmentedDistribution
                title={t('staff.dashboard.priorityChartTitle')}
                subtitle={t('staff.dashboard.priorityChartSubtitle')}
                segments={prioritySegments}
                total={metrics.total}
              />
            </div>
          </div>

          {/* SLA Alerts & Duplicate Clusters */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* SLA Approaching Deadline Queue */}
            <section className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#713B3B]" />
                  <h2 className="font-heading text-lg font-semibold text-[#242725]">
                    {t('staff.dashboard.slaQueueHeading')}
                  </h2>
                </div>
                <span className="text-xs font-mono text-[#585751]">
                  {t('staff.dashboard.slaThreshold', { pct: thresholdPct })}
                </span>
              </div>

              {atRiskData.grievances.length === 0 ? (
                <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 text-sm text-[#585751]">
                  {t('staff.dashboard.slaEmpty', { pct: thresholdPct })}
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                        <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colReference')}</th>
                        <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colIssueDept')}</th>
                        <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colSlaRisk')}</th>
                        <th className="py-3 px-4 font-semibold text-right">{t('staff.dashboard.colAction')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E3D9]">
                      {atRiskData.grievances.map((g) => (
                        <tr key={g._id} className="hover:bg-[#F6F3EC] transition-colors">
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] whitespace-nowrap">
                            {g.grievanceId}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[#242725]">{g.title}</p>
                            <p className="text-xs text-[#585751]">
                              {g.department?.name || t('common.unassigned')} ·{' '}
                              {t('staff.dashboard.slaHoursLabel', {
                                hours: g.department?.slaHours || 72,
                              })}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <SlaRiskIndicator score={g.slaRiskScore} />
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <Link
                              to={`/staff/grievances/${g._id}`}
                              className="text-xs font-semibold text-[#713B3B] hover:underline"
                            >
                              {t('staff.dashboard.openLink')}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Potential Duplicate Clusters */}
            <section className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#713B3B]" />
                <h2 className="font-heading text-lg font-semibold text-[#242725]">
                  {t('staff.dashboard.duplicatesHeading', { count: duplicateClusters.length })}
                </h2>
              </div>

              <div className="border border-[#D6CFC2] bg-[#FAF8F4] divide-y divide-[#E8E3D9]">
                {duplicateClusters.length === 0 ? (
                  <p className="p-5 text-sm text-[#585751]">
                    {t('staff.dashboard.duplicatesEmpty')}
                  </p>
                ) : (
                  duplicateClusters.slice(0, 5).map((g) => (
                    <Link
                      key={g._id}
                      to={`/staff/grievances/${g._id}`}
                      className="block p-4 hover:bg-[#F6F3EC] transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#713B3B]">
                          {g.grievanceId}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 bg-[#E8E3D9] text-[#242725]">
                          {g.duplicateOf.length === 1
                            ? t('staff.dashboard.linkedReportSingular', {
                                count: g.duplicateOf.length,
                              })
                            : t('staff.dashboard.linkedReportPlural', {
                                count: g.duplicateOf.length,
                              })}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#242725]">{g.title}</p>
                      <p className="text-xs text-[#585751]">
                        {g.location?.address || g.category} ·{' '}
                        {t('staff.dashboard.reportedBy', {
                          name: g.citizen?.name || t('common.citizenFallback'),
                        })}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Recent Activity Ledger */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-semibold text-[#242725]">
                {t('staff.dashboard.recentHeading')}
              </h2>
              <Link
                to="/staff/grievances"
                className="text-xs font-semibold text-[#713B3B] hover:underline inline-flex items-center gap-1"
              >
                <span>{t('staff.dashboard.openFullQueue')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                    <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colReference')}</th>
                    <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colTitleCitizen')}</th>
                    <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colDepartment')}</th>
                    <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colPriority')}</th>
                    <th className="py-3 px-4 font-semibold">{t('staff.dashboard.colStatus')}</th>
                    <th className="py-3 px-4 font-semibold text-right">{t('staff.dashboard.colDate')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3D9]">
                  {recentActivity.map((g) => (
                    <tr key={g._id} className="hover:bg-[#F6F3EC] transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] whitespace-nowrap">
                        <Link to={`/staff/grievances/${g._id}`} className="hover:underline">
                          {g.grievanceId}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/staff/grievances/${g._id}`}
                          className="font-medium text-[#242725] hover:text-[#713B3B] block"
                        >
                          {g.title}
                        </Link>
                        <span className="text-xs text-[#585751]">
                          {g.citizen?.name || t('common.citizenFallback')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#585751]">
                        {g.department?.name || t('common.pendingRouting')}
                      </td>
                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={g.priority} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={g.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-[#585751] whitespace-nowrap">
                        {formatDate(g.createdAt, language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </motion.div>
  );
}
