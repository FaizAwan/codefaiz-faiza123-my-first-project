/* =====================================================
   app.js - Main controller. Builds the menu per role,
   handles page navigation and blocks unauthorised pages.
   ===================================================== */
(function () {
  const user = Auth.requireLogin();
  if (!user) return;

  const labels = {
    dashboard: 'Dashboard', admissions: 'Admissions', classes: 'Classes',
    attendance: 'Attendance', fees: 'Fees & Challans', exams: 'Exams',
    results: 'Results', reports: 'Reports',
    myResults: 'My Results', myFees: 'My Fees', myAttendance: 'My Attendance'
  };

  document.getElementById('userLabel').textContent = `${user.name} (${user.role})`;
  document.getElementById('logoutBtn').onclick = Auth.logout;
  document.getElementById('modalClose').onclick = UI.closeModal;
  document.getElementById('menuToggle').onclick = () =>
    document.getElementById('sidebar').classList.toggle('open');

  const sidebar = document.getElementById('sidebar');
  const content = document.getElementById('content');

  // Build menu from the role's allowed pages only
  const pages = Auth.menuFor(user.role);
  sidebar.innerHTML = pages.map(p => `<button data-page="${p}">${labels[p]}</button>`).join('');

  sidebar.querySelectorAll('button').forEach(b => b.onclick = () => {
    go(b.dataset.page);
    sidebar.classList.remove('open');
  });

  // Render a page by name
  function go(page) {
    if (!Auth.canAccess(user.role, page)) {
      content.innerHTML = '<div class="card">Access denied.</div>';
      return;
    }
    sidebar.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    switch (page) {
      case 'dashboard':   content.innerHTML = `<div class="card">${Dashboard.render(user)}</div>`.replace('<div class="card">', '<div>'); break;
      case 'admissions':  Admissions.render(content); break;
      case 'classes':     Classes.render(content); break;
      case 'attendance':  Attendance.render(content); break;
      case 'fees':        Fees.render(content); break;
      case 'exams':       Exams.render(content); break;
      case 'results':     Results.render(content); break;
      case 'reports':     Reports.render(content); break;
      case 'myResults':   content.innerHTML = Results.resultCard(user.studentId) + `<p class="no-print" style="margin-top:12px"><button class="btn btn-primary" onclick="UI.printHtml(Results.resultCard(${user.studentId}))">Print Result Card</button></p>`; break;
      case 'myFees':      content.innerHTML = myFees(); break;
      case 'myAttendance': content.innerHTML = myAttendance(); break;
    }
  }

  // Student / parent: only their own fees
  function myFees() {
    const fees = DB.all('fees').filter(f => f.studentId === user.studentId);
    const rows = fees.map(f => `<tr><td>${UI.esc(f.challanNo)}</td><td>${UI.esc(f.month)}</td>
      <td>${DB.money(f.amount)}</td><td>${DB.money(f.paid)}</td><td>${DB.money(f.due)}</td>
      <td>${f.status}</td><td><button class="btn btn-small" onclick="UI.printHtml(Fees.challanHtml(DB.find('fees', ${f.id})))">Print</button></td></tr>`).join('');
    const totalDue = fees.reduce((s, f) => s + f.due, 0);
    return `<div class="page-head"><h2>My Fees</h2><span class="badge bad">Total due: ${DB.money(totalDue)}</span></div>
      <div class="table-wrap">${rows ? `<table><thead><tr><th>Challan</th><th>Month</th><th>Amount</th><th>Paid</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="empty">No challans yet</p>'}</div>`;
  }

  // Student / parent: only their own attendance
  function myAttendance() {
    const recs = DB.all('attendance').filter(a => a.studentId === user.studentId).sort((a, b) => a.date.localeCompare(b.date));
    const pct = Dashboard.attendancePct(recs);
    const rows = recs.map(r => `<tr><td>${UI.esc(r.date)}</td><td>${r.status}</td></tr>`).join('');
    return `<div class="page-head"><h2>My Attendance</h2><span class="badge ${pct >= 75 ? 'ok' : 'bad'}">${Dashboard.pct(pct)}</span></div>
      <div class="table-wrap">${rows ? `<table><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="empty">No records yet</p>'}</div>`;
  }

  // Start on dashboard
  go('dashboard');
})();