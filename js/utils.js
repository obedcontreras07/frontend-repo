// utils.js – Cliente HTTP real para la API del Sistema Registro UNAH
export const API_BASE = 'http://localhost:3000/api';

export function getToken() {
  return localStorage.getItem('token');
}

export function getUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function requireAuth() {
  if (!getToken()) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('selectedSubjects');
  localStorage.removeItem('confirmedEnrollment');
  localStorage.removeItem('initializedDefaults');
  window.location.href = '/login.html';
}

export function populateHeaderUser() {
  const user = getUser();
  const userNameEl = document.getElementById('userName');
  if (userNameEl && user) {
    userNameEl.textContent = user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Estudiante UNAH';
  }
}

// Exponer logout globalmente para botones con onclick="logout()"
window.logout = logout;

export async function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers
    });
  } catch (networkErr) {
    const error = new Error('No se pudo conectar con el servidor del backend (http://localhost:3000). Verifica que la API esté ejecutándose.');
    error.isNetworkError = true;
    throw error;
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    if (response.status === 401 && !endpoint.includes('/auth/')) {
      logout();
    }
    const error = new Error(data.message || `Error ${response.status} en la solicitud`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
