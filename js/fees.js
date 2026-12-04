/* =====================================================
   fees.js - Fees & challans.
   Rule: amount = tuition + transport + other
         due    = amount - paid
         status = Paid (due 0) | Partial (0 < paid < amount) | Unpaid (paid 0)
   ===================================================== */
const Fees = (() => {
  // Single place where the money maths lives (so it is always correct)
  function compute(f) {
    const amount = (f.tuition || 0) + (f.transport || 0) + (f.other || 0);
    const paid = Math.min(Math.max(f.paid || 0, 0), amount);
    const due = amount - paid;
    let status = 'Unpaid';
    if (due === 0 && amount > 0) status = 'Paid';
    else if (paid > 0) status = 'Partial';
    return { ...f, amount, paid, due, status };
  }

  function nextChallanNo() {
    const nums = DB.all('fees').map(f => parseInt(String(f.challanNo).replace(/\D/g, ''), 10) || 0);
    return 'CH-' + ((nums.length ? Math.max(...nums) : 1000) + 1);
  }

  function badge(status) {
    return `<span class="badge ${status === 'Paid' ? 'ok' : status === 'Partial' ? 'warn' : 'bad'}">${status}</span>`;
  }

  function render(container) {
    const rows = DB.all('fees');
    const students = DB.all('students');
    const stName = id => { const s = students.find(x => x.id === id); return s ? s.name : '-'; };

    container.innerHTML = `
      <div class="page-head">
        <h2>Fees & Challans</h2>
        <button class="btn btn-primary" id="addFee">+ New Challan</button>
      </div>
      <div class="toolbar">
        <input type="search" id="feSearch" placeholder="Search challan, student, month, status..." />
      </div>
      <div class="table-wrap">
        ${UI.table({
          id: 'feTable',
          rows,
          searchFn: r => `${r.challanNo} ${stName(r.studentId)} ${r.month} ${r.status}`,
          columns: [
            { label: 'Challan', render: r => UI.esc(r.challanNo) },
            { label: 'Student', render: r => UI.esc(stName(r.studentId)) },
            { label: 'Month', render: r => UI.esc(r.month) },
            { label: 'Amount', render: r => DB.money(r.amount) },
            { label: 'Paid', render: r => DB.money(r.paid) },
            { label: 'Due', render: r => DB.money(r.due) },
            { label: 'Status', render: r => badge(r.status) },
            { label: 'Actions', render: r => `
                <div class="actions">
                  <button class="btn btn-small" data-pay="${r.id}">Receive</button>
                  <button class="btn btn-small" data-edit="${r.id}">Edit</button>
                  <button class="btn btn-small" data-print="${r.id}">Print</button>
                  <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>
                </div>` }
          ]
        })}
      </div>`;

    UI.wireSearch('feSearch', 'feTable-body');
    document.getElementById('addFee').onclick = () => openForm(null, container);
    container.querySelectorAll('[data-edit]').forEach(b =>
      b.onclick = () => openForm(DB.find('fees', +b.dataset.edit), container));
    container.querySelectorAll('[data-pay]').forEach(b =>
      b.onclick = () => openPayment(DB.find('fees', +b.dataset.pay), container));
    container.querySelectorAll('[data-print]').forEach(b =>
      b.onclick = () => UI.printHtml(challanHtml(DB.find('fees', +b.dataset.print))));
    container.querySelectorAll('[data-del]').forEach(b =>
      b.onclick = () => {
        if (!confirm('Delete this challan?')) return;
        DB.remove('fees', +b.dataset.del);
        UI.toast('Challan deleted');
        render(container);
      });
  }

  function formHtml(f = {}) {
    const students = DB.all('students');
    return `
      <div class="form-grid">
        <label>Student
          <select data-field="studentId">
            ${students.map(s => `<option value="${s.id}" ${f.studentId === s.id ? 'selected' : ''}>${UI.esc(s.rollNo)} - ${UI.esc(s.name)}</option>`).join('')}
          </select></label>
        <label>Month<input data-field="month" value="${UI.esc(f.month || '')}" placeholder="e.g. February 2025" /></label>
        <label>Tuition<input type="number" min="0" data-field="tuition" value="${f.tuition || 0}" /></label>
        <label>Transport<input type="number" min="0" data-field="transport" value="${f.transport || 0}" /></label>
        <label>Other<input type="number" min="0" data-field="other" value="${f.other || 0}" /></label>
        <label>Already Paid<input type="number" min="0" data-field="paid" value="${f.paid || 0}" /></label>
        <label>Due Date<input type="date" data-field="dueDate" value="${f.dueDate || ''}" /></label>
      </div>
      <p class="muted">Total: <strong id="feTotal">${DB.money(0)}</strong></p>`;
  }

  function openForm(fee, container) {
    const isEdit = !!fee;
    UI.openModal(isEdit ? 'Edit Challan' : 'New Challan', `
      <div id="feForm">${formHtml(fee || {})}</div>
      <p class="error" id="feErr"></p>
      <div class="form-actions">
        <button class="btn" id="cancelFe">Cancel</button>
        <button class="btn btn-primary" id="saveFe">Save</button>
      </div>`);
    const live = () => {
      const d = UI.readForm(document.getElementById('feForm'));
      document.getElementById('feTotal').textContent = DB.money(compute(d).amount);
    };
    document.querySelectorAll('#feForm input').forEach(i => i.addEventListener('input', live));
    live();
    document.getElementById('cancelFe').onclick = UI.closeModal;
    document.getElementById('saveFe').onclick = () => {
      const data = UI.readForm(document.getElementById('feForm'));
      data.studentId = Number(data.studentId);
      const err = document.getElementById('feErr');
      if (!data.month) { err.textContent = 'Month is required.'; return; }
      if (data.tuition < 0 || data.transport < 0 || data.other < 0 || data.paid < 0) { err.textContent = 'Amounts cannot be negative.'; return; }
      const calc = compute(data);
      if (calc.amount === 0) { err.textContent = 'Total amount must be greater than 0.'; return; }
      if (data.paid > calc.amount) { err.textContent = 'Paid cannot exceed the total.'; return; }
      if (isEdit) {
        DB.update('fees', fee.id, calc);
      } else {
        calc.challanNo = nextChallanNo();
        DB.insert('fees', calc);
      }
      UI.closeModal();
      UI.toast('Challan saved');
      render(container);
    };
  }

  // Receive a payment against an existing challan
  function openPayment(fee, container) {
    UI.openModal('Receive Payment - ' + fee.challanNo, `
      <p>Amount: <strong>${DB.money(fee.amount)}</strong> &middot; Due: <strong>${DB.money(fee.due)}</strong></p>
      <label>Payment amount<input type="number" min="1" max="${fee.due}" id="payAmt" value="${fee.due}" /></label>
      <p class="error" id="payErr"></p>
      <div class="form-actions">
        <button class="btn" id="cancelPay">Cancel</button>
        <button class="btn btn-success" id="savePay">Receive</button>
      </div>`);
    document.getElementById('cancelPay').onclick = UI.closeModal;
    document.getElementById('savePay').onclick = () => {
      const amt = Number(document.getElementById('payAmt').value);
      if (!amt || amt <= 0) { document.getElementById('payErr').textContent = 'Enter a valid amount.'; return; }
      if (amt > fee.due) { document.getElementById('payErr').textContent = 'Amount is more than the due.'; return; }
      const updated = compute({ ...fee, paid: fee.paid + amt });
      DB.update('fees', fee.id, updated);
      UI.closeModal();
      UI.toast('Payment received');
      render(container);
    };
  }

  // Printable challan
  function challanHtml(f) {
    const s = DB.find('students', f.studentId) || {};
    const c = DB.find('classes', s.classId) || {};
    return `
      <div class="print-area" style="max-width:700px;margin:auto;border:1px solid #ccc">
        ${UI.schoolHeader('Fee Challan')}
        <table>
          <tr><th>Challan No</th><td>${UI.esc(f.challanNo)}</td><th>Month</th><td>${UI.esc(f.month)}</td></tr>
          <tr><th>Student</th><td>${UI.esc(s.name)}</td><th>Roll No</th><td>${UI.esc(s.rollNo)}</td></tr>
          <tr><th>Class</th><td>${UI.esc((c.name || '') + ' ' + (c.section || ''))}</td><th>Due Date</th><td>${UI.esc(f.dueDate)}</td></tr>
        </table>
        <table style="margin-top:14px">
          <thead><tr><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            <tr><td>Tuition Fee</td><td>${DB.money(f.tuition)}</td></tr>
            <tr><td>Transport Fee</td><td>${DB.money(f.transport)}</td></tr>
            <tr><td>Other Charges</td><td>${DB.money(f.other)}</td></tr>
            <tr><th>Total</th><th>${DB.money(f.amount)}</th></tr>
            <tr><td>Paid</td><td>${DB.money(f.paid)}</td></tr>
            <tr><th>Balance Due</th><th>${DB.money(f.due)}</th></tr>
          </tbody>
        </table>
        <p style="margin-top:24px">Status: <strong>${f.status}</strong></p>
      </div>`;
  }

  return { render, compute, challanHtml };
})();