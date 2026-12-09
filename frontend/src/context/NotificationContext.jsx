import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from './LanguageContext';
import { getMyGrievances } from '../services/grievanceService';
import { extractApiError } from '../services/api';
import { deriveNotificationsFromGrievances } from '../utils/grievanceHelpers';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { language } = useLanguage();
  const isCitizen = isAuthenticated && user?.role === 'citizen';
  const storageKey = `jansahay_read_notices_${user?._id || 'anon'}`;

  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setReadIds(saved ? new Set(JSON.parse(saved)) : new Set());
    } catch {
      setReadIds(new Set());
    }
  }, [storageKey]);

  const refreshNotifications = useCallback(async () => {
    if (!isCitizen) {
      setGrievances([]);
      setError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getMyGrievances();
      setGrievances(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(extractApiError(err, 'Unable to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [isCitizen]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const events = useMemo(
    () => deriveNotificationsFromGrievances(grievances, language),
    [grievances, language]
  );

  const persistRead = useCallback(
    (nextSet) => {
      setReadIds(nextSet);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...nextSet]));
      } catch {
        // ignore storage quota errors
      }
    },
    [storageKey]
  );

  const markAllRead = useCallback(() => {
    persistRead(new Set(events.map((e) => e.id)));
  }, [events, persistRead]);

  const markOneRead = useCallback(
    (id) => {
      setReadIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        try {
          localStorage.setItem(storageKey, JSON.stringify([...next]));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [storageKey]
  );

  const unreadCount = useMemo(
    () => events.filter((e) => !readIds.has(e.id)).length,
    [events, readIds]
  );

  const value = useMemo(
    () => ({
      events,
      readIds,
      unreadCount,
      loading,
      error,
      markOneRead,
      markAllRead,
      refreshNotifications,
    }),
    [events, readIds, unreadCount, loading, error, markOneRead, markAllRead, refreshNotifications]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useCitizenNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useCitizenNotifications must be used within NotificationProvider');
  }
  return ctx;
}
