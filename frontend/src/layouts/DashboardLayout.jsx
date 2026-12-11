import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Menu, Search, LogOut, ChevronLeft, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NAV } from '../routes/nav';
import NotificationsPanel from '../components/NotificationsPanel';

export default function DashboardLayout() {
  const { user, college, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const loc = useLocation(); const nav = useNavigate(); const [sp] = useSearchParams();
  const onSearch = (e) => { e.preventDefault(); const v = new FormData(e.target).get('q'); const base = loc.pathname.includes('/app/r/') ? loc.pathname : null; if (base) nav(`${base}?q=${encodeURIComponent(v)}`); };
  return (<div className={`shell ${collapsed ? 'collapsed' : ''}`}>
    <aside className={`sidebar glass ${mobile ? 'open' : ''}`}>
      <div className="brand"><GraduationCap size={26} /><span>CampusOne</span>
        <button className="icon-btn collapse" onClick={() => setCollapsed(!collapsed)}><ChevronLeft size={18} /></button></div>
      <nav>{NAV[user.role].map((n) => (<NavLink key={n.to} to={n.to} end={n.to === '/app'} onClick={() => setMobile(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        <n.icon size={19} /><span>{n.label}</span></NavLink>))}</nav>
      <button className="nav-item logout" onClick={logout}><LogOut size={19} /><span>Logout</span></button>
    </aside>
    <div className="main">
      <header className="topbar glass">
        <button className="icon-btn burger" onClick={() => setMobile(!mobile)}><Menu size={22} /></button>
        <form onSubmit={onSearch} className="search"><Search size={16} /><input name="q" key={loc.pathname} defaultValue={sp.get('q') || ''} placeholder="Search in current list..." /></form>
        <NotificationsPanel />
        <div className="profile"><div className="avatar">{user.name[0]}</div><div className="who"><b>{user.name}</b><small>{user.role}{college ? ` · ${college.name}` : ''}</small></div></div>
      </header>
      <main key={loc.pathname} className="page fade-in"><Outlet /></main>
    </div></div>);
}
