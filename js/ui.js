/* =====================================================
   ui.js - Shared helpers: escaping, modal, toast,
   generic table with search, print.
   ===================================================== */
const UI = (() => {
  // Prevent HTML injection when printing user text
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function openModal(title, html) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modal').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal').classList.add('hidden');
    document.getElementById('modalBody').innerHTML = '';
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 18px;border-radius:8px;z-index:99;';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  // Build a table with a live search box.
  // columns: [{ label, render(row) }]   rows: array   searchKeys: fn(row) => string
  function table({ columns, rows, searchFn, id }) {
    const tbl = `
      <table>
        <thead><tr>${columns.map(c => `<th>${esc(c.label)}</th>`).join('')}</tr></thead>
        <tbody id="${id}-body">
          ${rows.length ? rows.map(r => `<tr data-search="${esc(searchFn(r).toLowerCase())}">${columns.map(c => `<td>${c.render(r)}</td>`).join('')}</tr>`).join('')
            : `<tr><td colspan="${columns.length}" class="empty">No records found</td></tr>`}
        </tbody>
      </table>`;
    return tbl;
  }

  // Wire a search input to filter table rows live
  function wireSearch(inputId, bodyId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      document.querySelectorAll(`#${bodyId} tr[data-search]`).forEach(tr => {
        tr.style.display = tr.dataset.search.includes(q) ? '' : 'none';
      });
    });
  }

  // Read a form into an object. Uses data-field attributes on inputs.
  function readForm(container) {
    const out = {};
    container.querySelectorAll('[data-field]').forEach(el => {
      out[el.dataset.field] = el.type === 'number' ? Number(el.value) : el.value.trim();
    });
    return out;
  }

  function printHtml(html) {
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><title>Print</title><link rel="stylesheet" href="css/style.css"></head><body style="background:#fff">${html}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); }, 400);
  }

  function schoolHeader(title) {
    return `
      <div style="text-align:center;margin-bottom:16px">
        <h2 style="margin:0">Greenfield Public School</h2>
        <div class="muted">${esc(title)} &middot; Generated ${new Date().toLocaleDateString()}</div>
      </div>`;
  }

  return { esc, openModal, closeModal, toast, table, wireSearch, readForm, printHtml, schoolHeader };
})();