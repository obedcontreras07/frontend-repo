// js/selection.js
// Muestra asignaturas seleccionadas y confirma matrícula mediante POST /api/enroll
import { apiFetch, populateHeaderUser, requireAuth } from './utils.js';

const CURRENT_PERIOD = 'II-2026';

export function loadSelection() {
  if (!requireAuth()) return;
  populateHeaderUser();

  const container = document.getElementById('selectionContainer');
  const totalCreditsElem = document.getElementById('totalCredits');
  const confirmBtn = document.getElementById('confirmBtn');
  if (!container) return;

  function showFeedback(message, type = 'danger') {
    let feedback = document.getElementById('enrollmentFeedback');
    if (!feedback) {
      feedback = document.createElement('div');
      feedback.id = 'enrollmentFeedback';
      container.parentNode.insertBefore(feedback, container);
    }
    feedback.className = `alert alert-${type} py-2 px-3 small mb-3`;
    feedback.textContent = message;
  }

  function render() {
    const selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');
    const confirmed = JSON.parse(localStorage.getItem('confirmedEnrollment') || 'null');

    const totalCredits = selected.reduce((acc, curr) => acc + (curr.credits || 0), 0);
    if (totalCreditsElem) totalCreditsElem.textContent = `${totalCredits} créditos`;

    if (selected.length === 0) {
      if (confirmed && Array.isArray(confirmed.sections) && confirmed.sections.length > 0) {
        const confirmedCredits = confirmed.sections.reduce((acc, sec) => acc + (sec.subject?.credits || 0), 0);
        if (totalCreditsElem) totalCreditsElem.textContent = `${confirmedCredits} créditos`;

        container.innerHTML = `
          <div class="alert alert-success mb-3">
            <strong>Matrícula confirmada oficialmente</strong> para el período <strong>${confirmed.period || CURRENT_PERIOD}</strong>.
          </div>
          <div class="table-responsive">
            <table class="unah-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Sección</th>
                  <th>Asignatura</th>
                  <th>Créditos</th>
                  <th>Estado DIPP</th>
                </tr>
              </thead>
              <tbody>
                ${confirmed.sections.map((sec) => `
                  <tr>
                    <td><span class="badge bg-light text-dark border font-monospace">${sec.subject?.code || ''}</span></td>
                    <td><span class="badge bg-secondary-subtle text-dark border">${sec.sectionCode || 'A'}</span></td>
                    <td><strong>${sec.subject?.name || ''}</strong></td>
                    <td><span class="badge bg-warning-subtle text-dark border border-warning">${sec.subject?.credits || 0} UV</span></td>
                    <td><span class="badge bg-success-subtle text-success border border-success-subtle">Confirmada</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div class="text-center py-5">
            <p class="text-muted mb-3">No tienes asignaturas seleccionadas actualmente en tu expediente.</p>
            <a href="/catalog.html" class="btn-unah-gold">+ Ver Oferta Académica</a>
          </div>
        `;
      }
      if (confirmBtn) confirmBtn.style.display = 'none';
      return;
    }

    if (confirmBtn) confirmBtn.style.display = 'inline-block';

    container.innerHTML = `
      <div class="table-responsive">
        <table class="unah-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Sección</th>
              <th>Asignatura</th>
              <th>Créditos</th>
              <th>Estado DIPP</th>
              <th style="text-align: right;">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${selected.map((item, index) => `
              <tr>
                <td><span class="badge bg-light text-dark border font-monospace">${item.code}</span></td>
                <td><span class="badge bg-secondary-subtle text-dark border">${item.sectionCode || 'A'}</span></td>
                <td><strong>${item.name}</strong></td>
                <td><span class="badge bg-warning-subtle text-dark border border-warning">${item.credits} UV</span></td>
                <td><span class="badge bg-info-subtle text-primary border border-info-subtle">Pre-matriculada</span></td>
                <td style="text-align: right;">
                  <button class="btn-unah-danger btn-remove" data-index="${index}">
                    Eliminar
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    container.querySelectorAll('.btn-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        selected.splice(idx, 1);
        localStorage.setItem('selectedSubjects', JSON.stringify(selected));
        render();
      });
    });
  }

  if (confirmBtn) {
    confirmBtn.addEventListener('click', async () => {
      const selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');
      const sectionIds = selected.map((item) => item.sectionId).filter(Boolean);

      if (sectionIds.length === 0 || sectionIds.length !== selected.length) {
        showFeedback('Hay asignaturas sin sección válida. Elimínalas y vuelve a seleccionarlas desde Oferta Académica.');
        return;
      }

      const originalText = confirmBtn.textContent;
      confirmBtn.disabled = true;
      confirmBtn.textContent = 'Confirmando matrícula...';

      try {
        const resp = await apiFetch('/enroll', {
          method: 'POST',
          body: JSON.stringify({
            sectionIds,
            period: CURRENT_PERIOD
          })
        });

        localStorage.setItem('confirmedEnrollment', JSON.stringify(resp.data));
        localStorage.removeItem('selectedSubjects');
        alert(resp.message || '¡Matrícula confirmada oficialmente en el sistema DIPP de la UNAH!');
        window.location.href = '/dashboard.html';
      } catch (err) {
        showFeedback(err.message || 'No se pudo confirmar la matrícula.');
        confirmBtn.disabled = false;
        confirmBtn.textContent = originalText;
      }
    });
  }

  render();
}

document.addEventListener('DOMContentLoaded', loadSelection);
