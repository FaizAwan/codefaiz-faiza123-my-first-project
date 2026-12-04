# School Management System

A complete front-end school system built with HTML, CSS and JavaScript. Data is stored in your browser (localStorage), so no server or database is needed.

## Project structure
```
index.html        Login page
app.html          Main app (menus + pages)
css/style.css     All styling (responsive + print)
js/db.js          Data tables + password hashing + demo seed data
js/auth.js        Login, logout, role permissions
js/ui.js          Shared helpers (modal, table, search, print)
js/dashboard.js   Totals & attendance %
js/admissions.js  Students: add/edit/delete/search
js/classes.js     Classes: add/edit/delete/search
js/attendance.js  Attendance: add/edit/delete/search
js/fees.js        Fees & challans: add/edit/delete/search, payments, print
js/exams.js       Exams: add/edit/delete/search
js/results.js     Marks entry, grades, result cards
js/reports.js     Printable reports
js/app.js         Main controller and role-based navigation
```

## How to run (beginner steps)
1. Create a folder and put all the files above in it, keeping the same folder layout.
2. Double-click `index.html` to open it in Chrome, Edge or Firefox.
3. Sign in with a demo account (password for all: `demo123`):
   - admin@school.test (Admin): full access
   - teacher@school.test (Teacher): attendance, exams, results, reports
   - student@school.test (Student): own results, fees, attendance
   - parent@school.test (Parent): same screens as the student
4. Pick the matching role in the dropdown before signing in.

## How the rules work
- **Fee totals:** amount = tuition + transport + other. Due = amount - paid. Status is Paid, Partial or Unpaid.
- **Attendance %:** present days / total marked days x 100. Leave and Absent are counted as not present.
- **Exam marks:** marks must be between 0 and the exam's total. Percentage = marks / total x 100. Pass if marks >= pass marks. Grade: A+ (80+), A (70+), B (60+), C (50+), D (40+), F (below 40).
- **Passwords:** never stored as plain text. Only a SHA-256 hash is saved (via the browser's Web Crypto API).

## Notes
- Data lives in the browser. Clearing site data resets it to the demo data.
- Printing uses the browser print dialog; choose "Save as PDF" to make a PDF.
- This is a front-end demo. For real schools with many users, a server and a MySQL database with server-side authentication would be the next step.