import { X } from 'lucide-react';
export default function Modal({ title, onClose, children, wide }) {
  return (<div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className={`modal glass ${wide ? 'wide' : ''}`}><div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose}><X size={18} /></button></div>{children}</div></div>);
}
export function Confirm({ text, onYes, onNo }) {
  return (<Modal title="Please confirm" onClose={onNo}><p>{text}</p>
    <div className="row end"><button className="btn ghost" onClick={onNo}>Cancel</button><button className="btn danger" onClick={onYes}>Confirm</button></div></Modal>);
}
