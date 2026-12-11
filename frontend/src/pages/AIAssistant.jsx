import { useEffect, useRef, useState } from 'react';
import { Send, Bot } from 'lucide-react';
import api from '../services/api';
export default function AIAssistant() {
  const [msgs, setMsgs] = useState([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [avail, setAvail] = useState(true); const end = useRef();
  useEffect(() => { api.get('/ai/status').then((r) => setAvail(r.data.available)).catch(() => setAvail(false)); }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);
  const send = async (e) => {
    e.preventDefault(); if (!text.trim() || busy) return;
    const next = [...msgs, { role: 'user', content: text }]; setMsgs(next); setText(''); setBusy(true);
    try { const { data } = await api.post('/ai/chat', { messages: next }); setMsgs([...next, { role: 'assistant', content: data.reply }]); }
    catch (err) { setMsgs([...next, { role: 'assistant', content: err.friendly, error: true }]); } finally { setBusy(false); }
  };
  return (<div><h2 className="title"><Bot size={22} /> AI Academic Assistant</h2>
    {!avail && <p className="error">The AI service is not configured or unavailable. The rest of CampusOne works normally.</p>}
    <div className="card glass chat">{!msgs.length && <p className="muted">Ask a concept, request practice questions, paste text to summarise, or ask how to use CampusOne.</p>}
      {msgs.map((m, i) => <div key={i} className={`bubble ${m.role} ${m.error ? 'err' : ''}`}>{m.content}</div>)}{busy && <div className="bubble assistant">Thinking...</div>}<div ref={end} /></div>
    <form className="row" onSubmit={send}><input style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question..." maxLength={4000} /><button className="btn primary" disabled={busy}><Send size={16} /></button></form></div>);
}
