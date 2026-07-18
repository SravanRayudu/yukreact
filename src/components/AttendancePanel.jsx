import { useState, useEffect, useRef } from 'react';
import { useStudents } from '../context/StudentContext';

export default function AttendancePanel() {
  const { students, fetchStudents } = useStudents();
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [records, setRecords] = useState({});
  const [savedRecords, setSavedRecords] = useState([]);
  const [message, setMessage] = useState('');
  const initialized = useRef(false);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  useEffect(() => {
    if (initialized.current) return;
    const init = {};
    students.forEach(s => { init[s.id] = 'present'; });
    setRecords(init);
    initialized.current = true;
  }, [students]);

  const handleMark = (studentId, status) => {
    setRecords(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSave = async () => {
    const data = Object.entries(records).map(([studentId, status]) => ({
      studentId: Number(studentId), status,
    }));
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, records: data }),
      });
      const result = await res.json();
      setMessage(`Attendance saved for ${result.count} students`);
      setTimeout(() => setMessage(''), 3000);
    } catch {
      setMessage('Error saving attendance');
    }
  };

  const loadAttendance = async (loadDate) => {
    const d = loadDate || date;
    const res = await fetch(`/api/attendance?date=${d}`);
    const data = await res.json();
    setSavedRecords(data);
    const restored = {};
    data.forEach(r => { restored[r.studentId] = r.status; });
    if (Object.keys(restored).length > 0) setRecords(restored);
  };

  const handleDateChange = (newDate) => {
    setDate(newDate);
    loadAttendance(newDate);
  };

  const presentCount = Object.values(records).filter(v => v === 'present').length;
  const totalCount = students.length;

  return (
    <div className="attendance-panel">
      <h1>Attendance Management</h1>

      {message && <div className="success-message">{message}</div>}

      <div className="attendance-controls">
        <div className="form-group">
          <label>Select Date & Mark Attendance</label>
          <input type="date" value={date} onChange={e => handleDateChange(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={handleSave}>Save Attendance</button>
      </div>

      <div className="attendance-summary">
        <span><span className="dot-indicator green"></span> Present: <strong>{presentCount}</strong></span>
        <span><span className="dot-indicator red"></span> Absent: <strong>{totalCount - presentCount}</strong></span>
        <span><span className="dot-indicator cyan"></span> Total: <strong>{totalCount}</strong></span>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Roll No</th>
              <th>Name</th>
              <th colSpan={2}>Attendance</th>
            </tr>
          </thead>
          <tbody>
            {students.map(s => (
              <tr key={s.id}>
                <td>{s.rollNo}</td>
                <td>{s.name}</td>
                <td colSpan={2}>
                  <div className="radio-group">
                    <button
                      className={`radio-pill ${records[s.id] === 'present' ? 'active-present' : ''}`}
                      onClick={() => handleMark(s.id, 'present')}
                    >Present</button>
                    <button
                      className={`radio-pill ${records[s.id] === 'absent' ? 'active-absent' : ''}`}
                      onClick={() => handleMark(s.id, 'absent')}
                    >Absent</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {savedRecords.length > 0 && (
        <div className="view-attendance">
          <h2>Saved Records for {date}</h2>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr><th>Roll No</th><th>Name</th><th>Status</th></tr>
              </thead>
              <tbody>
                {savedRecords.map(r => (
                  <tr key={r.id}>
                    <td>{r.rollNo}</td>
                    <td>{r.name}</td>
                    <td><span className={`badge ${r.status === 'present' ? 'badge-present' : 'badge-absent'}`}>{r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
