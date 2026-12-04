/* =====================================================
   dashboard.js - Totals for each role.
   Attendance % = Present days / total marked days * 100
   (Leave counts as NOT present; change if your school differs.)
   ===================================================== */
const Dashboard = (() => {
  // Attendance percentage for one student (or all students)
  function attendancePct(records) {
    if (!records.length) return 0;
    const present = records.filter(r => r.status === 'Present').length;
    return (present / records.length) * 100;
  }

  function pct(n) { return n.toFixed(1) + '%'; }

  function adminView(user) {
    const students = DB.all('students');
    const classes = DB.all('classes');
    const fees = DB.all('fees');
    const att = DB.all('attendance');
    const totalBilled = fees.reduce((s, f) => s + f.amount, 0);
    const totalPaid = fees.reduce((s, f) => s + f.paid, 0);
    const totalDue = fees.reduce((s, f) => s + f.due, 0);

    return `
      <div class="page-head"><h2>Dashboard</h2><span class="muted">Welcome, ${UI.esc(user.name)}</span></div>
      <div class="stats">
        <div class="stat"><div class="label">Students</div><div class="value">${students.length}</div></div>
        <div class="stat"><div class="label">Classes</div><div class="value">${classes.length}</div></div>
        <div class="stat green"><div class="label">Fees Collected</div><div class="value">${DB.money(totalPaid)}</div></div>
        <div class="stat red"><div class="label">Fees Due</div><div class="value">${DB.money(totalDue)}</div></div>
        <div class="stat orange"><div class="label">Overall Attendance</div><div class="value">${pct(attendancePct(att))}</div></div>
      </div>
      <div class="card"><h3>Totals</h3>
        <p>Total billed: <strong>${DB.money(totalBilled)}</strong> &middot; Challans: <strong>${fees.length}</strong></p>
      </div>`;
  }

  function teacherView(user) {
    const att = DB.all('attendance');
    const results = DB.all('results');
    const exams = DB.all('exams');
    const passCount = results.filter(r => {
      const e = exams.find(x => x.id === r.examId);
      return e && r.marks >= e.passMarks;
    }).length;
    return `
      <div class="page-head"><h2>Dashboard</h2><span class="muted">Welcome, ${UI.esc(user.name)}</span></div>
      <div class="stats">
        <div class="stat"><div class="label">Students</div><div class="value">${DB.all('students').length}</div></div>
        <div class="stat"><div class="label">Exams</div><div class="value">${exams.length}</div></div>
        <div class="stat green"><div class="label">Passed Results</div><div class="value">${passCount}</div></div>
        <div class="stat orange"><div class="label">Attendance Rate</div><div class="value">${pct(attendancePct(att))}</div></div>
      </div>`;
  }

  function studentView(user) {
    const sid = user.studentId;
    const student = DB.find('students', sid);
    const att = DB.all('attendance').filter(a => a.studentId === sid);
    const fees = DB.all('fees').filter(f => f.studentId === sid);
    const due = fees.reduce((s, f) => s + f.due, 0);
    return `
      <div class="page-head"><h2>Dashboard</h2><span class="muted">${UI.esc(student ? student.name : '')}</span></div>
      <div class="stats">
        <div class="stat"><div class="label">My Attendance</div><div class="value">${pct(attendancePct(att))}</div></div>
        <div class="stat red"><div class="label">Fees Due</div><div class="value">${DB.money(due)}</div></div>
      </div>`;
  }

  function render(user) {
    if (user.role === 'admin') return adminView(user);
    if (user.role === 'teacher') return teacherView(user);
    return studentView(user); // student & parent share the same view
  }

  return { render, attendancePct, pct };
})();