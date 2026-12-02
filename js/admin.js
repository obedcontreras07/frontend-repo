// js/admin.js
// Panel administrativo conectado a /api/admin/*
import { apiFetch, populateHeaderUser, requireAuth } from './utils.js';

function showFeedback(message, type = 'success') {
  const el = document.getElementById('adminFeedback');
  if (!el) return;
  el.className = `alert alert-${type} py-2 px-3 small mb-3`;
  el.textContent = message;
  setTimeout(() => el.classList.add('d-none'), 4500);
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

    const subjects = subjectsResp.data || [];
    const sections = sectionsResp.data || [];
    const periods = periodsResp.data || [];
    const students = studentsResp.data || [];
    const enrollments = enrollmentsResp.data || [];
    const occupancy = occupancyResp.data || [];
    const demand = demandResp.data || [];

    document.getElementById('statStudents').textContent = students.length;
    document.getElementById('statSubjects').textContent = subjects.length;
    document.getElementById('statSections').textContent = sections.length;
    document.getElementById('statEnrollments').textContent = enrollments.length;

    renderOccupancy(occupancy);
    renderDemand(demand);
    renderSubjects(subjects);
    renderSections(sections, subjects, periods);
    renderPeriods(periods);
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
              <td><span class="badge ${s.status === 'active' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}">${s.status}</span></td>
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

function renderSubjects(subjects) {
  const el = document.getElementById('adminSubjectsContainer');
  if (!el) return;
  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Código</th><th>Asignatura</th><th>Créditos</th><th>Estado</th><th style="text-align:right;">Acción</th></tr></thead>
        <tbody>
          ${subjects.map((sub) => `
            <tr>
              <td><span class="badge bg-light text-dark border font-monospace">${sub.code}</span></td>
              <td><strong>${sub.name}</strong></td>
              <td>${sub.credits} UV</td>
              <td><span class="badge ${sub.status === 'active' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}">${sub.status}</span></td>
              <td style="text-align:right;">
                ${sub.status === 'active'
                  ? `<button class="btn-unah-danger btn-deact-sub" data-id="${sub._id}">Desactivar</button>`
                  : '<span class="text-muted small">Inactiva</span>'}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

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
        <thead><tr><th>Asignatura</th><th>Sección</th><th>Docente</th><th>Aula</th><th>Horario</th><th>Cupos</th><th>Estado</th><th style="text-align:right;">Acción</th></tr></thead>
        <tbody>
          ${sections.map((sec) => `
            <tr>
              <td><strong>${sec.subject?.code || ''}</strong> ${sec.subject?.name || ''}</td>
              <td>${sec.sectionCode}</td>
              <td>${sec.teacherName}</td>
              <td>${sec.classroom || '—'}</td>
              <td><small class="text-muted">${Array.isArray(sec.schedule) ? sec.schedule.join(', ') : ''}</small></td>
              <td>${sec.enrolledCount} / ${sec.capacity}</td>
              <td><span class="badge ${sec.status === 'active' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}">${sec.status}</span></td>
              <td style="text-align:right;">
                ${sec.status === 'active'
                  ? `<button class="btn-unah-danger btn-deact-sec" data-id="${sec._id}">Desactivar</button>`
                  : '<span class="text-muted small">Inactiva</span>'}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  el.querySelectorAll('.btn-deact-sec').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`/admin/sections/${btn.getAttribute('data-id')}/deactivate`, { method: 'PATCH' });
        showFeedback('Sección desactivada.');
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
        <thead><tr><th>Código</th><th>Estado</th><th>Máx. Créditos</th></tr></thead>
        <tbody>
          ${periods.map((p) => `
            <tr>
              <td><strong>${p.code}</strong></td>
              <td><span class="badge ${p.status === 'open' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}">${p.status}</span></td>
              <td>${p.maxCredits || 18} UV</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderStudents(students) {
  const el = document.getElementById('adminStudentsContainer');
  if (!el) return;
  el.innerHTML = `
    <div class="table-responsive">
      <table class="unah-table">
        <thead><tr><th>Cuenta</th><th>Nombre</th><th>Correo</th><th>Carrera</th></tr></thead>
        <tbody>
          ${students.map((st) => `
            <tr>
              <td class="font-monospace">${st.accountNumber}</td>
              <td><strong>${st.firstName} ${st.lastName}</strong></td>
              <td>${st.email}</td>
              <td>${st.career}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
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
  document.getElementById('createSubjectForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/subjects', {
        method: 'POST',
        body: JSON.stringify({
          code: document.getElementById('subCode').value.trim(),
          name: document.getElementById('subName').value.trim(),
          credits: Number(document.getElementById('subCredits').value)
        })
      });
      e.target.reset();
      showFeedback('Asignatura creada correctamente.');
      loadAllAdminData();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  document.getElementById('createSectionForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const scheduleRaw = document.getElementById('secSchedule').value;
    const schedule = scheduleRaw.split(',').map((s) => s.trim()).filter(Boolean);
    try {
      await apiFetch('/admin/sections', {
        method: 'POST',
        body: JSON.stringify({
          subject: document.getElementById('secSubject').value,
          period: document.getElementById('secPeriod').value,
          sectionCode: document.getElementById('secCode').value.trim(),
          classroom: document.getElementById('secClassroom').value.trim(),
          teacherName: document.getElementById('secTeacher').value.trim(),
          schedule,
          capacity: Number(document.getElementById('secCapacity').value)
        })
      });
      e.target.reset();
      showFeedback('Sección creada correctamente.');
      loadAllAdminData();
    } catch (err) {
      showFeedback(err.message, 'danger');
    }
  });

  document.getElementById('periodForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/period', {
        method: 'PUT',
        body: JSON.stringify({
          code: document.getElementById('perCode').value.trim(),
          status: document.getElementById('perStatus').value,
          maxCredits: Number(document.getElementById('perMaxCredits').value)
        })
      });
      showFeedback('Período actualizado correctamente.');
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
