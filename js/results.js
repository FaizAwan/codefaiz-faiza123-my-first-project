/* =====================================================
   results.js - Enter marks, add/edit/delete/search.
   Rules:
   - marks must be between 0 and exam.totalMarks
   - one result per student per exam
   - percentage = marks / totalMarks * 100
   - Pass if marks >= passMarks
   - Grade from percentage (see grade())
   ===================================================== */
const Results = (() => {
  function grade(pct) {
    if (pct >= 80) return 'A+';
    if (pct >= 70) return 'A';
    if (pct >= 60) return 'B';
    if (pct >= 50) return 'C';
    if (pct >= 40) return 'D';
    return 'F';
  }

  // Returns a full row with computed values for display/reports
  function enrich(r) {
    const exam = DB.find('exams', r.examId) || { totalMarks: 0, passMarks: 0, subject: '-', name: '-' };
    const pct = exam.totalMarks ? (r.marks / exam.totalMarks) * 100 : 0;
    return {
      ...r,
      subject: exam.subject,
      examName: exam.name,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      percentage: pct,
      grade: grade(pct),
      passed: r.marks >= exam.passMarks
    };
  }

  function render(container) {
    const students = DB.all('students');
    const exams = DB.all('exams');
    const stName = id => { const s = students.find(x => x.id === id); return s ? s.name : '-'; };
    const rows = DB.all('results').map(enrich);

    container.innerHTML = `
      <div class="page-head">
        <h2>Results (Marks Entry)</h2>
        <button class="btn btn-primary" id="addRes">+ Enter Marks</button>
      </div>
      <div class="toolbar">
        <input type="search" id="rsSearch" placeholder="Search student, subject, exam, grade..." />
      </div>
      <div class="table-wrap">
        ${UI.table({
          id: 'rsTable',
          rows,
          searchFn: r => `${stName(r.studentId)} ${r.subject} ${r.examName} ${r.grade}`,
          columns: [
            { label: 'Student', render: r => UI.esc(stName(r.studentId)) },
            { label: 'Exam', render: r => UI.esc(r.examName) },
            { label: 'Subject', render: r => UI.esc(r.subject) },
            { label: 'Marks', render: r => `${r.marks} / ${r.totalMarks}` },
            { label: '%', render: r => r.percentage.toFixed(1) },
            { label: 'Grade', render: r => r.grade },
            { label: 'Result', render: r => `<span class="badge ${r.passed ? 'ok' : 'bad'}">${r.passed ? 'Pass' : 'Fail'}</span>` },
            { label: 'Actions', render: r => `
                <div class="actions">
                  <button class="btn btn-small" data-edit="${r.id}">Edit</button>
                  <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>
                </div>` }
          ]
        })}
      </div>`;

    UI.wireSearch('rsSearch', 'rsTable-body');
    document.getElementById('addRes').onclick = () => openForm(null, container);
    container.querySelectorAll('[data-edit]').forEach(b =>
      b.onclick = () => openForm(DB.find('results', +b.dataset.edit), container));
    container.querySelectorAll('[data-del]').forEach(b =>
      b.onclick = () => {
        if (!confirm('Delete this result?')) return;
        DB.remove('results', +b.dataset.del);
        UI.toast('Result deleted');
        render(container);
      });
  }

  function openForm(res, container) {
    const isEdit = !!res;
    const students = DB.all('students');
    const exams = DB.all('exams');
    UI.openModal(isEdit ? 'Edit Marks' : 'Enter Marks', `
      <div id="rsForm" class="form-grid">
        <label>Student
          <select data-field="studentId">
            ${students.map(s => `<option value="${s.id}" ${res && res.studentId === s.id ? 'selected' : ''}>${UI.esc(s.rollNo)} - ${UI.esc(s.name)}</option>`).join('')}
          </select></label>
        <label>Exam
          <select data-field="examId">
            ${exams.map(e => `<option value="${e.id}" ${res && res.examId === e.id ? 'selected' : ''}>${UI.esc(e.name)} - ${UI.esc(e.subject)} (out of ${e.totalMarks})</option>`).join('')}
          </select></label>
        <label>Marks Obtained<input type="number" min="0" step="0.5" data-field="marks" value="${res ? res.marks : ''}" /></label>
      </div>
      <p class="error" id="rsErr"></p>
      <div class="form-actions">
        <button class="btn" id="cancelRs">Cancel</button>
        <button class="btn btn-primary" id="saveRs">Save</button>
      </div>`);
    document.getElementById('cancelRs').onclick = UI.closeModal;
    document.getElementById('saveRs').onclick = () => {
      const data = UI.readForm(document.getElementById('rsForm'));
      data.studentId = Number(data.studentId);
      data.examId = Number(data.examId);
      data.marks = Number(data.marks);
      const err = document.getElementById('rsErr');
      const exam = DB.find('exams', data.examId);
      if (!exam) { err.textContent = 'Please create an exam first.'; return; }
      if (isNaN(data.marks) || data.marks < 0) { err.textContent = 'Marks must be 0 or more.'; return; }
      if (data.marks > exam.totalMarks) { err.textContent = `Marks cannot exceed ${exam.totalMarks}.`; return; }
      const dup = DB.all('results').find(r => r.studentId === data.studentId && r.examId === data.examId && (!isEdit || r.id !== res.id));
      if (dup) { err.textContent = 'A result for this student and exam already exists.'; return; }
      if (isEdit) DB.update('results', res.id, data);
      else DB.insert('results', data);
      UI.closeModal();
      UI.toast('Marks saved');
      render(container);
    };
  }

  // Build a full result card for one student (used by reports & parent/student views)
  function resultCard(studentId) {
    const s = DB.find('students', studentId) || {};
    const c = DB.find('classes', s.classId) || {};
    const rows = DB.all('results').filter(r => r.studentId === studentId).map(enrich);
    const totalObtained = rows.reduce((a, r) => a + r.marks, 0);
    const totalMax = rows.reduce((a, r) => a + r.totalMarks, 0);
    const overallPct = totalMax ? (totalObtained / totalMax) * 100 : 0;
    const allPassed = rows.length > 0 && rows.every(r => r.passed);
    return `
      <div class="print-area" style="max-width:760px;margin:auto">
        ${UI.schoolHeader('Result Card')}
        <table>
          <tr><th>Name</th><td>${UI.esc(s.name)}</td><th>Roll No</th><td>${UI.esc(s.rollNo)}</td></tr>
          <tr><th>Class</th><td>${UI.esc((c.name || '') + ' ' + (c.section || ''))}</td><th>Parent</th><td>${UI.esc(s.parentName)}</td></tr>
        </table>
        <table style="margin-top:14px">
          <thead><tr><th>Exam</th><th>Subject</th><th>Marks</th><th>Total</th><th>%</th><th>Grade</th><th>Result</th></tr></thead>
          <tbody>
            ${rows.length ? rows.map(r => `
              <tr><td>${UI.esc(r.examName)}</td><td>${UI.esc(r.subject)}</td><td>${r.marks}</td>
              <td>${r.totalMarks}</td><td>${r.percentage.toFixed(1)}</td><td>${r.grade}</td>
              <td>${r.passed ? 'Pass' : 'Fail'}</td></tr>`).join('')
              : '<tr><td colspan="7" class="empty">No results entered</td></tr>'}
          </tbody>
          <tfoot>
            <tr><th colspan="3">Total</th><th>${totalMax}</th><th>${overallPct.toFixed(1)}</th><th colspan="2">${allPassed ? 'PASSED' : 'NOT PASSED'}</th></tr>
          </tfoot>
        </table>
      </div>`;
  }

  return { render, grade, enrich, resultCard };
})();