// js/profile.js
// Carga y actualiza el perfil real del estudiante (GET/PATCH /api/auth/me)
import { apiFetch, getActivePeriod, populateHeaderUser, requireAuth, setUser } from './utils.js';

function renderUser(user) {
  if (!user) return;
  setUser(user);
  populateHeaderUser();

  const firstName = user.firstName || '';
  const lastName = user.lastName || '';
  const fullName = user.name || `${firstName} ${lastName}`.trim() || 'Estudiante UNAH';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'UN';

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value || '—';
  };
  const setVal = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.value = value || '';
  };

  setText('profileAvatar', initials);
  setText('profileShortName', fullName);
  setText('profileAccountBadge', `Cuenta: ${user.accountNumber || '—'}`);
  setText('profileFirstName', firstName || fullName);
  setText('profileLastName', lastName || '—');
  setText('profileAccount', user.accountNumber);
  setText('profileEmail', user.email);
  setText('profileCareer', user.career);

  setVal('editFirstName', firstName);
  setVal('editLastName', lastName);
  setVal('editEmail', user.email);
  setVal('editCareer', user.career);
}

async function initProfile() {
  if (!requireAuth('student')) return;
  populateHeaderUser();

  try {
    const meResp = await apiFetch('/auth/me');
    renderUser(meResp.user || meResp.data || meResp);
  } catch (err) {
    console.error(err);
  }

  try {
    const activePeriod = await getActivePeriod();
    const enrollResp = await apiFetch(`/enroll/me?period=${encodeURIComponent(activePeriod)}`);
    const enrollment = enrollResp.data;
    const count = (enrollment?.sections || []).length;
    const credits = enrollment?.totalCredits ?? 0;
    const countEl = document.getElementById('profileEnrolledCount');
    const creditsEl = document.getElementById('profileEnrolledCredits');
    if (countEl) countEl.textContent = `${count} ${count === 1 ? 'asignatura' : 'asignaturas'}`;
    if (creditsEl) creditsEl.textContent = `${credits} créditos`;
  } catch {
    // Sin matrícula confirmada en el período
  }

  const editForm = document.getElementById('editProfileForm');
  const feedbackEl = document.getElementById('profileFeedback');
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (feedbackEl) {
        feedbackEl.className = 'alert d-none py-2 px-3 small mb-3';
        feedbackEl.textContent = '';
      }

      const payload = {
        firstName: document.getElementById('editFirstName')?.value.trim(),
        lastName: document.getElementById('editLastName')?.value.trim(),
        email: document.getElementById('editEmail')?.value.trim(),
        career: document.getElementById('editCareer')?.value.trim()
      };

      try {
        const resp = await apiFetch('/auth/me', {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        renderUser(resp.user || resp.data);
        if (feedbackEl) {
          feedbackEl.className = 'alert alert-success py-2 px-3 small mb-3';
          feedbackEl.textContent = resp.message || 'Perfil actualizado correctamente.';
        }
      } catch (err) {
        if (feedbackEl) {
          feedbackEl.className = 'alert alert-danger py-2 px-3 small mb-3';
          feedbackEl.textContent = err.message || 'No se pudo actualizar el perfil.';
        }
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', initProfile);
