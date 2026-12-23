import { useState } from 'react';
import { api } from '../api.js';
import { date, money, rupeesInWords } from '../format.js';
import { Alert, AutoField, DataTable, Empty, FormButtons, Header, Loading, Modal, Plate, Status, useLoad } from '../components/ui.jsx';
import Bill from '../components/Bill.jsx';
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

function View({ doc, title, kind, onBack, onCancel }) {
  const { data: org } = useLoad('/organization');
  return (
    <>
      <div className="no-print">
        <Header title={`${title} ${doc.doc_no}`} icon={kind} hint={doc.status === 'Cancelled' ? 'This document is cancelled.' : 'Check the details, then print or save as PDF.'}>
          <button className="btn ghost" onClick={onBack}><Icon name="back" size={18} />Back</button>
          {doc.status === 'Active' && <button className="btn ghost danger" onClick={onCancel}><Icon name="ban" size={18} />Cancel {title.toLowerCase()}</button>}
          <button className="btn primary" onClick={() => window.print()}><Icon name="printer" size={18} />Print or save PDF</button>
        </Header>
        {org && !org.name && <div className="alert error"><Icon name="alert" size={20} /><span>Company details are missing. Add them in Masters → Organization so they print on bills.</span></div>}
      </div>
      <div className="bill-paper">{org ? <Bill doc={doc} org={org} kind={kind} /> : <Loading />}</div>
    </>
  );
}

