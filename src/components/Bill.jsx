// Printed estimate / tax invoice, laid out like a classic Indian GST bill.
// Company details come from Masters > Organization.
import { date, rupeesInWords } from '../format.js';

const amt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (n) => (Number(n) ? `${Number(n)}` : '');
const join = (...parts) => parts.filter(Boolean).join(', ');

// Company block: logo, name, address and contacts. Also used as the live preview on the Organization page.
export function BillHeader({ org = {} }) {
  const place = join(org.city, org.state && `${org.state}${org.pincode ? ` - ${org.pincode}` : ''}`) || org.pincode;
  return (
    <div className="bill-org">
      {org.logo ? <img className="bill-logo" src={org.logo} alt="" /> : <span className="bill-logo empty">LOGO</span>}
      <div className="bill-org-text">
        <h2>{org.name || 'Your company name'}</h2>
        {org.tagline && <p className="bill-tagline">{org.tagline}</p>}
        <p>{org.address || 'Company address'}{place ? `, ${place}` : ''}</p>
        <p>{join(org.phone && `Ph: ${org.phone}`, org.email && `Email: ${org.email}`, org.website)}</p>
      </div>
    </div>
  );
}

export default function Bill({ doc, org = {}, kind }) {
  const invoice = kind === 'invoice';
  const items = doc.items || [];
  const hasIgst = items.some((l) => Number(l.igst));
  const hasCgst = items.some((l) => Number(l.cgst)) || !hasIgst;
  const tax = Number(doc.cgst) + Number(doc.sgst) + Number(doc.igst);
  const filler = Math.max(0, 8 - items.length); // keeps the table tall like a printed bill book
  const taxCols = [hasCgst && ['cgst', 'CGST'], hasCgst && ['sgst', 'SGST'], hasIgst && ['igst', 'IGST']].filter(Boolean);
  const cols = 7 + taxCols.length * 2 + 1;

  return (
    <article className={`bill${doc.status === 'Cancelled' ? ' cancelled' : ''}`}>
      <div className="bill-top">
        <span>{org.gstin ? `GSTIN: ${org.gstin}` : ''}</span>
        <b>{invoice ? 'TAX INVOICE' : 'ESTIMATE'}</b>
        <span>{invoice ? 'Original for Recipient' : 'Not a tax invoice'}</span>
      </div>
      <BillHeader org={org} />

      <div className="bill-parties">
        <div className="bill-to">
          <small>{invoice ? 'Billed to' : 'Estimate for'}</small>
          <strong>{doc.customer_name}</strong>
          {join(doc.address, doc.city, doc.state, doc.pincode) && <p>{join(doc.address, doc.city, doc.state, doc.pincode)}</p>}
          {doc.contact && <p>Contact No: {doc.contact}</p>}
          {doc.email && <p>Email: {doc.email}</p>}
          {doc.gst_number && <p>GSTIN: <b>{doc.gst_number}</b></p>}
        </div>
        <table className="bill-meta">
          <tbody>
            <tr><th>{invoice ? 'Invoice No' : 'Estimate No'}</th><td><b>{doc.doc_no}</b></td></tr>
            <tr><th>Date</th><td>{date(doc.doc_date)}</td></tr>
            <tr><th>Vehicle Make</th><td>{doc.model || '-'}</td></tr>
            <tr><th>Vehicle No</th><td>{doc.regn_no || '-'}</td></tr>
            <tr><th>Mileage</th><td>{doc.mileage != null ? `${Number(doc.mileage).toLocaleString('en-IN')} km` : '-'}</td></tr>
            {org.state && <tr><th>Place of supply</th><td>{doc.state || org.state}</td></tr>}
          </tbody>
        </table>
      </div>

      <table className="bill-items">
        <thead>
          <tr>
            <th rowSpan="2">Sl</th><th rowSpan="2" className="desc">Item description</th><th rowSpan="2">HSN code</th>
            <th rowSpan="2">Qty</th><th rowSpan="2">UOM</th><th rowSpan="2">Rate</th><th rowSpan="2">Taxable value</th>
            {taxCols.map(([, label]) => <th key={label} colSpan="2">{label}</th>)}
            <th rowSpan="2">Total</th>
          </tr>
          <tr>{taxCols.map(([k]) => [<th key={`${k}p`}>%</th>, <th key={`${k}a`}>Amt</th>])}</tr>
        </thead>
        <tbody>
          {items.map((l, i) => (
            <tr key={l.id || i}>
              <td className="c">{i + 1}</td><td className="desc">{l.item_name}</td><td className="c">{l.hsn_code}</td>
              <td className="n">{Number(l.qty)}</td><td className="c">{l.uom}</td><td className="n">{amt(l.rate)}</td><td className="n">{amt(l.value)}</td>
              {taxCols.map(([k]) => [<td key={`${k}p`} className="c">{pct(l[`${k}_pct`])}</td>, <td key={`${k}a`} className="n">{amt(l[k])}</td>])}
              <td className="n"><b>{amt(Number(l.value) + Number(l.cgst) + Number(l.sgst) + Number(l.igst))}</b></td>
            </tr>
          ))}
          {Array.from({ length: filler }, (_, i) => <tr key={`f${i}`} className="filler"><td colSpan={cols}>&nbsp;</td></tr>)}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan="3" className="n">Total</td><td className="n">{items.reduce((t, l) => t + Number(l.qty), 0)}</td><td colSpan="2" />
            <td className="n">{amt(doc.total_before_tax)}</td>
            {taxCols.map(([k]) => [<td key={`${k}p`} />, <td key={`${k}a`} className="n">{amt(doc[k])}</td>])}
            <td className="n">{amt(doc.grand_total)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="bill-bottom">
        <div className="bill-words">
          <p><small>Total {invoice ? 'invoice' : 'estimate'} amount in words</small>{rupeesInWords(doc.grand_total)}</p>
          <p><small>Total tax amount in words</small>{rupeesInWords(tax)}</p>
          {(org.bank_name || org.account_no) && (
            <p><small>Bank details</small>
              {join(org.bank_name, org.branch)}<br />
              {org.account_no && <>A/c No: {org.account_no}</>}{org.ifsc && <> &nbsp; IFSC: {org.ifsc}</>}
            </p>
          )}
        </div>
        <table className="bill-totals">
          <tbody>
            <tr><th>Total amount before tax</th><td>{amt(doc.total_before_tax)}</td></tr>
            {hasCgst && <tr><th>Add: CGST</th><td>{amt(doc.cgst)}</td></tr>}
            {hasCgst && <tr><th>Add: SGST</th><td>{amt(doc.sgst)}</td></tr>}
            {hasIgst && <tr><th>Add: IGST</th><td>{amt(doc.igst)}</td></tr>}
            <tr><th>Total tax amount</th><td>{amt(tax)}</td></tr>
            <tr className="grand"><th>GRAND TOTAL</th><td>₹ {amt(doc.grand_total)}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="bill-sign">
        <div className="bill-terms">
          <small>Terms and conditions</small>
          <p>{org.terms || (invoice ? 'Goods once sold will not be taken back. Subject to local jurisdiction.' : 'This estimate is valid for 15 days. Actual charges may vary after inspection.')}</p>
        </div>
        <div className="bill-auth">
          <small>Customer signature</small>
        </div>
        <div className="bill-auth">
          <b>For {org.name || 'the company'}</b>
          <small>Authorised signatory</small>
        </div>
      </div>
      <p className="bill-foot">This is a computer generated {invoice ? 'invoice' : 'estimate'}.</p>
    </article>
  );
}
