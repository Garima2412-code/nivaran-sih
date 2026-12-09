import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Plus, ArrowRight, AlertCircle } from 'lucide-react';
import Button from '../../components/common/Button';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import { inputBaseClass } from '../../components/common/FormField';
import { useLanguage } from '../../context/LanguageContext';
import { getMyGrievances } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { formatDate, GRIEVANCE_LIFECYCLE, normalizePriority } from '../../utils/grievanceHelpers';
import { translateApiError } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function MyGrievancesPage() {
  const { language, t } = useLanguage();
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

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
        if (active) setError(extractApiError(err, 'Unable to load grievances.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grievances.filter((g) => {
      if (statusFilter && g.status !== statusFilter) return false;
      if (priorityFilter && normalizePriority(g.priority) !== priorityFilter) return false;
      if (!q) return true;
      return (
        g.grievanceId?.toLowerCase().includes(q) ||
        g.title?.toLowerCase().includes(q) ||
        g.category?.toLowerCase().includes(q) ||
        g.department?.name?.toLowerCase().includes(q)
      );
    });
  }, [grievances, search, statusFilter, priorityFilter]);

  const translatedError = translateApiError(error, language);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CFC2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            {t('citizen.myGrievances.eyebrow')}
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            {t('citizen.myGrievances.heading')}
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            {t('citizen.myGrievances.subtitle')}
          </p>
        </div>

        <Link to="/citizen/lodge">
          <Button variant="primary" size="md">
            <Plus className="w-4 h-4" />
            <span>{t('citizen.myGrievances.newBtn')}</span>
          </Button>
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 border border-[#D6CFC2] bg-[#FAF8F4] p-4">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label={t('citizen.myGrievances.searchAria')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('citizen.myGrievances.searchPlaceholder')}
            className={`${inputBaseClass} pl-10`}
          />
        </div>
        <div className="md:col-span-3">
          <select
            aria-label={t('citizen.myGrievances.statusAria')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">{t('citizen.myGrievances.allStatuses')}</option>
            {GRIEVANCE_LIFECYCLE.map((stage) => (
              <option key={stage.key} value={stage.key}>
                {t(`common.status.${stage.key}`) !== `common.status.${stage.key}`
                  ? t(`common.status.${stage.key}`)
                  : t(`common.statuses.${stage.key}`) !== `common.statuses.${stage.key}`
                    ? t(`common.statuses.${stage.key}`)
                    : stage.label}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            aria-label={t('citizen.myGrievances.priorityAria')}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">{t('citizen.myGrievances.allPriorities')}</option>
            <option value="High">{t('common.priority.High')}</option>
            <option value="Medium">{t('common.priority.Medium')}</option>
            <option value="Low">{t('common.priority.Low')}</option>
          </select>
        </div>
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
        <LoadingState label={t('citizen.myGrievances.loading')} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={
            grievances.length === 0
              ? t('citizen.myGrievances.emptyTitleNone')
              : t('citizen.myGrievances.emptyTitleFiltered')
          }
          description={
            grievances.length === 0
              ? t('citizen.myGrievances.emptyDescNone')
              : t('citizen.myGrievances.emptyDescFiltered')
          }
          action={
            grievances.length === 0 ? (
              <Link to="/citizen/lodge">
                <Button variant="primary" size="md">
                  {t('citizen.myGrievances.lodgeBtn')}
                </Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setPriorityFilter('');
                }}
              >
                {t('citizen.myGrievances.resetFiltersBtn')}
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                <th className="py-3 px-4 font-semibold">{t('citizen.myGrievances.colId')}</th>
                <th className="py-3 px-4 font-semibold">{t('citizen.myGrievances.colTitle')}</th>
                <th className="py-3 px-4 font-semibold">{t('citizen.myGrievances.colCategory')}</th>
                <th className="py-3 px-4 font-semibold">{t('citizen.myGrievances.colDepartment')}</th>
                <th className="py-3 px-4 font-semibold">{t('citizen.myGrievances.colDate')}</th>
                <th className="py-3 px-4 font-semibold">{t('citizen.myGrievances.colPriority')}</th>
                <th className="py-3 px-4 font-semibold">{t('citizen.myGrievances.colStatus')}</th>
                <th className="py-3 px-4 font-semibold text-right">{t('citizen.myGrievances.colDetails')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3D9]">
              {filtered.map((g) => (
                <tr key={g._id} className="hover:bg-[#F6F3EC] transition-colors">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] whitespace-nowrap">
                    {g.grievanceId}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#242725] max-w-xs">
                    {g.title}
                  </td>
                  <td className="py-3.5 px-4 text-[#585751] whitespace-nowrap">
                    {g.category || t('common.uncategorized')}
                  </td>
                  <td className="py-3.5 px-4 text-[#585751]">
                    {g.department?.name || t('common.pendingRouting')}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#585751] whitespace-nowrap">
                    {formatDate(g.createdAt, language)}
                  </td>
                  <td className="py-3.5 px-4">
                    <PriorityBadge priority={g.priority} />
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={g.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <Link
                      to={`/citizen/grievances/${g._id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#713B3B] hover:underline"
                    >
                      <span>{t('citizen.myGrievances.viewLink')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
