import { useState } from 'react';
import { api } from '../api.js';
import { MENU } from '../menus.js';
import { Alert, AutoField, DataTable, FormButtons, Header, Status, useLoad } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { toast } from '../components/Toast.jsx';

const GROUPS = [
  { label: 'Main menus', children: MENU.filter((m) => !m.children) },
  ...MENU.filter((m) => m.children),
];

export default function Users() {
  const { data, error, reload } = useLoad('/users');
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const change = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const toggle = (keys, on) => change('menus', on ? [...new Set([...form.menus, ...keys])] : form.menus.filter((k) => !keys.includes(k)));
  const open = (u) => { setMsg({}); setForm(u && { ...u, password: '' }); };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/users${form.id ? `/${form.id}` : ''}`, { method: form.id ? 'PUT' : 'POST', body: form });
      setForm(null); setMsg({}); toast.success(`User “${form.full_name}” saved. Menu changes apply the next time they load a page.`); reload();
    } catch (err) { setMsg({ error: err.message }); } finally { setBusy(false); }
  };

  if (!form) {
    return (
      <>
        <Header title="Users and menu access" icon="shield" hint="Decide which menus each person sees.">
          <button className="btn primary" onClick={() => open({ role: 'user', active: 1, menus: [] })}><Icon name="plus" size={18} />Add user</button>
        </Header>
        <Alert error={error} />
        <div className="card">
          <DataTable rows={data} actions={(u) => <button className="link" onClick={() => open(u)}><Icon name="edit" size={16} />Edit access</button>}
            columns={[{ key: 'full_name', label: 'Name' }, { key: 'username', label: 'Username' }, { key: 'role', label: 'Role', render: (v) => <span className={`role-chip ${v}`}><Icon name={v === 'admin' ? 'shield' : 'user'} size={14} />{v === 'admin' ? 'Administrator' : 'Staff'}</span> },
              { key: 'menus', label: 'Menus', render: (m, u) => (u.role === 'admin' ? 'All' : m.length) },
              { key: 'active', label: 'Can sign in', render: (v) => <Status value={v ? 'Active' : 'Cancelled'} /> }]} />
        </div>
      </>
    );
  }
  return (
    <>
      <Header title={form.id ? `Edit ${form.full_name}` : 'Add user'} icon="shield" />
      <form className="card" onSubmit={save} autoComplete="off">
        <Alert {...msg} />
        <div className="grid">
          <AutoField f={{ name: 'full_name', label: 'Full name', required: true }} value={form.full_name} onChange={change} />
          <AutoField f={{ name: 'username', label: 'Username', required: true }} value={form.username} onChange={change} />
          <AutoField f={{ name: 'password', label: form.id ? 'New password (leave empty to keep)' : 'Password', type: 'password', required: !form.id, minLength: 8, autoComplete: 'new-password' }} value={form.password} onChange={change} />
          <AutoField f={{ name: 'role', label: 'Role', type: 'select', required: true, options: [{ value: 'user', label: 'Staff user' }, { value: 'admin', label: 'Administrator' }] }} value={form.role} onChange={change} />
        </div>
        <label className="check"><input type="checkbox" checked={!!form.active} onChange={(e) => change('active', e.target.checked ? 1 : 0)} /> Can sign in</label>
        <h2 style={{ marginTop: 18 }}>Menu access</h2>
        {form.role === 'admin' ? <p className="hint">Administrators see every menu.</p> : (
          <div className="access">
            {GROUPS.map((g) => {
              const keys = g.children.map((c) => c.key);
              return (
                <fieldset key={g.label}>
                  <legend>{g.icon && <Icon name={g.icon} size={16} />}{g.label}</legend>
                  <label className="check all"><input type="checkbox" checked={keys.every((k) => form.menus.includes(k))} onChange={(e) => toggle(keys, e.target.checked)} /> Select all</label>
                  {g.children.map((c) => <label className="check" key={c.key}><input type="checkbox" checked={form.menus.includes(c.key)} onChange={(e) => toggle([c.key], e.target.checked)} /> {c.label}</label>)}
                </fieldset>
              );
            })}
          </div>
        )}
        <FormButtons label="Save user" busy={busy} onCancel={() => open(null)} />
      </form>
    </>
  );
}
