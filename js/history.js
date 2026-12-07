// js/history.js
// Carga el comprobante oficial, movimientos reales y asignaturas aprobadas (GET /api/auth/me)
import { apiFetch, getActivePeriod, getUser, populateHeaderUser, requireAuth } from './utils.js';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

async function initHistory() {
  if (!requireAuth('student')) return;
  populateHeaderUser();

  const user = getUser();
  const infoEl = document.getElementById('historyStudentInfo');
  if (infoEl && user) {
    infoEl.textContent = `Estudiante: ${user.name || ''} • Cuenta: ${user.accountNumber || ''} • ${user.career || ''}`;
  }

  const activePeriod = await getActivePeriod();
  const container = document.getElementById('currentEnrollmentContainer');
  const eventsContainer = document.getElementById('eventsHistoryContainer');
  const approvedContainer = document.getElementById('approvedSubjectsHistoryContainer');
  const creditsEl = document.getElementById('historyCurrentCredits');
  const statusBadge = document.getElementById('historyStatusBadge');

  // 1. Cargar asignaturas aprobadas / cursadas reales desde /api/auth/me
  if (approvedContainer) {
    try {
      const meResp = await apiFetch('/auth/me');
      const approved = meResp.user?.completedSubjects || [];
      const approvedCredits = approved.reduce((sum, s) => sum + (s.credits || 0), 0);

      const countEl = document.getElementById('historyApprovedCount');
      const uvEl = document.getElementById('historyApprovedCredits');
      if (countEl) countEl.textContent = `${approved.length} ${approved.length === 1 ? 'clase' : 'clases'}`;
      if (uvEl) uvEl.textContent = `${approvedCredits} UV`;

      if (approved.length === 0) {
        approvedContainer.innerHTML = '<div class="text-center py-4 text-muted small">Aún no tienes asignaturas aprobadas registradas en tu expediente.</div>';
      } else {
        const sorted = [...approved].sort((a, b) => (a.curriculumPeriod || 99) - (b.curriculumPeriod || 99) || String(a.code).localeCompare(String(b.code)));
        approvedContainer.innerHTML = `
          <div class="table-responsive">
            <table class="unah-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Asignatura</th>
                  <th>Período Plan</th>
                  <th>UV</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                ${sorted.map((sub) => `
                  <tr>
                    <td><span class="badge bg-light text-dark border font-monospace">${sub.code || ''}</span></td>
                    <td><strong>${sub.name || ''}</strong></td>
                    <td>${sub.curriculumPeriod ? `${sub.curriculumPeriod}°` : '—'}</td>
                    <td><span class="badge bg-warning-subtle text-dark border border-warning">${sub.credits || 0} UV</span></td>
                    <td><span class="badge bg-success-subtle text-success border border-success-subtle">Aprobada</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    } catch {
      approvedContainer.innerHTML = '<div class="text-muted py-3 text-center small">No se pudieron cargar las asignaturas aprobadas.</div>';
    }
  }

  // 2. Comprobante del período activo
  if (container) {
    try {
      const enrollResp = await apiFetch(`/enroll/me?period=${encodeURIComponent(activePeriod)}`);
      const enrollment = enrollResp.data;
      const receiptResp = await apiFetch(`/enroll/${enrollment._id}/receipt`);
      const receipt = receiptResp.data;

      if (creditsEl) creditsEl.textContent = `${receipt.totalCredits || 0} UV`;
      if (statusBadge) {
        statusBadge.className = 'badge bg-success-subtle text-success border border-success-subtle';
        statusBadge.textContent = `Comprobante: ${receipt.receiptCode || 'CONFIRMADO'}`;
      }

      const sections = receipt.sections || [];
      const enrolledDate = receipt.enrolledAt ? new Date(receipt.enrolledAt).toLocaleString('es-HN') : '—';

      container.innerHTML = `
        <div class="p-3 mb-3 rounded border bg-light small">
          <div class="row g-2">
            <div class="col-md-4"><strong>Código Comprobante:</strong> <span class="font-monospace">${receipt.receiptCode || '—'}</span></div>
            <div class="col-md-4"><strong>Fecha de registro:</strong> ${enrolledDate}</div>
            <div class="col-md-4"><strong>Estado:</strong> <span class="text-uppercase fw-bold text-success">${receipt.status || 'confirmed'}</span></div>
          </div>
        </div>
        ${sections.length === 0 ? '<p class="text-muted mb-0">No hay secciones vigentes en este comprobante.</p>' : `
        <div class="table-responsive">
          <table class="unah-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Sección</th>
                <th>Asignatura</th>
                <th>Docente</th>
                <th>Aula</th>
                <th>Horario</th>
                <th>Créditos</th>
              </tr>
            </thead>
            <tbody>
              ${sections.map((sec) => `
                <tr>
                  <td><span class="badge bg-light text-dark border font-monospace">${sec.subject?.code || ''}</span></td>
                  <td><span class="badge bg-secondary-subtle text-dark border">${sec.sectionCode || 'A'}</span></td>
                  <td><strong>${sec.subject?.name || ''}</strong></td>
                  <td>${sec.teacherName || 'Por asignar'}</td>
                  <td><span class="badge bg-light text-dark border">${sec.classroom || '—'}</span></td>
                  <td><small class="text-muted">${Array.isArray(sec.schedule) ? sec.schedule.join(', ') : (sec.schedule || '')}</small></td>
                  <td><span class="badge bg-warning-subtle text-dark border border-warning">${sec.subject?.credits || 0} UV</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`}
      `;
    } catch (err) {
      if (err.status === 404) {
        container.innerHTML = `
          <div class="text-center py-4">
            <p class="text-muted mb-3">Aún no tienes una matrícula confirmada para el período ${activePeriod}.</p>
            <a href="/catalog.html" class="btn-unah-gold no-print">+ Ir a Oferta Académica</a>
          </div>
        `;
      } else {
        container.innerHTML = `<div class="alert alert-warning mb-0">${err.message}</div>`;
      }
    }
  }

  // 3. Movimientos de matrícula y retiros
  if (eventsContainer) {
    try {
      const histResp = await apiFetch('/enroll/history');
      const events = histResp.data?.events || [];

      if (events.length === 0) {
        eventsContainer.innerHTML = '<div class="text-muted py-3 text-center small">Aún no hay movimientos de matrícula, retiro o cancelación registrados.</div>';
        return;
      }

      eventsContainer.innerHTML = `
        <div class="table-responsive">
          <table class="unah-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Acción</th>
                <th>Asignatura</th>
                <th>Sección</th>
                <th>Detalle / Motivo</th>
              </tr>
            </thead>
            <tbody>
              ${events.map((ev) => {
                const cancelled = ev.action === 'cancelled';
                const enrolled = ev.action === 'enrolled';
                const actionLabel = enrolled ? 'Matriculada' : cancelled ? 'Cancelada por administración' : 'Retirada';
                const actionClass = enrolled ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-danger-subtle text-danger border border-danger-subtle';
                const adminName = ev.performedBy
                  ? `${ev.performedBy.firstName || ''} ${ev.performedBy.lastName || ''}`.trim()
                  : '';
                const details = [ev.reason, cancelled && adminName ? `Registrada por: ${adminName}` : ''].filter(Boolean).join(' · ');
                return `
                <tr>
                  <td><small class="text-muted">${ev.createdAt ? new Date(ev.createdAt).toLocaleString('es-HN') : '—'}</small></td>
                  <td>
                    <span class="badge ${actionClass}">
                      ${actionLabel}
                    </span>
                  </td>
                  <td><strong>${ev.section?.subject?.code || ''} - ${ev.section?.subject?.name || 'Asignatura'}</strong></td>
                  <td>${ev.section?.sectionCode || 'A'}</td>
                  <td><small class="text-muted">${escapeHtml(details || '—')}</small></td>
                </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch {
      eventsContainer.innerHTML = '<div class="text-muted py-3 text-center small">No se pudo cargar el historial de movimientos.</div>';
    }
  }
}

document.addEventListener('DOMContentLoaded', initHistory);
