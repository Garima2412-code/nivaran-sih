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
  Star,
  Image as ImageIcon,
  Printer,
  Download,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Timeline from '../../components/common/Timeline';
import { LoadingState } from '../../components/common/LoadingState';
import {
  PriorityBadge,
  SlaRiskIndicator,
  StatusBadge,
  ImageVerificationBadge,
} from '../../components/common/StatusBadge';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import LocationPickerMap from '../../components/citizen/LocationPickerMap';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import {
  getGrievanceById,
  updateGrievanceStatus,
  submitGrievanceFeedback,
} from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import {
  formatDateTime,
  getPlainStatusExplanation,
  GRIEVANCE_LIFECYCLE,
} from '../../utils/grievanceHelpers';
import { translateApiError } from '../../utils/i18n';
import { exportSingleGrievancePdf } from '../../utils/pdfExport';
import { pageTransition } from '../../utils/motion';

export default function GrievanceDetailPage() {
  const { id } = useParams();
  const { user, isStaff } = useAuth();
  const { language, t } = useLanguage();

  const [grievance, setGrievance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Staff / Department Head update controls
  const [nextStatus, setNextStatus] = useState('IN_PROGRESS');
  const [resolutionNote, setResolutionNote] = useState('');
  const [progressRemark, setProgressRemark] = useState('');
  const [actionsTaken, setActionsTaken] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updatedStatusKey, setUpdatedStatusKey] = useState('');
  const [updateError, setUpdateError] = useState('');

  // Citizen feedback controls
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState('');

  useEffect(() => {
    let active = true;
    getGrievanceById(id)
      .then((data) => {
        if (active) {
          setGrievance(data);
          setError('');
          setNextStatus(data.status || 'SUBMITTED');
          setResolutionNote(data.resolutionNote || '');
          setActionsTaken(data.actionsTaken || '');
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
    setUpdatedStatusKey('');
    try {
      await updateGrievanceStatus(id, {
        status: nextStatus,
        resolutionNote,
        progressRemark,
        actionsTaken,
      });
      const refreshed = await getGrievanceById(id);
      setGrievance(refreshed);
      setProgressRemark('');
      setUpdatedStatusKey(nextStatus);
    } catch (err) {
      setUpdateError(extractApiError(err, 'Failed to update grievance status.'));
    } finally {
      setUpdating(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFeedbackError('');
    setFeedbackSuccess('');

    if (rating < 1 || rating > 5) {
      setFeedbackError(t('citizen.detail.feedbackSelectRatingError'));
      return;
    }

    setSubmittingFeedback(true);
    try {
      const res = await submitGrievanceFeedback(id, {
        rating,
        comment: feedbackComment,
      });
      setGrievance((prev) => (prev ? { ...prev, feedback: res.feedback } : prev));
      setFeedbackSuccess(t('citizen.detail.feedbackSuccessMsg'));
    } catch (err) {
      setFeedbackError(extractApiError(err, t('citizen.detail.feedbackSubmitFailed')));
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const isOwner =
    Boolean(user?._id) &&
    Boolean(grievance?.citizen) &&
    String(grievance.citizen._id || grievance.citizen) === String(user._id);

  const backLink =
    user?.role === 'department_head'
      ? '/department/complaints'
      : isStaff
      ? '/staff/grievances'
      : '/citizen/grievances';
  const translatedError = translateApiError(error, language);
  const translatedUpdateError = translateApiError(updateError, language);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="no-print flex items-center justify-between gap-4">
        <Link
          to={backLink}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#585751] hover:text-[#242725] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('citizen.detail.backLink')}</span>
        </Link>

        {grievance && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => exportSingleGrievancePdf(grievance)}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingState label={t('citizen.detail.loading')} rows={5} />
      ) : translatedError ? (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-5 py-4 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{translatedError}</span>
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
              {t('citizen.detail.filedMeta', { date: formatDateTime(grievance.createdAt, language) })}
              {grievance.citizen?.name
                ? t('citizen.detail.reportedBy', { name: grievance.citizen.name })
                : ''}
            </p>
          </div>

          {/* Key Metadata Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#D6CFC2] bg-[#FAF8F4] divide-y sm:divide-y-0 sm:divide-x divide-[#D6CFC2]">
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                {t('citizen.detail.categoryLabel')}
              </p>
              <p className="text-sm font-medium text-[#242725] mt-1">
                {grievance.category || t('common.uncategorized')}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                {t('citizen.detail.departmentLabel')}
              </p>
              <p className="text-sm font-medium text-[#713B3B] mt-1">
                {grievance.department?.name || t('common.pendingAssignment')}
              </p>
            </div>
            <div className="p-4">
  <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
    {t('citizen.detail.assignedOfficerLabel')}
  </p>
  <p className="text-sm font-medium text-[#713B3B] mt-1">
    {grievance.assignedTo?.name || t('citizen.detail.notYetAssigned')}
  </p>
</div>
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                {t('citizen.detail.locationLabel')}
              </p>
              <p className="text-sm text-[#242725] mt-1 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#713B3B] shrink-0 mt-0.5" />
                <span>{grievance.location?.address || t('common.notSpecified')}</span>
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                {t('citizen.detail.slaRiskLabel')}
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
                  {t('citizen.detail.descriptionHeading')}
                </h2>
                <p className="text-sm sm:text-base text-[#242725] leading-relaxed whitespace-pre-line">
                  {grievance.description}
                </p>
              </section>

              {/* Attached Photograph Evidence */}
              {Array.isArray(grievance.attachments) && grievance.attachments.length > 0 && (
                <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#713B3B]" />
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#585751]">
                      {t('citizen.detail.attachedPhotoHeading')}
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {grievance.attachments.map((att, idx) => (
                      <div
                        key={att.filename || idx}
                        className="border border-[#D6CFC2] bg-[#FFFFFF] overflow-hidden"
                      >
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block group"
                        >
                          <img
                            src={att.url}
                            alt={att.originalName || `${t('citizen.detail.attachedPhotoHeading')} ${idx + 1}`}
                            className="w-full h-56 object-cover group-hover:opacity-95 transition-opacity"
                          />
                          <div className="px-3 py-2 text-[11px] font-mono text-[#585751] flex items-center justify-between gap-2 border-t border-[#E8E3D9]">
                            <span className="truncate">{att.originalName || att.filename}</span>
                            <span className="shrink-0 text-[#713B3B] group-hover:underline">
                              {t('citizen.detail.openPhoto')}
                            </span>
                          </div>
                        </a>

                        {isStaff && att.verification && (
                          <div className="border-t border-[#D6CFC2] bg-[#FAF8F4] p-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#585751]">
                                AI Image Verification (Staff Review)
                              </span>
                              <ImageVerificationBadge status={att.verification.status} />
                            </div>

                            {att.verification.summary && (
                              <p className="text-[#242725] font-medium">
                                {att.verification.summary}
                              </p>
                            )}

                            {Array.isArray(att.verification.reasons) &&
                              att.verification.reasons.length > 0 && (
                                <ul className="list-disc pl-4 space-y-1 text-[#713B3B]">
                                  {att.verification.reasons.map((reason, rIdx) => (
                                    <li key={rIdx}>{reason}</li>
                                  ))}
                                </ul>
                              )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[#E8E3D9]">
                              {att.verification.relevance?.status && (
                                <div>
                                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77766F]">
                                    Category Relevance
                                  </p>
                                  <p className="text-[#242725] mt-0.5 capitalize">
                                    {att.verification.relevance.status.replace(/_/g, ' ')}
                                    {typeof att.verification.relevance.confidence === 'number'
                                      ? ` (${Math.round(att.verification.relevance.confidence * 100)}%)`
                                      : ''}
                                  </p>
                                  {att.verification.relevance.detectedScene && (
                                    <p className="text-[11px] text-[#585751] mt-0.5">
                                      Scene: {att.verification.relevance.detectedScene}
                                    </p>
                                  )}
                                </div>
                              )}

                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77766F]">
                                  Duplicate Check
                                </p>
                                {att.verification.duplicate?.isDuplicate ? (
                                  <p className="text-[#713B3B] font-medium mt-0.5">
                                    Match found:{' '}
                                    {att.verification.duplicate.matchedGrievanceRef ||
                                      att.verification.duplicate.matchedGrievanceId}{' '}
                                    ({Math.round((att.verification.duplicate.similarityScore || 0) * 100)}% similar)
                                  </p>
                                ) : (
                                  <p className="text-[#585751] mt-0.5">
                                    No perceptual duplicate found
                                  </p>
                                )}
                              </div>
                            </div>

                            {att.verification.authenticity && (
                              <div className="pt-2 border-t border-[#E8E3D9] space-y-1">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77766F]">
                                  Authenticity Assessment (Uncertain Estimate)
                                </p>
                                <p className="text-[#242725]">
                                  {att.verification.authenticity.note || 'No strong synthetic signals detected.'}
                                </p>
                                <p className="text-[11px] text-[#77766F] italic">
                                  {att.verification.authenticity.disclaimer ||
                                    'Automated authenticity checks are uncertain estimates, not definitive proof.'}
                                </p>
                              </div>
                            )}

                            {att.verification.metadata && (
                              <div className="pt-2 border-t border-[#E8E3D9] space-y-1">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77766F]">
                                  EXIF Metadata
                                </p>
                                {att.verification.metadata.hasExif ? (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono text-[#585751]">
                                    {att.verification.metadata.captureDate && (
                                      <span>Captured: {att.verification.metadata.captureDate}</span>
                                    )}
                                    {typeof att.verification.metadata.gps?.lat === 'number' &&
                                      typeof att.verification.metadata.gps?.lng === 'number' && (
                                        <span>
                                          EXIF GPS: {att.verification.metadata.gps.lat},{' '}
                                          {att.verification.metadata.gps.lng}
                                        </span>
                                      )}
                                    {(att.verification.metadata.cameraMake ||
                                      att.verification.metadata.cameraModel) && (
                                      <span>
                                        Device:{' '}
                                        {[
                                          att.verification.metadata.cameraMake,
                                          att.verification.metadata.cameraModel,
                                        ]
                                          .filter(Boolean)
                                          .join(' ')}
                                      </span>
                                    )}
                                    {att.verification.metadata.software && (
                                      <span>Software: {att.verification.metadata.software}</span>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-[11px] text-[#585751]">
                                    {att.verification.metadata.note ||
                                      'No EXIF metadata present (normal when stripped by browsers; not suspicious on its own).'}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Pinned Map Location */}
              {typeof grievance.location?.lat === 'number' &&
                typeof grievance.location?.lng === 'number' && (
                  <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#713B3B]" />
                        <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#585751]">
                          {t('citizen.detail.pinnedLocationHeading')}
                        </h2>
                      </div>
                      <span className="text-xs font-mono text-[#585751]">
                        {grievance.location.lat}, {grievance.location.lng}
                      </span>
                    </div>
                    <LocationPickerMap
                      lat={grievance.location.lat}
                      lng={grievance.location.lng}
                      readOnly
                      height="200px"
                    />
                  </section>
                )}

              {/* Plain-Language Status Translation */}
              <section className="border-l-2 border-[#713B3B] bg-[#FAF8F4] border-y border-r border-y-[#D6CFC2] border-r-[#D6CFC2] p-5 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                  {t('citizen.detail.plainExplanationHeading')}
                </p>
                <p className="text-sm text-[#242725] leading-relaxed">
                  {getPlainStatusExplanation(
                    grievance.status,
                    grievance.department?.name,
                    grievance.resolutionNote,
                    language
                  )}
                </p>
              </section>

              {grievance.aiSummary && (
                <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#585751]">
                    {t('citizen.detail.aiSummaryHeading')}
                  </p>
                  <p className="text-sm text-[#242725] leading-relaxed">
                    {grievance.aiSummary}
                  </p>
                </section>
              )}

              {grievance.resolutionNote && (
                <section className="border border-[#B6D0BF] bg-[#E2ECE5]/45 p-5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2B533F]">
                    {t('citizen.detail.resolutionNoteHeading')}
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
                      {t('citizen.detail.duplicatesHeading', { count: grievance.duplicateOf.length })}
                    </h2>
                  </div>
                  <p className="text-xs text-[#585751]">
                    {t('citizen.detail.duplicatesIntro')}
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
                              {t('citizen.detail.inspectLink')}
                            </Link>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Departmental Actions Taken & Progress Remarks */}
              {(grievance.actionsTaken ||
                (Array.isArray(grievance.progressRemarks) && grievance.progressRemarks.length > 0)) && (
                <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-4">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                    Departmental Progress &amp; Actions Taken
                  </h2>
                  {grievance.actionsTaken && (
                    <div className="bg-white border border-[#E8E3D9] p-3.5 text-sm text-[#242725]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77766F] mb-1">
                        Actions Taken
                      </p>
                      <p>{grievance.actionsTaken}</p>
                    </div>
                  )}
                  {Array.isArray(grievance.progressRemarks) && grievance.progressRemarks.length > 0 && (
                    <ul className="divide-y divide-[#E8E3D9] border-t border-[#E8E3D9]">
                      {grievance.progressRemarks.map((r, idx) => (
                        <li key={r._id || idx} className="py-2.5 text-sm">
                          <p className="text-[#242725]">{r.remark}</p>
                          <p className="text-[11px] font-mono text-[#77766F] mt-0.5">
                            {r.addedByName || 'Department Desk'} · {formatDateTime(r.addedAt, language)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {/* Staff / Department Head Status Update Panel */}
              {isStaff && (
                <section className="no-print border border-[#242725] bg-[#FAF8F4] p-6 space-y-4">
                  <h2 className="font-heading text-base font-semibold text-[#242725]">
                    {t('citizen.detail.staffActionHeading')}
                  </h2>

                  {updatedStatusKey && (
                    <div className="border border-[#B6D0BF] bg-[#E2ECE5]/60 px-3.5 py-2.5 text-xs text-[#2B533F] flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {t('citizen.detail.statusUpdatedMsg', {
                          status: t(`common.status.${updatedStatusKey}`),
                        })}
                      </span>
                    </div>
                  )}

                  {translatedUpdateError && (
                    <div className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-3.5 py-2.5 text-xs text-[#713B3B] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{translatedUpdateError}</span>
                    </div>
                  )}

                  <form onSubmit={handleStatusUpdate} className="space-y-4">
                    <FormField id="staff-status" label={t('citizen.detail.updateStageLabel')}>
                      <select
                        id="staff-status"
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                        className={inputBaseClass}
                      >
                        {GRIEVANCE_LIFECYCLE.map((s) => (
                          <option key={s.key} value={s.key}>
                            {t(`common.status.${s.key}`)} ({s.key})
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField
                      id="staff-remark"
                      label="Progress Remark"
                      hint="Add a field inspection or progress update visible on the complaint record."
                    >
                      <input
                        id="staff-remark"
                        type="text"
                        value={progressRemark}
                        onChange={(e) => setProgressRemark(e.target.value)}
                        placeholder="e.g. Field crew dispatched to inspect site..."
                        className={inputBaseClass}
                      />
                    </FormField>

                    <FormField
                      id="staff-actions-taken"
                      label="Actions Taken"
                      hint="Record remedial actions performed by the department."
                    >
                      <textarea
                        id="staff-actions-taken"
                        rows={2}
                        value={actionsTaken}
                        onChange={(e) => setActionsTaken(e.target.value)}
                        placeholder="e.g. Cleared blocked waste pile and scheduled daily pickup."
                        className={inputBaseClass}
                      />
                    </FormField>

                    <FormField
                      id="staff-note"
                      label={t('citizen.detail.noteLabel')}
                      hint={t('citizen.detail.noteHint')}
                    >
                      <textarea
                        id="staff-note"
                        rows={3}
                        value={resolutionNote}
                        onChange={(e) => setResolutionNote(e.target.value)}
                        placeholder={t('citizen.detail.notePlaceholder')}
                        className={inputBaseClass}
                      />
                    </FormField>

                    <Button type="submit" variant="primary" size="md" loading={updating}>
                      {updating ? t('citizen.detail.savingStatusBtn') : t('citizen.detail.saveStatusBtn')}
                    </Button>
                  </form>
                </section>
              )}

              {/* Citizen Feedback and Rating System (Available after Resolved / Closed) */}
              {['RESOLVED', 'CLOSED'].includes(grievance.status) && (
                <section className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E8E3D9] pb-3">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#713B3B]" />
                      <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#242725]">
                        {t('citizen.detail.feedbackHeading')}
                      </h2>
                    </div>
                    <span className="text-[11px] font-mono text-[#585751]">
                      {grievance.grievanceId}
                    </span>
                  </div>

                  {feedbackSuccess && (
                    <div className="border border-[#B6D0BF] bg-[#E2ECE5]/60 px-3.5 py-2.5 text-xs text-[#2B533F] flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{feedbackSuccess}</span>
                    </div>
                  )}

                  {grievance.feedback?.rating ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5" aria-label={`Rated ${grievance.feedback.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-5 h-5 ${
                              star <= grievance.feedback.rating
                                ? 'fill-[#A68B59] text-[#A68B59]'
                                : 'text-[#C9C1B2]'
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-xs font-mono font-semibold text-[#242725]">
                          {grievance.feedback.rating} / 5
                        </span>
                      </div>
                      {grievance.feedback.comment && (
                        <p className="text-sm text-[#242725] bg-[#FFFFFF] border border-[#E8E3D9] p-3.5 leading-relaxed">
                          “{grievance.feedback.comment}”
                        </p>
                      )}
                      {grievance.feedback.submittedAt && (
                        <p className="text-[11px] font-mono text-[#77766F]">
                          {t('citizen.detail.feedbackSubmittedOn', {
                            date: formatDateTime(grievance.feedback.submittedAt, language),
                          })}
                        </p>
                      )}
                    </div>
                  ) : !isStaff && isOwner ? (
                    <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                      <p className="text-xs text-[#585751]">
                        {t('citizen.detail.feedbackPrompt')}
                      </p>

                      {feedbackError && (
                        <div
                          role="alert"
                          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-3.5 py-2.5 text-xs text-[#713B3B] flex items-center gap-2"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{feedbackError}</span>
                        </div>
                      )}

                      <div>
                        <span className="block text-xs font-medium text-[#242725] mb-2">
                          {t('citizen.detail.feedbackRatingLabel')} <span className="text-[#713B3B]">*</span>
                        </span>
                        <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t('citizen.detail.feedbackRatingLabel')}>
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = star <= (hoverRating || rating);
                            return (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                onMouseEnter={() => setHoverRating(star)}
                                onMouseLeave={() => setHoverRating(0)}
                                aria-label={`${star} / 5`}
                                aria-checked={rating === star}
                                role="radio"
                                className="p-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#713B3B]"
                              >
                                <Star
                                  className={`w-6 h-6 transition-colors ${
                                    active
                                      ? 'fill-[#A68B59] text-[#A68B59]'
                                      : 'text-[#C9C1B2] hover:text-[#A68B59]'
                                  }`}
                                />
                              </button>
                            );
                          })}
                          {rating > 0 && (
                            <span className="ml-2 text-xs font-mono text-[#585751]">
                              {rating} / 5
                            </span>
                          )}
                        </div>
                      </div>

                      <FormField
                        id="citizen-feedback-comment"
                        label={t('citizen.detail.feedbackCommentLabel')}
                        hint={t('citizen.detail.feedbackCommentHint')}
                      >
                        <textarea
                          id="citizen-feedback-comment"
                          rows={3}
                          maxLength={1000}
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder={t('citizen.detail.feedbackCommentPlaceholder')}
                          className={inputBaseClass}
                        />
                      </FormField>

                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        loading={submittingFeedback}
                      >
                        {submittingFeedback
                          ? t('citizen.detail.feedbackSubmittingBtn')
                          : t('citizen.detail.feedbackSubmitBtn')}
                      </Button>
                    </form>
                  ) : (
                    <p className="text-xs text-[#585751]">
                      {t('citizen.detail.feedbackNoneYet')}
                    </p>
                  )}
                </section>
              )}
            </div>

            {/* Right Lifecycle Timeline */}
            <aside className="lg:col-span-5 border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-5">
              <div className="border-b border-[#E8E3D9] pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                  {t('citizen.detail.auditTrailEyebrow')}
                </p>
                <h2 className="font-heading text-lg font-semibold text-[#242725] mt-0.5">
                  {t('citizen.detail.timelineHeading')}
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
