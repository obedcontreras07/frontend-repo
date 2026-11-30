// js/history.js
// Muestra el comprobante de matrícula confirmada y datos del estudiante en Historial
import { getUser, populateHeaderUser, requireAuth } from './utils.js';

function initHistory() {
  if (!requireAuth()) return;
  populateHeaderUser();

  const user = getUser();
  const infoEl = document.getElementById('historyStudentInfo');
  if (infoEl && user) {
    infoEl.textContent = `Estudiante: ${user.name || ''} • Cuenta: ${user.accountNumber || ''} • ${user.career || ''}`;
  }

  const container = document.getElementById('currentEnrollmentContainer');
  const creditsEl = document.getElementById('historyCurrentCredits');
  const statusBadge = document.getElementById('historyStatusBadge');
  if (!container) return;

  const confirmed = JSON.parse(localStorage.getItem('confirmedEnrollment') || 'null');

  if (!confirmed || !Array.isArray(confirmed.sections) || confirmed.sections.length === 0) {
    container.innerHTML = `
      <div class="text-center py-4">
        <p class="text-muted mb-3">Aún no has confirmado tu matrícula para el período II-2026.</p>
        <a href="/catalog.html" class="btn-unah-gold no-print">+ Ir a Oferta Académica</a>
      </div>
    `;
    return;
  }

  const totalCredits = confirmed.sections.reduce((acc, sec) => acc + (sec.subject?.credits || 0), 0);
  if (creditsEl) creditsEl.textContent = `${totalCredits} UV`;
  if (statusBadge) {
    statusBadge.className = 'badge bg-success-subtle text-success border border-success-subtle';
    statusBadge.textContent = 'Matrícula Confirmada';
  }

  container.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Sección</th>
            <th>Asignatura</th>
            <th>Docente</th>
            <th>Horario</th>
            <th>Créditos</th>
          </tr>
        </thead>
        <tbody>
          ${confirmed.sections.map((sec) => `
            <tr>
              <td><span class="badge bg-light text-dark border font-monospace">${sec.subject?.code || ''}</span></td>
              <td><span class="badge bg-secondary-subtle text-dark border">${sec.sectionCode || 'A'}</span></td>
              <td><strong>${sec.subject?.name || ''}</strong></td>
              <td>${sec.teacherName || 'Por asignar'}</td>
              <td><small class="text-muted">${Array.isArray(sec.schedule) ? sec.schedule.join(', ') : (sec.schedule || '')}</small></td>
              <td><span class="badge bg-warning-subtle text-dark border border-warning">${sec.subject?.credits || 0} UV</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', initHistory);
