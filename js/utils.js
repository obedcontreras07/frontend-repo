// utils.js – Cliente HTTP real para la API del Sistema Registro UNAH
const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
export const API_BASE = isLocal
  ? 'http://localhost:3000/api'
  : 'https://registro-unah-backend.onrender.com/api';
export const CURRENT_PERIOD = 'II-2026';

export async function getActivePeriod() {
  try {
    const resp = await apiFetch('/periods/active');
    const code = resp?.data?.code;
    if (code) {
      document.querySelectorAll('.js-current-period').forEach((el) => {
        el.textContent = code;
      });
      return code;
    }
  } catch {
    // Fallback si no hay período abierto o el endpoint aún no responde
  }
  return CURRENT_PERIOD;
}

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

export function setUser(user) {
  if (user) localStorage.setItem('user', JSON.stringify(user));
}

export function requireAuth(requiredRole = null) {
  const token = getToken();
  if (!token) {
    window.location.href = '/login.html';
    return false;
  }
  const user = getUser();
  if (requiredRole && user?.role && user.role !== requiredRole) {
    window.location.href = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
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
  } catch {
    const error = new Error(isLocal
      ? 'No se pudo conectar con el servidor del backend. Verifica que la API esté ejecutándose en http://localhost:3000.'
      : 'No se pudo conectar con el servicio de matrícula. Intenta de nuevo más tarde.');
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
