import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Layers,
  MapPin,
  MessageSquare,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Timeline from '../../components/common/Timeline';
import { LoadingState } from '../../components/common/LoadingState';
import { PriorityBadge, SlaRiskIndicator, StatusBadge } from '../../components/common/StatusBadge';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { useAuth } from '../../hooks/useAuth';
import { getGrievanceById, updateGrievanceStatus } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import {
  formatDateTime,
  getPlainStatusExplanation,
  GRIEVANCE_LIFECYCLE,
} from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

export default function GrievanceDetailPage() {
  const { id } = useParams();
  const { isStaff } = useAuth();

  const [grievance, setGrievance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Staff update controls
  const [nextStatus, setNextStatus] = useState('IN_PROGRESS');
  const [resolutionNote, setResolutionNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [updateError, setUpdateError] = useState('');

  useEffect(() => {
    let active = true;
    getGrievanceById(id)
      .then((data) => {
        if (active) {
          setGrievance(data);
          setError('');
          setNextStatus(data.status || 'SUBMITTED');
          setResolutionNote(data.resolutionNote || '');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load grievance details.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setUpdateError('');
    setUpdateMessage('');
    try {
      await updateGrievanceStatus(id, { status: nextStatus, resolutionNote });
      const refreshed = await getGrievanceById(id);
      setGrievance(refreshed);
      setUpdateMessage(`Status updated to ${nextStatus}.`);
    } catch (err) {
      setUpdateError(extractApiError(err, 'Failed to update grievance status.'));
    } finally {
      setUpdating(false);
    }
  };

  const backLink = isStaff ? '/staff/grievances' : '/citizen/grievances';

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div>
        <Link
          to={backLink}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#585751] hover:text-[#242725] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Grievances</span>
        </Link>
      </div>

      {loading ? (
        <LoadingState label="Loading grievance record and audit timeline..." rows={5} />
      ) : error ? (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-5 py-4 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : grievance ? (
        <div className="space-y-8">
          {/* Header Block */}
          <div className="border-b border-[#D6CFC2] pb-6 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-semibold px-2.5 py-1 bg-[#242725] text-[#F6F3EC]">
                {grievance.grievanceId}
              </span>
              <StatusBadge status={grievance.status} />
              <PriorityBadge priority={grievance.priority} />
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725]">
              {grievance.title}
            </h1>

            <p className="text-xs font-mono text-[#585751]">
              Filed {formatDateTime(grievance.createdAt)}
              {grievance.citizen?.name ? ` · Reported by ${grievance.citizen.name}` : ''}
            </p>
          </div>

          {/* Key Metadata Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#D6CFC2] bg-[#FAF8F4] divide-y sm:divide-y-0 sm:divide-x divide-[#D6CFC2]">
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                Category
              </p>
              <p className="text-sm font-medium text-[#242725] mt-1">
                {grievance.category || 'Uncategorized'}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                Responsible Department
              </p>
              <p className="text-sm font-medium text-[#713B3B] mt-1">
                {grievance.department?.name || 'Pending assignment'}
              </p>
            </div>
            <div className="p-4">
  <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
    Assigned Officer
  </p>
  <p className="text-sm font-medium text-[#713B3B] mt-1">
    {grievance.assignedTo?.name || 'Not yet assigned'}
  </p>
</div>
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                Location
              </p>
              <p className="text-sm text-[#242725] mt-1 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#713B3B] shrink-0 mt-0.5" />
                <span>{grievance.location?.address || 'Not specified'}</span>
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                SLA Risk Score
              </p>
              <div className="mt-1.5">
                <SlaRiskIndicator score={grievance.slaRiskScore} />
              </div>
            </div>
          </div>

          {/* Two-column Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Narrative, AI Summary, Duplicates & Feedback/Action */}
            <div className="lg:col-span-7 space-y-6">
              <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#585751]">
                  Complaint Description
                </h2>
                <p className="text-sm sm:text-base text-[#242725] leading-relaxed whitespace-pre-line">
                  {grievance.description}
                </p>
              </section>

              {/* Plain-Language Status Translation */}
              <section className="border-l-2 border-[#713B3B] bg-[#FAF8F4] border-y border-r border-y-[#D6CFC2] border-r-[#D6CFC2] p-5 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                  Plain-Language Status Explanation
                </p>
                <p className="text-sm text-[#242725] leading-relaxed">
                  {getPlainStatusExplanation(
                    grievance.status,
                    grievance.department?.name,
                    grievance.resolutionNote
                  )}
                </p>
              </section>

              {grievance.aiSummary && (
                <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#585751]">
                    AI-Generated Triage Summary
                  </p>
                  <p className="text-sm text-[#242725] leading-relaxed">
                    {grievance.aiSummary}
                  </p>
                </section>
              )}

              {grievance.resolutionNote && (
                <section className="border border-[#B6D0BF] bg-[#E2ECE5]/45 p-5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2B533F]">
                    Department Resolution Note
                  </p>
                  <p className="text-sm text-[#242725] leading-relaxed">
                    {grievance.resolutionNote}
                  </p>
                </section>
              )}

              {/* Linked Duplicate Complaints */}
              {Array.isArray(grievance.duplicateOf) && grievance.duplicateOf.length > 0 && (
                <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#713B3B]" />
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#242725]">
                      Linked Duplicate Reports ({grievance.duplicateOf.length})
                    </h2>
                  </div>
                  <p className="text-xs text-[#585751]">
                    Other citizens independently reported a semantically similar issue in this cluster:
                  </p>
                  <ul className="divide-y divide-[#E8E3D9] border-t border-[#E8E3D9]">
                    {grievance.duplicateOf.map((dup) => (
                      <li key={dup._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-mono font-semibold text-[#713B3B]">
                            {dup.grievanceId}
                          </span>
                          <span className="text-[#242725] ml-2">{dup.title}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <StatusBadge status={dup.status} />
                          {isStaff && (
                            <Link
                              to={`/staff/grievances/${dup._id}`}
                              className="font-semibold text-[#713B3B] hover:underline"
                            >
                              Inspect
                            </Link>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Staff Status Update Panel */}
              {isStaff && (
                <section className="border border-[#242725] bg-[#FAF8F4] p-6 space-y-4">
                  <h2 className="font-heading text-base font-semibold text-[#242725]">
                    Officer / Admin Case Action
                  </h2>

                  {updateMessage && (
                    <div className="border border-[#B6D0BF] bg-[#E2ECE5]/60 px-3.5 py-2.5 text-xs text-[#2B533F] flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{updateMessage}</span>
                    </div>
                  )}

                  {updateError && (
                    <div className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-3.5 py-2.5 text-xs text-[#713B3B] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{updateError}</span>
                    </div>
                  )}

                  <form onSubmit={handleStatusUpdate} className="space-y-4">
                    <FormField id="staff-status" label="Update Lifecycle Stage">
                      <select
                        id="staff-status"
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                        className={inputBaseClass}
                      >
                        {GRIEVANCE_LIFECYCLE.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label} ({s.key})
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField
                      id="staff-note"
                      label="Resolution / Action Note"
                      hint="Visible to citizen on timeline"
                    >
                      <textarea
                        id="staff-note"
                        rows={3}
                        value={resolutionNote}
                        onChange={(e) => setResolutionNote(e.target.value)}
                        placeholder="Describe inspection findings or remedial work..."
                        className={inputBaseClass}
                      />
                    </FormField>

                    <Button type="submit" variant="primary" size="md" loading={updating}>
                      {updating ? 'Saving Status...' : 'Save Status Transition'}
                    </Button>
                  </form>
                </section>
              )}

              {/* Honest Citizen Feedback Notice when resolved */}
              {!isStaff && ['RESOLVED', 'CLOSED'].includes(grievance.status) && (
                <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#713B3B]" />
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#242725]">
                      Resolution Feedback
                    </h2>
                  </div>
                  <p className="text-xs text-[#585751] leading-relaxed">
                    This grievance has reached the {grievance.status} stage. Citizen satisfaction feedback persistence is not yet exposed by the current backend API schema; if the issue persists, please reference{' '}
                    <span className="font-mono font-semibold text-[#242725]">
                      {grievance.grievanceId}
                    </span>{' '}
                    when filing a follow-up.
                  </p>
                </section>
              )}
            </div>

            {/* Right Lifecycle Timeline */}
            <aside className="lg:col-span-5 border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-5">
              <div className="border-b border-[#E8E3D9] pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                  Audit Trail
                </p>
                <h2 className="font-heading text-lg font-semibold text-[#242725] mt-0.5">
                  Resolution Timeline
                </h2>
              </div>

              <Timeline
                currentStatus={grievance.status}
                statusHistory={grievance.statusHistory}
                orientation="vertical"
              />
            </aside>
          </div>
        </div>
      ) : null}
    </motion.div>
  );
}
