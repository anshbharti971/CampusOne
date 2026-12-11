import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GraduationCap, UserCog, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function CollegePortal() {
  const p = JSON.parse(sessionStorage.getItem('c1_college') || 'null'); const { loginWith } = useAuth(); const nav = useNavigate();
  if (!p) return <Navigate to="/college-login" />;
  const admin = async () => { await loginWith(p.adminToken); sessionStorage.removeItem('c1_college'); nav('/app'); };
  return (<div className="center-screen"><div className="hero"><h1>{p.name}</h1><p>Choose how you want to continue</p></div>
    <div className="grid three">
      <Link to="/college/login/student" className="card glass hover big"><GraduationCap size={36} /><h2>Student Login</h2></Link>
      <Link to="/college/login/faculty" className="card glass hover big"><UserCog size={36} /><h2>Faculty Login</h2></Link>
      <button onClick={admin} className="card glass hover big"><ShieldCheck size={36} /><h2>College Administration</h2></button>
    </div></div>);
}
