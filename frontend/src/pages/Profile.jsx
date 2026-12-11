import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
export default function Profile() {
  const { user, profile, college, refresh } = useAuth(); const toast = useToast();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '' }); const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const save = async (e) => { e.preventDefault(); try { await api.put('/auth/profile', f); await refresh(); toast('Profile updated'); } catch (er) { toast(er.friendly, 'error'); } };
  const change = async (e) => { e.preventDefault(); try { await api.put('/auth/password', pw); setPw({ currentPassword: '', newPassword: '' }); toast('Password changed'); } catch (er) { toast(er.friendly, 'error'); } };
  return (<div><h2 className="title">Profile & settings</h2>
    <div className="grid two">
      <form className="card glass form" onSubmit={save}><h4>Personal information</h4>
        <label>Name<input value={f.name} disabled={user.role === 'student'} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Email<input value={user.email} disabled /></label><label>Phone<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        {college && <p className="muted">College: {college.name}</p>}
        {profile && <p className="muted">{profile.rollNo ? `Roll ${profile.rollNo} · ${profile.course?.name} · Sem ${profile.semester} ${profile.section || ''}` : `${profile.employeeId} · ${profile.department?.name} · ${profile.designation || ''}`}</p>}
        <button className="btn primary">Save</button></form>
      <form className="card glass form" onSubmit={change}><h4>Change password</h4>
        <label>Current password<input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></label>
        <label>New password (min 8)<input type="password" minLength={8} required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
        <button className="btn primary">Update password</button></form></div></div>);
}
