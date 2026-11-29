// js/dashboard.js
// Protege la vista del panel, muestra el usuario autenticado y refleja su matrícula
import { getUser, populateHeaderUser, requireAuth } from './utils.js';

function initDashboard() {
  if (!requireAuth()) return;
  populateHeaderUser();

  const user = getUser();
  const subtitle = document.querySelector('.unah-subtitle');
  if (subtitle && user?.career) {
    subtitle.textContent = `Carrera: ${user.career} • Cuenta: ${user.accountNumber || ''}`;
  }

  const dashCredits = document.getElementById('dashCredits');
  const classList = document.querySelector('.unah-class-list');
  const confirmed = JSON.parse(localStorage.getItem('confirmedEnrollment') || 'null');
  const selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');

  if (confirmed && Array.isArray(confirmed.sections) && confirmed.sections.length > 0) {
    const totalCredits = confirmed.sections.reduce((acc, sec) => acc + (sec.subject?.credits || 0), 0);
    if (dashCredits) dashCredits.textContent = `${totalCredits} créditos`;

    if (classList) {
      classList.innerHTML = confirmed.sections.map((sec) => `
        <div class="unah-class-row">
          <div class="unah-class-day">${sec.subject?.code || ''} (${sec.sectionCode || 'A'})</div>
          <div class="unah-class-name">${sec.subject?.name || 'Asignatura'}</div>
          <div class="unah-class-time">${Array.isArray(sec.schedule) ? sec.schedule.join(', ') : (sec.schedule || 'Por definir')}</div>
        </div>
      `).join('');
    }
  } else if (selected.length > 0) {
    const totalCredits = selected.reduce((acc, item) => acc + (item.credits || 0), 0);
    if (dashCredits) dashCredits.textContent = `${totalCredits} créditos (pre-matrícula)`;

    if (classList) {
      classList.innerHTML = selected.map((item) => `
        <div class="unah-class-row">
          <div class="unah-class-day">${item.code || ''} (${item.sectionCode || 'A'})</div>
          <div class="unah-class-name">${item.name || 'Asignatura'}</div>
          <div class="unah-class-time">${item.schedule || 'Por confirmar'}</div>
        </div>
      `).join('');
    }
  }
}

document.addEventListener('DOMContentLoaded', initDashboard);
