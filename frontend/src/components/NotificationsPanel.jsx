import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import api from '../services/api';
export default function NotificationsPanel() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const load = () => api.get('/notifications?limit=10').then((r) => setItems(r.data.data)).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, []);
  const unread = items.filter((i) => !i.read).length;
  const mark = async (n) => { if (!n.read) { await api.put(`/notifications/${n._id}`, { read: true }); load(); } };
  return (<div className="notif">
    <button className="icon-btn" onClick={() => setOpen(!open)}><Bell size={20} />{unread > 0 && <span className="dot">{unread}</span>}</button>
    {open && <div className="panel glass"><h4>Notifications</h4>
      {!items.length && <p className="muted">You're all caught up.</p>}
      {items.map((n) => <div key={n._id} className={`n-item ${n.read ? '' : 'unread'}`} onClick={() => mark(n)}><b>{n.title}</b><span>{n.message}</span><small>{new Date(n.createdAt).toLocaleString()}</small></div>)}</div>}
  </div>);
}
