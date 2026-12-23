import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import Icon from './Icon.jsx';

export function PasswordInput(props) {
  const [show, setShow] = useState(false);
  const label = show ? 'Hide password' : 'Show password';
  return (
    <span className="input-icon">
      <Icon name="lock" size={18} />
      <input {...props} type={show ? 'text' : 'password'} />
      <button type="button" className={show ? 'pw-toggle on' : 'pw-toggle'} aria-pressed={show}
        aria-label={label} title={label} onClick={() => setShow(!show)}>
        <Icon name={show ? 'eyeOff' : 'eye'} size={18} /><span>{show ? 'Hide' : 'Show'}</span>
      </button>
    </span>
  );
}

export function useLoad(path) {
  const [state, setState] = useState({ data: null, error: '' });
  const reload = useCallback(() => {
    if (!path) return;
    api(path).then((data) => setState({ data, error: '' })).catch((e) => setState({ data: null, error: e.message }));
  }, [path]);
  useEffect(() => { setState({ data: null, error: '' }); reload(); }, [reload]);
  return { ...state, reload };
}

export const Header = ({ title, hint, icon, children }) => (
  <header className="page-head">
    <div className="page-title">
      {icon && <span className="page-icon"><Icon name={icon} size={24} /></span>}
      <div><h1>{title}</h1>{hint && <p>{hint}</p>}</div>
    </div>
    <div className="actions no-print">{children}</div>
  </header>
);

export const Alert = ({ error, ok }) => (
  <>
    {error && <div className="alert error" role="alert"><Icon name="alert" size={20} /><span>{error}</span></div>}
    {ok && <div className="alert ok" role="status"><Icon name="checkCircle" size={20} /><span>{ok}</span></div>}
  </>
);

export const Plate = ({ no }) => (no ? <span className="plate">{no}</span> : null);
export const Status = ({ value }) => <span className={`status s-${value.toLowerCase().replace(' ', '-')}`}>{value}</span>;

export function Field({ label, required, wide, children }) {
  return (
    <label className={wide ? 'field wide' : 'field'}>
      <span>{label}{required && <em aria-hidden="true"> *</em>}</span>
      {children}
    </label>
  );
}

// One input described by a plain object: { name, label, type, options, required, wide, ... }
export function AutoField({ f, value, onChange }) {
  const { name, label, type = 'text', options, wide, ...rest } = f;
  const set = (e) => onChange(name, e.target.value);
  if (type === 'radio') {
    return (
      <fieldset className="field">
        <legend>{label}{rest.required && <em aria-hidden="true"> *</em>}</legend>
        <div className="radios">
          {options.map((o) => (
            <label key={o}><input type="radio" name={name} checked={value === o} required={rest.required}
              onChange={() => onChange(name, o)} /> {o}</label>
          ))}
        </div>
      </fieldset>
    );
  }
  let input;
  if (type === 'textarea') input = <textarea rows="3" value={value ?? ''} onChange={set} {...rest} />;
  else if (type === 'select') {
    input = (
      <select value={value ?? ''} onChange={set} {...rest}>
        <option value="">{rest.disabled ? 'Choose a customer first' : `Select ${label.toLowerCase()}`}</option>
        {options.map((o) => (typeof o === 'string'
          ? <option key={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
    );
  } else input = <input type={type} value={value ?? ''} onChange={set} {...rest} />;
  return <Field label={label} required={rest.required} wide={wide || type === 'textarea'}>{input}</Field>;
}

// Searchable table that turns into stacked cards on phones.
export function DataTable({ columns, rows, actions, empty = 'Nothing here yet.', search = true }) {
  const [term, setTerm] = useState('');
  if (!rows) return <Loading />;
  const shown = rows.filter((r) => !term || columns.some((c) => String(r[c.key] ?? '').toLowerCase().includes(term.toLowerCase())));
  return (
    <>
      {search && (
        <div className="table-tools no-print">
          <label className="search">
            <Icon name="search" size={18} />
            <input type="search" aria-label="Search this list" placeholder="Search…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
          <span className="row-count">{shown.length} of {rows.length} {rows.length === 1 ? 'record' : 'records'}</span>
        </div>
      )}
      {!shown.length ? <Empty text={term ? 'No matches. Try a different search.' : empty} icon={term ? 'search' : 'masters'} /> : (
        <div className="table-wrap">
          <table className="stack">
            <thead><tr>{columns.map((c) => <th key={c.key} className={c.num ? 'num' : ''}>{c.label}</th>)}{actions && <th className="no-print">Action</th>}</tr></thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={r.id ?? i}>
                  {columns.map((c) => <td key={c.key} data-label={c.label} className={c.num ? 'num' : ''}>{c.render ? c.render(r[c.key], r) : (r[c.key] ?? '—')}</td>)}
                  {actions && <td data-label="Action" className="row-actions no-print">{actions(r)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export const FormButtons = ({ label, busy, onCancel }) => (
  <div className="form-buttons">
    <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
    <button className="btn primary" disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="check" size={18} />}{busy ? 'Saving…' : label}</button>
  </div>
);

export const Loading = ({ text = 'Loading…' }) => <div className="loading" role="status"><span className="spinner dark" />{text}</div>;

export const Empty = ({ text, icon = 'masters' }) => (
  <div className="empty"><span className="empty-icon"><Icon name={icon} size={26} /></span><p>{text}</p></div>
);

// Dialog over the page. Closes on Esc, the close button or a click on the dimmed background.
export function Modal({ title, icon, onClose, children, footer }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && close.current();
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, []);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <h2>{icon && <Icon name={icon} size={20} />}{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" size={20} /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}
