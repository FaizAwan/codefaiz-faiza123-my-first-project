/* =====================================================
   attendance.js - Mark attendance (admin/teacher).
   Add, edit, delete, search records. One record per
   student per date (duplicates are blocked).
   ===================================================== */
const Attendance = (() => {
  function render(container) {
    const rows = DB.all('attendance');
    const students = DB.all('students');
    const stName = id => { const s = students.find(x => x.id === id); return s ? s.name : '-'; };
    const stRoll = id => { const s = students.find(x => x.id === id); return s ? s.rollNo : '-'; };

    container.innerHTML = `
      <div class="page-head">
        <h2>Attendance</h2>
        <button class="btn btn-primary" id="addAtt">+ Mark Attendance</button>
      </div>
      <div class="toolbar">
        <input type="search" id="atSearch" placeholder="Search student, date, status..." />
      </div>
      <div class="table-wrap">
        ${UI.table({
          id: 'atTable',
          rows: rows.slice().sort((a, b) => b.date.localeCompare(a.date)),
          searchFn: r => `${stName(r.studentId)} ${stRoll(r.studentId)} ${r.date} ${r.status}`,
          columns: [
            { label: 'Date', render: r => UI.esc(r.date) },
            { label: 'Roll No', render: r => UI.esc(stRoll(r.studentId)) },
            { label: 'Student', render: r => UI.esc(stName(r.studentId)) },
            { label: 'Status', render: r => `<span class="badge ${r.status === 'Present' ? 'ok' : r.status === 'Absent' ? 'bad' : 'warn'}">${r.status}</span>` },
            { label: 'Actions', render: r => `
                <div class="actions">
                  <button class="btn btn-small" data-edit="${r.id}">Edit</button>
                  <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>
                </div>` }
          ]
        })}
      </div>`;

    UI.wireSearch('atSearch', 'atTable-body');
    document.getElementById('addAtt').onclick = () => openForm(null, container);
    container.querySelectorAll('[data-edit]').forEach(b =>
      b.onclick = () => openForm(DB.find('attendance', +b.dataset.edit), container));
    container.querySelectorAll('[data-del]').forEach(b =>
      b.onclick = () => {
        if (!confirm('Delete this attendance record?')) return;
        DB.remove('attendance', +b.dataset.del);
        UI.toast('Record deleted');
        render(container);
      });
  }

  function openForm(rec, container) {
    const isEdit = !!rec;
    const students = DB.all('students');
    UI.openModal(isEdit ? 'Edit Attendance' : 'Mark Attendance', `
      <div id="atForm" class="form-grid">
        <label>Student
          <select data-field="studentId">
            ${students.map(s => `<option value="${s.id}" ${rec && rec.studentId === s.id ? 'selected' : ''}>${UI.esc(s.rollNo)} - ${UI.esc(s.name)}</option>`).join('')}
          </select></label>
        <label>Date<input type="date" data-field="date" value="${rec ? rec.date : new Date().toISOString().slice(0, 10)}" /></label>
        <label>Status
          <select data-field="status">
            ${['Present', 'Absent', 'Leave'].map(x => `<option ${rec && rec.status === x ? 'selected' : ''}>${x}</option>`).join('')}
          </select></label>
      </div>
      <p class="error" id="atErr"></p>
      <div class="form-actions">
        <button class="btn" id="cancelAt">Cancel</button>
        <button class="btn btn-primary" id="saveAt">Save</button>
      </div>`);
    document.getElementById('cancelAt').onclick = UI.closeModal;
    document.getElementById('saveAt').onclick = () => {
      const data = UI.readForm(document.getElementById('atForm'));
      data.studentId = Number(data.studentId);
      const err = document.getElementById('atErr');
      if (!data.date) { err.textContent = 'Please choose a date.'; return; }
      const dup = DB.all('attendance').find(a => a.studentId === data.studentId && a.date === data.date && (!isEdit || a.id !== rec.id));
      if (dup) { err.textContent = 'Attendance for this student on this date already exists.'; return; }
      if (isEdit) DB.update('attendance', rec.id, data);
      else DB.insert('attendance', data);
      UI.closeModal();
      UI.toast('Attendance saved');
      render(container);
    };
  }

  // Per-student attendance summary used by reports and dashboards
  function summary() {
    return DB.all('students').map(s => {
      const recs = DB.all('attendance').filter(a => a.studentId === s.id);
      const present = recs.filter(r => r.status === 'Present').length;
      const pct = recs.length ? (present / recs.length) * 100 : 0;
      return { student: s, total: recs.length, present, pct };
    });
  }

  return { render, summary };
})();