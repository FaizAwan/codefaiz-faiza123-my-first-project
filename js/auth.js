/* =====================================================
   auth.js - Login, logout, role checks.
   Current session stored in sessionStorage (cleared when
   the browser tab closes). Only the password HASH is stored.
   ===================================================== */
const Auth = (() => {
  const SESSION_KEY = 'sms_session';

  // Each role sees only its own pages
  const MENUS = {
    admin:   ['dashboard', 'admissions', 'classes', 'attendance', 'fees', 'exams', 'results', 'reports'],
    teacher: ['dashboard', 'attendance', 'exams', 'results', 'reports'],
    student: ['dashboard', 'myResults', 'myFees', 'myAttendance'],
    parent:  ['dashboard', 'myResults', 'myFees', 'myAttendance']
  };

  // Waits for demo data to be ready, then checks credentials
  async function login(email, password, role) {
    await DB.ready;
    const hash = await DB.hash(password);
    const user = DB.all('users').find(u =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.role === role &&
      u.passwordHash === hash
    );
    if (!user) return false;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      id: user.id, role: user.role, name: user.name, studentId: user.studentId
    }));
    return true;
  }

  function current() {
    const s = sessionStorage.getItem(SESSION_KEY);
    return s ? JSON.parse(s) : null;
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
  }

  // Redirect to login if nobody is signed in
  function requireLogin() {
    const u = current();
    if (!u) window.location.href = 'index.html';
    return u;
  }

  function menuFor(role) { return MENUS[role] || []; }

  // Can this user access a page? Used to block direct access.
  function canAccess(role, page) { return menuFor(role).includes(page); }

  return { login, current, logout, requireLogin, menuFor, canAccess };
})();