// js/profile.js
// Carga los datos reales del estudiante autenticado en Mi Perfil
import { getUser, populateHeaderUser, requireAuth } from './utils.js';

function initProfile() {
  if (!requireAuth()) return;
  populateHeaderUser();

  const user = getUser();
  if (!user) return;

  const firstName = user.firstName || '';
  const lastName = user.lastName || '';
  const fullName = user.name || `${firstName} ${lastName}`.trim() || 'Estudiante UNAH';

  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'UN';
  const avatarEl = document.getElementById('profileAvatar');
  if (avatarEl) avatarEl.textContent = initials;

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value || '—';
  };

  setText('profileShortName', fullName);
  setText('profileAccountBadge', `Cuenta: ${user.accountNumber || '—'}`);
  setText('profileFirstName', firstName || fullName);
  setText('profileLastName', lastName || '—');
  setText('profileAccount', user.accountNumber);
  setText('profileEmail', user.email);
  setText('profileCareer', user.career);

  const confirmed = JSON.parse(localStorage.getItem('confirmedEnrollment') || 'null');
  if (confirmed && Array.isArray(confirmed.sections)) {
    const count = confirmed.sections.length;
    const credits = confirmed.sections.reduce((acc, sec) => acc + (sec.subject?.credits || 0), 0);
    setText('profileEnrolledCount', `${count} ${count === 1 ? 'asignatura' : 'asignaturas'}`);
    setText('profileEnrolledCredits', `${credits} créditos`);
  }
}

document.addEventListener('DOMContentLoaded', initProfile);
