import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  Newspaper,
  ExternalLink,
  Clock,
} from 'lucide-react';
import Button from '../../components/common/Button';
import {
  PriorityBadge,
  SlaRiskIndicator,
  StatusBadge,
} from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getAllGrievances } from '../../services/grievanceService';
import { getDepartmentNews } from '../../services/newsService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/grievanceHelpers';
import { getDepartmentDomainConfig } from '../../utils/departmentConfig';
import { pageTransition } from '../../utils/motion';

export default function DepartmentDashboard() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [grievances, setGrievances] = useState([]);
  const [newsData, setNewsData] = useState({ articles: [], isDemoFallback: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const department = user?.department;
  const domainConfig = useMemo(() => getDepartmentDomainConfig(department), [department]);

  useEffect(() => {
    let active = true;
    Promise.all([getAllGrievances(), getDepartmentNews()])
      .then(([gList, newsRes]) => {
        if (!active) return;
        setGrievances(Array.isArray(gList) ? gList : []);
        setNewsData(newsRes || { articles: [], isDemoFallback: false });
        setError('');
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load department dashboard.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = grievances.length;
    const pending = grievances.filter((g) => ['SUBMITTED', 'ASSIGNED'].includes(g.status)).length;
    const inProgress = grievances.filter((g) => g.status === 'IN_PROGRESS').length;
    const resolved = grievances.filter((g) => ['RESOLVED', 'CLOSED'].includes(g.status)).length;
    const highPriority = grievances.filter(
      (g) => g.priority === 'High' && !['RESOLVED', 'CLOSED'].includes(g.status)
    ).length;
    const atRisk = grievances.filter(
      (g) => !['RESOLVED', 'CLOSED'].includes(g.status) && (g.slaRiskScore || 0) >= 0.7
    );
    return { total, pending, inProgress, resolved, highPriority, atRisk };
  }, [grievances]);

  const domainMetrics = useMemo(
    () =>
      domainConfig.metrics.map((m) => ({
        label: m.label,
        count: grievances.filter(m.match).length,
      })),
    [domainConfig, grievances]
  );

  const recentComplaints = grievances.slice(0, 6);

  return (
    <motion.div {...pageTransition} className="space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CFC2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            {domainConfig.eyebrow}
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            {department?.name || 'Department'} Dashboard
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            {domainConfig.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-[#585751] border border-[#D6CFC2] bg-[#FAF8F4] px-3.5 py-2">
          <Clock className="w-3.5 h-3.5 text-[#713B3B]" />
          <span>SLA Window: {department?.slaHours || 72} hrs</span>
        </div>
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
        <LoadingState label="Loading department workspace..." rows={5} />
      ) : (
        <>
          {/* Primary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 border-y border-[#D6CFC2] bg-[#FAF8F4] divide-y lg:divide-y-0 lg:divide-x divide-[#D6CFC2]">
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                Total Assigned
              </p>
              <p className="font-heading text-3xl font-semibold text-[#242725] tabular-nums mt-2">
                {stats.total}
              </p>
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                Pending Action
              </p>
              <p className="font-heading text-3xl font-semibold text-[#A68B59] tabular-nums mt-2">
                {stats.pending}
              </p>
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                In Progress
              </p>
              <p className="font-heading text-3xl font-semibold text-[#B56E55] tabular-nums mt-2">
                {stats.inProgress}
              </p>
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                Resolved / Closed
              </p>
              <p className="font-heading text-3xl font-semibold text-[#2E5945] tabular-nums mt-2">
                {stats.resolved}
              </p>
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                High Priority Open
              </p>
              <p className="font-heading text-3xl font-semibold text-[#713B3B] tabular-nums mt-2">
                {stats.highPriority}
              </p>
            </div>
          </div>

          {/* Department-Specific Breakdown */}
          <section className="space-y-4">
            <h2 className="font-heading text-lg font-semibold text-[#242725]">
              {domainConfig.breakdownHeading}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {domainMetrics.map((m) => (
                <div
                  key={m.label}
                  className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-1.5"
                >
                  <p className="text-xs font-medium text-[#585751]">{m.label}</p>
                  <p className="font-heading text-2xl font-semibold text-[#713B3B] tabular-nums">
                    {m.count}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* SLA At-Risk Watchlist */}
          {stats.atRisk.length > 0 && (
            <section className="border border-[#713B3B]/35 bg-[#713B3B]/5 p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-[#713B3B]">
                  <AlertTriangle className="w-4 h-4" />
                  <h2 className="font-heading text-base font-semibold">
                    SLA Deadline Watchlist ({stats.atRisk.length} complaints ≥ 70% SLA)
                  </h2>
                </div>
                <Link
                  to="/department/pending"
                  className="text-xs font-semibold text-[#713B3B] hover:underline"
                >
                  View Pending Queue →
                </Link>
              </div>
              <div className="divide-y divide-[#D6CFC2]">
                {stats.atRisk.slice(0, 4).map((g) => (
                  <div
                    key={g._id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#713B3B] mr-2">
                        {g.grievanceId}
                      </span>
                      <span className="font-medium text-[#242725]">{g.title}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <SlaRiskIndicator score={g.slaRiskScore} />
                      <Link
                        to={`/department/grievances/${g._id}`}
                        className="text-xs font-semibold text-[#713B3B] hover:underline"
                      >
                        Inspect
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recent Department Complaints + Government Updates */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold text-[#242725]">
                  Recent Department Complaints
                </h2>
                <Link
                  to="/department/complaints"
                  className="text-xs font-semibold text-[#713B3B] hover:underline inline-flex items-center gap-1"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentComplaints.length === 0 ? (
                <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 text-sm text-[#585751]">
                  No complaints are currently assigned to {department?.name || 'your department'}.
                </div>
              ) : (
                <div className="border border-[#D6CFC2] bg-[#FAF8F4] divide-y divide-[#E8E3D9]">
                  {recentComplaints.map((g) => (
                    <div
                      key={g._id}
                      className="p-4 flex items-start justify-between gap-4 hover:bg-[#F6F3EC] transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#713B3B]">
                            {g.grievanceId}
                          </span>
                          <StatusBadge status={g.status} />
                          <PriorityBadge priority={g.priority} />
                        </div>
                        <p className="font-medium text-sm text-[#242725] truncate">{g.title}</p>
                        <p className="text-xs text-[#585751]">
                          {g.citizen?.name || 'Citizen'} · {formatDate(g.createdAt, language)}
                        </p>
                      </div>
                      <Link
                        to={`/department/grievances/${g._id}`}
                        className="shrink-0 text-xs font-semibold text-[#713B3B] hover:underline inline-flex items-center gap-1 mt-1"
                      >
                        <span>Manage</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Department Updates & Government News */}
            <section className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-[#713B3B]" />
                  <h2 className="font-heading text-lg font-semibold text-[#242725]">
                    Department Updates &amp; News
                  </h2>
                </div>
                <Link
                  to="/department/updates"
                  className="text-xs font-semibold text-[#713B3B] hover:underline"
                >
                  All Updates →
                </Link>
              </div>

              <div className="border border-[#D6CFC2] bg-[#FAF8F4] divide-y divide-[#E8E3D9]">
                {newsData.isDemoFallback && (
                  <div className="px-4 py-2 bg-[#F2EBD9]/70 text-[11px] text-[#6B5427] font-medium">
                    Demonstration Data (Official Portal Reference Links)
                  </div>
                )}
                {(newsData.articles || []).slice(0, 3).map((article) => (
                  <div key={article.id} className="p-4 space-y-1.5">
                    <p className="text-[11px] font-mono text-[#77766F]">
                      {article.source} · {formatDate(article.publishedAt, language)}
                    </p>
                    <h3 className="text-sm font-semibold text-[#242725] leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-xs text-[#585751] line-clamp-2">{article.summary}</p>
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#713B3B] hover:underline pt-0.5"
                    >
                      <span>Read Official Notice</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </motion.div>
  );
}
