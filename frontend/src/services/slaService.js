import api from './api';

export async function getAtRiskGrievances(threshold = 0.7) {
  const { data } = await api.get('/api/grievances-sla/at-risk', {
    params: { threshold },
  });
  return data;
}

export async function recalculateSlaRisk() {
  const { data } = await api.post('/api/grievances-sla/recalculate');
  return data;
}
