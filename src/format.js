export const money = (n) => '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const date = (s) => (s ? String(s).slice(0, 10).split('-').reverse().join('-') : '');
export const today = () => new Intl.DateTimeFormat('en-CA').format(new Date());

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

// Indian numbering: crore, lakh, thousand, hundred.
function words(n) {
  for (const [size, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']]) {
    if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
  }
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
}

export function rupeesInWords(amount) {
  const paise = Math.round(Number(amount || 0) * 100);
  const r = Math.floor(paise / 100);
  const p = paise % 100;
  return `Rupees ${words(r) || 'Zero'}${p ? ` and ${words(p)} Paise` : ''} Only`;
}

// Short Indian amounts for tiles and charts: ₹ 1.2 Cr, ₹ 4.5 L, ₹ 12.3 K.
export function compactMoney(n) {
  const v = Number(n || 0);
  const a = Math.abs(v);
  const fmt = (x, s) => `₹ ${(v / x).toLocaleString('en-IN', { maximumFractionDigits: 1 })} ${s}`;
  if (a >= 1e7) return fmt(1e7, 'Cr');
  if (a >= 1e5) return fmt(1e5, 'L');
  if (a >= 1e3) return fmt(1e3, 'K');
  return `₹ ${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}
