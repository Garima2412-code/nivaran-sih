import api from './api';

export async function getDepartmentNews(params = {}) {
  const { data } = await api.get('/api/news', { params });
  return data;
}
