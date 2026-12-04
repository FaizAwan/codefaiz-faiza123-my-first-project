/* =====================================================
   reports.js - Printable reports:
   Students list, Fee report, Attendance report,
   Result cards (per student).
   ===================================================== */
const Reports = (() => {
  function render(container) {
    container.innerHTML = `
      <div class="page-head"><h2>Printable Reports</h2></div>
      <div class="card">
        <p class="muted">Choose a report. A print window opens; use "Save as PDF" in the print dialog.</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px">
          <button class="btn btn-primary" data-rep="students">Student List</button>
          <button class="btn btn-primary" data-rep="fees">Fee Report</button>
          <button class="btn btn-primary" data-rep="attendance">Attendance Report</button>
          <button class="btn btn-primary" data-rep="results">Result Cards (All)</button>
          <button class="btn btn-primary" data-rep="summary">Class Summary</button>
        </div>
      </div>
      <div class="card">
        <label>Result card for one student
          <select id="rcStudent">
            ${DB.all('students').map(s => `<option value="${s.id}">${UI.esc(s.rollNo)} - ${UI.esc(s.name)}</option>`).join('')}
          </select></label>
        <button class="btn btn-primary" id="rcPrint">Print Result Card</button>
      </div>`;

    container.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => {
      const kind = b.dataset.rep;
      const map = { students: studentList, fees: feeReport, attendance: attendanceReport, results: allResults, summary: classSummary };
      UI.printHtml(map[kind]());
    });
    document.getElementById('rcPrint').onclick = () =>
      UI.printHtml(Results.resultCard(Number(document.getElementById('rcStudent').value)));
  }

  function wrap(title, body) {
    return `<div class="print-area" style="max-width:900px;margin:auto">${UI.schoolHeader(title)}${body}</div>`;
  }

  function studentList() {
    const classes = DB.all('classes');
    const rows = DB.all('students').map(s => {
      const c = classes.find(x => x.id === s.classId) || {};
      return `<tr><td>${UI.esc(s.rollNo)}</td><td>${UI.esc(s.name)}</td><td>${UI.esc(s.gender)}</td>
        <td>${UI.esc((c.name || '') + ' ' + (c.section || ''))}</td><td>${UI.esc(s.parentName)}</td><td>${UI.esc(s.phone)}</td></tr>`;
    }).join('');
    return wrap('Student List', `<table><thead><tr><th>Roll</th><th>Name</th><th>Gender</th><th>Class</th><th>Parent</th><th>Phone</th></tr></thead><tbody>${rows}</tbody></table>`);
  }

  function feeReport() {
    const students = DB.all('students');
    const fees = DB.all('fees');
    let tA = 0, tP = 0, tD = 0;
    const rows = fees.map(f => {
      const s = students.find(x => x.id === f.studentId) || {};
      tA += f.amount; tP += f.paid; tD += f.due;
      return `<tr><td>${UI.esc(f.challanNo)}</td><td>${UI.esc(s.name)}</td><td>${UI.esc(f.month)}</td>
        <td>${DB.money(f.amount)}</td><td>${DB.money(f.paid)}</td><td>${DB.money(f.due)}</td><td>${f.status}</td></tr>`;
    }).join('');
    return wrap('Fee Report', `
      <table><thead><tr><th>Challan</th><th>Student</th><th>Month</th><th>Amount</th><th>Paid</th><th>Due</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><th colspan="3">TOTAL</th><th>${DB.money(tA)}</th><th>${DB.money(tP)}</th><th>${DB.money(tD)}</th><th></th></tr></tfoot></table>`);
  }

  function attendanceReport() {
    const rows = Attendance.summary().map(x => `
      <tr><td>${UI.esc(x.student.rollNo)}</td><td>${UI.esc(x.student.name)}</td>
      <td>${x.total}</td><td>${x.present}</td><td>${x.total - x.present}</td>
      <td>${x.pct.toFixed(1)}%</td></tr>`).join('');
    return wrap('Attendance Report', `<table><thead><tr><th>Roll</th><th>Name</th><th>Days</th><th>Present</th><th>Absent/Leave</th><th>%</th></tr></thead><tbody>${rows}</tbody></table>`);
  }

  function allResults() {
    return wrap('All Result Cards', DB.all('students').map(s => `
      <div style="page-break-after:always">${Results.resultCard(s.id)}</div>`).join(''));
  }

  function classSummary() {
    const classes = DB.all('classes');
    const students = DB.all('students');
    const rows = classes.map(c => {
      const ids = students.filter(s => s.classId === c.id).map(s => s.id);
      const results = DB.all('results').filter(r => ids.includes(r.studentId)).map(Results.enrich);
      const passed = results.filter(r => r.passed).length;
      const passPct = results.length ? (passed / results.length) * 100 : 0;
      const avg = results.length ? results.reduce((a, r) => a + r.percentage, 0) / results.length : 0;
      return `<tr><td>${UI.esc(c.name)} ${UI.esc(c.section)}</td><td>${ids.length}</td>
        <td>${avg.toFixed(1)}%</td><td>${passPct.toFixed(1)}%</td></tr>`;
    }).join('');
    return wrap('Class Summary', `<table><thead><tr><th>Class</th><th>Students</th><th>Average %</th><th>Pass Rate</th></tr></thead><tbody>${rows}</tbody></table>`);
  }

  return { render };
})();