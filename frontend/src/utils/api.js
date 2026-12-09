const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('Unable to connect to the backend server. Please ensure it is running on port 5001.');
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const validationDetails = Array.isArray(data?.errors)
      ? data.errors.map((err) => err.message).filter(Boolean).join(', ')
      : '';
    const message = validationDetails || data?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function loginUser(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function registerUser(name, email, password) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
}

export function getDepartments() {
  return apiRequest('/departments');
}

export function createDepartment(payload, token) {
  return apiRequest('/departments', {
    method: 'POST',
    body: payload,
    token,
  });
}

export function updateDepartment(id, payload, token) {
  return apiRequest(`/departments/${id}`, {
    method: 'PATCH',
    body: payload,
    token,
  });
}

export function deleteDepartment(id, token) {
  return apiRequest(`/departments/${id}`, {
    method: 'DELETE',
    token,
  });
}
