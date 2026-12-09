import api from './api';

export async function getOfficers() {
  const { data } = await api.get('/api/users/officers');
  return data;
}