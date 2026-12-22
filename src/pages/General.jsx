import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ADMIN_MENU, LEAVES, MENU } from '../menus.js';
import { compactMoney, date, money } from '../format.js';
import { Alert, DataTable, Empty, Field, Header, Loading, PasswordInput, Plate, Status, useLoad } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { toast } from '../components/Toast.jsx';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const Tile = ({ i }) => (
  <Link to={i.path} className="tile">
    <span className="tile-icon"><Icon name={i.icon} size={22} /></span>
    <span><strong>{i.label}</strong><small>{i.hint}</small></span>
    <Icon name="right" size={18} className="go" />
  </Link>
);

export function Home({ user }) {
  const can = (i) => user.menus.includes(i.key);
  const groups = [
    { label: 'Work', items: MENU.filter((m) => !m.children && can(m)) },
    ...MENU.filter((m) => m.children).map((m) => ({ label: m.label, items: m.children.filter(can) })),
  ].filter((g) => g.items.length);
  if (user.role === 'admin') groups.push({ label: 'Admin', items: [ADMIN_MENU] });
  return (
    <>
      <section className="welcome">
        <h1>{greeting()}, {user.fullName}</h1>
        <p>Choose where you want to work today.</p>
        <Icon name="wrench" size={180} className="bg" />
      </section>
      {!groups.length && <Empty icon="lock" text="No menus are assigned to you yet. Ask your administrator for access." />}
      {groups.map((g) => (
        <div key={g.label}>
          <h2 className="group-title">{g.label}</h2>
          <div className="tiles">{g.items.map((i) => <Tile key={i.path} i={i} />)}</div>
        </div>
      ))}
    </>
  );
}

