import api from './api';

export async function getDepartments() {
  const { data } = await api.get('/api/departments');
  return data;
}

export async function getDepartmentById(id) {
  const { data } = await api.get(`/api/departments/${id}`);
  return data;
}

export async function createDepartment({ name, category, slaHours, contactEmail }) {
  const payload = {
    name: name.trim(),
    category: category.trim(),
    ...(slaHours ? { slaHours: Number(slaHours) } : {}),
    ...(contactEmail && contactEmail.trim() ? { contactEmail: contactEmail.trim() } : {}),
  };
  const { data } = await api.post('/api/departments', payload);
  return data;
}
