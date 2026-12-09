import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, AlertCircle, ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getMyGrievances } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { deriveNotificationsFromGrievances, formatDateTime } from '../../utils/grievanceHelpers';
import { translateApiError } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const storageKey = `jansahay_read_notices_${user?._id || 'anon'}`;

  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'sla'
  const [readState, setReadState] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return {
        key: storageKey,
        ids: saved ? new Set(JSON.parse(saved)) : new Set(),
      };
    } catch {
      return { key: storageKey, ids: new Set() };
    }
  });

  const readIds = useMemo(() => {
    if (readState.key === storageKey) return readState.ids;
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  }, [readState, storageKey]);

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
        if (active) setError(extractApiError(err, 'Unable to load notifications.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const events = useMemo(
    () => deriveNotificationsFromGrievances(grievances, language),
    [grievances, language]
  );

  const persistRead = (nextSet) => {
    setReadState({ key: storageKey, ids: nextSet });
    try {
      localStorage.setItem(storageKey, JSON.stringify([...nextSet]));
    } catch {
      // ignore storage quota errors
    }
  };

  const markAllRead = () => {
    const next = new Set(events.map((e) => e.id));
    persistRead(next);
  };

  const markOneRead = (id) => {
    if (readIds.has(id)) return;
    const next = new Set(readIds);
    next.add(id);
    persistRead(next);
  };

  const visibleEvents = useMemo(() => {
    return events.filter((ev) => {
      if (filter === 'unread') return !readIds.has(ev.id);
      if (filter === 'sla') return ev.type === 'sla';
      return true;
    });
  }, [events, filter, readIds]);

  const unreadCount = events.filter((e) => !readIds.has(e.id)).length;
  const translatedError = translateApiError(error, language);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CFC2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            {t('citizen.notifications.eyebrow')}
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            {t('citizen.notifications.heading')}
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            {t('citizen.notifications.subtitle')}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="w-4 h-4" />
            <span>{t('citizen.notifications.markAllRead', { count: unreadCount })}</span>
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: t('citizen.notifications.tabAll', { count: events.length }) },
          { key: 'unread', label: t('citizen.notifications.tabUnread', { count: unreadCount }) },
          { key: 'sla', label: t('citizen.notifications.tabSla') },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
              filter === tab.key
                ? 'bg-[#242725] text-[#F6F3EC] border-[#242725]'
                : 'bg-[#FAF8F4] text-[#242725] border-[#C9C1B2] hover:border-[#242725]'
            }`}
          >
            {tab.label}
          </button>
        ))}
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
        <LoadingState label={t('citizen.notifications.loading')} />
      ) : visibleEvents.length === 0 ? (
        <EmptyState
          title={t('citizen.notifications.emptyTitle')}
          description={t('citizen.notifications.emptyDesc')}
          action={
            <Link to="/citizen/lodge">
              <Button variant="primary" size="md">
                {t('citizen.notifications.lodgeBtn')}
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="border border-[#D6CFC2] bg-[#FAF8F4] divide-y divide-[#E8E3D9]">
          {visibleEvents.map((ev) => {
            const isUnread = !readIds.has(ev.id);
            return (
              <Link
                key={ev.id}
                to={`/citizen/grievances/${ev.grievanceMongoId}`}
                onClick={() => markOneRead(ev.id)}
                className={`block p-5 hover:bg-[#F6F3EC] transition-colors ${
                  isUnread ? 'border-l-[3px] border-l-[#713B3B]' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Bell
                      className={`w-3.5 h-3.5 shrink-0 ${
                        ev.type === 'sla' ? 'text-[#713B3B]' : 'text-[#585751]'
                      }`}
                    />
                    <span className="font-mono text-xs font-semibold text-[#713B3B]">
                      {ev.grievanceId}
                    </span>
                    <StatusBadge status={ev.status} />
                    {isUnread && (
                      <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#713B3B]">
                        {t('citizen.notifications.newBadge')}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-[#77766F]">
                    {formatDateTime(ev.timestamp, language)}
                  </span>
                </div>

                <div className="mt-2 flex items-end justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#242725]">{ev.title}</p>
                    <p className="text-sm text-[#585751] leading-relaxed">{ev.message}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#585751] shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