// Invoice form: choose an estimate, see what it holds, and copy the chosen items into the invoice.
function PullEstimate({ items, onClose, onPick }) {
  const { data, error } = useLoad('/estimates');
  const [search, setSearch] = useState('');
  const [est, setEst] = useState(null);
  const [picked, setPicked] = useState([]);
  const [loadingId, setLoadingId] = useState(null);
  const active = new Set((items || []).map((x) => x.id));

  const open = async (id) => {
    setLoadingId(id);
    try {
      const d = await api(`/estimates/${id}`);
      setEst(d);
      setPicked(d.items.map((l) => active.has(l.item_id)));
    } catch (err) { toast.error(err.message); } finally { setLoadingId(null); }
  };

  if (est) {
    const chosen = est.items.filter((_, i) => picked[i]);
    const total = chosen.reduce((t, l) => t + Number(l.value) + Number(l.cgst) + Number(l.sgst) + Number(l.igst), 0);
    const all = est.items.every((l, i) => picked[i] || !active.has(l.item_id));
    return (
      <Modal title={`Estimate ${est.doc_no}`} icon="estimate" onClose={onClose} footer={<>
        <button type="button" className="btn ghost" onClick={() => setEst(null)}><Icon name="back" size={18} />All estimates</button>
        <button type="button" className="btn primary" disabled={!chosen.length} onClick={() => onPick(est, chosen)}>
          <Icon name="check" size={18} />Add {chosen.length} item{chosen.length === 1 ? '' : 's'} to invoice
        </button>
      </>}>
        <div className="pull-info">
          <div><small>Customer</small><b>{est.customer_name}</b><span>{[est.city, est.contact].filter(Boolean).join(', ')}</span></div>
          <div><small>Vehicle</small>{est.regn_no ? <><Plate no={est.regn_no} /><span>{est.model}</span></> : <span>Not given</span>}</div>
          <div><small>Date</small><b>{date(est.doc_date)}</b>{est.mileage != null && <span>{est.mileage} km</span>}</div>
        </div>
        <div className="table-wrap">
          <table className="pull-table">
            <thead><tr>
              <th><input type="checkbox" aria-label="Select all items" checked={all}
                onChange={(e) => setPicked(est.items.map((l) => e.target.checked && active.has(l.item_id)))} /></th>
              <th>Item</th><th>HSN</th><th className="num">Qty</th><th className="num">Rate</th><th>Tax</th><th className="num">Total</th>
            </tr></thead>
            <tbody>
              {est.items.map((l, i) => {
                const ok = active.has(l.item_id);
                const tax = Number(l.igst_pct) ? `IGST ${Number(l.igst_pct)}%` : Number(l.cgst_pct) ? `GST ${Number(l.cgst_pct) + Number(l.sgst_pct)}%` : 'No tax';
                return (
                  <tr key={l.id} className={ok ? (picked[i] ? 'on' : '') : 'off'} onClick={() => ok && setPicked((p) => p.map((v, j) => (j === i ? !v : v)))}>
                    <td><input type="checkbox" aria-label={`Use ${l.item_name}`} checked={!!picked[i]} disabled={!ok} onChange={() => {}} /></td>
                    <td>{l.item_name}{!ok && <small className="pull-warn">No longer in Item master, cannot be added</small>}</td>
                    <td>{l.hsn_code}</td><td className="num">{Number(l.qty)} {l.uom}</td><td className="num">{money(l.rate)}</td><td>{tax}</td>
                    <td className="num">{money(Number(l.value) + Number(l.cgst) + Number(l.sgst) + Number(l.igst))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="pull-total"><span>Selected: {chosen.length} of {est.items.length} items</span><b>{money(total)}</b></p>
        <p className="hint">Customer, vehicle and the selected items are copied into the invoice. You can change anything and add more items after that.</p>
      </Modal>
    );
  }

  const q = search.trim().toLowerCase();
  const rows = (data || []).filter((d) => d.status === 'Active'
    && (!q || [d.doc_no, d.customer_name, d.regn_no].some((v) => String(v || '').toLowerCase().includes(q))));
  return (
    <Modal title="Pull from estimate" icon="estimate" onClose={onClose}>
      <label className="search pull-search">
        <Icon name="search" size={18} />
        <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by estimate no, customer or vehicle no" aria-label="Search estimates" />
      </label>
      <Alert error={error} />
      {!data && !error && <Loading />}
      {data && !rows.length && <Empty icon="estimate" text={q ? 'No estimates match your search.' : 'No active estimates yet.'} />}
      <div className="pull-list">
        {rows.map((d) => (
          <button type="button" key={d.id} className="pull-row" onClick={() => open(d.id)} disabled={loadingId != null}>
            <span><b>{d.doc_no}</b><small>{date(d.doc_date)}</small></span>
            <span><b>{d.customer_name}</b>{d.regn_no ? <Plate no={d.regn_no} /> : <small>No vehicle</small>}</span>
            <span className="num"><b>{money(d.grand_total)}</b><small>{loadingId === d.id ? 'Opening…' : 'View items'}</small></span>
            <Icon name="right" size={18} />
          </button>
        ))}
      </div>
    </Modal>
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
  const [pulling, setPulling] = useState(false);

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
  const pullEstimate = (est, lines) => {
    if (!customers?.some((c) => c.id === est.customer_id)) { toast.error('The customer on this estimate is no longer active.'); return; }
    const pct = (v) => (Number(v) ? Number(v) : '');
    setForm((f) => ({
      ...f,
      customer_id: String(est.customer_id), vehicle_id: est.vehicle_id ? String(est.vehicle_id) : '',
      ...Object.fromEntries(['address', 'city', 'state', 'pincode', 'contact', 'email', 'gst_number'].map((k) => [k, est[k] || ''])),
      mileage: est.mileage ?? '',
      from_estimate: est.doc_no,
      items: [
        ...lines.map((l) => ({ item_id: String(l.item_id), rate: l.rate, qty: Number(l.qty), cgst_pct: pct(l.cgst_pct), sgst_pct: pct(l.sgst_pct), igst_pct: pct(l.igst_pct) })),
        ...f.items.filter((l) => l.item_id), // rows already typed in stay below
      ],
    }));
    setPulling(false);
    toast.success(`${lines.length} item${lines.length === 1 ? '' : 's'} copied from ${est.doc_no}. Add more items if needed.`);
  };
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

  if (view) return <><View doc={view} title={title} kind={kind} onBack={() => setView(null)} onCancel={cancelDoc} /></>;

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
      <Header title={`Add ${title.toLowerCase()}`} icon={kind} hint="Enter customer, vehicle and item details.">
        {kind === 'invoice' && <button type="button" className="btn ghost" onClick={() => setPulling(true)}><Icon name="download" size={18} />Pull from estimate</button>}
      </Header>
      {pulling && <PullEstimate items={items} onClose={() => setPulling(false)} onPick={pullEstimate} />}
      <form className="card" onSubmit={save}>
        <Alert {...msg} />
        {form.from_estimate && <div className="alert ok pulled"><Icon name="checkCircle" size={20} /><span>Details copied from estimate <b>{form.from_estimate}</b>. Check them, add any extra items, then save.</span></div>}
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
          <div className="section-actions">
            {kind === 'invoice' && <button type="button" className="btn ghost" onClick={() => setPulling(true)}><Icon name="download" size={18} />Pull from estimate</button>}
            <button type="button" className="btn primary" onClick={() => setForm({ ...form, items: [...form.items, { qty: 1 }] })}><Icon name="plus" size={18} />Add item row</button>
          </div>
        </div>
        {!form.items.length && <p className="empty">No items added yet. Use “Add item row”{kind === 'invoice' ? ' or “Pull from estimate”' : ''}.</p>}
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
