import { Plus, Trash2 } from 'lucide-react';
export default function QuestionsEditor({ value = [], onChange }) {
  const set = (i, patch) => onChange(value.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const add = () => onChange([...value, { question: '', options: ['', '', '', ''], answer: 0 }]);
  return (<div className="questions">
    {value.map((q, i) => (<div key={i} className="q-card">
      <div className="row"><input placeholder={`Question ${i + 1}`} value={q.question} onChange={(e) => set(i, { question: e.target.value })} />
        <button type="button" className="icon-btn" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={16} /></button></div>
      {q.options.map((o, k) => (<label key={k} className="row opt"><input type="radio" checked={q.answer === k} onChange={() => set(i, { answer: k })} />
        <input placeholder={`Option ${k + 1}`} value={o} onChange={(e) => set(i, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })} /></label>))}
      <small>Select the radio button for the correct option.</small></div>))}
    <button type="button" className="btn ghost" onClick={add}><Plus size={16} /> Add question</button></div>);
}
