import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Plus, ArrowRight, AlertCircle } from 'lucide-react';
import Button from '../../components/common/Button';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import { inputBaseClass } from '../../components/common/FormField';
import { getMyGrievances } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { formatDate, normalizePriority } from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

export default function MyGrievancesPage() {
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

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CFC2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            Citizen Records
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            My Grievances
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            Search, filter, and inspect every complaint you have submitted.
          </p>
        </div>

        <Link to="/citizen/lodge">
          <Button variant="primary" size="md">
            <Plus className="w-4 h-4" />
            <span>New Grievance</span>
          </Button>
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 border border-[#D6CFC2] bg-[#FAF8F4] p-4">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search grievances"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, title, category, or department..."
            className={`${inputBaseClass} pl-10`}
          />
        </div>
        <div className="md:col-span-3">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>
        <div className="md:col-span-3">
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
        <LoadingState label="Loading your submitted grievances..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={grievances.length === 0 ? 'No grievances submitted yet' : 'No matching grievances'}
          description={
            grievances.length === 0
              ? 'Once you file a complaint, it appears here with its assigned department and status.'
              : 'Adjust your search query or clear status/priority filters.'
          }
          action={
            grievances.length === 0 ? (
              <Link to="/citizen/lodge">
                <Button variant="primary" size="md">
                  Lodge a Grievance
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
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                <th className="py-3 px-4 font-semibold">Grievance ID</th>
                <th className="py-3 px-4 font-semibold">Title</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Details</th>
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
                    {g.category || 'Uncategorized'}
                  </td>
                  <td className="py-3.5 px-4 text-[#585751]">
                    {g.department?.name || 'Pending routing'}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#585751] whitespace-nowrap">
                    {formatDate(g.createdAt)}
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
                      <span>View</span>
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
