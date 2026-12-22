import { useState } from 'react';
import { api } from '../api.js';
import { date, today } from '../format.js';
import { Alert, AutoField, DataTable, Field, FormButtons, Header, Plate, Status, useLoad } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { toast } from '../components/Toast.jsx';

const SERVICES = ['General service', 'Periodic maintenance', 'Running repair', 'Accident repair', 'Denting and painting', 'Wheel alignment', 'AC service', 'Electrical'];
const STATUSES = ['Open', 'In progress', 'Completed', 'Delivered'];

export default function JobCards() {
  const { data, error, reload } = useLoad('/jobcards');
  const { data: customers } = useLoad('/customers');
  const { data: engineers } = useLoad('/engineers');
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const change = (name, value) => setForm((f) => ({
    ...f, [name]: value,
    ...(name === 'customer_id' && { vehicle_id: '', contact_person: customers.find((c) => c.id === Number(value))?.contact_person || '' }),
  }));
  const setRepair = (i, key, value) => change('repairs', form.repairs.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const create = () => { setMsg({}); setForm({ doc_date: today(), status: 'Open', road_test: 0, repairs: [] }); };
  const edit = async (row) => {
    setMsg({});
    try { setForm(await api(`/jobcards/${row.id}`)); } catch (err) { toast.error(err.message); }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/jobcards${form.id ? `/${form.id}` : ''}`, { method: form.id ? 'PUT' : 'POST', body: form });
      setForm(null); setMsg({}); toast.success(form.id ? `Job card ${form.doc_no} updated successfully.` : 'Job card created successfully.'); reload();
    } catch (err) { setMsg({ error: err.message }); } finally { setBusy(false); }
  };

  if (!form) {
    return (
      <>
        <Header title="Job cards" icon="jobcard" hint="Create and manage vehicle service details."><button className="btn primary" onClick={create}><Icon name="plus" size={18} />New job card</button></Header>
        <Alert error={error} />
        <div className="card">
          <DataTable rows={data} empty="No job cards yet." actions={(r) => <button className="link" onClick={() => edit(r)}><Icon name="eye" size={16} />Open</button>}
            columns={[{ key: 'doc_no', label: 'Job card' }, { key: 'doc_date', label: 'Date', render: date }, { key: 'customer_name', label: 'Customer' },
              { key: 'regn_no', label: 'Regn no', render: (v) => <Plate no={v} /> }, { key: 'engineer', label: 'Engineer' },
              { key: 'status', label: 'Status', render: (v) => <Status value={v} /> }]} />
        </div>
      </>
    );
  }

  const customer = customers?.find((c) => c.id === Number(form.customer_id));
  const vehicle = customer?.vehicles.find((v) => v.id === Number(form.vehicle_id));
  const field = (f) => <AutoField f={f} value={form[f.name]} onChange={change} />;
  const readOnly = (label, value) => <Field label={label}><input readOnly value={value || ''} /></Field>;

  return (
    <>
      <Header title={form.id ? `Job card ${form.doc_no}` : 'New job card'} icon="jobcard">
        <button type="button" className="btn ghost" onClick={() => setForm(null)}><Icon name="back" size={18} />Back</button>
        {form.id && <button type="button" className="btn ghost" onClick={() => window.print()}><Icon name="printer" size={18} />Print</button>}
      </Header>
      {customers && !customers.length && <Alert error="No active customers were found. Add a customer before creating a job card." />}
      <form onSubmit={save}>
        <Alert {...msg} />
        <section className="card">
          <h2><Icon name="jobcard" size={20} />Job card details</h2>
          <div className="grid">
            {readOnly('Job card no', form.doc_no || 'Generated when saved')}
            {field({ name: 'doc_date', label: 'Date', type: 'date', required: true })}
            {field({ name: 'customer_id', label: 'Customer name', type: 'select', required: true, options: (customers || []).map((c) => ({ value: c.id, label: c.name })) })}
            {field({ name: 'contact_person', label: 'Contact person name' })}
            {readOnly('Address', [customer?.address, customer?.city].filter(Boolean).join(', '))}
            {readOnly('Contact', customer?.contact)}
            {readOnly('Email', customer?.email)}
            {field({ name: 'service_type', label: 'Service type', type: 'select', required: true, options: SERVICES })}
            {field({ name: 'engineer_id', label: 'Assigned engineer', type: 'select', required: true, options: (engineers || []).map((e) => ({ value: e.id, label: e.name })) })}
            {field({ name: 'status', label: 'Status', type: 'select', required: true, options: STATUSES })}
          </div>
        </section>
        <section className="card">
          <h2><Icon name="car" size={20} />Vehicle details</h2>
          <div className="grid">
            <AutoField value={form.vehicle_id} onChange={change} f={{ name: 'vehicle_id', label: 'Vehicle', type: 'select', required: true, disabled: !customer, wide: true,
              options: (customer?.vehicles || []).map((v) => ({ value: v.id, label: `${v.regn_no}, ${v.model}` })) }} />
            {readOnly('Vehicle make', vehicle?.model)}
            {readOnly('Regn no', vehicle?.regn_no)}
            {readOnly('Chassis number', vehicle?.chassis_no)}
            {readOnly('Engine number', vehicle?.engine_no)}
            {field({ name: 'mileage', label: 'Mileage (km)', type: 'number', min: 0 })}
            <AutoField value={form.road_test ? 'Yes' : 'No'} onChange={(n, v) => change(n, v === 'Yes' ? 1 : 0)} f={{ name: 'road_test', label: 'Road test along with customer', type: 'radio', options: ['Yes', 'No'] }} />
          </div>
        </section>
        <section className="card">
          <div className="section-head">
            <h2><Icon name="wrench" size={20} />Repair details</h2>
            <button type="button" className="btn primary no-print" onClick={() => change('repairs', [...form.repairs, {}])}><Icon name="plus" size={18} />Add repair</button>
          </div>
          {!form.repairs.length && <p className="empty">No repair details added. Use “Add repair” to add a row.</p>}
          {form.repairs.map((r, i) => (
            <div className="row-card" key={i}>
              <div className="grid">
                <AutoField f={{ name: 'repair', label: `${i + 1}. Repair`, required: true }} value={r.repair} onChange={(k, v) => setRepair(i, k, v)} />
                <AutoField f={{ name: 'action_taken', label: 'Action taken' }} value={r.action_taken} onChange={(k, v) => setRepair(i, k, v)} />
              </div>
              <button type="button" className="link danger no-print" onClick={() => change('repairs', form.repairs.filter((_, j) => j !== i))}><Icon name="trash" size={16} />Remove row</button>
            </div>
          ))}
          <div className="grid one">{field({ name: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Enter any additional remarks…' })}</div>
          <FormButtons label="Save Job Card" busy={busy} onCancel={() => setForm(null)} />
        </section>
      </form>
    </>
  );
}
