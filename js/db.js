/* =====================================================
   db.js - Data layer.
   All "tables" live in localStorage as JSON arrays.
   Tables: users, students, classes, attendance, fees,
           exams, results
   ===================================================== */
const DB = (() => {
  const KEY = 'sms_db_v1';

  // Empty tables
  function emptyTables() {
    return {
      users: [],
      students: [],
      classes: [],
      attendance: [],
      fees: [],
      exams: [],
      results: [],
      seeded: false
    };
  }

  function load() {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const d = emptyTables();
      localStorage.setItem(KEY, JSON.stringify(d));
      return d;
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      const d = emptyTables();
      localStorage.setItem(KEY, JSON.stringify(d));
      return d;
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  // Generic helpers for any table
  function all(table) { return load()[table] || []; }

  function insert(table, row) {
    const d = load();
    const nextId = (d[table].reduce((m, r) => Math.max(m, r.id), 0)) + 1;
    row.id = nextId;
    d[table].push(row);
    save(d);
    return row;
  }

  function update(table, id, changes) {
    const d = load();
    const i = d[table].findIndex(r => r.id === id);
    if (i === -1) return false;
    d[table][i] = { ...d[table][i], ...changes, id };
    save(d);
    return true;
  }

  function remove(table, id) {
    const d = load();
    d[table] = d[table].filter(r => r.id !== id);
    save(d);
  }

  function find(table, id) { return all(table).find(r => r.id === id) || null; }

  // ---------- Password safety ----------
  // Passwords are never stored as plain text. We store a SHA-256 hash
  // (via the browser's built-in Web Crypto API).
  async function hash(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Money formatting helper
  function money(n) {
    return 'Rs. ' + Number(n || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---------- Demo data ----------
     Runs every time the app loads. It only adds the demo rows that are
     missing, so the demo accounts always exist (even after refresh or
     if old data was cleared). Your own added records are never touched. */
  async function seedDemo() {
    const d = load();
    const pass = await hash('demo123');

    const demoUsers = [
      { id: 1, name: 'Principal Admin', email: 'admin@school.test', role: 'admin', passwordHash: pass, studentId: null },
      { id: 2, name: 'Mr. Ahmed Khan', email: 'teacher@school.test', role: 'teacher', passwordHash: pass, studentId: null },
      { id: 3, name: 'Ali Raza', email: 'student@school.test', role: 'student', passwordHash: pass, studentId: 1 },
      { id: 4, name: 'Raza Parent', email: 'parent@school.test', role: 'parent', passwordHash: pass, studentId: 1 }
    ];

    // Add or repair each demo user (keeps the hash correct)
    demoUsers.forEach(du => {
      const i = d.users.findIndex(u => u.email.toLowerCase() === du.email.toLowerCase());
      if (i === -1) d.users.push(du);
      else d.users[i] = { ...d.users[i], ...du, id: d.users[i].id };
    });

    const addIfMissing = (table, rows) => {
      rows.forEach(r => { if (!d[table].some(x => x.id === r.id)) d[table].push(r); });
    };

    addIfMissing('classes', [
      { id: 1, name: 'Class 5', section: 'A', teacher: 'Mr. Ahmed Khan', capacity: 40 },
      { id: 2, name: 'Class 6', section: 'B', teacher: 'Ms. Sara Malik', capacity: 35 }
    ]);

    addIfMissing('students', [
      { id: 1, rollNo: 'S-001', name: 'Ali Raza', gender: 'Male', dob: '2014-03-10', classId: 1, parentName: 'Raza Parent', phone: '0300-1111111', address: 'Lahore', admissionDate: '2024-04-01' },
      { id: 2, rollNo: 'S-002', name: 'Hina Shah', gender: 'Female', dob: '2013-07-22', classId: 1, parentName: 'Shah Family', phone: '0301-2222222', address: 'Karachi', admissionDate: '2024-04-01' },
      { id: 3, rollNo: 'S-003', name: 'Omar Farooq', gender: 'Male', dob: '2013-11-05', classId: 2, parentName: 'Farooq Family', phone: '0302-3333333', address: 'Islamabad', admissionDate: '2024-04-05' }
    ]);

    addIfMissing('attendance', [
      { id: 1, studentId: 1, date: '2025-01-06', status: 'Present' },
      { id: 2, studentId: 1, date: '2025-01-07', status: 'Present' },
      { id: 3, studentId: 1, date: '2025-01-08', status: 'Absent' },
      { id: 4, studentId: 1, date: '2025-01-09', status: 'Present' },
      { id: 5, studentId: 2, date: '2025-01-06', status: 'Present' },
      { id: 6, studentId: 2, date: '2025-01-07', status: 'Leave' },
      { id: 7, studentId: 2, date: '2025-01-08', status: 'Present' },
      { id: 8, studentId: 3, date: '2025-01-06', status: 'Absent' },
      { id: 9, studentId: 3, date: '2025-01-07', status: 'Present' }
    ]);

    addIfMissing('fees', [
      { id: 1, studentId: 1, challanNo: 'CH-1001', month: 'January 2025', tuition: 5000, transport: 1000, other: 500, amount: 6500, paid: 6500, due: 0, status: 'Paid', dueDate: '2025-01-10' },
      { id: 2, studentId: 2, challanNo: 'CH-1002', month: 'January 2025', tuition: 5000, transport: 0, other: 500, amount: 5500, paid: 2000, due: 3500, status: 'Partial', dueDate: '2025-01-10' },
      { id: 3, studentId: 3, challanNo: 'CH-1003', month: 'January 2025', tuition: 4500, transport: 800, other: 0, amount: 5300, paid: 0, due: 5300, status: 'Unpaid', dueDate: '2025-01-10' }
    ]);

    addIfMissing('exams', [
      { id: 1, name: 'Mid Term', subject: 'Mathematics', classId: 1, date: '2025-02-10', totalMarks: 100, passMarks: 40 },
      { id: 2, name: 'Mid Term', subject: 'English', classId: 1, date: '2025-02-11', totalMarks: 100, passMarks: 40 },
      { id: 3, name: 'Mid Term', subject: 'Science', classId: 1, date: '2025-02-12', totalMarks: 50, passMarks: 20 }
    ]);

    addIfMissing('results', [
      { id: 1, studentId: 1, examId: 1, marks: 82 },
      { id: 2, studentId: 1, examId: 2, marks: 75 },
      { id: 3, studentId: 1, examId: 3, marks: 41 },
      { id: 4, studentId: 2, examId: 1, marks: 35 },
      { id: 5, studentId: 2, examId: 2, marks: 66 },
      { id: 6, studentId: 2, examId: 3, marks: 30 }
    ]);

    d.seeded = true;
    save(d);
  }

  // Resolves once demo data is ready. Other scripts wait on this.
  const ready = seedDemo();

  return { load, save, all, insert, update, remove, find, hash, money, ready };
})();