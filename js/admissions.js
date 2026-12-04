/* =====================================================
   admissions.js - Students: add, edit, delete, search.
   ===================================================== */
const Admissions = (() => {
  function classOptions(selectedId) {
    return DB.all('classes').map(c =>
      `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${UI.esc(c.name)} - ${UI.esc(c.section)}</option>`
    ).join('');
  }

  function form(s = {}) {
    return `
      <div class="form-grid">
        <label>Roll No<input data-field="rollNo" value="${UI.esc(s.rollNo || '')}" required /></label>
        <label>Full Name<input data-field="name" value="${UI.esc(s.name || '')}" required /></label>
        <label>Gender
          <select data-field="gender">
            ${['Male', 'Female'].map(g => `<option ${s.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select></label>
        <label>Date of Birth<input type="date" data-field="dob" value="${s.dob || ''}" /></label>
        <label>Class
          <select data-field="classId">${classOptions(s.classId)}</select></label>
        <label>Parent Name<input data-field="parentName" value="${UI.esc(s.parentName || '')}" /></label>
        <label>Phone<input data-field="phone" value="${UI.esc(s.phone || '')}" /></label>
        <label>Address<input data-field="address" value="${UI.esc(s.address || '')}" /></label>
        <label>Admission Date<input type="date" data-field="admissionDate" value="${s.admissionDate || ''}" /></label>
      </div>`;
  }

  function render(container) {
    const rows = DB.all('students');
    const classes = DB.all('classes');
    const className = id => { const c = classes.find(x => x.id === id); return c ? c.name + ' ' + c.section : '-'; };

    container.innerHTML = `
      <div class="page-head">
        <h2>Admissions (Students)</h2>
        <button class="btn btn-primary" id="addStudent">+ New Admission</button>
      </div>
      <div class="toolbar">
        <input type="search" id="stSearch" placeholder="Search name, roll no, class..." />
        <span class="muted">${rows.length} students</span>
      </div>
      <div class="table-wrap">
        ${UI.table({
          id: 'stTable',
          rows,
          searchFn: r => `${r.name} ${r.rollNo} ${className(r.classId)} ${r.parentName}`,
          columns: [
            { label: 'Roll No', render: r => UI.esc(r.rollNo) },
            { label: 'Name', render: r => UI.esc(r.name) },
            { label: 'Class', render: r => UI.esc(className(r.classId)) },
            { label: 'Parent', render: r => UI.esc(r.parentName) },
            { label: 'Phone', render: r => UI.esc(r.phone) },
            { label: 'Actions', render: r => `
                <div class="actions">
                  <button class="btn btn-small" data-edit="${r.id}">Edit</button>
                  <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>
                </div>` }
          ]
        })}
      </div>`;

    UI.wireSearch('stSearch', 'stTable-body');

    document.getElementById('addStudent').onclick = () => openForm(null, container);
    container.querySelectorAll('[data-edit]').forEach(b =>
      b.onclick = () => openForm(DB.find('students', +b.dataset.edit), container));
    container.querySelectorAll('[data-del]').forEach(b =>
      b.onclick = () => {
        if (!confirm('Delete this student? Their attendance, fees and results will also be removed.')) return;
        const id = +b.dataset.del;
        // Remove related records so no orphan data remains
        ['attendance', 'fees', 'results'].forEach(t => DB.all(t).filter(x => x.studentId === id).forEach(x => DB.remove(t, x.id)));
        DB.remove('students', id);
        UI.toast('Student deleted');
        render(container);
      });
  }

  function openForm(student, container) {
    const isEdit = !!student;
    UI.openModal(isEdit ? 'Edit Student' : 'New Admission', `
      <div id="stForm">${form(student || {})}</div>
      <p class="error" id="stErr"></p>
      <div class="form-actions">
        <button class="btn" id="cancelSt">Cancel</button>
        <button class="btn btn-primary" id="saveSt">Save</button>
      </div>`);
    document.getElementById('cancelSt').onclick = UI.closeModal;
    document.getElementById('saveSt').onclick = () => {
      const data = UI.readForm(document.getElementById('stForm'));
      data.classId = Number(data.classId);
      const err = document.getElementById('stErr');
      if (!data.rollNo || !data.name) { err.textContent = 'Roll No and Name are required.'; return; }
      const dup = DB.all('students').find(s => s.rollNo.toLowerCase() === data.rollNo.toLowerCase() && (!isEdit || s.id !== student.id));
      if (dup) { err.textContent = 'This roll number already exists.'; return; }
      if (isEdit) DB.update('students', student.id, data);
      else DB.insert('students', data);
      UI.closeModal();
      UI.toast(isEdit ? 'Student updated' : 'Student admitted');
      render(container);
    };
  }

  return { render };
})();