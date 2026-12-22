import { useState } from 'react';
import { api, token } from '../api.js';
import { Alert, Field } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import GarageScene from '../components/GarageScene.jsx';

const FEATURES = [
  ['jobcard', 'Job cards, gate-in to delivery'],
  ['invoice', 'GST estimates and invoices'],
  ['item', 'Stock that updates itself'],
  ['report', 'Reports to print or download'],
];

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await api('/auth/login', { method: 'POST', body: form });
      token.set(res.token);
      onLogin(res.user);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const checkCaps = (e) => setCaps(!!e.getModifierState?.('CapsLock'));

  return (
    <div className="login">
      <section className="login-art">
        <span className="blob b1" /><span className="blob b2" />
        <div className="brand rise" style={{ '--d': '0s' }}>
          <span className="logo"><Icon name="wrench" size={22} /></span>
          <span><strong>GaragePro</strong><small>Workshop manager</small></span>
        </div>
        <div className="login-copy">
          <h1 className="rise" style={{ '--d': '.1s' }}>Every vehicle, from <em>gate-in</em> to invoice.</h1>
          <p className="rise" style={{ '--d': '.2s' }}>Job cards, estimates, GST invoices and stock, all in one place.</p>
        </div>
        <div className="scene-wrap rise" style={{ '--d': '.3s' }}><GarageScene /></div>
        <ul className="features">
          {FEATURES.map(([icon, text], i) => (
            <li key={text} className="rise" style={{ '--d': `${0.45 + i * 0.08}s` }}>
              <span className="f-icon"><Icon name={icon} size={18} /></span>{text}
            </li>
          ))}
        </ul>
      </section>

      <div className="login-panel">
        <span className="panel-blob p1" /><span className="panel-blob p2" />
        <svg className="panel-gear g1" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8l7 12 13-5 2 14 14 2-5 13 12 7-12 7 5 13-14 2-2 14-13-5-7 12-7-12-13 5-2-14-14-2 5-13-12-7 12-7-5-13 14-2 2-14 13 5Z" /><circle cx="50" cy="50" r="14" /></svg>
        <svg className="panel-gear g2" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8l7 12 13-5 2 14 14 2-5 13 12 7-12 7 5 13-14 2-2 14-13-5-7 12-7-12-13 5-2-14-14-2 5-13-12-7 12-7-5-13 14-2 2-14 13 5Z" /><circle cx="50" cy="50" r="14" /></svg>

        <form className="login-form" onSubmit={submit}>
          <span className="form-badge"><Icon name="lock" size={22} /></span>
          <h2>Welcome back</h2>
          <p className="sub">Sign in to manage your workshop.</p>
          <Alert error={error} />
          <Field label="Username">
            <span className="input-icon">
              <Icon name="user" size={18} />
              <input autoComplete="username" required autoFocus placeholder="Enter your username" value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </span>
          </Field>
          <Field label="Password">
            <span className="input-icon">
              <Icon name="lock" size={18} />
              <input type={show ? 'text' : 'password'} autoComplete="current-password" required placeholder="Enter your password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} onKeyUp={checkCaps} onKeyDown={checkCaps} />
              <button type="button" className={show ? 'pw-toggle on' : 'pw-toggle'} aria-pressed={show}
                aria-label={show ? 'Hide password' : 'Show password'} title={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow(!show)}>
                <Icon name={show ? 'eyeOff' : 'eye'} size={18} /><span>{show ? 'Hide' : 'Show'}</span>
              </button>
            </span>
          </Field>
          {caps && <p className="caps"><Icon name="alert" size={16} />Caps Lock is on</p>}
          <button className="btn primary shine" disabled={busy}>
            {busy ? <span className="spinner" /> : null}{busy ? 'Signing in…' : 'Sign in'}{!busy && <Icon name="right" size={18} />}
          </button>
          <p className="secure"><Icon name="shield" size={15} />Your session ends when you close this tab.</p>
        </form>
      </div>
    </div>
  );
}
