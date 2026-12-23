import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { Alert, AutoField, Header, Loading, useLoad } from '../components/ui.jsx';
import { BillHeader } from '../components/Bill.jsx';
import Icon from '../components/Icon.jsx';
import { toast } from '../components/Toast.jsx';

const SECTIONS = [
  ['Company details', 'building', [
    { name: 'name', label: 'Company name', required: true, maxLength: 150, wide: true },
    { name: 'tagline', label: 'Tagline (optional)', maxLength: 150, wide: true, placeholder: 'e.g. Multi-brand car service and repairs' },
    { name: 'phone', label: 'Phone number', required: true, maxLength: 40, placeholder: 'e.g. 080 2345 6789, 98450 12345' },
    { name: 'email', label: 'Email', type: 'email', maxLength: 150 },
    { name: 'website', label: 'Website', maxLength: 150 },
    { name: 'gstin', label: 'GSTIN', maxLength: 15, placeholder: '29ABCDE1234F1Z5', style: { textTransform: 'uppercase' } },
    { name: 'pan', label: 'PAN', maxLength: 10, style: { textTransform: 'uppercase' } },
  ]],
  ['Address', 'home', [
    { name: 'address', label: 'Address', type: 'textarea', required: true },
    { name: 'city', label: 'City', maxLength: 80 },
    { name: 'state', label: 'State', maxLength: 80, placeholder: 'Karnataka' },
    { name: 'state_code', label: 'State code', maxLength: 2, placeholder: '29' },
    { name: 'pincode', label: 'Pincode', maxLength: 6, inputMode: 'numeric' },
  ]],
  ['Bank details (printed on invoices)', 'rupee', [
    { name: 'bank_name', label: 'Bank name', maxLength: 120 },
    { name: 'branch', label: 'Branch', maxLength: 120 },
    { name: 'account_no', label: 'Account number', maxLength: 30 },
    { name: 'ifsc', label: 'IFSC', maxLength: 11, style: { textTransform: 'uppercase' } },
  ]],
  ['Terms and conditions', 'estimate', [
    { name: 'terms', label: 'Printed at the bottom of every bill', type: 'textarea', maxLength: 2000,
      placeholder: 'Goods once sold will not be taken back. Subject to local jurisdiction.' },
  ]],
];

// Shrinks the picture so it prints sharp but stays small in the database.
function readLogo(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { reject(new Error('Choose a PNG, JPG or WEBP image.')); return; }
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 600 / img.width, 300 / img.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      let url = canvas.toDataURL('image/png');
      if (url.length > 650000) url = canvas.toDataURL('image/webp', 0.9);
      if (url.length > 650000) reject(new Error('This image is too detailed. Try a simpler or smaller logo.'));
      else resolve(url);
    };
    img.onerror = () => reject(new Error('Could not read this image.'));
    img.src = URL.createObjectURL(file);
  });
}

export default function Organization() {
  const { data, error } = useLoad('/organization');
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  useEffect(() => { if (data) setForm(data); }, [data]);

  if (error) return <><Header title="Organization" icon="building" /><Alert error={error} /></>;
  if (!form) return <Loading />;

  const change = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const pickLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { change('logo', await readLogo(file)); } catch (err) { toast.error(err.message); }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg({});
    try {
      await api('/organization', { method: 'PUT', body: form });
      toast.success('Organization details saved. They will print on estimates and invoices.');
    } catch (err) { setMsg({ error: err.message }); window.scrollTo({ top: 0, behavior: 'smooth' }); } finally { setBusy(false); }
  };

  return (
    <>
      <Header title="Organization" icon="building" hint="Your garage's details, printed on every estimate and invoice." />
      <form onSubmit={save}>
        <Alert {...msg} />
        <div className="org-layout">
          <div>
            <section className="card">
              <h2 className="card-title"><Icon name="image" size={20} />Logo</h2>
              <div className="logo-box">
                <div className="logo-preview">{form.logo ? <img src={form.logo} alt="Company logo" /> : <Icon name="image" size={34} />}</div>
                <div>
                  <p className="hint">PNG, JPG or WEBP. A wide logo with a transparent or white background prints best.</p>
                  <div className="logo-actions">
                    <button type="button" className="btn ghost" onClick={() => fileRef.current.click()}><Icon name="upload" size={18} />{form.logo ? 'Change logo' : 'Upload logo'}</button>
                    {form.logo && <button type="button" className="btn ghost danger" onClick={() => change('logo', null)}><Icon name="trash" size={18} />Remove</button>}
                  </div>
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickLogo} />
                </div>
              </div>
            </section>
            {SECTIONS.map(([title, icon, fields]) => (
              <section className="card" key={title}>
                <h2 className="card-title"><Icon name={icon} size={20} />{title}</h2>
                <div className="grid">{fields.map((f) => <AutoField key={f.name} f={f} value={form[f.name]} onChange={change} />)}</div>
              </section>
            ))}
          </div>
          <aside className="org-side">
            <section className="card">
              <h2 className="card-title"><Icon name="eye" size={20} />How it prints</h2>
              <div className="org-preview"><BillHeader org={form} /></div>
              <p className="hint">This header appears at the top of every estimate and invoice.</p>
              <button className="btn primary wide" disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="check" size={18} />}{busy ? 'Saving…' : 'Save organization'}</button>
            </section>
          </aside>
        </div>
      </form>
    </>
  );
}
