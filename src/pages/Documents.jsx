import { useState } from 'react';
import { api } from '../api.js';
import { date, money, rupeesInWords } from '../format.js';
import { Alert, AutoField, DataTable, FormButtons, Header, Plate, Status, useLoad } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { toast } from '../components/Toast.jsx';

const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const calc = (l) => {
  const value = round((Number(l.rate) || 0) * (Number(l.qty) || 0));
  const tax = (p) => round(value * (Number(p) || 0) / 100);
  return { value, cgst: tax(l.cgst_pct), sgst: tax(l.sgst_pct), igst: tax(l.igst_pct) };
};

function Summary({ title, t }) {
  return (
    <div className="summary">
      <h3>{title} summary</h3>
      {[['Total before tax', t.total_before_tax], ['CGST', t.cgst], ['SGST', t.sgst], ['IGST', t.igst], ['Total tax amount', t.cgst + t.sgst + t.igst]]
        .map(([k, v]) => <p key={k}><span>{k}</span><b>{money(v)}</b></p>)}
      <p className="grand"><span>Grand total</span><b>{money(t.grand_total)}</b></p>
      <small>{rupeesInWords(t.grand_total)}</small>
    </div>
  );
}

// Printed at the top of every bill. Set these in frontend/.env.
const { VITE_GARAGE_NAME: NAME = 'GaragePro', VITE_GARAGE_ADDRESS: ADDRESS = '', VITE_GARAGE_GSTIN: GSTIN = '' } = import.meta.env;

function View({ doc, title, onBack, onCancel }) {
  return (
    <>
      <Header title={`${title} ${doc.doc_no}`} icon={title === 'Invoice' ? 'invoice' : 'estimate'}>
        <button className="btn ghost" onClick={onBack}><Icon name="back" size={18} />Back</button>
        {doc.status === 'Active' && <button className="btn ghost danger" onClick={onCancel}><Icon name="ban" size={18} />Cancel {title.toLowerCase()}</button>}
        <button className="btn primary" onClick={() => window.print()}><Icon name="printer" size={18} />Print or save PDF</button>
      </Header>
      <div className="card">
        <div className="seller">
          <h2>{NAME}</h2>
          {ADDRESS && <p>{ADDRESS}</p>}
          {GSTIN && <p>GSTIN: {GSTIN}</p>}
          <strong>{title === 'Invoice' ? 'Tax invoice' : 'Estimate'} {doc.doc_no}</strong>
        </div>
        <div className="bill-head">
          <div><h2>{doc.customer_name}</h2>
            <p>{[doc.address, doc.city, doc.state, doc.pincode].filter(Boolean).join(', ')}</p>
            <p>{[doc.contact, doc.email].filter(Boolean).join(', ')}</p>
            {doc.gst_number && <p>GSTIN: {doc.gst_number}</p>}
          </div>
          <div><p>Date: {date(doc.doc_date)}</p><Status value={doc.status} />{doc.regn_no && <p><Plate no={doc.regn_no} /> {doc.model}</p>}{doc.mileage != null && <p>{doc.mileage} km</p>}</div>
        </div>
        <DataTable search={false} rows={doc.items} columns={[{ key: 'item_name', label: 'Item' }, { key: 'hsn_code', label: 'HSN' }, { key: 'uom', label: 'UOM' },
          { key: 'rate', label: 'Rate', num: true, render: money }, { key: 'qty', label: 'Qty', num: true }, { key: 'value', label: 'Value', num: true, render: money },
          ...['cgst', 'sgst', 'igst'].map((k) => ({ key: k, label: k.toUpperCase(), num: true, render: (v, r) => `${r[`${k}_pct`]}%: ${money(v)}` }))]} />
        <Summary title={title} t={doc} />
      </div>
    </>
  );
}

