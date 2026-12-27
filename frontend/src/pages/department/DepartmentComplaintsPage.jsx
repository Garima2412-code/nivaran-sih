import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import Button from '../../components/common/Button';
import {
  PriorityBadge,
  SlaRiskIndicator,
  StatusBadge,
  ImageVerificationBadge,
} from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import { inputBaseClass } from '../../components/common/FormField';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getAllGrievances, updateGrievanceStatus } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { formatDate, GRIEVANCE_LIFECYCLE } from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

const ALLOWED_TRANSITIONS = {
  SUBMITTED: ['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS'],
  ASSIGNED: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED'],
  IN_PROGRESS: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['RESOLVED', 'CLOSED', 'IN_PROGRESS'],
  CLOSED: ['CLOSED'],
};

const MODE_META = {
  all: {
    title: 'My Department Complaints',
    subtitle: 'All civic grievances routed or assigned to your department.',
  },
  pending: {
    title: 'Pending & Active Complaints',
    subtitle: 'Grievances currently awaiting action or in progress within your department.',
  },
  'high-priority': {
    title: 'High Priority Complaints',
    subtitle: 'Urgent grievances requiring immediate departmental attention.',
  },
  resolved: {
    title: 'Resolved & Closed Complaints',
    subtitle: 'Completed departmental resolutions and archived records.',
  },
};

export default function DepartmentComplaintsPage({ mode = 'all' }) {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');

  const loadComplaints = useCallback(async () => {
    setError('');
    try {
      const list = await getAllGrievances();
      setGrievances(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load department complaints.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleStatusChange = async (grievanceId, nextStatus) => {
    setUpdatingId(grievanceId);
    setError('');
    setSuccessMsg('');
    try {
      const updated = await updateGrievanceStatus(grievanceId, { status: nextStatus });
      setGrievances((prev) =>
        prev.map((item) => (item._id === grievanceId ? { ...item, ...updated } : item))
      );
      setSuccessMsg(`Status updated to ${t(`common.status.${nextStatus}`)}.`);
      await loadComplaints();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grievances.filter((g) => {
      if (mode === 'pending' && !['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS'].includes(g.status)) {
        return false;
      }
      if (mode === 'high-priority' && g.priority !== 'High') {
        return false;
      }
      if (mode === 'resolved' && !['RESOLVED', 'CLOSED'].includes(g.status)) {
        return false;
      }
      if (statusFilter && g.status !== statusFilter) return false;
      if (priorityFilter && g.priority !== priorityFilter) return false;
      if (dateFrom && g.createdAt && new Date(g.createdAt) < new Date(dateFrom)) {
        return false;
      }
      if (!q) return true;
      return (
        g.grievanceId?.toLowerCase().includes(q) ||
        g.title?.toLowerCase().includes(q) ||
        g.citizen?.name?.toLowerCase().includes(q) ||
        g.location?.address?.toLowerCase().includes(q)
      );
    });
  }, [grievances, mode, statusFilter, priorityFilter, dateFrom, search]);

  const meta = MODE_META[mode] || MODE_META.all;

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          {user?.department?.name || 'Department Queue'}
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          {meta.title}
        </h1>
        <p className="text-sm text-[#585751] mt-1">{meta.subtitle}</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 border border-[#D6CFC2] bg-[#FAF8F4] p-4">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, title, citizen, or location..."
            className={`${inputBaseClass} pl-10`}
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Statuses</option>
            {GRIEVANCE_LIFECYCLE.map((s) => (
              <option key={s.key} value={s.key}>
                {t(`common.status.${s.key}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <div className="lg:col-span-3">
          <input
            type="date"
            aria-label="Filter from date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className={inputBaseClass}
          />
        </div>
      </div>

      {successMsg && (
        <div
          role="status"
          className="border border-[#B6D0BF] bg-[#E2ECE5]/70 px-4 py-3 text-sm text-[#2B533F] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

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
        <LoadingState label="Loading department complaints..." rows={5} />
      ) : visibleRows.length === 0 ? (
        <EmptyState
          title="No matching complaints"
          description="No grievances in your department match the selected filters."
          action={
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setPriorityFilter('');
                setDateFrom('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                <th className="py-3 px-4 font-semibold">Reference</th>
                <th className="py-3 px-4 font-semibold">Complaint &amp; Citizen</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">SLA Risk</th>
                <th className="py-3 px-4 font-semibold">Status Transition</th>
                <th className="py-3 px-4 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3D9]">
              {visibleRows.map((g) => {
                const allowed = ALLOWED_TRANSITIONS[g.status] || [g.status];
                return (
                  <tr key={g._id} className="hover:bg-[#F6F3EC] transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] whitespace-nowrap">
                      {g.grievanceId}
                      <span className="block text-[10px] font-normal text-[#77766F] mt-0.5">
                        {formatDate(g.createdAt, language)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <p className="font-medium text-[#242725]">{g.title}</p>
                      <p className="text-xs text-[#585751]">
                        {g.citizen?.name || 'Citizen'}
                        {g.location?.address ? ` · ${g.location.address}` : ''}
                      </p>
                      {g.attachments?.[0]?.verification?.status && (
                        <div className="mt-1">
                          <ImageVerificationBadge status={g.attachments[0].verification.status} />
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <PriorityBadge priority={g.priority} />
                    </td>
                    <td className="py-3.5 px-4">
                      <SlaRiskIndicator score={g.slaRiskScore} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={g.status} />
                        <select
                          value={g.status}
                          disabled={updatingId === g._id || g.status === 'CLOSED'}
                          onChange={(e) => handleStatusChange(g._id, e.target.value)}
                          className="border border-[#C9C1B2] bg-white px-2 py-1 text-xs text-[#242725] focus:border-[#713B3B] focus:outline-none disabled:opacity-50"
                        >
                          {GRIEVANCE_LIFECYCLE.map((s) => (
                            <option
                              key={s.key}
                              value={s.key}
                              disabled={!allowed.includes(s.key)}
                            >
                              {t(`common.status.${s.key}`)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/department/grievances/${g._id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#713B3B] hover:underline"
                      >
                        <span>Inspect &amp; Remarks</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
