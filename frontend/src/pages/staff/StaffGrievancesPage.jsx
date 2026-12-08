import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ArrowRight, AlertCircle } from 'lucide-react';
import Button from '../../components/common/Button';
import { PriorityBadge, SlaRiskIndicator, StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import { inputBaseClass } from '../../components/common/FormField';
import {
  getAllGrievances,
  updateGrievanceStatus,
  assignGrievance,
} from '../../services/grievanceService';

import { getOfficers } from '../../services/userService';
import { getDepartments } from '../../services/departmentService';
import { extractApiError } from '../../services/api';
import { formatDate, GRIEVANCE_LIFECYCLE } from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

export default function StaffGrievancesPage() {
  const [grievances, setGrievances] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [assigningId, setAssigningId] = useState(null);
  const [selectedOfficers, setSelectedOfficers] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

  const [updatingId, setUpdatingId] = useState(null);

  const loadQueue = useCallback(async () => {
    setError('');
    try {
      const [gList, dList, oList] = await Promise.all([
  getAllGrievances({
    status: statusFilter || undefined,
    department: departmentFilter || undefined,
    priority: priorityFilter || undefined,
  }),
  getDepartments(),
  getOfficers(),
]);
      setGrievances(Array.isArray(gList) ? gList : []);
      setDepartments(Array.isArray(dList) ? dList : []);
      setOfficers(Array.isArray(oList) ? oList : []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load grievance queue.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, departmentFilter, priorityFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([
  getAllGrievances({
    status: statusFilter || undefined,
    department: departmentFilter || undefined,
    priority: priorityFilter || undefined,
  }),
  getDepartments(),
  getOfficers(),
])
  .then(([gList, dList, oList]) => {
    if (!active) return;
    setGrievances(Array.isArray(gList) ? gList : []);
    setDepartments(Array.isArray(dList) ? dList : []);
    setOfficers(Array.isArray(oList) ? oList : []);
    setError('');
  })
  .catch((err) => {
    if (active) setError(extractApiError(err, 'Unable to load grievance queue.'));
  })
  .finally(() => {
    if (active) setLoading(false);
  });
return () => {
  active = false;
};

  }, [statusFilter, departmentFilter, priorityFilter]);

  const handleQuickStatusChange = async (grievanceId, nextStatus) => {
    setUpdatingId(grievanceId);
    setError('');
    try {
      await updateGrievanceStatus(grievanceId, { status: nextStatus });
      await loadQueue();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update status.'));
    } finally {
      setUpdatingId(null);
    }
  };
  const handleAssignOfficer = async (grievanceId, officerId) => {
  if (!officerId) return;

  setAssigningId(grievanceId);
  setError('');

  try {
    await assignGrievance(grievanceId, officerId);
    await loadQueue();
  } catch (err) {
    setError(extractApiError(err, 'Unable to assign officer.'));
  } finally {
    setAssigningId(null);
  }
};

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return grievances;
    return grievances.filter(
      (g) =>
        g.grievanceId?.toLowerCase().includes(q) ||
        g.title?.toLowerCase().includes(q) ||
        g.citizen?.name?.toLowerCase().includes(q) ||
        g.category?.toLowerCase().includes(q)
    );
  }, [grievances, search]);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          Case Management
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          All Civic Grievances
        </h1>
        <p className="text-sm text-[#585751] mt-1">
          Filter by department, priority, or status and transition cases across the official lifecycle.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 border border-[#D6CFC2] bg-[#FAF8F4] p-4">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search grievances"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, citizen..."
            className={`${inputBaseClass} pl-10`}
          />
        </div>
        <div className="lg:col-span-3">
          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-3">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Statuses</option>
            {GRIEVANCE_LIFECYCLE.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-2">
          <select
            aria-label="Filter by priority"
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
        <LoadingState label="Fetching departmental grievance queue..." rows={6} />
      ) : visibleRows.length === 0 ? (
        <EmptyState
          title="No grievances match the current filters"
          description="Clear or adjust the status, department, or priority filters to view all cases."
          action={
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setDepartmentFilter('');
                setPriorityFilter('');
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
                <th className="py-3 px-4 font-semibold">Issue &amp; Citizen</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">Assigned Officer</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">SLA Risk</th>
                <th className="py-3 px-4 font-semibold">Quick Transition</th>
                <th className="py-3 px-4 font-semibold text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3D9]">
              {visibleRows.map((g) => (
                <tr key={g._id} className="hover:bg-[#F6F3EC] transition-colors">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] whitespace-nowrap">
                    {g.grievanceId}
                    <span className="block text-[10px] font-normal text-[#77766F] mt-0.5">
                      {formatDate(g.createdAt)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="font-medium text-[#242725]">{g.title}</p>
                    <p className="text-xs text-[#585751]">
                      {g.citizen?.name || 'Citizen'} · {g.category || 'Uncategorized'}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-[#585751] text-xs">
                    {g.department?.name || 'Pending routing'}
                  </td>
                  <td className="py-3.5 px-4">
  <div className="flex items-center gap-2">
    <select
      value={selectedOfficers[g._id] ?? g.assignedTo?._id ?? ''}
      onChange={(e) =>
        setSelectedOfficers((prev) => ({
          ...prev,
          [g._id]: e.target.value,
        }))
      }
      disabled={!g.department || assigningId === g._id}
      className="border border-[#C9C1B2] bg-white px-2 py-1 text-xs"
    >
      <option value="">Select officer</option>
      {officers
        .filter(
          (o) => String(o.department?._id) === String(g.department?._id)
        )
        .map((o) => (
          <option key={o._id} value={o._id}>
            {o.name}
          </option>
        ))}
    </select>

    <button
      type="button"
      onClick={() => handleAssignOfficer(g._id, selectedOfficers[g._id])}
      disabled={!selectedOfficers[g._id] || assigningId === g._id}
      className="border border-[#713B3B] px-2 py-1 text-xs text-[#713B3B] disabled:opacity-40"
    >
      {assigningId === g._id ? 'Assigning...' : 'Assign'}
    </button>
  </div>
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
                        aria-label={`Change status for ${g.grievanceId}`}
                        value={g.status}
                        disabled={updatingId === g._id}
                        onChange={(e) => handleQuickStatusChange(g._id, e.target.value)}
                        className="border border-[#C9C1B2] bg-[#FFFFFF] px-2 py-1 text-xs text-[#242725] focus:border-[#713B3B] focus:outline-none"
                      >
                        {GRIEVANCE_LIFECYCLE.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.key}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <Link
                      to={`/staff/grievances/${g._id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#713B3B] hover:underline"
                    >
                      <span>Details</span>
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
