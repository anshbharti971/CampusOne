import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Download, ArrowUpDown, Upload, FileSpreadsheet } from 'lucide-react';
import api, { FILE_BASE } from '../services/api';
import { RESOURCES } from '../routes/resources';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal, { Confirm } from '../components/Modal';
import Skeleton from '../components/Skeleton';
import QuestionsEditor from '../components/QuestionsEditor';



const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const fmt = (row, c) => {
  const v = get(row, c.key);
  if (v === undefined || v === null || v === '') return '—';
  if (c.type === 'date') return new Date(v).toLocaleDateString();
  if (c.type === 'datetime') return new Date(v).toLocaleString();
  if (c.type === 'bool') return v ? 'Yes' : 'No';
  if (c.type === 'status') return v ? 'Active' : 'Inactive';
  return String(v);
};
const csvCell = (s) => { s = String(s); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };



function RefSelect({ field, value, onChange, required }) {
  const [opts, setOpts] = useState([]);
  useEffect(() => { api.get(`${field.ref.url}?limit=500`).then((r) => setOpts(r.data.data)).catch(() => {}); }, [field.ref.url]);
  const lab = (o) => (typeof field.ref.label === 'function' ? field.ref.label(o) : get(o, field.ref.label));
  return (<select required={required} value={value || ''} onChange={(e) => onChange(e.target.value)}><option value="">Select...</option>
    {opts.map((o) => <option key={get(o, field.ref.value)} value={get(o, field.ref.value)}>{lab(o)}</option>)}</select>);
}



function FormModal({ cfg, row, role, onClose, onSaved }) {
  const toast = useToast(); const editing = !!row;
  const fields = cfg.fields.filter((f) => (!f.on || f.on.includes(editing ? 'edit' : 'create')) && (!f.roles || f.roles.includes(role)));
  const init = () => { const v = {}; fields.forEach((f) => {
    let x = row ? (f.from ? get(row, f.from) : row[f.name]) : (f.type === 'checkbox' ? false : '');
    if (x && typeof x === 'object' && !Array.isArray(x)) x = x._id;
    if (f.type === 'date' && x) x = String(x).slice(0, 10);
    if (f.type === 'datetime' && x) x = new Date(new Date(x).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    if (f.type === 'questions') x = x || [];
    v[f.name] = x ?? ''; }); return v; };
  const [v, setV] = useState(init); const [busy, setBusy] = useState(false);
  const set = (n, x) => setV((s) => ({ ...s, [n]: x }));
  const upload = async (f, file) => {
    if (!file) return; const fd = new FormData(); fd.append('file', file);
    try { const { data } = await api.post('/upload', fd); setV((s) => ({ ...s, [f.name]: data.url, fileName: data.name })); toast('File uploaded'); } catch (e) { toast(e.friendly, 'error'); }
  };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = {}; Object.entries(v).forEach(([k, x]) => { if (x !== '' || editing) body[k] = x; });
    if (!body.password) delete body.password;
    fields.forEach((f) => { if (f.type === 'datetime' && body[f.name]) body[f.name] = new Date(body[f.name]).toISOString(); if (f.type === 'number' && body[f.name] !== '') body[f.name] = Number(body[f.name]); });
    try { const res = editing ? await api.put(`${cfg.endpoint}/${row._id}`, body) : await api.post(cfg.endpoint, body); onSaved(res.data); }
    catch (err) { toast(err.friendly, 'error'); } finally { setBusy(false); }
  };
  return (<Modal title={`${editing ? 'Edit' : 'New'} ${cfg.title.toLowerCase()}`} onClose={onClose} wide>
    <form onSubmit={submit} className="form">{fields.map((f) => (<label key={f.name} className={f.type === 'checkbox' ? 'check' : ''}>{f.label}
      {f.type === 'textarea' ? <textarea rows={3} required={f.required} value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} />
        : f.type === 'ref' ? <RefSelect field={f} required={f.required} value={v[f.name]} onChange={(x) => set(f.name, x)} />
        : f.type === 'select' ? <select required={f.required} value={v[f.name]} onChange={(e) => set(f.name, e.target.value)}><option value="">Select...</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        : f.type === 'checkbox' ? <input type="checkbox" checked={!!v[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
        : f.type === 'file' ? <div><input type="file" onChange={(e) => upload(f, e.target.files[0])} />{v[f.name] && <small>Uploaded ✓</small>}</div>
        : f.type === 'questions' ? <QuestionsEditor value={v[f.name]} onChange={(x) => set(f.name, x)} />
        : <input type={f.type === 'datetime' ? 'datetime-local' : f.type || 'text'} required={f.required} value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} />}
      {f.hint && <small>{f.hint}</small>}</label>))}
      <div className="row end"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button></div></form></Modal>);
}



