import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, Search } from 'lucide-react';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getMyGrievances, getAllGrievances, getGrievanceById } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/grievanceHelpers';
import { translateApiError } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function TrackLookupPage() {
  const { isAuthenticated, isStaff } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [validationErrorKey, setValidationErrorKey] = useState('');
  const [apiError, setApiError] = useState('');
  const [matches, setMatches] = useState(null);

  const displayedError = validationErrorKey
    ? t(validationErrorKey)
    : apiError
    ? translateApiError(apiError, language)
    : '';

  const handleLookup = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setApiError('');
      setValidationErrorKey('track.emptyQueryError');
      return;
    }

    setValidationErrorKey('');
    setApiError('');
    setSearching(true);
    setMatches(null);

    try {
      // If user entered a 24-char Mongo ObjectId, look up directly via GET /api/grievances/:id
      if (/^[a-fA-F0-9]{24}$/.test(trimmed)) {
        const record = await getGrievanceById(trimmed);
        navigate(isStaff ? `/staff/grievances/${record._id}` : `/citizen/grievances/${record._id}`);
        return;
      }

      // Otherwise search inside the authenticated user's accessible grievances
      const list = isStaff ? await getAllGrievances() : await getMyGrievances();
      const lower = trimmed.toLowerCase();
      const filtered = list.filter(
        (g) =>
          g.grievanceId?.toLowerCase().includes(lower) ||
          g.title?.toLowerCase().includes(lower)
      );
      setMatches(filtered);
    } catch (err) {
      setApiError(extractApiError(err, 'Unable to look up grievance.'));
    } finally {
      setSearching(false);
    }
  };

  return (
    <motion.section {...pageTransition} className="py-16 lg:py-24 bg-[#F6F3EC]">
      <div className="max-w-3xl mx-auto px-5 sm:px-8">
        <div className="border-b border-[#D6CFC2] pb-6 mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            {t('track.eyebrow')}
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#242725] mt-2">
            {t('track.heading')}
          </h1>
          <p className="text-sm sm:text-base text-[#585751] mt-2 leading-relaxed">
            {t('track.subtitle')}
          </p>
        </div>

        {!isAuthenticated ? (
          <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-7 sm:p-8 space-y-5">
            <div className="flex items-start gap-3.5">
              <Lock className="w-5 h-5 text-[#713B3B] mt-0.5 shrink-0" />
              <div className="space-y-2">
                <h2 className="font-heading text-lg font-semibold text-[#242725]">
                  {t('track.authTitle')}
                </h2>
                <p className="text-sm text-[#585751] leading-relaxed">
                  {t('track.authDescription')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E8E3D9]">
              <Link to="/login" state={{ from: '/track' }}>
                <Button variant="primary" size="md">
                  <span>{t('track.signInBtn')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="outline" size="md">
                  {t('track.createAccountBtn')}
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <form
              onSubmit={handleLookup}
              noValidate
              className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 sm:p-7 space-y-4"
            >
              <FormField
                id="track-query"
                label={t('track.fieldLabel')}
                hint={t('track.fieldHint')}
                error={displayedError}
                required
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="track-query"
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (validationErrorKey) setValidationErrorKey('');
                    }}
                    placeholder={t('track.placeholder')}
                    className={inputBaseClass}
                  />
                  <Button type="submit" variant="primary" size="md" loading={searching} className="shrink-0">
                    <Search className="w-4 h-4" />
                    <span>{searching ? t('track.searchingBtn') : t('track.findRecordBtn')}</span>
                  </Button>
                </div>
              </FormField>
            </form>

            {searching && (
              <div className="border border-[#D6CFC2] bg-[#FAF8F4] px-6">
                <LoadingState label={t('track.searchingStatus')} rows={2} />
              </div>
            )}

            {!searching && Array.isArray(matches) && (
              <div className="border border-[#D6CFC2] bg-[#FAF8F4]">
                <div className="px-5 py-3.5 border-b border-[#D6CFC2] flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#585751]">
                    {t('track.matchingRecords', { count: matches.length })}
                  </span>
                  <Link
                    to={isStaff ? '/staff/grievances' : '/citizen/grievances'}
                    className="text-xs font-medium text-[#713B3B] hover:underline"
                  >
                    {t('track.viewFullLedger')}
                  </Link>
                </div>

                {matches.length === 0 ? (
                  <p className="p-6 text-sm text-[#585751]">
                    {t('track.noMatches', { query: query.trim() })}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E8E3D9]">
                    {matches.map((g) => (
                      <li key={g._id}>
                        <Link
                          to={isStaff ? `/staff/grievances/${g._id}` : `/citizen/grievances/${g._id}`}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-[#F6F3EC] transition-colors"
                        >
                          <div>
                            <p className="font-mono text-xs text-[#713B3B] font-semibold">
                              {g.grievanceId}
                            </p>
                            <p className="font-medium text-sm text-[#242725] mt-0.5">
                              {g.title}
                            </p>
                            <p className="text-xs text-[#585751] mt-0.5">
                              {g.department?.name || t('common.pendingRouting')} ·{' '}
                              {t('track.filedLabel', { date: formatDate(g.createdAt, language) })}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <StatusBadge status={g.status} />
                            <ArrowRight className="w-4 h-4 text-[#585751]" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.section>
  );
}
