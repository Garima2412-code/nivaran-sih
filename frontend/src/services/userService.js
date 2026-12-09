import api from './api';

export async function getOfficers() {
  const { data } = await api.get('/api/users/officers');
  return data;
}

export async function getMyProfile() {
  const { data } = await api.get('/api/users/profile');
  return data;
}

export async function updateMyProfile(payload) {
  const { data } = await api.patch('/api/users/profile', payload);
  return data;
}
