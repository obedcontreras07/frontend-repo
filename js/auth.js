// js/auth.js
// Manejo de inicio de sesión, registro y redirección por rol conectado a la API REST
import { apiFetch, getToken, getUser, logout, setUser } from './utils.js';

function redirectIfAuthenticated() {
  if (getToken()) {
    const user = getUser();
    window.location.href = user?.role === 'admin' ? '/admin.html' : '/dashboard.html';
  }
}

export function initLoginForm() {
  redirectIfAuthenticated();
  const form = document.getElementById('loginForm');
  if (!form) return;

  const btnStudent = document.getElementById('roleBtnStudent');
  const btnAdmin = document.getElementById('roleBtnAdmin');
  const selectedRoleInput = document.getElementById('selectedRole');
  const loginTitle = document.getElementById('loginTitle');
  const loginDesc = document.getElementById('loginDesc');
  const accountLabel = document.getElementById('accountLabel');
  const accountInput = document.getElementById('accountNumber');

  function setLoginRole(role) {
    if (selectedRoleInput) selectedRoleInput.value = role;
    const isAdmin = role === 'admin';

    if (btnStudent && btnAdmin) {
      btnStudent.style.background = isAdmin ? 'transparent' : 'var(--unah-blue-dark)';
      btnStudent.style.color = isAdmin ? 'var(--unah-muted)' : '#ffffff';
      btnAdmin.style.background = isAdmin ? 'var(--unah-blue-dark)' : 'transparent';
      btnAdmin.style.color = isAdmin ? '#ffffff' : 'var(--unah-muted)';
    }
    if (loginTitle) loginTitle.textContent = isAdmin ? 'Portal Administrativo' : 'Portal Estudiantil';
    if (loginDesc) loginDesc.textContent = isAdmin
      ? 'Acceso exclusivo para gestión académica DIPP'
      : 'Ingresa tus credenciales oficiales para gestionar tu matrícula';
    if (accountLabel) accountLabel.textContent = isAdmin ? 'Usuario Administrativo' : 'Número de Cuenta';
    if (accountInput) accountInput.placeholder = isAdmin ? 'Ej: admin' : 'Ej: 20260000000';
  }

  btnStudent?.addEventListener('click', () => setLoginRole('student'));
  btnAdmin?.addEventListener('click', () => setLoginRole('admin'));

  const params = new URLSearchParams(window.location.search);
  if (params.get('registered') === '1') {
    const errDiv = document.getElementById('error');
    if (errDiv) {
      errDiv.className = 'alert alert-success py-2 px-3 small mb-3';
      errDiv.textContent = 'Expediente registrado correctamente. Inicia sesión con tu número de cuenta.';
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errDiv = document.getElementById('error');
    const submitBtn = form.querySelector('button[type="submit"]');
    if (errDiv) {
      errDiv.className = 'alert alert-danger d-none py-2 px-3 small mb-3';
      errDiv.textContent = '';
    }

    const data = Object.fromEntries(new FormData(form));
    const expectedRole = selectedRoleInput?.value || 'student';
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verificando credenciales...';
    }

    try {
      const resp = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          accountNumber: data.accountNumber?.trim(),
          password: data.password
        })
      });

      const actualRole = resp.user?.role || 'student';
      if (expectedRole !== actualRole) {
        const msg = actualRole === 'admin'
          ? 'Esta cuenta es de Administrador. Selecciona la pestaña "Administrador" para ingresar.'
          : 'Esta cuenta es de Estudiante. Selecciona la pestaña "Estudiante" para ingresar.';
        throw new Error(msg);
      }

      localStorage.setItem('token', resp.token);
      if (resp.user) setUser(resp.user);
      window.location.href = actualRole === 'admin' ? '/admin.html' : '/dashboard.html';
    } catch (err) {
      if (errDiv) {
        errDiv.textContent = err.message || 'Error al iniciar sesión';
        errDiv.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    }
  });
}

export function initRegisterForm() {
  redirectIfAuthenticated();
  const form = document.getElementById('registerForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errDiv = document.getElementById('errorReg');
    const submitBtn = form.querySelector('button[type="submit"]');
    if (errDiv) {
      errDiv.classList.add('d-none');
      errDiv.textContent = '';
    }

    const data = Object.fromEntries(new FormData(form));
    const originalBtnText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Registrando expediente...';
    }

    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          firstName: data.firstName?.trim(),
          lastName: data.lastName?.trim(),
          email: data.email?.trim(),
          accountNumber: data.accountNumber?.trim(),
          career: data.career?.trim(),
          password: data.password
        })
      });

      window.location.href = '/login.html?registered=1';
    } catch (err) {
      if (errDiv) {
        errDiv.textContent = err.message || 'Error al registrarse';
        errDiv.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}

export { logout };

if (document.getElementById('loginForm')) {
  initLoginForm();
} else if (document.getElementById('registerForm')) {
  initRegisterForm();
}
