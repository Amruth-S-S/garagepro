import { useState } from 'react';
import { api } from '../api.js';
import { Alert, AutoField, DataTable, FormButtons, Header, Plate, useLoad } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { toast } from '../components/Toast.jsx';

const FIELDS = [
  { name: 'name', label: 'Customer name', required: true, placeholder: 'Enter customer name' },
  { name: 'type', label: 'Customer type', type: 'select', required: true, options: ['Individual', 'Company', 'Fleet', 'Government'] },
  { name: 'address', label: 'Address', type: 'textarea', placeholder: 'Enter address' },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State' },
  { name: 'pincode', label: 'Pincode', inputMode: 'numeric', maxLength: 6 },
  { name: 'contact_person', label: 'Contact person name' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'contact', label: 'Contact no.', required: true, inputMode: 'numeric', maxLength: 10 },
  { name: 'gst_number', label: 'GST number', maxLength: 15 },
];
const VEHICLE = [['model', 'Vehicle model', true], ['regn_no', 'Regn no', true], ['chassis_no', 'Chassis no'], ['engine_no', 'Engine no']];

export default function Customers() {
  const { data, error, reload } = useLoad('/customers');
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const open = (c) => { setMsg({}); setForm(c && structuredClone(c)); };
  const change = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const setVehicle = (i, key, value) => change('vehicles', form.vehicles.map((v, j) => (j === i ? { ...v, [key]: value } : v)));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/customers${form.id ? `/${form.id}` : ''}`, { method: form.id ? 'PUT' : 'POST', body: form });
      setForm(null); setMsg({}); toast.success(`Customer “${form.name}” ${form.id ? 'updated' : 'added'} successfully.`); reload();
    } catch (err) { setMsg({ error: err.message }); } finally { setBusy(false); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Remove ${c.name}?`)) return;
    try { await api(`/customers/${c.id}`, { method: 'DELETE' }); toast.success(`Customer “${c.name}” removed.`); reload(); } catch (err) { toast.error(err.message); }
  };

  if (form) {
    return (
      <>
        <Header title={form.id ? 'Edit customer' : 'Add customer'} icon="customer" hint="Customer details and their vehicles." />
        <form className="card" onSubmit={save}>
          <Alert {...msg} />
          <div className="grid">{FIELDS.map((f) => <AutoField key={f.name} f={f} value={form[f.name]} onChange={change} />)}</div>
          <div className="section-head">
            <h2>Vehicle details <span className="count">Total vehicles: {form.vehicles.length}</span></h2>
            <button type="button" className="btn teal" onClick={() => change('vehicles', [...form.vehicles, {}])}><Icon name="car" size={18} />Add vehicle</button>
          </div>
          {!form.vehicles.length && <p className="empty">No vehicles yet. Use “Add vehicle” to register one.</p>}
          {form.vehicles.map((v, i) => (
            <div className="row-card" key={v.id ?? `new-${i}`}>
              <div className="grid four">
                {VEHICLE.map(([key, label, required]) => (
                  <AutoField key={key} f={{ name: key, label, required }} value={v[key]} onChange={(k, val) => setVehicle(i, k, val)} />
                ))}
              </div>
              {!v.id && <button type="button" className="link danger" onClick={() => change('vehicles', form.vehicles.filter((_, j) => j !== i))}><Icon name="trash" size={16} />Remove vehicle</button>}
            </div>
          ))}
          <FormButtons label="Save Customer" busy={busy} onCancel={() => open(null)} />
        </form>
      </>
    );
  }
  return (
    <>
      <Header title="Customer list" icon="customer" hint="Customers and the vehicles they bring in."><button className="btn primary" onClick={() => open({ vehicles: [] })}><Icon name="plus" size={18} />Add customer</button></Header>
      <Alert error={error} />
      <div className="card">
        <DataTable rows={data?.map((c) => ({ ...c, regns: c.vehicles.map((v) => v.regn_no).join(' ') }))} empty="No customers yet."
          columns={[{ key: 'name', label: 'Name' }, { key: 'type', label: 'Type' }, { key: 'contact', label: 'Contact' }, { key: 'city', label: 'City' },
            { key: 'regns', label: 'Vehicles', render: (v, c) => (c.vehicles.length ? c.vehicles.map((x) => <Plate key={x.id} no={x.regn_no} />) : '—') }]}
          actions={(c) => <><button className="link" onClick={() => open(c)}><Icon name="edit" size={16} />Edit</button><button className="link danger" onClick={() => remove(c)}><Icon name="trash" size={16} />Remove</button></>} />
      </div>
    </>
  );
}
