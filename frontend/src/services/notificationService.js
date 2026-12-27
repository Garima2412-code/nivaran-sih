import api from './api';

export async function getMyNotifications() {
  const { data } = await api.get('/api/notifications');
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/api/notifications/${id}/read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch('/api/notifications/read-all');
  return data;
}
