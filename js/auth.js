// js/auth.js
// Handles login, registration and logout using localStorage and mockFetch
import { mockFetch } from './utils.js';

// Helper to redirect if already logged in
function redirectIfAuthenticated() {
  const token = localStorage.getItem('token');
  if (token) {
    window.location.href = 'dashboard.html';
  }
}

// Login form handling
export function initLoginForm() {
  redirectIfAuthenticated();
  const form = document.getElementById('loginForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    try {
      const resp = await mockFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      localStorage.setItem('token', resp.token);
      window.location.href = 'dashboard.html';
    } catch (err) {
      const errDiv = document.getElementById('error');
      if (errDiv) {
        errDiv.textContent = 'Error al iniciar sesión';
        errDiv.classList.remove('d-none');
      }
    }
  });
}

// Register form handling
export function initRegisterForm() {
  redirectIfAuthenticated();
  const form = document.getElementById('registerForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    try {
      await mockFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      // after successful registration go to login
      window.location.href = 'login.html';
    } catch (err) {
      const errDiv = document.getElementById('errorReg');
      if (errDiv) {
        errDiv.textContent = 'Error al registrarse';
        errDiv.classList.remove('d-none');
      }
    }
  });
}

// Logout helper – used from any page
export function logout() {
  localStorage.removeItem('token');
  window.location.href = 'login.html';
}

// Auto‑run when script is loaded (for pages that include it directly)
if (document.getElementById('loginForm')) {
  initLoginForm();
} else if (document.getElementById('registerForm')) {
  initRegisterForm();
}
