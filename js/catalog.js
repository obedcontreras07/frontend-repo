// js/catalog.js
// Carga el catálogo real de secciones y asignaturas desde GET /api/sections
import { apiFetch, getActivePeriod, populateHeaderUser, requireAuth } from './utils.js';

export async function loadCatalog() {
  if (!requireAuth('student')) return;
  populateHeaderUser();
  getActivePeriod();
  const container = document.getElementById('catalogContainer');
  if (!container) return;

  try {
    const [resp, meResp] = await Promise.all([
      apiFetch('/sections'),
      apiFetch('/auth/me').catch(() => null)
    ]);
    const sections = Array.isArray(resp.data) ? resp.data : [];
    const completedIds = new Set((meResp?.user?.completedSubjects || []).map((s) => String(s._id || s)));

    const catalogData = sections.map((sec) => ({
      sectionId: sec._id,
      subjectId: sec.subject?._id || '',
      code: sec.subject?.code || 'N/A',
      name: sec.subject?.name || 'Asignatura sin nombre',
      credits: sec.subject?.credits || 0,
      sectionCode: sec.sectionCode || 'A',
      teacher: sec.teacherName || 'Por asignar',
      classroom: sec.classroom || 'Por asignar',
      schedule: Array.isArray(sec.schedule) ? sec.schedule.join(', ') : (sec.schedule || ''),
      enrolledCount: sec.enrolledCount ?? 0,
      capacity: sec.capacity ?? 0,
      slots: `${sec.enrolledCount ?? 0} / ${sec.capacity ?? 0}`
    }));

    function renderSubjects(items) {
      if (items.length === 0) {
        container.innerHTML = '<div class="text-center py-4 text-muted">No se encontraron asignaturas disponibles con ese criterio.</div>';
        return;
      }

      const selected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');

      container.innerHTML = `
        <div class="table-responsive">
          <table class="unah-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Sección</th>
                <th>Asignatura</th>
                <th>Créditos</th>
                <th>Docente</th>
                <th>Aula</th>
                <th>Horario</th>
                <th>Cupos</th>
                <th style="text-align: right;">Acción</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((item) => {
                const isFull = item.enrolledCount >= item.capacity;
                const isApproved = completedIds.has(String(item.subjectId));
                const isSelected = selected.some((s) => s.sectionId === item.sectionId);
                return `
                <tr>
                  <td><span class="badge bg-light text-dark border font-monospace">${item.code}</span></td>
                  <td><span class="badge bg-secondary-subtle text-dark border">${item.sectionCode}</span></td>
                  <td><strong>${item.name}</strong></td>
                  <td><span class="badge bg-warning-subtle text-dark border border-warning">${item.credits} UV</span></td>
                  <td>${item.teacher}</td>
                  <td><span class="badge bg-light text-dark border">${item.classroom}</span></td>
                  <td><small class="text-muted">${item.schedule}</small></td>
                  <td>${item.slots}</td>
                  <td style="text-align: right;">
                    <button
                      class="btn-unah-gold btn-add"
                      data-section-id="${item.sectionId}"
                      data-subject-id="${item.subjectId}"
                      data-section-code="${item.sectionCode}"
                      data-name="${item.name}"
                      data-code="${item.code}"
                      data-credits="${item.credits}"
                      data-teacher="${item.teacher}"
                      data-classroom="${item.classroom}"
                      data-schedule="${item.schedule}"
                      ${isApproved || isFull || isSelected ? 'disabled style="opacity: 0.6; cursor: not-allowed;"' : ''}
                    >
                      ${isApproved ? 'Ya aprobada' : isFull ? 'Sin cupo' : isSelected ? 'En lista' : '+ Matricular'}
                    </button>
                  </td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('.btn-add').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sectionId = btn.getAttribute('data-section-id');
          const subjectId = btn.getAttribute('data-subject-id');
          const sectionCode = btn.getAttribute('data-section-code');
          const name = btn.getAttribute('data-name');
          const code = btn.getAttribute('data-code');
          const credits = parseInt(btn.getAttribute('data-credits'), 10);
          const teacher = btn.getAttribute('data-teacher');
          const classroom = btn.getAttribute('data-classroom');
          const schedule = btn.getAttribute('data-schedule');

          const currentSelected = JSON.parse(localStorage.getItem('selectedSubjects') || '[]');
          if (currentSelected.some((s) => s.sectionId === sectionId)) {
            alert(`La sección "${code} (${sectionCode}) - ${name}" ya está en tu lista.`);
            return;
          }
          if (subjectId && currentSelected.some((s) => s.subjectId === subjectId)) {
            alert(`Ya tienes otra sección seleccionada para la asignatura "${name}".`);
            return;
          }

          currentSelected.push({ sectionId, subjectId, sectionCode, code, name, credits, teacher, classroom, schedule });
          localStorage.setItem('selectedSubjects', JSON.stringify(currentSelected));
          btn.disabled = true;
          btn.style.opacity = '0.6';
          btn.style.cursor = 'not-allowed';
          btn.textContent = 'En lista';
          alert(`Asignatura "${name}" (Sección ${sectionCode}) agregada a Mi Matrícula UNAH.`);
        });
      });
    }

    renderSubjects(catalogData);

    const searchInput = document.getElementById('search');
    const scheduleFilter = document.getElementById('scheduleFilter');
    const availableOnly = document.getElementById('availableOnly');

    function applyFilters() {
      const val = (searchInput?.value || '').toLowerCase().trim();
      const periodTime = scheduleFilter?.value || '';
      const onlyAvail = Boolean(availableOnly?.checked);

      const filtered = catalogData.filter((s) => {
        const matchesText =
          !val ||
          s.name.toLowerCase().includes(val) ||
          s.code.toLowerCase().includes(val) ||
          s.teacher.toLowerCase().includes(val) ||
          s.classroom.toLowerCase().includes(val);

        const matchesAvail = !onlyAvail || s.enrolledCount < s.capacity;

        let matchesTime = true;
        if (periodTime === 'morning') {
          matchesTime = /\b(0[7-9]|1[0-1]):\d{2}/.test(s.schedule);
        } else if (periodTime === 'afternoon') {
          matchesTime = /\b(1[2-9]|2[0-3]):\d{2}/.test(s.schedule);
        }

        return matchesText && matchesAvail && matchesTime;
      });
      renderSubjects(filtered);
    }

    searchInput?.addEventListener('input', applyFilters);
    scheduleFilter?.addEventListener('change', applyFilters);
    availableOnly?.addEventListener('change', applyFilters);
  } catch (err) {
    console.error(err);
    container.innerHTML = `
      <div class="alert alert-warning mb-0">
        <strong>No se pudo cargar la oferta académica.</strong><br>
        <span class="small">${err.message || 'No se pudo cargar la oferta académica. Intenta de nuevo más tarde.'}</span>
      </div>
    `;
  }
}

document.addEventListener('DOMContentLoaded', loadCatalog);
