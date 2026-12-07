// js/admin.js
// Panel administrativo completo conectado a /api/admin/*
import { apiFetch, populateHeaderUser, requireAuth } from './utils.js';

let cachedSubjects = [];
let cachedSections = [];
let cachedPeriods = [];
let cachedStudents = [];

function showFeedback(message, type = 'success') {
  const el = document.getElementById('adminFeedback');
  if (!el) return;
  el.className = `alert alert-${type} py-2 px-3 small mb-3`;
  el.textContent = message;
  setTimeout(() => el.classList.add('d-none'), 4500);
}

function toLocalInputValue(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateTime(isoStr) {
  if (!isoStr) return 'Sin límite';
  const d = new Date(isoStr);
  return Number.isNaN(d.getTime()) ? 'Sin límite' : d.toLocaleString('es-HN');
}

function setupTabs() {
  const links = document.querySelectorAll('#adminTabs a[data-tab]');
  const tabs = document.querySelectorAll('.admin-tab');

  links.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.getAttribute('data-tab');
      links.forEach((l) => l.classList.remove('active'));
      link.classList.add('active');
      tabs.forEach((t) => t.classList.toggle('d-none', t.id !== `tab-${target}`));
    });
  });
}

async function loadAllAdminData() {
  try {
    const [subjectsResp, sectionsResp, periodsResp, studentsResp, enrollmentsResp, occupancyResp, demandResp] = await Promise.all([
      apiFetch('/admin/subjects?all=true'),
      apiFetch('/admin/sections?all=true'),
      apiFetch('/admin/periods'),
      apiFetch('/admin/students'),
      apiFetch('/admin/enrollments'),
      apiFetch('/admin/reports/sections'),
      apiFetch('/admin/reports/demand')
    ]);

    cachedSubjects = subjectsResp.data || [];
    cachedSections = sectionsResp.data || [];
    cachedPeriods = periodsResp.data || [];
    cachedStudents = studentsResp.data || [];
    const students = cachedStudents;
    const enrollments = enrollmentsResp.data || [];
    const occupancy = occupancyResp.data || [];
    const demand = demandResp.data || [];

    document.getElementById('statStudents').textContent = students.length;
    document.getElementById('statSubjects').textContent = cachedSubjects.length;
    document.getElementById('statSections').textContent = cachedSections.length;
    document.getElementById('statEnrollments').textContent = enrollments.length;

    renderOccupancy(occupancy);
    renderDemand(demand);
    renderPrerequisiteCheckboxes();
    renderSubjects(cachedSubjects);
    renderSections(cachedSections, cachedSubjects, cachedPeriods);
    renderPeriods(cachedPeriods);
    renderStudents(students);
    renderEnrollments(enrollments);
  } catch (err) {
    showFeedback(err.message || 'Error al cargar datos administrativos.', 'danger');
  }
}