export default function Documents({ kind }) {
  const title = kind === 'invoice' ? 'Invoice' : 'Estimate';
  const base = `/${kind}s`;
  const { data, error, reload } = useLoad(base);
  const { data: customers } = useLoad('/customers');
  const { data: items } = useLoad('/items');
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);

  const change = (name, value) => setForm((f) => {
    if (name !== 'customer_id') return { ...f, [name]: value };
    const c = customers.find((x) => x.id === Number(value)) || {};
    const copy = Object.fromEntries(['address', 'city', 'state', 'pincode', 'contact', 'email', 'gst_number'].map((k) => [k, c[k] || '']));
    return { ...f, ...copy, customer_id: value, vehicle_id: '' };
  });
  const setLine = (i, key, raw) => setForm((f) => ({
    ...f, items: f.items.map((l, j) => {
      if (j !== i) return l;
      const next = { ...l, [key]: raw };
      if (key === 'item_id') next.rate = items.find((x) => x.id === Number(raw))?.rate ?? '';
      if (key === 'igst_pct' && raw) Object.assign(next, { cgst_pct: '', sgst_pct: '' });
      if ((key === 'cgst_pct' || key === 'sgst_pct') && raw) next.igst_pct = '';
      return next;
    }),
  }));
  const show = async (id) => {
    try { setView(await api(`${base}/${id}`)); } catch (err) { toast.error(err.message); }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg({});
    try {
      const { id } = await api(base, { method: 'POST', body: form });
      setForm(null); reload(); await show(id); toast.success(`${title} saved successfully.`);
    } catch (err) { setMsg({ error: err.message }); } finally { setBusy(false); }
  };
  const cancelDoc = async () => {
    if (!window.confirm(`Cancel ${view.doc_no}? This cannot be undone.`)) return;
    try { await api(`${base}/${view.id}/cancel`, { method: 'POST' }); await show(view.id); reload(); toast.success(`${title} ${view.doc_no} cancelled.`); } catch (err) { toast.error(err.message); }
  };

  if (view) return <><View doc={view} title={title} onBack={() => setView(null)} onCancel={cancelDoc} /></>;

  if (!form) {
    return (
      <>
        <Header title={`${title}s`} icon={kind} hint={kind === 'invoice' ? 'GST invoices. Saving one reduces stock.' : 'Quotes to share before the work starts.'}><button className="btn primary" onClick={() => { setMsg({}); setForm({ items: [] }); }}><Icon name="plus" size={18} />Add {title.toLowerCase()}</button></Header>
        <Alert error={error} />
        <div className="card">
          <DataTable rows={data} empty={`No ${kind}s yet.`} actions={(r) => <button className="link" onClick={() => show(r.id)}><Icon name="eye" size={16} />View</button>}
            columns={[{ key: 'doc_no', label: title }, { key: 'doc_date', label: 'Date', render: date }, { key: 'customer_name', label: 'Customer' },
              { key: 'regn_no', label: 'Regn no', render: (v) => <Plate no={v} /> }, { key: 'grand_total', label: 'Total', num: true, render: money },
              { key: 'status', label: 'Status', render: (v) => <Status value={v} /> }]} />
        </div>
      </>
    );
  }

  const customer = customers?.find((c) => c.id === Number(form.customer_id));
  const totals = form.items.reduce((t, l) => {
    const c = calc(l);
    return { total_before_tax: t.total_before_tax + c.value, cgst: t.cgst + c.cgst, sgst: t.sgst + c.sgst, igst: t.igst + c.igst };
  }, { total_before_tax: 0, cgst: 0, sgst: 0, igst: 0 });
  totals.grand_total = round(totals.total_before_tax + totals.cgst + totals.sgst + totals.igst);
  const field = (f) => <AutoField key={f.name} f={f} value={form[f.name]} onChange={change} />;
  const lineField = (i, f) => <AutoField key={f.name} f={f} value={form.items[i][f.name]} onChange={(k, v) => setLine(i, k, v)} />;

  return (
    <>
      <Header title={`Add ${title.toLowerCase()}`} icon={kind} hint="Enter customer, vehicle and item details." />
      <form className="card" onSubmit={save}>
        <Alert {...msg} />
        <div className="grid">
          {field({ name: 'customer_id', label: 'Customer name', type: 'select', required: true, wide: true, options: (customers || []).map((c) => ({ value: c.id, label: c.name })) })}
          {field({ name: 'address', label: 'Customer address', type: 'textarea' })}
          {[['city', 'City'], ['state', 'State'], ['pincode', 'Pincode'], ['contact', 'Contact'], ['email', 'Email'], ['gst_number', 'GST number']]
            .map(([name, label]) => field({ name, label }))}
          {field({ name: 'vehicle_id', label: 'Vehicle', type: 'select', disabled: !customer,
            options: (customer?.vehicles || []).map((v) => ({ value: v.id, label: `${v.regn_no}, ${v.model}` })) })}
          {field({ name: 'mileage', label: 'Mileage (km)', type: 'number', min: 0 })}
        </div>
        <div className="section-head">
          <div><h2>Item details</h2><p className="hint">For each item, enter IGST, or both CGST and SGST.</p></div>
          <button type="button" className="btn primary" onClick={() => setForm({ ...form, items: [...form.items, { qty: 1 }] })}><Icon name="plus" size={18} />Add item row</button>
        </div>
        {!form.items.length && <p className="empty">No items added yet. Use “Add item row”.</p>}
        {form.items.map((l, i) => {
          const c = calc(l);
          const item = items?.find((x) => x.id === Number(l.item_id));
          return (
            <div className="row-card" key={i}>
              <div className="grid line">
                {lineField(i, { name: 'item_id', label: 'Item name', type: 'select', required: true, wide: true, options: (items || []).map((x) => ({ value: x.id, label: x.name })) })}
                {lineField(i, { name: 'rate', label: 'Rate', type: 'number', min: 0, step: '0.01', required: true })}
                {lineField(i, { name: 'qty', label: 'Qty', type: 'number', min: 0.01, step: '0.01', required: true })}
                {['cgst_pct', 'sgst_pct', 'igst_pct'].map((n) => lineField(i, { name: n, label: `${n.slice(0, 4).toUpperCase()} %`, type: 'number', min: 0, max: 100, step: '0.01' }))}
              </div>
              <p className="line-foot">
                <span>{item ? `HSN ${item.hsn_code || '—'}, ${item.uom}, ${item.quantity} in stock` : 'Choose an item'}</span>
                <b>{money(c.value + c.cgst + c.sgst + c.igst)}</b>
                <button type="button" className="link danger" onClick={() => setForm({ ...form, items: form.items.filter((_, j) => j !== i) })}><Icon name="trash" size={16} />Remove row</button>
              </p>
            </div>
          );
        })}
        <Summary title={title} t={totals} />
        <FormButtons label={`Save ${title}`} busy={busy} onCancel={() => setForm(null)} />
      </form>
    </>
  );
}
