import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ArrowRight } from 'lucide-react';
import { useCitizenNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDateTime } from '../../utils/grievanceHelpers';

export default function NotificationBellDropdown({ variant = 'light' }) {
  const { language, t } = useLanguage();
  const {
    events,
    readIds,
    unreadCount,
    loading,
    markOneRead,
    markAllRead,
  } = useCitizenNotifications();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const recentEvents = events.slice(0, 7);
  const isDark = variant === 'dark';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        className={`relative p-2 border transition-colors cursor-pointer ${
          isDark
            ? 'border-white/20 text-[#F6F3EC] hover:bg-white/10'
            : 'border-[#D6CFC2] bg-[#FAF8F4] text-[#242725] hover:border-[#242725]'
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#713B3B] text-[#FAF8F4] text-[10px] font-mono font-semibold flex items-center justify-center rounded-full">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Citizen notifications panel"
          className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FAF8F4] border border-[#242725] shadow-lg z-50 text-[#242725]"
        >
          <div className="px-4 py-3 border-b border-[#D6CFC2] flex items-center justify-between gap-2 bg-[#F6F3EC]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#242725]">
                {t('workspace.citizenLinks.notifications')}
              </p>
              <p className="text-[11px] font-mono text-[#585751]">
                {t('citizen.notifications.unreadCount', { count: unreadCount })}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#713B3B] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t('citizen.notifications.markAllReadShort')}</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#E8E3D9]">
            {loading ? (
              <p className="p-4 text-xs text-[#585751]">{t('citizen.notifications.loadingShort')}</p>
            ) : recentEvents.length === 0 ? (
              <p className="p-6 text-xs text-[#585751] text-center">
                {t('citizen.notifications.emptyShort')}
              </p>
            ) : (
              recentEvents.map((ev) => {
                const isRead = readIds.has(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`p-3.5 space-y-1 transition-colors ${
                      isRead ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {!isRead && (
                          <span
                            className="w-2 h-2 rounded-full bg-[#713B3B] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-mono text-[11px] font-semibold text-[#713B3B] truncate">
                          {ev.grievanceId}
                        </span>
                        {ev.type === 'sla' && (
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#713B3B]/10 text-[#713B3B]">
                            {t('citizen.notifications.slaTag')}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-[#77766F] shrink-0">
                        {formatDateTime(ev.timestamp, language)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        markOneRead(ev.id);
                        setOpen(false);
                        navigate(`/citizen/grievances/${ev.grievanceMongoId}`);
                      }}
                      className="w-full text-left cursor-pointer group"
                    >
                      <p className="text-xs font-medium text-[#242725] group-hover:text-[#713B3B] truncate">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-[#585751] line-clamp-2 mt-0.5">
                        {ev.message}
                      </p>
                    </button>

                    {!isRead && (
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => markOneRead(ev.id)}
                          className="text-[11px] text-[#713B3B] hover:underline cursor-pointer"
                        >
                          {t('citizen.notifications.markOneRead')}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#D6CFC2] bg-[#F6F3EC] flex items-center justify-between">
            <Link
              to="/citizen/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#713B3B] hover:underline inline-flex items-center gap-1"
            >
              <span>{t('citizen.notifications.viewAll')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