function renderOccupancy(items) {
  const el = document.getElementById('occupancyContainer');
  if (!el) return;
  if (!items.length) {
    el.innerHTML = '<div class="text-muted small">Sin secciones registradas.</div>';
    return;
  }
  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Código</th><th>Asignatura</th><th>Sección</th><th>Ocupación Visual</th><th>Disponibles</th><th>Estado</th></tr></thead>
        <tbody>
          ${items.map((s) => {
            const pct = s.capacity ? Math.min(100, Math.round((s.enrolledCount / s.capacity) * 100)) : 0;
            const barColor = pct >= 90 ? '#dc2626' : pct >= 70 ? '#fdb913' : '#16a34a';
            return `
            <tr>
              <td><span class="badge bg-light text-dark border font-monospace">${s.subject?.code || ''}</span></td>
              <td><strong>${s.subject?.name || ''}</strong></td>
              <td>${s.sectionCode}</td>
              <td style="min-width: 170px;">
                <div class="d-flex justify-content-between small mb-1">
                  <span>${s.enrolledCount} / ${s.capacity}</span>
                  <strong>${pct}%</strong>
                </div>
                <div style="height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden;">
                  <div style="width: ${pct}%; height: 100%; background: ${barColor}; transition: width 0.3s ease;"></div>
                </div>
              </td>
              <td>${s.available}</td>
              <td><span class="badge ${s.cancelled ? 'bg-danger-subtle text-danger' : s.status === 'active' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}">${s.cancelled ? 'Cancelada' : s.status === 'active' ? 'Activa' : 'Inactiva'}</span></td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderDemand(items) {
  const el = document.getElementById('demandContainer');
  if (!el) return;
  if (!items.length) {
    el.innerHTML = '<div class="text-muted small">Sin datos de demanda.</div>';
    return;
  }
  const maxEnrolled = Math.max(1, ...items.map((d) => d.enrolledCount || 0));
  el.innerHTML = `
    <div class="mb-4 p-3 rounded border bg-light">
      <div class="unah-metric-label mb-2">Gráfico Comparativo de Demanda por Asignatura</div>
      ${items.map((d) => {
        const widthPct = Math.round(((d.enrolledCount || 0) / maxEnrolled) * 100);
        return `
        <div class="mb-2">
          <div class="d-flex justify-content-between small mb-1">
            <span><strong>${d.subject?.code || ''}</strong> — ${d.subject?.name || ''}</span>
            <span class="fw-bold">${d.enrolledCount} / ${d.capacity} cupos</span>
          </div>
          <div style="height: 12px; background: #e2e8f0; border-radius: 6px; overflow: hidden;">
            <div style="width: ${widthPct}%; height: 100%; background: linear-gradient(90deg, #002244 0%, #164e8d 70%, #fdb913 100%);"></div>
          </div>
        </div>
      `;
      }).join('')}
    </div>
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Código</th><th>Asignatura</th><th>Secciones</th><th>Total Matriculados</th><th>Capacidad Total</th></tr></thead>
        <tbody>
          ${items.map((d) => `
            <tr>
              <td><span class="badge bg-light text-dark border font-monospace">${d.subject?.code || ''}</span></td>
              <td><strong>${d.subject?.name || ''}</strong></td>
              <td>${d.sections}</td>
              <td>${d.enrolledCount}</td>
              <td>${d.capacity}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderPrerequisiteCheckboxes(selectedIds = [], excludeId = '') {
  const box = document.getElementById('subPrereqsBox');
  if (!box) return;
  const available = cachedSubjects.filter((s) => s._id !== excludeId);
  if (!available.length) {
    box.innerHTML = '<span class="text-muted">No hay otras asignaturas registradas.</span>';
    return;
  }
  const selectedSet = new Set((selectedIds || []).map(String));
  box.innerHTML = available.map((s) => `
    <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
      <input type="checkbox" class="form-check-input sub-prereq-chk" value="${s._id}" ${selectedSet.has(String(s._id)) ? 'checked' : ''}>
      <span>${s.code} - ${s.name}</span>
    </label>
  `).join('');
}

function resetSubjectForm() {
  document.getElementById('subEditId').value = '';
  document.getElementById('createSubjectForm').reset();
  document.getElementById('subCredits').value = 4;
  document.getElementById('subjectFormTitle').textContent = 'Nueva Asignatura';
  document.getElementById('subSubmitBtn').textContent = 'Crear';
  document.getElementById('cancelSubEditBtn').classList.add('d-none');
  renderPrerequisiteCheckboxes();
}

function renderSubjects(subjects) {
  const el = document.getElementById('adminSubjectsContainer');
  if (!el) return;
  const codeById = Object.fromEntries(subjects.map((s) => [String(s._id), s.code]));

  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Código</th><th>Asignatura</th><th>Período del plan</th><th>Créditos</th><th>Prerrequisitos</th><th>Estado</th><th style="text-align:right;">Acciones</th></tr></thead>
        <tbody>
          ${subjects.map((sub) => {
            const required = (sub.prerequisiteIds || []).map((id) => codeById[String(id)] || id);
            const alternatives = (sub.prerequisiteGroups || []).map((group) => group.map((id) => codeById[String(id)] || id).join(' o '));
            const prereqCodes = [...required, ...alternatives].join(', ') || sub.requirementsNote || 'Ninguno';
            return `
            <tr>
              <td><span class="badge bg-light text-dark border font-monospace">${sub.code}</span></td>
              <td><strong>${sub.name}</strong>${sub.isElective ? '<div><small class="text-muted">Espacio electivo/optativo</small></div>' : ''}</td>
              <td>${sub.curriculumPeriod ? `${sub.curriculumPeriod}°` : '—'}</td>
              <td>${sub.credits} UV</td>
              <td><small class="text-muted">${prereqCodes}</small>${sub.requirementsNote && prereqCodes !== sub.requirementsNote ? `<div><small class="text-muted">${sub.requirementsNote}</small></div>` : ''}</td>
              <td><span class="badge ${sub.status === 'active' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}">${sub.status}</span></td>
              <td style="text-align:right; white-space: nowrap;">
                <button class="btn-unah-outline btn-edit-sub me-1" style="padding:0.35rem 0.8rem; font-size:0.8rem;" data-id="${sub._id}">Editar</button>
                ${sub.status === 'active'
                  ? `<button class="btn-unah-danger btn-deact-sub" data-id="${sub._id}">Desactivar</button>`
                  : `<button class="btn-unah-blue btn-react-sub" style="padding:0.35rem 0.85rem; font-size:0.8rem;" data-id="${sub._id}">Reactivar</button>`}
              </td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  el.querySelectorAll('.btn-edit-sub').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sub = cachedSubjects.find((s) => s._id === btn.getAttribute('data-id'));
      if (!sub) return;
      document.getElementById('subEditId').value = sub._id;
      document.getElementById('subCode').value = sub.code;
      document.getElementById('subName').value = sub.name;
      document.getElementById('subCredits').value = sub.credits;
      document.getElementById('subjectFormTitle').textContent = `Editando: ${sub.code}`;
      document.getElementById('subSubmitBtn').textContent = 'Guardar';
      document.getElementById('cancelSubEditBtn').classList.remove('d-none');
      renderPrerequisiteCheckboxes(sub.prerequisiteIds || [], sub._id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  el.querySelectorAll('.btn-deact-sub').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`/admin/subjects/${btn.getAttribute('data-id')}/deactivate`, { method: 'PATCH' });
        showFeedback('Asignatura desactivada.');
        loadAllAdminData();
      } catch (err) {
        showFeedback(err.message, 'danger');
      }
    });
  });

  el.querySelectorAll('.btn-react-sub').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`/admin/subjects/${btn.getAttribute('data-id')}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'active' })
        });
        showFeedback('Asignatura reactivada.');
        loadAllAdminData();
      } catch (err) {
        showFeedback(err.message, 'danger');
      }
    });
  });
}

function resetSectionForm() {
  document.getElementById('secEditId').value = '';
  document.getElementById('createSectionForm').reset();
  document.getElementById('secCapacity').value = 30;
  document.getElementById('sectionFormTitle').textContent = 'Abrir Nueva Sección';
  document.getElementById('secSubmitBtn').textContent = 'Crear Sección';
  document.getElementById('cancelSecEditBtn').classList.add('d-none');
}

function renderSections(sections, subjects, periods) {
  const subSel = document.getElementById('secSubject');
  if (subSel) {
    subSel.innerHTML = subjects
      .filter((s) => s.status === 'active')
      .map((s) => `<option value="${s._id}">${s.code} - ${s.name}</option>`)
      .join('');
  }
  const perSel = document.getElementById('secPeriod');
  if (perSel) {
    perSel.innerHTML = periods.map((p) => `<option value="${p._id}">${p.code} (${p.status})</option>`).join('');
  }

  const el = document.getElementById('adminSectionsContainer');
  if (!el) return;
  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Asignatura</th><th>Sección</th><th>Docente</th><th>Aula</th><th>Horario</th><th>Cupos</th><th>Estado</th><th style="text-align:right;">Acciones</th></tr></thead>
        <tbody>
          ${sections.map((sec) => `
            <tr>
              <td><strong>${sec.subject?.code || ''}</strong> ${sec.subject?.name || ''}</td>
              <td>${sec.sectionCode}</td>
              <td>${sec.teacherName}</td>
              <td>${sec.classroom || '—'}</td>
              <td><small class="text-muted">${Array.isArray(sec.schedule) ? sec.schedule.join(', ') : ''}</small></td>
              <td>${sec.enrolledCount} / ${sec.capacity}</td>
              <td><span class="badge ${sec.cancelledAt ? 'bg-danger-subtle text-danger' : sec.status === 'active' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}">${sec.cancelledAt ? 'Cancelada' : sec.status === 'active' ? 'Activa' : 'Inactiva'}</span></td>
              <td style="text-align:right; white-space: nowrap;">
                ${!sec.cancelledAt ? `<button class="btn-unah-outline btn-edit-sec me-1" style="padding:0.35rem 0.8rem; font-size:0.8rem;" data-id="${sec._id}">Editar</button>` : ''}
                ${!sec.cancelledAt
                  ? `<button class="btn-unah-danger btn-deact-sec" data-id="${sec._id}">${sec.status === 'active' ? 'Cancelar sección' : 'Completar cancelación'}</button>`
                  : ''}
                ${sec.status === 'inactive' && !sec.cancelledAt
                  ? `<button class="btn-unah-blue btn-react-sec ms-1" style="padding:0.35rem 0.85rem; font-size:0.8rem;" data-id="${sec._id}">Reactivar</button>`
                  : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  el.querySelectorAll('.btn-edit-sec').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = cachedSections.find((s) => s._id === btn.getAttribute('data-id'));
      if (!sec) return;
      document.getElementById('secEditId').value = sec._id;
      if (sec.subject?._id) document.getElementById('secSubject').value = sec.subject._id;
      if (sec.period?._id) document.getElementById('secPeriod').value = sec.period._id;
      document.getElementById('secCode').value = sec.sectionCode;
      document.getElementById('secClassroom').value = sec.classroom || '';
      document.getElementById('secTeacher').value = sec.teacherName || '';
      document.getElementById('secSchedule').value = Array.isArray(sec.schedule) ? sec.schedule.join(', ') : '';
      document.getElementById('secCapacity').value = sec.capacity;
      document.getElementById('sectionFormTitle').textContent = `Editando Sección: ${sec.subject?.code || ''} (${sec.sectionCode})`;
      document.getElementById('secSubmitBtn').textContent = 'Guardar Cambios';
      document.getElementById('cancelSecEditBtn').classList.remove('d-none');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  el.querySelectorAll('.btn-deact-sec').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const section = cachedSections.find((item) => item._id === btn.getAttribute('data-id'));
      if (!section) return;
      const reason = window.prompt('Indique el motivo de la cancelación (máximo 500 caracteres):');
      if (reason === null) return;
      const trimmedReason = reason.trim();
      if (!trimmedReason || trimmedReason.length > 500) {
        showFeedback('El motivo es obligatorio y no puede superar 500 caracteres.', 'danger');
        return;
      }

      const affected = Number(section.enrolledCount) || 0;
      const confirmation = affected === 1
        ? 'La sección se quitará de 1 matrícula y el estudiante verá el motivo en su historial. ¿Desea continuar?'
        : `La sección se quitará de ${affected} matrículas y los estudiantes afectados verán el motivo en su historial. ¿Desea continuar?`;
      if (!window.confirm(confirmation)) return;

      btn.disabled = true;
      try {
        const response = await apiFetch(`/admin/sections/${section._id}/deactivate`, {
          method: 'PATCH',
          body: JSON.stringify({ reason: trimmedReason })
        });
        showFeedback(response.message || 'Sección cancelada.');
        await loadAllAdminData();
      } catch (err) {
        showFeedback(err.message, 'danger');
        btn.disabled = false;
      }
    });
  });

  el.querySelectorAll('.btn-react-sec').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`/admin/sections/${btn.getAttribute('data-id')}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'active' })
        });
        showFeedback('Sección reactivada.');
        loadAllAdminData();
      } catch (err) {
        showFeedback(err.message, 'danger');
      }
    });
  });
}

function renderPeriods(periods) {
  const el = document.getElementById('adminPeriodsContainer');
  if (!el) return;
  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Código</th><th>Estado</th><th>Máx. Créditos</th><th>Inicio Matrícula</th><th>Cierre Matrícula</th><th>Límite Retiro</th><th style="text-align:right;">Acción</th></tr></thead>
        <tbody>
          ${periods.map((p) => `
            <tr>
              <td><strong>${p.code}</strong></td>
              <td><span class="badge ${p.status === 'open' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}">${p.status}</span></td>
              <td>${p.maxCredits || 18} UV</td>
              <td><small class="text-muted">${formatDateTime(p.enrollmentStart)}</small></td>
              <td><small class="text-muted">${formatDateTime(p.enrollmentEnd)}</small></td>
              <td><small class="text-muted">${formatDateTime(p.withdrawalDeadline)}</small></td>
              <td style="text-align:right; white-space: nowrap;">
                <button class="btn-unah-outline btn-load-period me-1" style="padding:0.35rem 0.8rem; font-size:0.8rem;" data-code="${p.code}">Editar</button>
                ${p.status === 'closed'
                  ? `<button class="btn-unah-danger btn-delete-period" data-id="${p._id}" data-code="${p.code}">Eliminar</button>`
                  : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  el.querySelectorAll('.btn-load-period').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = cachedPeriods.find((item) => item.code === btn.getAttribute('data-code'));
      if (!p) return;
      document.getElementById('perCode').value = p.code;
      document.getElementById('perStatus').value = p.status;
      document.getElementById('perMaxCredits').value = p.maxCredits || 18;
      document.getElementById('perEnrollStart').value = toLocalInputValue(p.enrollmentStart);
      document.getElementById('perEnrollEnd').value = toLocalInputValue(p.enrollmentEnd);
      document.getElementById('perWithdrawDeadline').value = toLocalInputValue(p.withdrawalDeadline);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  el.querySelectorAll('.btn-delete-period').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.getAttribute('data-code');
      if (!window.confirm(`¿Eliminar el período cerrado "${code}"?`)) return;
      try {
        const resp = await apiFetch(`/admin/periods/${btn.getAttribute('data-id')}`, { method: 'DELETE' });
        showFeedback(resp.message || `Período ${code} eliminado.`);
        loadAllAdminData();
      } catch (err) {
        showFeedback(err.message, 'danger');
      }
    });
  });
}

