/* =====================================================
   classes.js - Classes: add, edit, delete, search.
   ===================================================== */
const Classes = (() => {
  function form(c = {}) {
    return `
      <div class="form-grid">
        <label>Class Name<input data-field="name" value="${UI.esc(c.name || '')}" required /></label>
        <label>Section<input data-field="section" value="${UI.esc(c.section || '')}" /></label>
        <label>Class Teacher<input data-field="teacher" value="${UI.esc(c.teacher || '')}" /></label>
        <label>Capacity<input type="number" min="1" data-field="capacity" value="${c.capacity || 30}" /></label>
      </div>`;
  }

  function render(container) {
    const rows = DB.all('classes');
    const students = DB.all('students');

    container.innerHTML = `
      <div class="page-head">
        <h2>Classes</h2>
        <button class="btn btn-primary" id="addClass">+ New Class</button>
      </div>
      <div class="toolbar">
        <input type="search" id="clSearch" placeholder="Search class, section, teacher..." />
      </div>
      <div class="table-wrap">
        ${UI.table({
          id: 'clTable',
          rows,
          searchFn: r => `${r.name} ${r.section} ${r.teacher}`,
          columns: [
            { label: 'Class', render: r => UI.esc(r.name) },
            { label: 'Section', render: r => UI.esc(r.section) },
            { label: 'Teacher', render: r => UI.esc(r.teacher) },
            { label: 'Students / Capacity', render: r => `${students.filter(s => s.classId === r.id).length} / ${r.capacity}` },
            { label: 'Actions', render: r => `
                <div class="actions">
                  <button class="btn btn-small" data-edit="${r.id}">Edit</button>
                  <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>
                </div>` }
          ]
        })}
      </div>`;

    UI.wireSearch('clSearch', 'clTable-body');
    document.getElementById('addClass').onclick = () => openForm(null, container);
    container.querySelectorAll('[data-edit]').forEach(b =>
      b.onclick = () => openForm(DB.find('classes', +b.dataset.edit), container));
    container.querySelectorAll('[data-del]').forEach(b =>
      b.onclick = () => {
        const id = +b.dataset.del;
        if (DB.all('students').some(s => s.classId === id)) {
          UI.toast('Cannot delete: students are enrolled in this class');
          return;
        }
        if (!confirm('Delete this class?')) return;
        DB.remove('classes', id);
        UI.toast('Class deleted');
        render(container);
      });
  }

  function openForm(cls, container) {
    const isEdit = !!cls;
    UI.openModal(isEdit ? 'Edit Class' : 'New Class', `
      <div id="clForm">${form(cls || {})}</div>
      <p class="error" id="clErr"></p>
      <div class="form-actions">
        <button class="btn" id="cancelCl">Cancel</button>
        <button class="btn btn-primary" id="saveCl">Save</button>
      </div>`);
    document.getElementById('cancelCl').onclick = UI.closeModal;
    document.getElementById('saveCl').onclick = () => {
      const data = UI.readForm(document.getElementById('clForm'));
      data.capacity = Number(data.capacity);
      if (!data.name) { document.getElementById('clErr').textContent = 'Class name is required.'; return; }
      if (isEdit) DB.update('classes', cls.id, data);
      else DB.insert('classes', data);
      UI.closeModal();
      UI.toast(isEdit ? 'Class updated' : 'Class added');
      render(container);
    };
  }

  return { render };
})();