// js/dashboard.js
// Carga el estado real de matrícula desde GET /api/enroll/me usando el período activo
import { apiFetch, getActivePeriod, getUser, populateHeaderUser, requireAuth } from './utils.js';

async function initDashboard() {
  if (!requireAuth('student')) return;
  populateHeaderUser();

  const user = getUser();
  const subtitle = document.querySelector('.unah-subtitle');
  if (subtitle && user?.career) {
    subtitle.textContent = `Carrera: ${user.career} • Cuenta: ${user.accountNumber || ''}`;
  }

  const dashCredits = document.getElementById('dashCredits');
  const classList = document.querySelector('.unah-class-list');
  const activePeriod = await getActivePeriod();

  try {
    const resp = await apiFetch(`/enroll/me?period=${encodeURIComponent(activePeriod)}`);
    const enrollment = resp.data;
    localStorage.setItem('confirmedEnrollment', JSON.stringify(enrollment));

    const sections = enrollment?.sections || [];
    const totalCredits = enrollment?.totalCredits ?? sections.reduce((acc, sec) => acc + (sec.subject?.credits || 0), 0);
    if (dashCredits) dashCredits.textContent = `${totalCredits} créditos`;

    if (classList) {
      if (sections.length === 0) {
        classList.innerHTML = '<div class="text-muted py-3 small">No tienes asignaturas activas en este período.</div>';
      } else {
        classList.innerHTML = sections.map((sec) => `
          <div class="unah-class-row">
            <div class="unah-class-day">${sec.subject?.code || ''} (${sec.sectionCode || 'A'})</div>
            <div class="unah-class-name">${sec.subject?.name || 'Asignatura'} <small class="text-muted ms-1">• ${sec.classroom || ''}</small></div>
            <div class="unah-class-time">${Array.isArray(sec.schedule) ? sec.schedule.join(', ') : (sec.schedule || 'Por definir')}</div>
          </div>
        `).join('');
      }
    }
  } catch (err) {
    if (err.status === 404) {
      localStorage.removeItem('confirmedEnrollment');
      const selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');
      const totalCredits = selected.reduce((acc, item) => acc + (item.credits || 0), 0);
      if (dashCredits) dashCredits.textContent = `${totalCredits} créditos (sin confirmar)`;

      if (classList) {
        if (selected.length === 0) {
          classList.innerHTML = '<div class="text-muted py-3 small">Aún no has seleccionado asignaturas. Ve a <strong>Oferta académica</strong> para iniciar tu matrícula.</div>';
        } else {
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
  }
}

document.addEventListener('DOMContentLoaded', initDashboard);