function renderStudents(students) {
  const el = document.getElementById('adminStudentsContainer');
  if (!el) return;
  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Cuenta</th><th>Nombre</th><th>Correo</th><th>Carrera</th><th style="text-align:right;">Prerrequisitos</th></tr></thead>
        <tbody>
          ${students.map((st) => `
            <tr>
              <td class="font-monospace">${st.accountNumber}</td>
              <td><strong>${st.firstName} ${st.lastName}</strong></td>
              <td>${st.email}</td>
              <td>${st.career}</td>
              <td style="text-align:right;">
                <button class="btn-unah-outline btn-approved-sub" style="padding:0.35rem 0.85rem; font-size:0.8rem;" data-id="${st._id}" data-name="${st.firstName} ${st.lastName}">
                  Asignaturas aprobadas
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  el.querySelectorAll('.btn-approved-sub').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-id');
      const studentName = btn.getAttribute('data-name');
      const studentObj = cachedStudents.find((s) => String(s._id) === String(studentId));
      const approvedSet = new Set((studentObj?.completedSubjects || []).map(String));

      document.getElementById('approvedStudentId').value = studentId;
      document.getElementById('approvedStudentTitle').textContent = `Asignaturas Aprobadas — ${studentName} (${approvedSet.size} guardadas)`;
      const box = document.getElementById('approvedCheckboxesBox');
      box.innerHTML = cachedSubjects.map((s) => `
        <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
          <input type="checkbox" class="form-check-input approved-sub-chk" value="${s._id}" ${approvedSet.has(String(s._id)) ? 'checked' : ''}>
          <span><strong>${s.code}</strong> - ${s.name}</span>
        </label>
      `).join('');
      document.getElementById('approvedSubjectsCard').classList.remove('d-none');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function renderEnrollments(enrollments) {
  const el = document.getElementById('adminEnrollmentsContainer');
  if (!el) return;
  if (!enrollments.length) {
    el.innerHTML = '<div class="text-muted small">Aún no hay matrículas registradas.</div>';
    return;
  }
  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Estudiante</th><th>Período</th><th>Estado</th><th>Secciones</th></tr></thead>
        <tbody>
          ${enrollments.map((en) => `
            <tr>
              <td><strong>${en.user?.firstName || ''} ${en.user?.lastName || ''}</strong> (${en.user?.accountNumber || ''})</td>
              <td>${en.period}</td>
              <td><span class="badge bg-info-subtle text-primary">${en.status}</span></td>
              <td>${(en.sections || []).map((s) => s.subject?.code).filter(Boolean).join(', ') || '0'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function setupForms() {
  document.getElementById('cancelSubEditBtn')?.addEventListener('click', resetSubjectForm);
  document.getElementById('cancelSecEditBtn')?.addEventListener('click', resetSectionForm);
  document.getElementById('closeApprovedBtn')?.addEventListener('click', () => {
    document.getElementById('approvedSubjectsCard').classList.add('d-none');
  });
  document.getElementById('selectAllApprovedBtn')?.addEventListener('click', () => {
    document.querySelectorAll('.approved-sub-chk').forEach((chk) => { chk.checked = true; });
  });
  document.getElementById('clearAllApprovedBtn')?.addEventListener('click', () => {
    document.querySelectorAll('.approved-sub-chk').forEach((chk) => { chk.checked = false; });
  });

  document.getElementById('createSubjectForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('subEditId').value;
    const prerequisiteIds = Array.from(document.querySelectorAll('.sub-prereq-chk:checked')).map((chk) => chk.value);
    const payload = {
      code: document.getElementById('subCode').value.trim(),
      name: document.getElementById('subName').value.trim(),
      credits: Number(document.getElementById('subCredits').value),
      prerequisiteIds
    };
    try {
      await apiFetch(editId ? `/admin/subjects/${editId}` : '/admin/subjects', {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      resetSubjectForm();
      showFeedback(editId ? 'Asignatura actualizada correctamente.' : 'Asignatura creada correctamente.');
      loadAllAdminData();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  document.getElementById('createSectionForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('secEditId').value;
    const scheduleRaw = document.getElementById('secSchedule').value;
    const schedule = scheduleRaw.split(',').map((s) => s.trim()).filter(Boolean);
    const payload = {
      subject: document.getElementById('secSubject').value,
      period: document.getElementById('secPeriod').value,
      sectionCode: document.getElementById('secCode').value.trim(),
      classroom: document.getElementById('secClassroom').value.trim(),
      teacherName: document.getElementById('secTeacher').value.trim(),
      schedule,
      capacity: Number(document.getElementById('secCapacity').value)
    };
    try {
      await apiFetch(editId ? `/admin/sections/${editId}` : '/admin/sections', {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      resetSectionForm();
      showFeedback(editId ? 'Sección actualizada correctamente.' : 'Sección creada correctamente.');
      loadAllAdminData();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  document.getElementById('periodForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const toIsoOrNull = (val) => (val ? new Date(val).toISOString() : null);
    try {
      await apiFetch('/admin/period', {
        method: 'PUT',
        body: JSON.stringify({
          code: document.getElementById('perCode').value.trim(),
          status: document.getElementById('perStatus').value,
          maxCredits: Number(document.getElementById('perMaxCredits').value),
          enrollmentStart: toIsoOrNull(document.getElementById('perEnrollStart').value),
          enrollmentEnd: toIsoOrNull(document.getElementById('perEnrollEnd').value),
          withdrawalDeadline: toIsoOrNull(document.getElementById('perWithdrawDeadline').value)
        })
      });
      showFeedback('Período actualizado correctamente.');
      loadAllAdminData();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  document.getElementById('approvedSubjectsForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const studentId = document.getElementById('approvedStudentId').value;
    const subjectIds = Array.from(document.querySelectorAll('.approved-sub-chk:checked')).map((chk) => chk.value);
    try {
      await apiFetch(`/admin/students/${studentId}/completed-subjects`, {
        method: 'PUT',
        body: JSON.stringify({ subjectIds })
      });
      document.getElementById('approvedSubjectsCard').classList.add('d-none');
      showFeedback('Asignaturas aprobadas actualizadas para validación de prerrequisitos.');
      loadAllAdminData();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth('admin')) return;
  populateHeaderUser();
  setupTabs();
  setupForms();
  loadAllAdminData();
});
