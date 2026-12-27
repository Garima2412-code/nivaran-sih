import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Printer,
  Download,
} from 'lucide-react';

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

import { useLanguage } from '../../context/LanguageContext';

import {
  getAllGrievances,
  updateGrievanceStatus,
  assignGrievance,
} from '../../services/grievanceService';

import { getDepartments } from '../../services/departmentService';
import { extractApiError } from '../../services/api';
import {
  formatDate,
  formatDateTime,
  GRIEVANCE_LIFECYCLE,
} from '../../utils/grievanceHelpers';
import { translateApiError } from '../../utils/i18n';
import {
  exportGrievancesListPdf,
  exportSingleGrievancePdf,
} from '../../utils/pdfExport';
import { pageTransition } from '../../utils/motion';

const ALLOWED_TRANSITIONS = {
  SUBMITTED: ['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS'],
  ASSIGNED: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED'],
  IN_PROGRESS: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['RESOLVED', 'CLOSED', 'IN_PROGRESS'],
  CLOSED: ['CLOSED'],
};

export default function StaffGrievancesPage() {
  const { language, t } = useLanguage();

  const [grievances, setGrievances] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [assigningId, setAssigningId] = useState(null);
  const [selectedDepartments, setSelectedDepartments] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [imageStatusFilter, setImageStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [updatingId, setUpdatingId] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);

  // Load grievances and departments from MongoDB
  const loadQueue = useCallback(async () => {
    setError('');

    try {
      const [gList, dList] = await Promise.all([
        getAllGrievances({
          status: statusFilter || undefined,
          department: departmentFilter || undefined,
          priority: priorityFilter || undefined,
          imageStatus: imageStatusFilter || undefined,
        }),
        getDepartments(),
      ]);

      setGrievances(Array.isArray(gList) ? gList : []);
      setDepartments(Array.isArray(dList) ? dList : []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load grievance queue.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, departmentFilter, priorityFilter, imageStatusFilter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintTarget(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  // Update grievance status
  const handleQuickStatusChange = async (grievanceId, nextStatus) => {
    setUpdatingId(grievanceId);
    setError('');
    setSuccessMessage('');

    try {
      const updated = await updateGrievanceStatus(grievanceId, {
        status: nextStatus,
      });

      setGrievances((prev) =>
        prev.map((item) => (item._id === grievanceId ? { ...item, ...updated } : item))
      );
      setSuccessMessage(`Status updated to ${t(`common.status.${nextStatus}`)}.`);
      await loadQueue();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  // Assign grievance directly to a department
  const handleAssignDepartment = async (grievanceId, departmentId) => {
    if (!departmentId) return;

    setAssigningId(grievanceId);
    setError('');
    setSuccessMessage('');

    try {
      const res = await assignGrievance(grievanceId, departmentId);
      const updatedGrievance = res?.grievance;

      if (updatedGrievance) {
        setGrievances((prev) =>
          prev.map((item) =>
            item._id === grievanceId ? { ...item, ...updatedGrievance } : item
          )
        );
      }

      const deptName =
        updatedGrievance?.department?.name ||
        departments.find((d) => d._id === departmentId)?.name ||
        'Department';
      setSuccessMessage(`Assigned to ${deptName} successfully.`);
      await loadQueue();
    } catch (err) {
      setError(extractApiError(err, 'Unable to assign department.'));
    } finally {
      setAssigningId(null);
    }
  };

  // Search grievances
  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return grievances;

    return grievances.filter(
      (g) =>
        g.grievanceId?.toLowerCase().includes(q) ||
        g.title?.toLowerCase().includes(q) ||
        g.citizen?.name?.toLowerCase().includes(q) ||
        g.category?.toLowerCase().includes(q) ||
        g.department?.name?.toLowerCase().includes(q)
    );
  }, [grievances, search]);

  const filterSummary = useMemo(() => {
    const parts = [];
    if (statusFilter) parts.push(`Status: ${statusFilter}`);
    if (departmentFilter) {
      const d = departments.find((item) => item._id === departmentFilter);
      if (d) parts.push(`Department: ${d.name}`);
    }
    if (priorityFilter) parts.push(`Priority: ${priorityFilter}`);
    if (search.trim()) parts.push(`Search: "${search.trim()}"`);
    return parts.join(', ');
  }, [statusFilter, departmentFilter, priorityFilter, search, departments]);

  const handlePrintFiltered = () => {
    setPrintTarget(null);
    setTimeout(() => {
      window.print();
    }, 50);
  };

  const handlePrintSingle = (grievance) => {
    setPrintTarget(grievance);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const translatedError = translateApiError(error, language);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      {/* Page Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6CFC2] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            {t('staff.grievances.eyebrow')}
          </p>

          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            {t('staff.grievances.heading')}
          </h1>

          <p className="text-sm text-[#585751] mt-1">
            {t('staff.grievances.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrintFiltered}
            disabled={loading || visibleRows.length === 0}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => exportGrievancesListPdf(visibleRows, filterSummary)}
            disabled={loading || visibleRows.length === 0}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 border border-[#D6CFC2] bg-[#FAF8F4] p-4">
        {/* Search */}
        <div className="lg:col-span-3 relative">
          <Search className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />

          <input
            type="text"
            aria-label={t('staff.grievances.searchAria')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('staff.grievances.searchPlaceholder')}
            className={`${inputBaseClass} pl-10`}
          />
        </div>

        {/* Department Filter */}
        <div className="lg:col-span-3">
          <select
            aria-label={t('staff.grievances.deptAria')}
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">
              {t('staff.grievances.allDepartments')}
            </option>

            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="lg:col-span-2">
          <select
            aria-label={t('staff.grievances.statusAria')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">
              {t('staff.grievances.allStatuses')}
            </option>

            {GRIEVANCE_LIFECYCLE.map((s) => (
              <option key={s.key} value={s.key}>
                {t(`common.status.${s.key}`)}
              </option>
            ))}
          </select>
        </div>

        {/* Priority Filter */}
        <div className="lg:col-span-2">
          <select
            aria-label={t('staff.grievances.priorityAria')}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">
              {t('staff.grievances.allPriorities')}
            </option>

            <option value="High">
              {t('common.priority.High')}
            </option>

            <option value="Medium">
              {t('common.priority.Medium')}
            </option>

            <option value="Low">
              {t('common.priority.Low')}
            </option>
          </select>
        </div>

        {/* Image Verification Filter */}
        <div className="lg:col-span-2">
          <select
            aria-label="Filter by image verification status"
            value={imageStatusFilter}
            onChange={(e) => setImageStatusFilter(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Images</option>
            <option value="flagged">Flagged Images</option>
            <option value="Needs Review">Needs Review</option>
            <option value="Potentially Irrelevant">Potentially Irrelevant</option>
            <option value="Verified">Verified</option>
          </select>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div
          role="status"
          className="no-print border border-[#B6D0BF] bg-[#E2ECE5]/70 px-4 py-3 text-sm text-[#2B533F] flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Error Message */}
      {translatedError && (
        <div
          role="alert"
          className="no-print border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{translatedError}</span>
        </div>
      )}

      {/* Loading, Empty or Grievance Table */}
      <div className="no-print">
        {loading ? (
          <LoadingState
            label={t('staff.grievances.loading')}
            rows={6}
          />
        ) : visibleRows.length === 0 ? (
          <EmptyState
            title={t('staff.grievances.emptyTitle')}
            description={t('staff.grievances.emptyDesc')}
            action={
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setDepartmentFilter('');
                  setPriorityFilter('');
                  setImageStatusFilter('');
                }}
              >
                {t('staff.grievances.resetFiltersBtn')}
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                  <th className="py-3 px-4 font-semibold">
                    {t('staff.grievances.colReference')}
                  </th>

                  <th className="py-3 px-4 font-semibold">
                    {t('staff.grievances.colIssueCitizen')}
                  </th>

                  <th className="py-3 px-4 font-semibold">
                    {t('staff.grievances.colDepartment')}
                  </th>

                  <th className="py-3 px-4 font-semibold">
                    Assign Department
                  </th>

                  <th className="py-3 px-4 font-semibold">
                    {t('staff.grievances.colPriority')}
                  </th>

                  <th className="py-3 px-4 font-semibold">
                    {t('staff.grievances.colSlaRisk')}
                  </th>

                  <th className="py-3 px-4 font-semibold">
                    {t('staff.grievances.colQuickTransition')}
                  </th>

                  <th className="py-3 px-4 font-semibold text-right">
                    Print/Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E8E3D9]">
                {visibleRows.map((g) => {
                  const selectedDeptId =
                    selectedDepartments[g._id] ?? g.department?._id ?? '';
                  const allowedStatuses =
                    ALLOWED_TRANSITIONS[g.status] || GRIEVANCE_LIFECYCLE.map((s) => s.key);

                  return (
                    <tr
                      key={g._id}
                      className="hover:bg-[#F6F3EC] transition-colors"
                    >
                      {/* 1. Reference */}
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] whitespace-nowrap">
                        {g.grievanceId}

                        <span className="block text-[10px] font-normal text-[#77766F] mt-0.5">
                          {formatDate(g.createdAt, language)}
                        </span>
                      </td>

                      {/* 2. Issue and Citizen */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-[#242725]">
                          {g.title}
                        </p>

                        <p className="text-xs text-[#585751]">
                          {g.citizen?.name || t('common.citizenFallback')} ·{' '}
                          {g.category || t('common.uncategorized')}
                        </p>

                        {g.attachments?.[0]?.verification?.status && (
                          <div className="mt-1.5 space-y-1">
                            <ImageVerificationBadge
                              status={g.attachments[0].verification.status}
                            />
                            {g.attachments[0].verification.status !== 'Verified' &&
                              g.attachments[0].verification.summary && (
                                <p className="text-[11px] text-[#713B3B] leading-snug">
                                  {g.attachments[0].verification.summary}
                                </p>
                              )}
                          </div>
                        )}
                      </td>

                      {/* 3. Department */}
                      <td className="py-3.5 px-4 text-[#585751] text-xs font-medium">
                        {g.department?.name || (
                          <span className="text-[#8C452C] italic">
                            {t('common.pendingRouting')}
                          </span>
                        )}
                      </td>

                      {/* 4. Assign Department */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Assign department for ${g.grievanceId}`}
                            value={selectedDeptId}
                            onChange={(e) =>
                              setSelectedDepartments((prev) => ({
                                ...prev,
                                [g._id]: e.target.value,
                              }))
                            }
                            disabled={assigningId === g._id || departments.length === 0}
                            className="border border-[#C9C1B2] bg-white px-2 py-1 text-xs text-[#242725] focus:border-[#713B3B] focus:outline-none max-w-[170px]"
                          >
                            <option value="">Select department</option>

                            {departments.map((d) => (
                              <option key={d._id} value={d._id}>
                                {d.name}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              handleAssignDepartment(g._id, selectedDeptId)
                            }
                            disabled={!selectedDeptId || assigningId === g._id}
                            className="border border-[#713B3B] bg-[#713B3B] text-[#FAF8F4] hover:bg-[#5A2D2D] px-2.5 py-1 text-xs font-medium disabled:opacity-40 cursor-pointer transition-colors"
                          >
                            {assigningId === g._id ? 'Assigning...' : 'Assign'}
                          </button>
                        </div>
                      </td>

                      {/* 5. Priority */}
                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={g.priority} />
                      </td>

                      {/* 6. SLA Risk */}
                      <td className="py-3.5 px-4">
                        <SlaRiskIndicator score={g.slaRiskScore} />
                      </td>

                      {/* 7. Quick Transition */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={g.status} />

                          <select
                            aria-label={t(
                              'staff.grievances.changeStatusAria',
                              { id: g.grievanceId }
                            )}
                            value={g.status}
                            disabled={
                              updatingId === g._id || g.status === 'CLOSED'
                            }
                            onChange={(e) =>
                              handleQuickStatusChange(
                                g._id,
                                e.target.value
                              )
                            }
                            className="border border-[#C9C1B2] bg-[#FFFFFF] px-2 py-1 text-xs text-[#242725] focus:border-[#713B3B] focus:outline-none disabled:opacity-50"
                          >
                            {GRIEVANCE_LIFECYCLE.map((s) => (
                              <option
                                key={s.key}
                                value={s.key}
                                disabled={!allowedStatuses.includes(s.key)}
                              >
                                {t(`common.status.${s.key}`)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      {/* 8. Print / Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrintSingle(g)}
                            title="Print grievance"
                            aria-label={`Print ${g.grievanceId}`}
                            className="p-1.5 border border-[#D6CFC2] text-[#585751] hover:text-[#242725] hover:border-[#713B3B] cursor-pointer transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => exportSingleGrievancePdf(g)}
                            title="Download PDF"
                            aria-label={`Download PDF for ${g.grievanceId}`}
                            className="p-1.5 border border-[#D6CFC2] text-[#585751] hover:text-[#713B3B] hover:border-[#713B3B] cursor-pointer transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            to={`/staff/grievances/${g._id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#713B3B] hover:underline ml-1"
                          >
                            <span>{t('staff.grievances.detailsLink')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Print-Only A4 Report Section */}
      <div className="print-only">
        {printTarget ? (
          <div className="space-y-4">
            <div className="border-b-2 border-[#713B3B] pb-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#713B3B] font-bold">
                Nivaran – JanSahayAI | Official Grievance Record
              </p>
              <h1 className="text-xl font-bold text-[#242725] mt-1">
                {printTarget.grievanceId} — {printTarget.title}
              </h1>
              <p className="text-xs text-[#585751] mt-1">
                Printed on {formatDateTime(new Date().toISOString(), language)}
              </p>
            </div>

            <table className="w-full text-left border-collapse">
              <tbody>
                <tr>
                  <th className="w-40 bg-[#FAF8F4] font-semibold">Reference Number</th>
                  <td>{printTarget.grievanceId}</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Title</th>
                  <td>{printTarget.title}</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Citizen Name</th>
                  <td>{printTarget.citizen?.name || 'Citizen'} ({printTarget.citizen?.email || '—'})</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Department</th>
                  <td>{printTarget.department?.name || 'Pending Routing'}</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Priority</th>
                  <td>{printTarget.priority || 'Medium'}</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Submission Date</th>
                  <td>{formatDateTime(printTarget.createdAt, language)}</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Current Status</th>
                  <td>{t(`common.status.${printTarget.status}`)}</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">SLA Risk</th>
                  <td>
                    {['RESOLVED', 'CLOSED'].includes(printTarget.status)
                      ? '0%'
                      : `${Math.min(Math.max(Math.round((Number(printTarget.slaRiskScore) || 0) * 100), 0), 100)}%`}
                  </td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Location</th>
                  <td>{printTarget.location?.address || 'Not specified'}</td>
                </tr>
                <tr>
                  <th className="bg-[#FAF8F4] font-semibold">Description</th>
                  <td>{printTarget.description}</td>
                </tr>
                {printTarget.resolutionNote && (
                  <tr>
                    <th className="bg-[#FAF8F4] font-semibold">Resolution Note</th>
                    <td>{printTarget.resolutionNote}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="border-b-2 border-[#713B3B] pb-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#713B3B] font-bold">
                Nivaran – JanSahayAI | Civic Grievance Ledger Report
              </p>
              <h1 className="text-xl font-bold text-[#242725] mt-1">
                All Grievances Summary ({visibleRows.length} records)
              </h1>
              <p className="text-xs text-[#585751] mt-1">
                Generated on {formatDateTime(new Date().toISOString(), language)}
                {filterSummary ? ` · Filters: ${filterSummary}` : ''}
              </p>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E8E3D9]">
                  <th>Reference</th>
                  <th>Title &amp; Description</th>
                  <th>Citizen</th>
                  <th>Department</th>
                  <th>Priority</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>SLA Risk</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((g) => (
                  <tr key={g._id}>
                    <td className="font-mono">{g.grievanceId}</td>
                    <td>
                      <div className="font-semibold">{g.title}</div>
                      <div className="text-[9px] text-[#585751] mt-0.5">
                        {g.description}
                      </div>
                    </td>
                    <td>{g.citizen?.name || 'Citizen'}</td>
                    <td>{g.department?.name || 'Pending Routing'}</td>
                    <td>{g.priority}</td>
                    <td>{formatDate(g.createdAt, language)}</td>
                    <td>{t(`common.status.${g.status}`)}</td>
                    <td>
                      {['RESOLVED', 'CLOSED'].includes(g.status)
                        ? '0%'
                        : `${Math.min(Math.max(Math.round((Number(g.slaRiskScore) || 0) * 100), 0), 100)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