const MONTH = (ym) => new Date(`${ym}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });

function SalesChart({ monthly }) {
  const max = Math.max(...monthly.map((m) => m.total), 1);
  const now = monthly[monthly.length - 1]?.month;
  const sum = monthly.reduce((t, m) => t + m.total, 0);
  return (
    <>
      <div className="chart" role="img" aria-label={`Invoiced amount for the last six months, total ${money(sum)}`}>
        {monthly.map((m) => (
          <div key={m.month} className={m.month === now ? 'chart-col now' : 'chart-col'} tabIndex={0}>
            <span className="tip"><b>{money(m.total)}</b>{MONTH(m.month)}, {m.count} {m.count === 1 ? 'invoice' : 'invoices'}</span>
            <span className="chart-val">{m.total ? compactMoney(m.total) : ''}</span>
            <span className="chart-bar" style={{ height: `${(m.total / max) * 82}%` }} />
          </div>
        ))}
      </div>
      <div className="chart-labels" aria-hidden="true">{monthly.map((m) => <span key={m.month}>{MONTH(m.month)}</span>)}</div>
      <table className="sr-only">
        <caption>Invoiced amount by month</caption>
        <thead><tr><th>Month</th><th>Amount</th><th>Invoices</th></tr></thead>
        <tbody>{monthly.map((m) => <tr key={m.month}><td>{MONTH(m.month)}</td><td>{money(m.total)}</td><td>{m.count}</td></tr>)}</tbody>
      </table>
    </>
  );
}

const STATUS_ORDER = ['Open', 'In progress', 'Completed', 'Delivered'];
const slug = (s) => s.toLowerCase().replace(' ', '-');

function JobStatus({ counts }) {
  const total = counts.reduce((t, c) => t + Number(c.count), 0);
  return (
    <>
      <div className="total-jobs"><strong>{total}</strong><span>job cards in all</span></div>
      <div className="status-list">
        {STATUS_ORDER.map((s) => {
          const n = Number(counts.find((c) => c.status === s)?.count || 0);
          const pct = total ? Math.round((n / total) * 100) : 0;
          return (
            <div className="status-row" key={s}>
              <Status value={s} /><b>{n} <small className="hint">({pct}%)</small></b>
              <div className="meter" aria-hidden="true"><i className={`m-${slug(s)}`} style={{ width: `${pct}%` }} /></div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function Dashboard({ user }) {
  const { data, error } = useLoad('/dashboard');
  const quick = [['jobcard', 'New job card', 'primary'], ['estimate', 'Estimate', 'ghost'], ['invoice', 'Invoice', 'ghost']]
    .map(([key, label, cls]) => ({ ...LEAVES.find((l) => l.key === key), label, cls })).filter((l) => user.menus.includes(l.key));
  const head = (
    <div className="hero">
      <div><h1>{greeting()}, {user.fullName.split(' ')[0]}</h1><p>Here is what is happening in your workshop today.</p></div>
      <div className="actions no-print">
        {quick.map((q) => <Link key={q.key} to={q.path} className={`btn ${q.cls}`}><Icon name={q.icon} size={18} />{q.label}</Link>)}
      </div>
    </div>
  );
  if (!data) return <>{head}<Alert error={error} />{!error && <Loading />}</>;

  const kpis = [
    ['Open jobs', data.openJobs, 'jobcard', 'c-blue', 'Open or in progress'],
    ['Invoiced this month', compactMoney(data.monthSales), 'rupee', 'c-green', money(data.monthSales)],
    ['Customers', data.customers, 'customer', 'c-violet', 'Active customers'],
    ['Vehicles', data.vehicles, 'car', 'c-amber', 'Registered vehicles'],
  ];
  return (
    <>
      {head}
      <div className="kpis">
        {kpis.map(([label, value, icon, color, sub]) => (
          <div className="card kpi" key={label}>
            <span className={`kpi-icon ${color}`}><Icon name={icon} size={24} /></span>
            <div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="panel-head">
            <div><h2>Sales overview</h2><p>Active invoices, last six months</p></div>
            {user.menus.includes('report_invoice') && <Link to="/reports/invoice">Invoice report <Icon name="right" size={16} /></Link>}
          </div>
          {data.monthly ? <SalesChart monthly={data.monthly} /> : <Empty text="Restart the backend to see sales history." icon="trend" />}
        </section>
        <section className="card">
          <div className="panel-head"><div><h2>Job status</h2><p>All job cards</p></div></div>
          {data.statusCounts ? <JobStatus counts={data.statusCounts} /> : <Empty text="No data yet." icon="jobcard" />}
        </section>
      </div>

      <section className="card">
        <div className="panel-head">
          <div><h2>Vehicles on the floor</h2><p>Job cards that are not yet delivered</p></div>
          {user.menus.includes('jobcard') && <Link to="/jobcards">All job cards <Icon name="right" size={16} /></Link>}
        </div>
        {!data.jobs.length ? <Empty icon="car" text="No vehicles waiting. New job cards appear here." /> : (
          <div className="bays">
            {data.jobs.map((j) => (
              <article className={`bay b-${slug(j.status)}`} key={j.id}>
                <Plate no={j.regn_no} />
                <strong>{j.model}</strong>
                <span className="meta"><Icon name="wrench" size={15} />{j.service_type}</span>
                <span className="meta"><Icon name="user" size={15} />{j.engineer}</span>
                <div className="foot"><Status value={j.status} /><small>{j.doc_no}</small></div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="dash-grid">
        <section className="card">
          <div className="panel-head">
            <div><h2>Recent invoices</h2><p>The latest five bills</p></div>
            {user.menus.includes('invoice') && <Link to="/invoices">View all <Icon name="right" size={16} /></Link>}
          </div>
          {!data.recentInvoices?.length ? <Empty icon="invoice" text="No invoices yet." /> : (
            <ul className="mini-list">
              {data.recentInvoices.map((r) => (
                <li key={r.id}>
                  <span className="mini-icon c-blue"><Icon name="invoice" size={18} /></span>
                  <span className="grow"><strong>{r.customer_name}</strong><small>{r.doc_no}, {date(r.doc_date)}</small></span>
                  <Status value={r.status} />
                  <b className="num">{money(r.grand_total)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="panel-head">
            <div><h2>Low stock</h2><p>Items with 5 or fewer left</p></div>
            {user.menus.includes('item') && <Link to="/items">Items <Icon name="right" size={16} /></Link>}
          </div>
          {!data.lowStock.length ? <Empty icon="checkCircle" text="All items are well stocked." /> : (
            <ul className="mini-list">
              {data.lowStock.map((s) => (
                <li key={s.name}>
                  <span className="mini-icon c-amber"><Icon name="item" size={18} /></span>
                  <span className="grow"><strong>{s.name}</strong></span>
                  <span className={Number(s.quantity) <= 0 ? 'qty zero' : 'qty'}>{Number(s.quantity) <= 0 ? 'Out of stock' : `${s.quantity} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

export function Notifications() {
  const { data, error, reload } = useLoad('/notifications');
  const unread = data?.filter((n) => !n.is_read).length || 0;
  const markAll = async () => {
    try { await api('/notifications/read', { method: 'POST' }); toast.success('All notifications marked as read.'); reload(); }
    catch (err) { toast.error(err.message); }
  };
  return (
    <>
      <Header title="Notifications" icon="notification" hint={data ? `${unread} unread` : undefined}>
        <button className="btn ghost" onClick={markAll} disabled={!unread}><Icon name="check" size={18} />Mark all as read</button>
      </Header>
      <Alert error={error} />
      <div className="card">
        {!data && !error && <Loading />}
        {data && !data.length && <Empty icon="notification" text="No notifications yet." />}
        <ul className="notes">
          {data?.map((n) => (
            <li key={n.id} className={n.is_read ? '' : 'unread'}>
              <span className="note-icon"><Icon name="notification" size={18} /></span>
              <span className="note-text">{n.message}</span>
              <small>{date(n.created_at)} {n.created_at.slice(11, 16)}</small>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

const TITLES = { jobcard: 'Job card report', customer: 'Customer report', vehicle: 'Vehicle report', invoice: 'Invoice report', gst: 'GST report' };
const REPORT_ICONS = { jobcard: 'jobcard', customer: 'customer', vehicle: 'car', invoice: 'invoice', gst: 'percent' };

function downloadCsv(name, rows) {
  const keys = Object.keys(rows[0]);
  // A leading quote stops spreadsheet apps from running cell text as a formula.
  const cell = (v) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(cell).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
  a.download = `${name}-report.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function Reports({ name }) {
  const [range, setRange] = useState({ from: '', to: '' });
  const { data, error } = useLoad(`/reports/${name}?from=${range.from}&to=${range.to}`);
  const columns = data?.length ? Object.keys(data[0]).map((k) => ({
    key: k, label: k,
    num: ['Taxable value', 'CGST', 'SGST', 'IGST', 'Total'].includes(k),
    render: ['Taxable value', 'CGST', 'SGST', 'IGST', 'Total'].includes(k) ? money
      : ['Date', 'Added on'].includes(k) ? date
        : k === 'Regn no' ? (v) => <Plate no={v} /> : k === 'Status' ? (v) => <Status value={v} /> : undefined,
  })) : [];
  const total = (k) => data.reduce((t, r) => t + (r.Status === 'Cancelled' ? 0 : Number(r[k] || 0)), 0);
  const download = () => { downloadCsv(name, data); toast.success(`${TITLES[name]} downloaded.`); };
  return (
    <>
      <Header title={TITLES[name]} icon={REPORT_ICONS[name]} hint="Filter by date, then print or download.">
        <button className="btn ghost" onClick={() => window.print()}><Icon name="printer" size={18} />Print</button>
        <button className="btn primary" disabled={!data?.length} onClick={download}><Icon name="download" size={18} />Download CSV</button>
      </Header>
      <Alert error={error} />
      <div className="card">
        {name !== 'vehicle' && (
          <div className="grid no-print">
            <Field label="From"><input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></Field>
            <Field label="To"><input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></Field>
          </div>
        )}
        <DataTable key={name} columns={columns} rows={data} empty="No records for these dates." />
        {name === 'gst' && data?.length > 0 && (
          <p className="totals">Taxable {money(total('Taxable value'))}, CGST {money(total('CGST'))}, SGST {money(total('SGST'))}, IGST {money(total('IGST'))}, total {money(total('Total'))}</p>
        )}
        {name === 'invoice' && data?.length > 0 && <p className="totals">Total of active invoices: {money(total('Total'))}</p>}
      </div>
    </>
  );
}

export function Password() {
  const [form, setForm] = useState({ current: '', next: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/auth/password', { method: 'POST', body: form });
      setForm({ current: '', next: '' });
      toast.success('Your password has been changed.');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <>
      <Header title="Change password" icon="lock" hint="Use at least 8 characters." />
      <form className="card narrow" onSubmit={submit}>
        <Alert error={error} />
        <div className="grid one">
          <Field label="Current password"><PasswordInput placeholder="Enter current password" required autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} /></Field>
          <Field label="New password"><PasswordInput placeholder="At least 8 characters" required minLength="8" autoComplete="new-password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} /></Field>
        </div>
        <div className="form-buttons"><button className="btn primary" disabled={busy}><Icon name="check" size={18} />{busy ? 'Saving…' : 'Change password'}</button></div>
      </form>
    </>
  );
}
