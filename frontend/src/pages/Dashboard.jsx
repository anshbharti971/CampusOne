import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import api from '../services/api';
import Skeleton from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
const COLORS = ['#7c5cff', '#3b82f6', '#22d3ee', '#f472b6', '#facc15'];
export default function Dashboard() {
  const { user } = useAuth(); const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get('/stats/dashboard').then((r) => setD(r.data)).catch((e) => setErr(e.friendly)); }, []);
  if (err) return <p className="error">{err}</p>;
  if (!d) return <Skeleton rows={6} />;
  return (<div><h2 className="title">Welcome back, {user.name}</h2>
    <div className="grid stats">{d.cards.map((c) => <div key={c.label} className="card glass hover stat"><small>{c.label}</small><h2>{c.value}</h2></div>)}</div>
    <div className="grid two">{d.charts.map((c) => (<div key={c.title} className="card glass"><h4>{c.title}</h4>
      {!c.data.length ? <p className="muted">No data yet.</p> : <ResponsiveContainer width="100%" height={260}>
        {c.type === 'pie' ? <PieChart><Pie data={c.data} dataKey="value" nameKey="name" outerRadius={90} label>{c.data.map((_, i) => <Cell key={i} fill={COLORS[i % 5]} />)}</Pie><Tooltip /></PieChart>
          : <BarChart data={c.data}><CartesianGrid strokeDasharray="3 3" stroke="#ffffff22" /><XAxis dataKey="name" stroke="#9aa4c7" /><YAxis stroke="#9aa4c7" /><Tooltip contentStyle={{ background: '#12183a', border: 'none' }} /><Bar dataKey="value" fill="#7c5cff" radius={[6, 6, 0, 0]} /></BarChart>}
      </ResponsiveContainer>}</div>))}</div>
    {d.recent?.length > 0 && <div className="card glass"><h4>Recent activity</h4>{d.recent.map((r) => <div key={r._id} className="n-item"><b>{r.user?.name || 'System'}</b> <span>{r.action} {r.entity}</span><small>{new Date(r.createdAt).toLocaleString()}</small></div>)}</div>}
  </div>);
}
