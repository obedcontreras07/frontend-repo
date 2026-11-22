import { mockFetch } from './utils.js';

export async function loadCatalog() {
  const container = document.getElementById('catalogContainer');
  if (!container) return;

  try {
    const catalogData = [
      { id: 'sub1', code: 'INF-310', name: 'Programación Web', credits: 4, teacher: 'Ing. Carlos Mendoza', schedule: 'Lunes y Miércoles 08:00 - 09:30', slots: '18 / 30' },
      { id: 'sub2', code: 'INF-320', name: 'Base de Datos II', credits: 4, teacher: 'Lic. María Flores', schedule: 'Martes y Jueves 10:00 - 11:30', slots: '22 / 25' },
      { id: 'sub3', code: 'INF-330', name: 'Ingeniería de Software', credits: 4, teacher: 'Dr. Roberto Santos', schedule: 'Jueves y Viernes 13:00 - 14:30', slots: '15 / 30' },
      { id: 'sub4', code: 'MAT-210', name: 'Cálculo Avanzado', credits: 3, teacher: 'MSc. Elena Paredes', schedule: 'Lunes a Jueves 07:00 - 08:00', slots: '25 / 35' },
      { id: 'sub5', code: 'HUM-102', name: 'Ética Profesional', credits: 2, teacher: 'Lic. Juan Gómez', schedule: 'Viernes 09:00 - 11:00', slots: '30 / 40' }
    ];

    function renderSubjects(items) {
      if (items.length === 0) {
        container.innerHTML = '<div class="text-center py-4 text-muted">No se encontraron asignaturas con ese criterio.</div>';
        return;
      }

      container.innerHTML = `
        <div class="table-responsive">
          <table class="unah-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Asignatura</th>
                <th>Créditos</th>
                <th>Docente</th>
                <th>Horario</th>
                <th>Cupos</th>
                <th style="text-align: right;">Acción</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(item => `
                <tr>
                  <td><span class="badge bg-light text-dark border font-monospace">${item.code}</span></td>
                  <td><strong>${item.name}</strong></td>
                  <td><span class="badge bg-warning-subtle text-dark border border-warning">${item.credits} UV</span></td>
                  <td>${item.teacher}</td>
                  <td><small class="text-muted">${item.schedule}</small></td>
                  <td>${item.slots}</td>
                  <td style="text-align: right;">
                    <button class="btn-unah-gold btn-add" data-id="${item.id}" data-name="${item.name}" data-code="${item.code}" data-credits="${item.credits}">
                      + Matricular
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('.btn-add').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const name = btn.getAttribute('data-name');
          const code = btn.getAttribute('data-code');
          const credits = parseInt(btn.getAttribute('data-credits'), 10);

          let selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');
          if (selected.some(s => s.id === id)) {
            alert(`La asignatura "${name}" ya está matriculada.`);
            return;
          }

          selected.push({ id, code, name, credits });
          localStorage.setItem('selectedSubjects', JSON.stringify(selected));
          alert(`Asignatura "${name}" agregada con éxito a Mi Matrícula UNAH.`);
        });
      });
    }

    renderSubjects(catalogData);

    const searchInput = document.getElementById('search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const val = e.target.value.toLowerCase().trim();
        const filtered = catalogData.filter(s => 
          s.name.toLowerCase().includes(val) || s.code.toLowerCase().includes(val) || s.teacher.toLowerCase().includes(val)
        );
        renderSubjects(filtered);
      });
    }
  } catch (err) {
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', loadCatalog);
