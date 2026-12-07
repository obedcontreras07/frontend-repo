// js/selection.js
// Gestiona la selección provisional, confirmación (POST /api/enroll) y retiro (POST /api/enroll/:id/withdraw)
import { apiFetch, getActivePeriod, populateHeaderUser, requireAuth } from './utils.js';

export async function loadSelection() {
  if (!requireAuth('student')) return;
  populateHeaderUser();

  const activePeriod = await getActivePeriod();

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

  function renderConfirmed(enrollment) {
    const sections = enrollment.sections || [];
    const totalCredits = enrollment.totalCredits ?? sections.reduce((acc, sec) => acc + (sec.subject?.credits || 0), 0);
    if (totalCreditsElem) totalCreditsElem.textContent = `${totalCredits} créditos`;
    if (confirmBtn) confirmBtn.style.display = 'none';

    if (sections.length === 0) {
      const provisional = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');
      if (provisional.length > 0) {
        showFeedback(`Tu matrícula anterior en ${enrollment.period} quedó sin secciones activas. Confirma tu nueva selección cuando estés listo.`, 'info');
        renderProvisional();
        return;
      }
      container.innerHTML = `
        <div class="alert alert-warning mb-3">
          Todas las asignaturas de tu matrícula en el período <strong>${enrollment.period}</strong> fueron retiradas o canceladas.
        </div>
        <div class="d-flex flex-wrap gap-2">
          <a href="/catalog.html" class="btn-unah-gold">+ Ver Oferta Académica</a>
          <a href="/history.html" class="btn-unah-blue">Ver Historial y Movimientos</a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="alert alert-success d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <strong>Matrícula ${enrollment.status === 'partial' ? 'Parcial' : 'Confirmada'}</strong> &bull;
          Período: <strong>${enrollment.period}</strong> &bull;
          Comprobante: <span class="font-monospace">${enrollment.receiptCode || enrollment._id}</span>
        </div>
        <a href="/history.html" class="btn btn-sm btn-success fw-semibold">Ver / Imprimir Comprobante</a>
      </div>
      <div class="table-responsive">
        <table class="unah-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Sección</th>
              <th>Asignatura</th>
              <th>Aula</th>
              <th>Créditos</th>
              <th>Estado DIPP</th>
              <th style="text-align: right;">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${sections.map((sec) => `
              <tr>
                <td><span class="badge bg-light text-dark border font-monospace">${sec.subject?.code || ''}</span></td>
                <td><span class="badge bg-secondary-subtle text-dark border">${sec.sectionCode || 'A'}</span></td>
                <td><strong>${sec.subject?.name || ''}</strong></td>
                <td><span class="badge bg-light text-dark border">${sec.classroom || '—'}</span></td>
                <td><span class="badge bg-warning-subtle text-dark border border-warning">${sec.subject?.credits || 0} UV</span></td>
                <td><span class="badge bg-success-subtle text-success border border-success-subtle">Confirmada</span></td>
                <td style="text-align: right;">
                  <button class="btn-unah-danger btn-withdraw" data-section-id="${sec._id}" data-name="${sec.subject?.name || ''}">
                    Retirar
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    container.querySelectorAll('.btn-withdraw').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sectionId = btn.getAttribute('data-section-id');
        const name = btn.getAttribute('data-name');
        const reason = window.prompt(`¿Deseas retirar "${name}"?\nOpcional: indica el motivo del retiro:`);
        if (reason === null) return;

        btn.disabled = true;
        btn.textContent = 'Retirando...';

        try {
          const resp = await apiFetch(`/enroll/${enrollment._id}/withdraw`, {
            method: 'POST',
            body: JSON.stringify({ sectionId, reason: reason.trim() })
          });
          localStorage.setItem('confirmedEnrollment', JSON.stringify(resp.data));
          showFeedback(resp.message || 'Asignatura retirada correctamente.', 'success');
          renderConfirmed(resp.data);
        } catch (err) {
          showFeedback(err.message || 'No se pudo retirar la asignatura.');
          btn.disabled = false;
          btn.textContent = 'Retirar';
        }
      });
    });
  }

  function renderProvisional() {
    const selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');
    const totalCredits = selected.reduce((acc, curr) => acc + (curr.credits || 0), 0);
    if (totalCreditsElem) totalCreditsElem.textContent = `${totalCredits} créditos`;

    if (selected.length === 0) {
      container.innerHTML = `
        <div class="text-center py-5">
          <p class="text-muted mb-3">No tienes asignaturas seleccionadas actualmente en tu expediente.</p>
          <a href="/catalog.html" class="btn-unah-gold">+ Ver Oferta Académica</a>
        </div>
      `;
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
              <th>Aula</th>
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
                <td><span class="badge bg-light text-dark border">${item.classroom || '—'}</span></td>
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
        renderProvisional();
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
            period: activePeriod
          })
        });

        localStorage.setItem('confirmedEnrollment', JSON.stringify(resp.data));
        localStorage.removeItem('selectedSubjects');
        showFeedback(resp.message || '¡Matrícula confirmada oficialmente!', 'success');
        renderConfirmed(resp.data);
      } catch (err) {
        showFeedback(err.message || 'No se pudo confirmar la matrícula.');
        confirmBtn.disabled = false;
        confirmBtn.textContent = originalText;
      }
    });
  }

  try {
    const resp = await apiFetch(`/enroll/me?period=${encodeURIComponent(activePeriod)}`);
    localStorage.setItem('confirmedEnrollment', JSON.stringify(resp.data));
    renderConfirmed(resp.data);
  } catch (err) {
    if (err.status === 404) {
      localStorage.removeItem('confirmedEnrollment');
      renderProvisional();
    } else {
      showFeedback(err.message || 'Error al consultar tu matrícula.');
      renderProvisional();
    }
  }
}

document.addEventListener('DOMContentLoaded', loadSelection);
