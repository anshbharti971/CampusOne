import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';


const CFG = {
  platform: { title: 'Platform User Login', url: '/auth/platform-login', code: false },
  college: { title: 'College Login', url: '/auth/college-login', code: true },
};
const ROLES = [['college', 'Administration'], ['faculty', 'Faculty'], ['student', 'Student']];
export default function Login({ mode }) {
  const cfg = CFG[mode];
  const { loginWith } = useAuth(); const nav = useNavigate(); const toast = useToast();
  const [f, setF] = useState({ collegeCode: '', email: '', password: '' });
  const [role, setRole] = useState('college');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post(cfg.url, cfg.code ? { ...f, role } : f);
      await loginWith(data.token); nav('/app');
    } catch (err) { toast(err.friendly, 'error'); } finally { setBusy(false); }
  };
  return (<div className="center-screen"><form className="card glass auth" onSubmit={submit}>
    <h2>{cfg.title}</h2>
      {cfg.code && <label>Login as<select value={role} onChange={(e) => setRole(e.target.value)}>
      {ROLES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
    </select></label>}
    {cfg.code && <label>College code<input required value={f.collegeCode} onChange={(e) => setF({ ...f, collegeCode: e.target.value })} /></label>}
    <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
    <label>Password<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
    <button className="btn primary" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
    <div className="row between"><Link to="/forgot-password">Forgot password?</Link><Link to="/">Back</Link></div>
  </form></div>);
}