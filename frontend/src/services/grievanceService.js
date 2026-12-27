import api from './api';
export async function analyzeGrievancePreview({ title, description, location }) {
  const { data } = await api.post('/api/grievances/analyze', {
    ...(title && title.trim() ? { title: title.trim() } : {}),
    description: description.trim(),
    location: location || {},
  });
  return data;
}
export async function createGrievance({ title, description, location, photo }) {
  const cleanLocation = {
    address: location?.address?.trim() || '',
    ...(typeof location?.lat === 'number' && !Number.isNaN(location.lat) ? { lat: location.lat } : {}),
    ...(typeof location?.lng === 'number' && !Number.isNaN(location.lng) ? { lng: location.lng } : {}),
  };

  if (photo instanceof File) {
    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('location', JSON.stringify(cleanLocation));
    formData.append('photo', photo);
    const { data } = await api.post('/api/grievances', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }

  const payload = {
    title: title.trim(),
    description: description.trim(),
    location: cleanLocation,
  };
  const { data } = await api.post('/api/grievances', payload);
  return data;
}

export async function transcribeGrievanceAudio(audioBlob, filename = 'recording.webm') {
  const formData = new FormData();
  formData.append('file', audioBlob, filename);
  const { data } = await api.post('/api/grievances/transcribe', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 35000,
  });
  return data;
}

export async function submitGrievanceFeedback(id, { rating, comment }) {
  const { data } = await api.post(`/api/grievances/${id}/feedback`, {
    rating: Number(rating),
    ...(comment && comment.trim() ? { comment: comment.trim() } : {}),
  });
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
  if (filters.imageStatus) params.imageStatus = filters.imageStatus;
  const { data } = await api.get('/api/grievances', { params });
  return data;
}

export async function updateGrievanceStatus(
  id,
  { status, resolutionNote, progressRemark, actionsTaken }
) {
  const payload = { status };
  if (resolutionNote && resolutionNote.trim()) {
    payload.resolutionNote = resolutionNote.trim();
  }
  if (progressRemark && progressRemark.trim()) {
    payload.progressRemark = progressRemark.trim();
  }
  if (actionsTaken && actionsTaken.trim()) {
    payload.actionsTaken = actionsTaken.trim();
  }
  const { data } = await api.patch(`/api/grievances/${id}/status`, payload);
  return data;
}

export async function addGrievanceRemark(id, { remark, actionsTaken }) {
  const payload = {};
  if (remark && remark.trim()) payload.remark = remark.trim();
  if (actionsTaken && actionsTaken.trim()) payload.actionsTaken = actionsTaken.trim();
  const { data } = await api.post(`/api/grievances/${id}/remarks`, payload);
  return data;
}
export async function assignGrievance(id, departmentId) {
  const { data } = await api.patch(`/api/grievances/${id}/assign`, {
    departmentId,
  });
  return data;
}