export default function ResourcePage() {
  const { key } = useParams(); const cfg = RESOURCES[key]; const { user } = useAuth(); const toast = useToast();
  const [sp] = useSearchParams(); const q = sp.get('q') || '';
  const [rows, setRows] = useState([]); const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1); const [sort, setSort] = useState(''); const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(true); const [form, setForm] = useState(null); const [del, setDel] = useState(null); const [secret, setSecret] = useState(null);
  const [fopts, setFopts] = useState({});
  const params = useMemo(() => ({ q, sort, ...filters }), [q, sort, filters]);
  const load = useCallback(() => {
    if (!cfg) return;
    setLoading(true);
    api.get(cfg.endpoint, { params: { ...params, page, limit: 10 } }).then((r) => { setRows(r.data.data); setMeta(r.data); }).catch((e) => toast(e.friendly, 'error')).finally(() => setLoading(false));
  }, [cfg, params, page, toast]);
  useEffect(() => { setPage(1); }, [key, q, sort, filters]);
  useEffect(() => { setFilters({}); setSort(''); }, [key]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { (cfg?.filters || []).forEach((f) => { if (f.ref) api.get(`${f.ref.url}?limit=500`).then((r) => setFopts((o) => ({ ...o, [f.name]: r.data.data.map((x) => ({ value: get(x, f.ref.value), label: typeof f.ref.label === 'function' ? f.ref.label(x) : get(x, f.ref.label) })) }))).catch(() => {}); }); }, [cfg]);
  if (!cfg || !cfg.roles.includes(user.role)) return <Navigate to="/app" replace />;
  const can = (a) => (cfg[a] || []).includes(user.role);
  const saved = (res) => { setForm(null); toast('Saved'); if (res.tempPassword) setSecret(res.tempPassword); load(); };
  const remove = async () => { try { await api.delete(`${cfg.endpoint}/${del._id}`); toast('Deleted'); setDel(null); load(); } catch (e) { toast(e.friendly, 'error'); setDel(null); } };
  const exportCsv = async () => {
    const { data } = await api.get(cfg.endpoint, { params: { ...params, page: 1, limit: 1000 } });
    const lines = [cfg.columns.map((c) => csvCell(c.label)).join(','), ...data.data.map((r) => cfg.columns.map((c) => csvCell(fmt(r, c))).join(','))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = `${key}.csv`; a.click();
  };
  const saveBlob = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); };
  const blobError = async (e) => { try { const d = e.response?.data; if (d instanceof Blob) return JSON.parse(await d.text()).message || e.friendly; } catch (x) { /* ignore */ } return e.friendly; };
  const downloadTemplate = async () => {
    try { const { data } = await api.get(`/${key}/template`, { responseType: 'blob' }); saveBlob(data, `${key}_template.xlsx`); }
    catch (e) { toast(await blobError(e), 'error'); }
  };
  const bulkUpload = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const fd = new FormData(); fd.append('file', file); toast('Uploading, please wait...');
    try { const { data } = await api.post(`/${key}/bulk`, fd, { responseType: 'blob' }); saveBlob(data, `${key}_import_result.xlsx`); toast('Import finished. Result file downloaded'); load(); }
    catch (err) { toast(await blobError(err), 'error'); }
  };
  const cell = (r, c) => c.type === 'file' ? (get(r, c.key) ? <a href={`${FILE_BASE}${get(r, c.key)}`} target="_blank" rel="noreferrer" download>Download</a> : '—')
    : c.type === 'badge' || c.type === 'status' ? <span className={`badge ${String(fmt(r, c)).toLowerCase()}`}>{fmt(r, c)}</span> : fmt(r, c);
  return (<div>
    <div className="row between wrap"><h2 className="title">{cfg.title}</h2>
      <div className="row">{(cfg.filters || []).map((f) => (<select key={f.name} value={filters[f.name] || ''} onChange={(e) => setFilters({ ...filters, [f.name]: e.target.value })}>
        <option value="">{f.label}: all</option>{(f.options || fopts[f.name] || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>))}
        {(key === 'students' || key === 'faculty') && user.role === 'college' && (<>
          <button className="btn ghost" onClick={downloadTemplate}><FileSpreadsheet size={16} /> Template</button>
          <button className="btn ghost" onClick={() => document.getElementById('bulkFile').click()}><Upload size={16} /> Excel upload</button>
          <input id="bulkFile" type="file" accept=".xlsx" hidden onChange={bulkUpload} />
        </>)}
        <button className="btn ghost" onClick={exportCsv}><Download size={16} /> CSV</button>
        {can('create') && <button className="btn primary" onClick={() => setForm({})}><Plus size={16} /> Add</button>}</div></div>
    <div className="card glass table-wrap">{loading ? <Skeleton /> : !rows.length ? <p className="muted pad">No records found.</p> :
      <table><thead><tr>{cfg.columns.map((c) => <th key={c.key} onClick={() => c.sort && setSort(sort === c.sort ? '-' + c.sort : c.sort)} className={c.sort ? 'sortable' : ''}>{c.label}{c.sort && <ArrowUpDown size={12} />}</th>)}{(can('edit') || can('remove')) && <th />}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r._id}>{cfg.columns.map((c) => <td key={c.key}>{cell(r, c)}</td>)}
          {(can('edit') || can('remove')) && <td className="actions">{can('edit') && <button className="icon-btn" onClick={() => setForm(r)}><Pencil size={16} /></button>}{can('remove') && <button className="icon-btn danger" onClick={() => setDel(r)}><Trash2 size={16} /></button>}</td>}</tr>)}</tbody></table>}</div>
    <div className="row between"><small>{meta.total} records</small><div className="row"><button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button><span>{page} / {meta.pages}</span><button className="btn ghost" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}>Next</button></div></div>
    {form && <FormModal cfg={cfg} role={user.role} row={form._id ? form : null} onClose={() => setForm(null)} onSaved={saved} />}
    {del && <Confirm text="Delete this record permanently?" onYes={remove} onNo={() => setDel(null)} />}
    {secret && <Modal title="Temporary password" onClose={() => setSecret(null)}><p>Share this securely. It is shown only once:</p><pre className="secret">{secret}</pre></Modal>}
  </div>);
}