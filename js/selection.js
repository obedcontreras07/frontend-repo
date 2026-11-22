export function loadSelection() {
  const container = document.getElementById('selectionContainer');
  const totalCreditsElem = document.getElementById('totalCredits');
  const confirmBtn = document.getElementById('confirmBtn');
  if (!container) return;

  function render() {
    let selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');

    if (selected.length === 0 && !localStorage.getItem('initializedDefaults')) {
      selected = [
        { id: 'sub1', code: 'INF-310', name: 'Programación Web', credits: 4 },
        { id: 'sub2', code: 'INF-320', name: 'Base de Datos II', credits: 4 },
        { id: 'sub3', code: 'INF-330', name: 'Ingeniería de Software', credits: 4 },
        { id: 'sub5', code: 'HUM-102', name: 'Ética Profesional', credits: 2 }
      ];
      localStorage.setItem('selectedSubjects', JSON.stringify(selected));
      localStorage.setItem('initializedDefaults', 'true');
    }

    const totalCredits = selected.reduce((acc, curr) => acc + (curr.credits || 0), 0);
    if (totalCreditsElem) totalCreditsElem.textContent = `${totalCredits} créditos`;

    if (selected.length === 0) {
      container.innerHTML = `
        <div class="text-center py-5">
          <p class="text-muted mb-3">No tienes asignaturas matriculadas actualmente en tu expediente.</p>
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
                <td><strong>${item.name}</strong></td>
                <td><span class="badge bg-warning-subtle text-dark border border-warning">${item.credits} UV</span></td>
                <td><span class="badge bg-success-subtle text-success border border-success-subtle">Pre-matriculada</span></td>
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

    container.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        selected.splice(idx, 1);
        localStorage.setItem('selectedSubjects', JSON.stringify(selected));
        render();
      });
    });
  }

  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      alert('¡Matrícula confirmada oficialmente en el sistema DIPP de la UNAH para el II período 2026!');
      window.location.href = '/dashboard.html';
    });
  }

  render();
}

document.addEventListener('DOMContentLoaded', loadSelection);
