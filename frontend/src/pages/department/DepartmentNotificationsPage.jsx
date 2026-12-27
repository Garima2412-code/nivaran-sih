import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, AlertCircle, ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { useLanguage } from '../../context/LanguageContext';
import {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../services/notificationService';
import { extractApiError } from '../../services/api';
import { formatDateTime } from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

export default function DepartmentNotificationsPage() {
  const { language } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setError('');
    try {
      const res = await getMyNotifications();
      setNotifications(Array.isArray(res?.notifications) ? res.notifications : []);
      setUnreadCount(res?.unreadCount || 0);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6CFC2] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            Department Alerts
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            Notifications ({unreadCount} unread)
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            Real-time alerts when grievances are routed or assigned to your department.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Read</span>
          </Button>
        )}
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
        <LoadingState label="Loading notifications..." rows={4} />
      ) : notifications.length === 0 ? (
        <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-8 text-center text-sm text-[#585751]">
          <Bell className="w-6 h-6 text-[#713B3B] mx-auto mb-2" />
          <p className="font-medium text-[#242725]">No notifications yet</p>
          <p className="mt-1">You will be notified here whenever a new grievance is assigned to your department.</p>
        </div>
      ) : (
        <div className="border border-[#D6CFC2] bg-[#FAF8F4] divide-y divide-[#E8E3D9]">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                n.isRead ? 'opacity-75' : 'bg-[#F6F3EC]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-[#713B3B]" aria-label="Unread" />
                  )}
                  <p className="font-semibold text-sm text-[#242725]">{n.title}</p>
                </div>
                <p className="text-sm text-[#585751]">{n.message}</p>
                <p className="text-[11px] font-mono text-[#77766F]">
                  {formatDateTime(n.createdAt, language)}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="text-xs font-medium text-[#585751] hover:text-[#242725] underline cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
                {n.grievance && (
                  <Link
                    to={`/department/grievances/${n.grievance}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#713B3B] hover:underline"
                  >
                    <span>View Complaint</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
