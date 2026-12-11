import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
export function Forgot() {
  const [sp] = useSearchParams(); const toast = useToast();
  const [f, setF] = useState({ email: '', collegeCode: sp.get('code') || '' });
  const submit = async (e) => { e.preventDefault(); try { const { data } = await api.post('/auth/forgot-password', f); toast(data.message); } catch (err) { toast(err.friendly, 'error'); } };
  return (<div className="center-screen"><form className="card glass auth" onSubmit={submit}><h2>Account recovery</h2>
    <label>College code (leave blank for platform user)<input value={f.collegeCode} onChange={(e) => setF({ ...f, collegeCode: e.target.value })} /></label>
    <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
    <button className="btn primary">Send reset link</button><Link to="/">Back</Link></form></div>);
}
export function Reset() {
  const { token } = useParams(); const nav = useNavigate(); const toast = useToast(); const [password, setP] = useState('');
  const submit = async (e) => { e.preventDefault(); try { await api.post(`/auth/reset-password/${token}`, { password }); toast('Password updated. Please sign in.'); nav('/'); } catch (err) { toast(err.friendly, 'error'); } };
  return (<div className="center-screen"><form className="card glass auth" onSubmit={submit}><h2>Set new password</h2>
    <label>New password (min 8)<input type="password" minLength={8} required value={password} onChange={(e) => setP(e.target.value)} /></label>
    <button className="btn primary">Reset password</button></form></div>);
}
