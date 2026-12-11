import { useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
export default function AttendanceMark() {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]); const [subject, setSubject] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10)); const [students, setStudents] = useState([]); const [status, setStatus] = useState({});
  useEffect(() => { api.get('/subjects?limit=200').then((r) => setSubjects(r.data.data)); }, []);
  useEffect(() => {
    if (!subject) return setStudents([]);
    Promise.all([api.get(`/subjects/${subject}/students`), api.get('/attendance', { params: { subject, date, limit: 1000 } })]).then(([s, a]) => {
      setStudents(s.data); const m = {}; s.data.forEach((x) => (m[x._id] = 'present')); a.data.data.forEach((x) => (m[x.student._id] = x.status)); setStatus(m);
    }).catch((e) => toast(e.friendly, 'error'));
  }, [subject, date, toast]);
  const save = async () => {
    try { const { data } = await api.post('/attendance/bulk', { subject, date, records: students.map((s) => ({ student: s._id, status: status[s._id] })) }); toast(data.message); }
    catch (e) { toast(e.friendly, 'error'); }
  };
  return (<div><h2 className="title">Mark attendance</h2>
    <div className="row wrap"><select value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">Select subject</option>{subjects.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.code})</option>)}</select>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <button className="btn ghost" onClick={() => setStatus(Object.fromEntries(students.map((s) => [s._id, 'present'])))}>All present</button></div>
    <div className="card glass table-wrap">{!students.length ? <p className="muted pad">Select a subject to load students.</p> :
      <table><thead><tr><th>Roll no</th><th>Name</th><th>Status</th></tr></thead><tbody>{students.map((s) => (<tr key={s._id}><td>{s.rollNo}</td><td>{s.name}</td>
        <td><div className="seg">{['present', 'absent', 'late'].map((o) => <button key={o} className={status[s._id] === o ? `on ${o}` : ''} onClick={() => setStatus({ ...status, [s._id]: o })}>{o}</button>)}</div></td></tr>))}</tbody></table>}</div>
    {students.length > 0 && <button className="btn primary" onClick={save}>Save attendance</button>}</div>);
}
