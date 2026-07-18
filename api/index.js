const students = [
  { id: 1, rollNo: '101', name: 'Alice Johnson', marks: 85, password: 'student123', createdAt: new Date().toISOString() },
  { id: 2, rollNo: '102', name: 'Bob Smith', marks: 32, password: 'student123', createdAt: new Date().toISOString() },
  { id: 3, rollNo: '103', name: 'Carol Williams', marks: 58, password: 'student123', createdAt: new Date().toISOString() },
  { id: 4, rollNo: '104', name: 'David Brown', marks: 91, password: 'student123', createdAt: new Date().toISOString() },
  { id: 5, rollNo: '105', name: 'Eva Davis', marks: 24, password: 'student123', createdAt: new Date().toISOString() },
];

let attendance = [];
let sidCounter = 6;
let aidCounter = 1;

(function seed() {
  const today = new Date();
  for (let i = 9; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      const ds = d.toISOString().split('T')[0];
      for (const s of students) {
        attendance.push({ id: aidCounter++, studentId: s.id, date: ds, status: Math.random() > 0.2 ? 'present' : 'absent', markedBy: 'admin' });
      }
    }
  }
})();

function getAllStudents() { return students.map(({ password, ...s }) => s).sort((a, b) => a.rollNo.localeCompare(b.rollNo)); }
function getStudentById(id) { const s = students.find(st => st.id === Number(id)); return s ? (({ password, ...r }) => r)(s) : null; }
function getStudentByRollNo(rn) { return students.find(s => s.rollNo === rn) || null; }
function addStudent({ rollNo, name, marks }) { const s = { id: sidCounter++, rollNo, name, marks: Number(marks), password: 'student123', createdAt: new Date().toISOString() }; students.push(s); return (({ password, ...r }) => r)(s); }
function updateStudent(id, { rollNo, name, marks }) { const s = students.find(st => st.id === Number(id)); if (!s) return null; s.rollNo = rollNo; s.name = name; s.marks = Number(marks); return (({ password, ...r }) => r)(s); }
function deleteStudent(id) { const i = students.findIndex(s => s.id === Number(id)); if (i === -1) return false; students.splice(i, 1); attendance = attendance.filter(a => a.studentId !== Number(id)); return true; }
function authStudent(rn, pw) { const s = students.find(st => st.rollNo === rn && st.password === pw); return s ? (({ password, ...r }) => r)(s) : null; }
function getStats() { const t = students.length; if (!t) return { totalStudents: 0, averageMarks: 0, passed: 0, failed: 0, passPercentage: 0, total: 0, present: 0, attendancePercentage: 0 }; const sum = students.reduce((a, s) => a + s.marks, 0); const p = students.filter(s => s.marks >= 35).length; const at = attendance.length; const ap = attendance.filter(a => a.status === 'present').length; return { totalStudents: t, averageMarks: Math.round((sum / t) * 10) / 10, passed: p, failed: t - p, passPercentage: Math.round((p / t) * 1000) / 10, total: at, present: ap, attendancePercentage: at ? Math.round((ap / at) * 1000) / 10 : 0 }; }
function getAttendanceByDate(date) { return attendance.filter(a => a.date === date).map(a => { const s = students.find(st => st.id === a.studentId); return { ...a, rollNo: s ? s.rollNo : '?', name: s ? s.name : '?' }; }).sort((a, b) => a.rollNo.localeCompare(b.rollNo)); }
function getAttendanceByStudent(sid) { return attendance.filter(a => a.studentId === Number(sid)).sort((a, b) => b.date.localeCompare(a.date)); }
function getAttendanceStats(sid) { const r = attendance.filter(a => a.studentId === Number(sid)); const t = r.length; const p = r.filter(a => a.status === 'present').length; return { total: t, present: p, absent: t - p, percentage: t ? Math.round((p / t) * 1000) / 10 : 0 }; }
function saveAttendance(date, records) { let c = 0; for (const r of records) { const i = attendance.findIndex(a => a.studentId === r.studentId && a.date === date); if (i >= 0) { attendance[i].status = r.status; } else { attendance.push({ id: aidCounter++, studentId: r.studentId, date, status: r.status, markedBy: 'admin' }); } c++; } return c; }

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
    return res.end();
  }

  const rawUrl = req.url || '/';
  const path = rawUrl.split('?')[0];
  const q = rawUrl.includes('?') ? Object.fromEntries(new URLSearchParams(rawUrl.split('?')[1])) : {};
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };

  function send(s, d) { res.writeHead(s, headers); res.end(JSON.stringify(d)); }
  function getBody() {
    return new Promise((ok) => {
      if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) return ok(req.body);
      let b = '';
      req.on('data', c => b += c);
      req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ok({}); } });
    });
  }

  try {
    if (path === '/api/auth/login' && req.method === 'POST') {
      const { username, password } = await getBody();
      if (!username || !password) return send(400, { error: 'All fields required' });
      if (username === 'admin' && password === 'admin123') return send(200, { role: 'admin', user: { name: 'Administrator', rollNo: 'admin' } });
      const s = authStudent(username, password);
      if (s) return send(200, { role: 'student', user: s });
      return send(401, { error: 'Invalid credentials' });
    }
    if (path === '/api/students/stats' || path === '/api/students/stats/summary') return send(200, getStats());
    if (path === '/api/students' && req.method === 'GET') return send(200, getAllStudents());
    if (path === '/api/students' && req.method === 'POST') {
      const b = await getBody();
      if (!b.rollNo || !b.name || b.marks === undefined) return send(400, { error: 'All fields required' });
      if (getStudentByRollNo(b.rollNo)) return send(409, { error: 'Roll number already exists' });
      return send(201, addStudent(b));
    }
    const sm = path.match(/^\/api\/students\/(\d+)$/);
    if (sm) {
      if (req.method === 'GET') { const s = getStudentById(sm[1]); return s ? send(200, s) : send(404, { error: 'Not found' }); }
      if (req.method === 'PUT') {
        const b = await getBody(); const e = getStudentById(sm[1]); if (!e) return send(404, { error: 'Not found' });
        const d = getStudentByRollNo(b.rollNo); if (d && d.id !== Number(sm[1])) return send(409, { error: 'Roll number in use' });
        return send(200, updateStudent(sm[1], b));
      }
      if (req.method === 'DELETE') { return deleteStudent(sm[1]) ? send(200, { message: 'Deleted' }) : send(404, { error: 'Not found' }); }
    }
    if (path === '/api/attendance' && req.method === 'GET') {
      if (q.date) return send(200, getAttendanceByDate(q.date));
      if (q.studentId) return send(200, getAttendanceByStudent(q.studentId));
      return send(200, []);
    }
    if (path === '/api/attendance' && req.method === 'POST') {
      const b = await getBody(); if (!b.date || !b.records) return send(400, { error: 'Date and records required' });
      return send(200, { message: 'Saved', count: saveAttendance(b.date, b.records) });
    }
    const am = path.match(/^\/api\/attendance\/stats\/(\d+)$/);
    if (am) return send(200, getAttendanceStats(am[1]));
    return send(404, { error: 'Not found' });
  } catch (err) {
    return send(500, { error: err.message });
  }
};
