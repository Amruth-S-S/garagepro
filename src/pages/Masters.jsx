import { useState } from 'react';
import { api } from '../api.js';
import { money, date } from '../format.js';
import { Alert, AutoField, DataTable, FormButtons, Header, useLoad } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { toast } from '../components/Toast.jsx';

// List + add/edit form shared by Employee, UOM and Item.
function Master({ title, noun, endpoint, fields, columns, icon, hint, blank = {}, grid = 'grid' }) {
  const { data, error, reload } = useLoad(`/${endpoint}`);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const change = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const open = (row) => { setMsg({}); setForm(row); };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/${endpoint}${form.id ? `/${form.id}` : ''}`, { method: form.id ? 'PUT' : 'POST', body: form });
      setForm(null); setMsg({}); toast.success(`${noun} ${form.id ? 'updated' : 'added'} successfully.`); reload();
    } catch (err) { setMsg({ error: err.message }); } finally { setBusy(false); }
  };
  const remove = async (row) => {
    if (!window.confirm(`Remove ${row.name}?`)) return;
    try { await api(`/${endpoint}/${row.id}`, { method: 'DELETE' }); toast.success(`${noun} “${row.name}” removed.`); reload(); }
    catch (err) { toast.error(err.message); }
  };

  if (form) {
    return (
      <>
        <Header title={form.id ? `Edit ${noun.toLowerCase()}` : title} icon={icon} hint="Fields marked * are required." />
        <form className="card" onSubmit={save}>
          <Alert {...msg} />
          <div className={grid}>{fields.map((f) => <AutoField key={f.name} f={f} value={form[f.name]} onChange={change} />)}</div>
          <FormButtons label={`Save ${noun}`} busy={busy} onCancel={() => open(null)} />
        </form>
      </>
    );
  }
  return (
    <>
      <Header title={`${noun} list`} icon={icon} hint={hint}><button className="btn primary" onClick={() => open({ ...blank })}><Icon name="plus" size={18} />Add {noun}</button></Header>
      <Alert error={error} />
      <div className="card">
        <DataTable columns={columns} rows={data} empty={`No records yet. Use “Add ${noun}” to create the first one.`}
          actions={(r) => <><button className="link" onClick={() => open(r)}><Icon name="edit" size={16} />Edit</button><button className="link danger" onClick={() => remove(r)}><Icon name="trash" size={16} />Remove</button></>} />
      </div>
    </>
  );
}

const req = { required: true };

export const Employees = () => (
  <Master title="Employee registration" noun="Employee" endpoint="employees" icon="employee" hint="Your staff and engineers."
    columns={[{ key: 'name', label: 'Name' }, { key: 'mobile', label: 'Mobile' }, { key: 'joining_date', label: 'Joined', render: date },
      { key: 'pan', label: 'PAN' }, { key: 'aadhaar', label: 'Aadhaar', render: (v) => `XXXX XXXX ${v.slice(-4)}` }]}
    fields={[
      { name: 'name', label: 'Employee name', ...req, placeholder: 'Enter employee name', wide: true },
      { name: 'address', label: 'Address', type: 'textarea', ...req, placeholder: 'Enter complete address' },
      { name: 'dob', label: 'Date of birth', type: 'date', ...req },
      { name: 'gender', label: 'Gender', type: 'radio', options: ['Male', 'Female'], ...req },
      { name: 'mobile', label: 'Mobile number', ...req, inputMode: 'numeric', maxLength: 10, pattern: '[6-9][0-9]{9}', placeholder: 'Enter 10-digit mobile number' },
      { name: 'joining_date', label: 'Date of joining', type: 'date', ...req },
      { name: 'pan', label: 'PAN number', ...req, maxLength: 10, placeholder: 'ABCDE1234F' },
      { name: 'aadhaar', label: 'Aadhaar number', ...req, inputMode: 'numeric', maxLength: 12, pattern: '[0-9]{12}', placeholder: 'Enter 12-digit Aadhaar number' },
    ]} />
);

export const Uoms = () => (
  <Master title="Add UOM" noun="UOM" endpoint="uoms" icon="uom" hint="Units used on items and bills." grid="grid one"
    columns={[{ key: 'name', label: 'Name' }, { key: 'short_name', label: 'Short name' }, { key: 'description', label: 'Description' }]}
    fields={[
      { name: 'name', label: 'UOM name', ...req, placeholder: 'Example: Litre' },
      { name: 'short_name', label: 'UOM short name', ...req, placeholder: 'Example: LTR' },
      { name: 'description', label: 'UOM description', type: 'textarea', placeholder: 'Enter UOM description' },
    ]} />
);

export function Items() {
  const { data: uoms } = useLoad('/uoms');
  return (
    <Master title="Add item" noun="Item" endpoint="items" icon="item" hint="Parts and services with rates and stock." blank={{ quantity: 0 }}
      columns={[{ key: 'name', label: 'Item' }, { key: 'hsn_code', label: 'HSN' }, { key: 'uom', label: 'UOM' },
        { key: 'rate', label: 'Rate', num: true, render: money }, { key: 'quantity', label: 'In stock', num: true }]}
      fields={[
        { name: 'name', label: 'Item name', ...req, placeholder: 'Enter item name' },
        { name: 'hsn_code', label: 'HSN code', placeholder: 'Enter HSN code' },
        { name: 'uom_id', label: 'UOM', type: 'select', ...req, options: (uoms || []).map((u) => ({ value: u.id, label: `${u.name} (${u.short_name})` })) },
        { name: 'rate', label: 'Rate', type: 'number', min: 0, step: '0.01', ...req, placeholder: 'Enter rate' },
        { name: 'quantity', label: 'Available quantity', type: 'number', min: 0, step: '0.01', ...req },
        { name: 'description', label: 'Item description', type: 'textarea', placeholder: 'Enter item description' },
      ]} />
  );
}
