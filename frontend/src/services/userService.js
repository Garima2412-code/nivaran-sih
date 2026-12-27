import api from './api';

export async function getOfficers() {
  const { data } = await api.get('/api/users/officers');
  return data;
}

export async function getDepartmentHeads() {
  const { data } = await api.get('/api/users/department-heads');
  return data;
}

export async function createDepartmentHead({ name, email, password, departmentId }) {
  const { data } = await api.post('/api/users/department-heads', {
    name: name.trim(),
    email: email.trim(),
    password,
    departmentId,
  });
  return data;
}

export async function deleteDepartmentHead(id) {
  const { data } = await api.delete(`/api/users/department-heads/${id}`);
  return data;
}

export async function getCitizens() {
  const { data } = await api.get('/api/users/citizens');
  return data;
}
