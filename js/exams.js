/* =====================================================
   exams.js - Exam papers (subject, date, total & pass marks).
   ===================================================== */
const Exams = (() => {
  function render(container) {
    const rows = DB.all('exams');
    const classes = DB.all('classes');
    const clsName = id => { const c = classes.find(x => x.id === id); return c ? c.name + ' ' + c.section : '-'; };

    container.innerHTML = `
      <div class="page-head">
        <h2>Exams</h2>
        <button class="btn btn-primary" id="addExam">+ New Exam</button>
      </div>
      <div class="toolbar">
        <input type="search" id="exSearch" placeholder="Search exam, subject, class..." />
      </div>
      <div class="table-wrap">
        ${UI.table({
          id: 'exTable',
          rows,
          searchFn: r => `${r.name} ${r.subject} ${clsName(r.classId)} ${r.date}`,
          columns: [
            { label: 'Exam', render: r => UI.esc(r.name) },
            { label: 'Subject', render: r => UI.esc(r.subject) },
            { label: 'Class', render: r => UI.esc(clsName(r.classId)) },
            { label: 'Date', render: r => UI.esc(r.date) },
            { label: 'Total', render: r => r.totalMarks },
            { label: 'Pass', render: r => r.passMarks },
            { label: 'Actions', render: r => `
                <div class="actions">
                  <button class="btn btn-small" data-edit="${r.id}">Edit</button>
                  <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>
                </div>` }
          ]
        })}
      </div>`;

    UI.wireSearch('exSearch', 'exTable-body');
    document.getElementById('addExam').onclick = () => openForm(null, container);
    container.querySelectorAll('[data-edit]').forEach(b =>
      b.onclick = () => openForm(DB.find('exams', +b.dataset.edit), container));
    container.querySelectorAll('[data-del]').forEach(b =>
      b.onclick = () => {
        if (!confirm('Delete this exam? Its results will also be removed.')) return;
        const id = +b.dataset.del;
        DB.all('results').filter(r => r.examId === id).forEach(r => DB.remove('results', r.id));
        DB.remove('exams', id);
        UI.toast('Exam deleted');
        render(container);
      });
  }

  function openForm(exam, container) {
    const isEdit = !!exam;
    const e = exam || {};
    const classes = DB.all('classes');
    UI.openModal(isEdit ? 'Edit Exam' : 'New Exam', `
      <div id="exForm" class="form-grid">
        <label>Exam Name<input data-field="name" value="${UI.esc(e.name || '')}" placeholder="Mid Term" /></label>
        <label>Subject<input data-field="subject" value="${UI.esc(e.subject || '')}" /></label>
        <label>Class
          <select data-field="classId">
            ${classes.map(c => `<option value="${c.id}" ${e.classId === c.id ? 'selected' : ''}>${UI.esc(c.name)} - ${UI.esc(c.section)}</option>`).join('')}
          </select></label>
        <label>Date<input type="date" data-field="date" value="${e.date || ''}" /></label>
        <label>Total Marks<input type="number" min="1" data-field="totalMarks" value="${e.totalMarks || 100}" /></label>
        <label>Pass Marks<input type="number" min="0" data-field="passMarks" value="${e.passMarks || 40}" /></label>
      </div>
      <p class="error" id="exErr"></p>
      <div class="form-actions">
        <button class="btn" id="cancelEx">Cancel</button>
        <button class="btn btn-primary" id="saveEx">Save</button>
      </div>`);
    document.getElementById('cancelEx').onclick = UI.closeModal;
    document.getElementById('saveEx').onclick = () => {
      const data = UI.readForm(document.getElementById('exForm'));
      data.classId = Number(data.classId);
      data.totalMarks = Number(data.totalMarks);
      data.passMarks = Number(data.passMarks);
      const err = document.getElementById('exErr');
      if (!data.name || !data.subject) { err.textContent = 'Exam name and subject are required.'; return; }
      if (data.passMarks > data.totalMarks) { err.textContent = 'Pass marks cannot exceed total marks.'; return; }
      if (isEdit) DB.update('exams', exam.id, data);
      else DB.insert('exams', data);
      UI.closeModal();
      UI.toast('Exam saved');
      render(container);
    };
  }

  return { render };
})();