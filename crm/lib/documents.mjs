// Quotes and invoices: one document shape, shared by the CRM screens and the Worker.
// Money is held in pence. Percent adjustments apply to the item subtotal.

/** Standard lists kept in Catalogue → Standards and inserted into quotes. */
export const standardPurposes = [['included', 'What’s included'], ['extras', 'Optional extras'], ['terms', 'Terms / small print'], ['notes', 'Notes'], ['other', 'Other']];
export const company = {
  name: 'Coreserve Facilities Group',
  legalName: 'Coreserve Facilities Group Ltd',
  address: '131 Bootle Street, Preston, PR1 5NS',
  phone: '0330 111 9592',
  email: 'admin@coreservegroup.co.uk',
  web: 'coreservegroup.co.uk',
};

export const quoteStatuses = ['Draft', 'Sent', 'Accepted', 'Declined'];
export const invoiceStatuses = ['Draft', 'Sent', 'Part paid', 'Paid', 'Cancelled'];

const round = n => Math.round(Number(n) || 0);

/** Totals for a quote or invoice: subtotal, each adjustment, net, VAT and total (all pence). */
export function docTotals(doc = {}) {
  const items = (doc.items || []).map(i => ({...i, totalPence: round((Number(i.qty) || 0) * (Number(i.unitPence) || 0))}));
  const subtotal = items.reduce((a, i) => a + i.totalPence, 0);
  const adjustments = (doc.adjustments || []).map(a => {
    const size = a.mode === 'percent' ? round(subtotal * (Number(a.value) || 0) / 100) : round(a.value);
    return {...a, amountPence: a.kind === 'discount' ? -size : size};
  });
  const net = Math.max(0, subtotal + adjustments.reduce((s, a) => s + a.amountPence, 0));
  const vat = doc.vat?.on ? round(net * (Number(doc.vat.rate) || 0) / 100) : 0;
  return {items, subtotal, adjustments, net, vat, total: net + vat};
}

export const money = pence => new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'}).format((Number(pence) || 0) / 100);
export const longDate = s => s ? new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z')) : '';
export const lines = text => String(text || '').split('\n').map(l => l.replace(/^[\s•✅\-*]+/, '').trim()).filter(Boolean);

/** Plain text version for WhatsApp, email and copying. */
export function docText(kind, doc) {
  const t = docTotals(doc), isQuote = kind === 'quote', out = [];
  const first = String(doc.customer?.name || '').trim().split(/\s+/)[0];
  out.push(first ? `Hi ${first},` : 'Hi,', '');
  if (doc.intro) out.push(doc.intro, '');
  out.push(`${isQuote ? '🧾 Quote' : '🧾 Invoice'} ${doc.number || ''}${doc.title ? ' – ' + doc.title : ''}`.trim(), '');
  for (const i of t.items) out.push(`• ${i.name}${Number(i.qty) !== 1 ? ` × ${i.qty}` : ''}: ${money(i.totalPence)}`);
  if (t.adjustments.length || t.vat) out.push('', `Subtotal: ${money(t.subtotal)}`);
  for (const a of t.adjustments) out.push(`${a.kind === 'discount' ? '🎁' : '➕'} ${a.label || (a.kind === 'discount' ? 'Discount' : 'Charge')}${a.mode === 'percent' ? ` (${a.value}%)` : ''}: ${a.kind === 'discount' ? '−' : ''}${money(Math.abs(a.amountPence))}`);
  if (t.vat) out.push(`VAT (${doc.vat.rate}%): ${money(t.vat)}`);
  out.push(`💷 ${isQuote ? 'Total' : 'Amount due'}: ${money(t.total)}`);
  const included = lines(doc.included);
  if (included.length) out.push('', "What's included:", ...included.map(l => '✅ ' + l));
  if (doc.extras) out.push('', 'Optional extras: ' + doc.extras);
  if (isQuote && doc.validUntil) out.push('', `This quote is valid until ${longDate(doc.validUntil)}.`);
  if (!isQuote && doc.dueDate) out.push('', `Payment due by ${longDate(doc.dueDate)}.`);
  if (!isQuote && doc.payment) out.push('', 'How to pay:', doc.payment);
  if (doc.notes) out.push('', doc.notes);
  out.push('', 'Kind regards,', company.name, '📞 ' + company.phone);
  return out.join('\n');
}

// ---------- Worker-side cleaning of a document sent by the browser ----------
const str = (v, max = 300) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const num = (v, min, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
const day = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';

/** Keep only known fields, with sensible limits. Returns null when nothing usable was sent. */
export function cleanDoc(raw, kind) {
  if (!raw || typeof raw !== 'object') return null;
  const statuses = kind === 'invoice' ? invoiceStatuses : quoteStatuses;
  const items = (Array.isArray(raw.items) ? raw.items : []).slice(0, 60).map(i => ({
    id: str(i?.id, 60) || crypto.randomUUID(), name: str(i?.name, 200), details: str(i?.details, 600),
    qty: Math.round(num(i?.qty, 0, 1000) * 100) / 100, unitPence: Math.round(num(i?.unitPence, 0, 100000000)),
  })).filter(i => i.name);
  const adjustments = (Array.isArray(raw.adjustments) ? raw.adjustments : []).slice(0, 12).map(a => ({
    id: str(a?.id, 60) || crypto.randomUUID(), label: str(a?.label, 120), kind: a?.kind === 'charge' ? 'charge' : 'discount',
    mode: a?.mode === 'amount' ? 'amount' : 'percent', value: a?.mode === 'amount' ? Math.round(num(a?.value, 0, 100000000)) : Math.round(num(a?.value, 0, 100) * 100) / 100,
  }));
  const c = raw.customer || {};
  return {
    number: str(raw.number, 60), title: str(raw.title, 200), status: statuses.includes(raw.status) ? raw.status : 'Draft',
    issuedAt: day(raw.issuedAt), validUntil: day(raw.validUntil), dueDate: day(raw.dueDate),
    customer: {name: str(c.name, 200), phone: str(c.phone, 60), email: str(c.email, 254), address: str(c.address, 400)},
    items, adjustments, vat: {on: raw.vat?.on === true, rate: Math.round(num(raw.vat?.rate ?? 20, 0, 100) * 100) / 100},
    intro: str(raw.intro, 2000), included: str(raw.included, 4000), extras: str(raw.extras, 1000),
    notes: str(raw.notes, 2000), terms: str(raw.terms, 2000), payment: str(raw.payment, 1000),
    fromQuote: str(raw.fromQuote, 60), updatedAt: new Date().toISOString(),
  };
}
