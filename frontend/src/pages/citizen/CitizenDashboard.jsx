import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Plus, Bell, AlertCircle } from 'lucide-react';
import Button from '../../components/common/Button';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getMyGrievances } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { deriveNotificationsFromGrievances, formatDate } from '../../utils/grievanceHelpers';
import { translateApiError } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getMyGrievances()
      .then((data) => {
        if (active) {
          setGrievances(Array.isArray(data) ? data : []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load your grievances.'));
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
    return { total, pending, inProgress, resolved };
  }, [grievances]);

  const notifications = useMemo(
    () => deriveNotificationsFromGrievances(grievances, language).slice(0, 5),
    [grievances, language]
  );

  const recentGrievances = grievances.slice(0, 6);
  const translatedError = translateApiError(error, language);

  return (
    <motion.div {...pageTransition} className="space-y-10">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CFC2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            {t('citizen.dashboard.eyebrow')}
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            {t('citizen.dashboard.welcome', { name: user?.name || '' })}
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            {t('citizen.dashboard.subtitle')}
          </p>
        </div>

        <Link to="/citizen/lodge" className="shrink-0">
          <Button variant="primary" size="md">
            <Plus className="w-4 h-4" />
            <span>{t('citizen.dashboard.lodgeBtn')}</span>
          </Button>
        </Link>
      </div>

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
        <LoadingState label={t('citizen.dashboard.loading')} />
      ) : (
        <>
          {/* Typographic Summary Strip (No repetitive boxed cards) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#D6CFC2] bg-[#FAF8F4] divide-y lg:divide-y-0 lg:divide-x divide-[#D6CFC2]">
            <div className="p-5 sm:p-6">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                {t('citizen.dashboard.statTotal')}
              </p>
              <p className="font-heading text-3xl sm:text-4xl font-semibold text-[#242725] tabular-nums mt-2">
                {stats.total}
              </p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                {t('citizen.dashboard.statPending')}
              </p>
              <p className="font-heading text-3xl sm:text-4xl font-semibold text-[#A68B59] tabular-nums mt-2">
                {stats.pending}
              </p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                {t('citizen.dashboard.statInProgress')}
              </p>
              <p className="font-heading text-3xl sm:text-4xl font-semibold text-[#B56E55] tabular-nums mt-2">
                {stats.inProgress}
              </p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#585751] font-semibold">
                {t('citizen.dashboard.statResolved')}
              </p>
              <p className="font-heading text-3xl sm:text-4xl font-semibold text-[#2E5945] tabular-nums mt-2">
                {stats.resolved}
              </p>
            </div>
          </div>

          {/* Asymmetric Split: Recent Ledger + Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Recent Grievance Activity */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold text-[#242725]">
                  {t('citizen.dashboard.recentTitle')}
                </h2>
                <Link
                  to="/citizen/grievances"
                  className="text-xs font-medium text-[#713B3B] hover:underline inline-flex items-center gap-1"
                >
                  <span>{t('citizen.dashboard.viewAll')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentGrievances.length === 0 ? (
                <EmptyState
                  title={t('citizen.dashboard.emptyTitle')}
                  description={t('citizen.dashboard.emptyDesc')}
                  action={
                    <Link to="/citizen/lodge">
                      <Button variant="primary" size="md">
                        {t('citizen.dashboard.emptyBtn')}
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                        <th className="py-3 px-4 font-semibold">{t('citizen.dashboard.colReference')}</th>
                        <th className="py-3 px-4 font-semibold">{t('citizen.dashboard.colIssue')}</th>
                        <th className="py-3 px-4 font-semibold">{t('citizen.dashboard.colPriority')}</th>
                        <th className="py-3 px-4 font-semibold">{t('citizen.dashboard.colStatus')}</th>
                        <th className="py-3 px-4 font-semibold text-right">{t('citizen.dashboard.colFiled')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E3D9]">
                      {recentGrievances.map((g) => (
                        <tr key={g._id} className="hover:bg-[#F6F3EC] transition-colors">
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] whitespace-nowrap">
                            <Link to={`/citizen/grievances/${g._id}`} className="hover:underline">
                              {g.grievanceId}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4">
                            <Link
                              to={`/citizen/grievances/${g._id}`}
                              className="font-medium text-[#242725] hover:text-[#713B3B] block"
                            >
                              {g.title}
                            </Link>
                            <span className="text-xs text-[#585751]">
                              {g.department?.name || g.category || t('common.pendingRouting')}
                            </span>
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
              )}
            </div>

            {/* Important Notifications Feed */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold text-[#242725] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#713B3B]" />
                  <span>{t('citizen.dashboard.updatesTitle')}</span>
                </h2>
                <Link
                  to="/citizen/notifications"
                  className="text-xs font-medium text-[#713B3B] hover:underline"
                >
                  {t('citizen.dashboard.allUpdates')}
                </Link>
              </div>

              <div className="border border-[#D6CFC2] bg-[#FAF8F4] divide-y divide-[#E8E3D9]">
                {notifications.length === 0 ? (
                  <p className="p-5 text-sm text-[#585751]">
                    {t('citizen.dashboard.updatesEmpty')}
                  </p>
                ) : (
                  notifications.map((item) => (
                    <Link
                      key={item.id}
                      to={`/citizen/grievances/${item.grievanceMongoId}`}
                      className="block p-4 hover:bg-[#F6F3EC] transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#713B3B]">
                          {item.grievanceId}
                        </span>
                        <span className="text-[11px] font-mono text-[#77766F]">
                          {formatDate(item.timestamp, language)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#242725]">{item.title}</p>
                      <p className="text-xs text-[#585751] leading-relaxed">{item.message}</p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
