import { useCallback, useEffect, useState } from 'react';
import Icon from './Icon.jsx';

// Call toast.success('Saved.') or toast.error('...') from anywhere. <Toaster /> shows them.
let listener = () => {};
let nextId = 1;
const push = (type, message) => listener({ id: nextId++, type, message });
export const toast = { success: (m) => push('success', m), error: (m) => push('error', m), info: (m) => push('info', m) };

const ICONS = { success: 'checkCircle', error: 'alert', info: 'notification' };
const TITLES = { success: 'Success', error: 'Something went wrong', info: 'Notice' };

function ToastItem({ t, onClose }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const ms = t.type === 'error' ? 6000 : 3500;
    const hide = setTimeout(() => setLeaving(true), ms);
    return () => clearTimeout(hide);
  }, [t]);
  useEffect(() => {
    if (!leaving) return undefined;
    const done = setTimeout(() => onClose(t.id), 250);
    return () => clearTimeout(done);
  }, [leaving, onClose, t.id]);
  return (
    <div className={`toast t-${t.type}${leaving ? ' leaving' : ''}`} role={t.type === 'error' ? 'alert' : 'status'}>
      <span className="toast-icon"><Icon name={ICONS[t.type]} size={22} /></span>
      <div className="toast-body"><strong>{TITLES[t.type]}</strong><p>{t.message}</p></div>
      <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => setLeaving(true)}><Icon name="close" size={16} /></button>
      <span className="toast-bar" style={{ animationDuration: t.type === 'error' ? '6s' : '3.5s' }} />
    </div>
  );
}

export function Toaster() {
  const [items, setItems] = useState([]);
  const remove = useCallback((id) => setItems((list) => list.filter((x) => x.id !== id)), []);
  useEffect(() => {
    listener = (t) => setItems((list) => [...list.slice(-3), t]);
    return () => { listener = () => {}; };
  }, []);
  return (
    <div className="toaster no-print" aria-live="polite">
      {items.map((t) => <ToastItem key={t.id} t={t} onClose={remove} />)}
    </div>
  );
}
