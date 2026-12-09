import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useLanguage } from '../../context/LanguageContext';
import {
  createGrievance,
  analyzeGrievancePreview,
} from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { translateApiError } from '../../utils/i18n';
import { EDITORIAL_EASE, pageTransition } from '../../utils/motion';

export default function LodgeGrievancePage() {
  const { language, t } = useLanguage();
  const [step, setStep] = useState('compose'); // 'compose' | 'analyzing' | 'preview' | 'submitted'

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [locating, setLocating] = useState(false);
  const [locationMsgKey, setLocationMsgKey] = useState('');

  const [preview, setPreview] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrorKeys, setFieldErrorKeys] = useState({});
  const [serverError, setServerError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const samplePrompts = t('citizen.lodge.samplePrompts');
  const guidanceItems = t('citizen.lodge.guidanceItems');

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setLocationMsgKey('citizen.lodge.geoUnsupported');
      return;
    }
    setLocating(true);
    setLocationMsgKey('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
        setLocationMsgKey('citizen.lodge.geoAttached');
      },
      () => {
        setLocating(false);
        setLocationMsgKey('citizen.lodge.geoDenied');
      },
      { timeout: 8000 }
    );
  };

  const validateCompose = () => {
    const errors = {};
    if (description.trim().length < 10) {
      errors.description = 'citizen.lodge.errors.descriptionMin';
    }
    if (title.trim().length > 150) {
      errors.title = 'citizen.lodge.errors.titleMax';
    }
    setFieldErrorKeys(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAnalyzePreview = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validateCompose()) return;

    setStep('analyzing');
    setConfirmed(false);

    try {
      const aiResult = await analyzeGrievancePreview({
        description,
        location: {
          address,
          ...(coords.lat !== null && coords.lng !== null
            ? { lat: coords.lat, lng: coords.lng }
            : {}),
        },
      });

      const priority = (aiResult.priority || 'MEDIUM').toUpperCase();

      const structured = {
        suggestedCategory: aiResult.category || null,
        suggestedDepartment: aiResult.department || null,
        suggestedPriority:
          priority === 'CRITICAL' || priority === 'HIGH'
            ? 'High'
            : priority === 'LOW'
            ? 'Low'
            : 'Medium',
        suggestedSlaHours: aiResult.slaHours,
        suggestedTitle:
          title.trim() ||
          description.split(/[.!?]/)[0].trim().slice(0, 80),
        extractedLocation:
          typeof aiResult.location === 'string'
            ? aiResult.location
            : address || null,
        extractedDuration: aiResult.duration || null,
      };

      if (!title.trim()) {
        setTitle(structured.suggestedTitle);
      }

      setPreview(structured);
      setStep('preview');
    } catch (err) {
      setServerError(extractApiError(err, 'Failed to analyze grievance.'));
      setStep('compose');
    }
  };

  const handleSubmitGrievance = async () => {
    if (!confirmed) return;
    setServerError('');
    setSubmitting(true);

    try {
      const effectiveTitle = (
        title.trim() ||
        preview?.suggestedTitle ||
        t('citizen.lodge.fallbackTitle')
      ).slice(0, 150);
      const result = await createGrievance({
        title: effectiveTitle,
        description,
        location: {
          address,
          ...(coords.lat !== null && coords.lng !== null ? { lat: coords.lat, lng: coords.lng } : {}),
        },
      });
      setSubmittedRecord(result);
      setStep('submitted');
    } catch (err) {
      setServerError(extractApiError(err, 'Failed to submit grievance.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setAddress('');
    setCoords({ lat: null, lng: null });
    setLocationMsgKey('');
    setPreview(null);
    setConfirmed(false);
    setSubmittedRecord(null);
    setFieldErrorKeys({});
    setServerError('');
    setStep('compose');
  };

  const translatedServerError = translateApiError(serverError, language);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          {t('citizen.lodge.eyebrow')}
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          {t('citizen.lodge.heading')}
        </h1>
        <p className="text-sm text-[#585751] mt-1 max-w-2xl">
          {t('citizen.lodge.subtitle')}
        </p>
      </div>

      {/* Step Progress Indicator */}
      <div className="grid grid-cols-3 border border-[#D6CFC2] bg-[#FAF8F4] text-xs font-medium">
        {[
          { key: 'compose', label: t('citizen.lodge.step1') },
          { key: 'preview', label: t('citizen.lodge.step2') },
          { key: 'submitted', label: t('citizen.lodge.step3') },
        ].map((item, idx) => {
          const isCurrent =
            step === item.key || (step === 'analyzing' && item.key === 'preview');
          const isDone =
            (step === 'preview' && idx === 0) ||
            (step === 'submitted' && idx < 2);
          return (
            <div
              key={item.key}
              className={`px-4 py-3 border-r last:border-r-0 border-[#D6CFC2] ${
                isCurrent
                  ? 'bg-[#242725] text-[#F6F3EC]'
                  : isDone
                  ? 'bg-[#E8E3D9] text-[#242725]'
                  : 'text-[#77766F]'
              }`}
            >
              {item.label}
            </div>
          );
        })}
      </div>

      {translatedServerError && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{translatedServerError}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 'compose' && (
          <motion.div
            key="compose"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <form
              onSubmit={handleAnalyzePreview}
              noValidate
              className="lg:col-span-8 border border-[#D6CFC2] bg-[#FAF8F4] p-6 sm:p-8 space-y-5"
            >
              <FormField
                id="grievance-description"
                label={t('citizen.lodge.descLabel')}
                hint={t('citizen.lodge.descHint')}
                error={fieldErrorKeys.description ? t(fieldErrorKeys.description) : ''}
                required
              >
                <textarea
                  id="grievance-description"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('citizen.lodge.descPlaceholder')}
                  className={`${inputBaseClass} resize-y`}
                />
              </FormField>

              <FormField
                id="grievance-title"
                label={t('citizen.lodge.titleLabel')}
                hint={t('citizen.lodge.titleHint')}
                error={fieldErrorKeys.title ? t(fieldErrorKeys.title) : ''}
              >
                <input
                  id="grievance-title"
                  type="text"
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('citizen.lodge.titlePlaceholder')}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                id="grievance-address"
                label={t('citizen.lodge.addressLabel')}
                hint={t('citizen.lodge.addressHint')}
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="grievance-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t('citizen.lodge.addressPlaceholder')}
                    className={inputBaseClass}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={handleCaptureGps}
                    loading={locating}
                    className="shrink-0"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>{locating ? t('citizen.lodge.locating') : t('citizen.lodge.attachGps')}</span>
                  </Button>
                </div>
                {(locationMsgKey || coords.lat !== null) && (
                  <p className="text-xs font-mono text-[#585751] mt-1.5">
                    {coords.lat !== null
                      ? t('citizen.lodge.coordinatesLabel', { lat: coords.lat, lng: coords.lng })
                      : t(locationMsgKey)}
                  </p>
                )}
              </FormField>

              <div className="pt-3 border-t border-[#E8E3D9] flex items-center justify-between gap-4">
                <p className="text-xs text-[#585751]">
                  {t('citizen.lodge.aiAssistNote')}
                </p>
                <Button type="submit" variant="primary" size="lg">
                  <span>{t('citizen.lodge.analyzeBtn')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </form>

            {/* Right Writing Guidance & Examples */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                  {t('citizen.lodge.guidanceTitle')}
                </p>
                <ul className="space-y-2 text-xs text-[#585751] leading-relaxed">
                  {Array.isArray(guidanceItems) &&
                    guidanceItems.map((item, idx) => <li key={idx}>• {item}</li>)}
                </ul>
              </div>

              <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#585751]">
                  {t('citizen.lodge.samplePromptsTitle')}
                </p>
                <div className="space-y-2">
                  {Array.isArray(samplePrompts) &&
                    samplePrompts.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setDescription(sample)}
                        className="w-full text-left p-3 border border-[#E8E3D9] bg-[#FFFFFF] hover:border-[#713B3B] text-xs text-[#242725] leading-relaxed transition-colors cursor-pointer"
                      >
                        {sample}
                      </button>
                    ))}
                </div>
              </div>
            </aside>
          </motion.div>
        )}

        {step === 'analyzing' && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="border border-[#D6CFC2] bg-[#FAF8F4] p-12 text-center space-y-4"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.3, ease: 'linear' }}
              className="w-8 h-8 border-2 border-[#D6CFC2] border-t-[#713B3B] rounded-full mx-auto"
            />
            <p className="font-heading text-lg font-semibold text-[#242725]">
              {t('citizen.lodge.analyzingTitle')}
            </p>
            <p className="text-sm text-[#585751] max-w-md mx-auto">
              {t('citizen.lodge.analyzingDesc')}
            </p>
          </motion.div>
        )}

        {step === 'preview' && preview && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D6CFC2] pb-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#713B3B]" />
                <h2 className="font-heading text-xl font-semibold text-[#242725]">
                  {t('citizen.lodge.previewTitle')}
                </h2>
              </div>
              <span className="text-xs font-mono text-[#585751]">
                {t('citizen.lodge.previewBadge')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#D6CFC2] border border-[#D6CFC2]">
              <div className="bg-[#FFFFFF] p-4">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                  {t('citizen.lodge.suggestedCategory')}
                </p>
                <p className="text-sm font-semibold text-[#242725] mt-1">
                  {preview.suggestedCategory || t('common.uncategorized')}
                </p>
              </div>
              <div className="bg-[#FFFFFF] p-4">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                  {t('citizen.lodge.suggestedDepartment')}
                </p>
                <p className="text-sm font-semibold text-[#713B3B] mt-1">
                  {preview.suggestedDepartment || t('common.pendingRouting')}
                </p>
              </div>
              <div className="bg-[#FFFFFF] p-4">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                  {t('citizen.lodge.estimatedPriority')}
                </p>
                <div className="mt-1.5">
                  <PriorityBadge priority={preview.suggestedPriority} />
                </div>
              </div>
              <div className="bg-[#FFFFFF] p-4">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                  {t('citizen.lodge.expectedSla')}
                </p>
                <p className="text-sm font-mono font-semibold text-[#242725] mt-1">
                  {preview.suggestedSlaHours
                    ? `${preview.suggestedSlaHours} ${t('common.hoursUnit')}`
                    : t('citizen.lodge.toBeConfirmed')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#585751]">
                  {t('citizen.lodge.editableHeadline')}
                </p>
                <input
                  type="text"
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputBaseClass}
                />
                <p className="text-xs text-[#585751] pt-2 leading-relaxed">
                  <strong className="text-[#242725]">{t('citizen.lodge.statementLabel')}</strong>{' '}
                  {description}
                </p>
              </div>

              <div className="border-t md:border-t-0 md:border-l border-[#D6CFC2] pt-4 md:pt-0 md:pl-6 space-y-3 text-sm">
                <div>
                  <span className="text-xs uppercase tracking-[0.08em] text-[#77766F] block">
                    {t('citizen.lodge.extractedLocation')}
                  </span>
                  <span className="font-medium text-[#242725]">
                    {preview.extractedLocation || t('citizen.lodge.notDetected')}
                  </span>
                  {coords.lat !== null && (
                    <span className="block text-xs font-mono text-[#585751]">
                      GPS: {coords.lat}, {coords.lng}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-xs uppercase tracking-[0.08em] text-[#77766F] block">
                    {t('citizen.lodge.detectedDuration')}
                  </span>
                  <span className="font-medium text-[#242725]">
                    {preview.extractedDuration || t('citizen.lodge.durationNotSpecified')}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-[#D6CFC2] pt-5 space-y-4">
              <label className="flex items-start gap-3 text-sm text-[#242725] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#713B3B]"
                />
                <span>{t('citizen.lodge.confirmCheckbox')}</span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setStep('compose')}
                  disabled={submitting}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t('citizen.lodge.editBtn')}</span>
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={!confirmed}
                  loading={submitting}
                  onClick={handleSubmitGrievance}
                >
                  <span>
                    {submitting ? t('citizen.lodge.submittingBtn') : t('citizen.lodge.submitBtn')}
                  </span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 'submitted' && submittedRecord && (
          <motion.div
            key="submitted"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
            className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-start gap-3 border-b border-[#D6CFC2] pb-5">
              <CheckCircle2 className="w-6 h-6 text-[#2E5945] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E5945]">
                  {t('citizen.lodge.recordedEyebrow')}
                </p>
                <h2 className="font-heading text-2xl font-semibold text-[#242725] mt-0.5">
                  {t('citizen.lodge.referenceIdPrefix')}{' '}
                  <span className="font-mono text-[#713B3B]">{submittedRecord.grievanceId}</span>
                </h2>
                <p className="text-sm text-[#585751] mt-1">
                  {submittedRecord.aiProcessed
                    ? t('citizen.lodge.aiCompletedMsg')
                    : t('citizen.lodge.aiFallbackMsg')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div className="border border-[#E8E3D9] bg-[#FFFFFF] p-4">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F]">
                  {t('citizen.lodge.categoryLabel')}
                </p>
                <p className="font-medium text-[#242725] mt-1">
                  {submittedRecord.category || t('common.uncategorized')}
                </p>
              </div>
              <div className="border border-[#E8E3D9] bg-[#FFFFFF] p-4">
  <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F]">
    {t('citizen.detail.responsibleDept')}
  </p>
  <p className="font-medium text-[#713B3B] mt-1">
    {submittedRecord.department?.name || t('common.pendingRouting')}
  </p>
</div>
              <div className="border border-[#E8E3D9] bg-[#FFFFFF] p-4">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F]">
                  {t('citizen.lodge.priorityLabel')}
                </p>
                <div className="mt-1.5">
                  <PriorityBadge priority={submittedRecord.priority} />
                </div>
              </div>
              <div className="border border-[#E8E3D9] bg-[#FFFFFF] p-4">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#77766F]">
                  {t('citizen.lodge.initialStatusLabel')}
                </p>
                <div className="mt-1.5">
                  <StatusBadge status={submittedRecord.status} />
                </div>
              </div>
            </div>

            {submittedRecord.aiSummary && (
              <div className="border-l-2 border-[#713B3B] pl-4 py-1">
                <p className="text-xs uppercase tracking-[0.1em] text-[#77766F] font-semibold">
                  {t('citizen.lodge.aiSummaryLabel')}
                </p>
                <p className="text-sm text-[#242725] mt-1">{submittedRecord.aiSummary}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E8E3D9]">
              <Link to={`/citizen/grievances/${submittedRecord._id}`}>
                <Button variant="primary" size="md">
                  <span>{t('citizen.lodge.trackTimelineBtn')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Button variant="outline" size="md" onClick={handleReset}>
                {t('citizen.lodge.lodgeAnotherBtn')}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
