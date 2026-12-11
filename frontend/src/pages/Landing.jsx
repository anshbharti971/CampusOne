import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Building2 } from 'lucide-react';
export default function Landing() {
  useEffect(() => { sessionStorage.removeItem('c1_college'); localStorage.removeItem('c1_token'); }, []);
  return (<div className="center-screen landing">
    <div className="hero"><GraduationCap size={54} className="glow-icon" /><h1>CampusOne</h1><p>Smart Department Academic Management System with AI Assistant</p>
      <p style={{ marginTop: 10, fontSize: 15, letterSpacing: 0.5, opacity: 0.9 }}>Design &amp; Develop By <strong>Ansh Bharti</strong></p></div>
    <div className="grid two">
      <Link to="/platform-login" className="card glass hover big"><ShieldCheck size={38} /><h2>User Login</h2><p>Platform administrators</p></Link>
      <Link to="/college-login" className="card glass hover big"><Building2 size={38} /><h2>College Login</h2><p>Colleges, faculty and students</p></Link>
    </div>
    <small style={{ marginTop: 24, opacity: 0.7 }}>© 2026 CampusOne · Design &amp; Develop By Ansh Bharti</small>
  </div>);
}