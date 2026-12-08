import api from './api';
export async function analyzeGrievancePreview({ description, location }) {
  const { data } = await api.post('/api/grievances/analyze', {
    description: description.trim(),
    location: location || {},
  });
  return data;
}
export async function createGrievance({ title, description, location }) {
  const payload = {
    title: title.trim(),
    description: description.trim(),
    location: {
      address: location?.address?.trim() || '',
      ...(typeof location?.lat === 'number' && !Number.isNaN(location.lat) ? { lat: location.lat } : {}),
      ...(typeof location?.lng === 'number' && !Number.isNaN(location.lng) ? { lng: location.lng } : {}),
    },
  };
  const { data } = await api.post('/api/grievances', payload);
  return data;
}

export async function getMyGrievances() {
  const { data } = await api.get('/api/grievances/my');
  return data;
}

export async function getGrievanceById(id) {
  const { data } = await api.get(`/api/grievances/${id}`);
  return data;
}

export async function getAllGrievances(filters = {}) {
  const params = {};
  if (filters.status) params.status = filters.status;
  if (filters.department) params.department = filters.department;
  if (filters.priority) params.priority = filters.priority;
  const { data } = await api.get('/api/grievances', { params });
  return data;
}

export async function updateGrievanceStatus(id, { status, resolutionNote }) {
  const payload = { status };
  if (resolutionNote && resolutionNote.trim()) {
    payload.resolutionNote = resolutionNote.trim();
  }
  const { data } = await api.patch(`/api/grievances/${id}/status`, payload);
  return data;
}
export async function assignGrievance(id, assignedTo) {
  const { data } = await api.patch(`/api/grievances/${id}/assign`, {
    assignedTo,
  });
  return data;
}
