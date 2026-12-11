import { useEffect, useState } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';
export default function StudentQuizzes() {
  const toast = useToast(); const [quizzes, setQ] = useState([]); const [attempts, setA] = useState([]); const [active, setActive] = useState(null); const [ans, setAns] = useState([]);
  const load = () => Promise.all([api.get('/quizzes?limit=100'), api.get('/quizattempts?limit=100')]).then(([q, a]) => { setQ(q.data.data); setA(a.data.data); });
  useEffect(() => { load(); }, []);
  const submit = async () => {
    try { const { data } = await api.post(`/quizzes/${active._id}/attempt`, { answers: ans }); toast(`Score: ${data.score} / ${data.total}`); setActive(null); load(); }
    catch (e) { toast(e.friendly, 'error'); }
  };
  return (<div><h2 className="title">Quizzes</h2>
    <div className="grid two">{!quizzes.length && <p className="muted">No quizzes available.</p>}{quizzes.map((q) => { const a = attempts.find((x) => x.quiz?._id === q._id); return (
      <div key={q._id} className="card glass hover"><h4>{q.title}</h4><p className="muted">{q.subject?.name} · {q.questions.length} questions · {q.duration} min</p>
        {a ? <span className="badge present">Score {a.score}/{a.total}</span> : <button className="btn primary" onClick={() => { setActive(q); setAns(Array(q.questions.length).fill(-1)); }}>Attempt</button>}</div>); })}</div>
    {active && <Modal title={active.title} onClose={() => setActive(null)} wide>{active.questions.map((q, i) => (<div key={i} className="q-card"><b>{i + 1}. {q.question}</b>
      {q.options.map((o, k) => <label key={k} className="row opt"><input type="radio" name={`q${i}`} checked={ans[i] === k} onChange={() => setAns(ans.map((x, j) => (j === i ? k : x)))} />{o}</label>)}</div>))}
      <div className="row end"><button className="btn primary" onClick={submit}>Submit (one attempt only)</button></div></Modal>}</div>);
}
