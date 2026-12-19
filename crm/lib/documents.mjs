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
/** Bank account shown on every quote and invoice (unless a document has its own payment details). */
export const bankDetails = [['Account name', 'Coreserve Facilities Group Ltd'], ['Sort code', '04-03-33'], ['Account number', '50627011']];
/** How often the work is billed. Anything but one-off shows "Weekly total", "(per week)" and so on. */
export const billingOptions = [['', 'One-off'], ['Weekly', 'Weekly'], ['Fortnightly', 'Fortnightly'], ['Monthly', 'Monthly'], ['Per visit', 'Per visit']];
const billingWords = {Weekly: ['per week', 'Weekly total'], Fortnightly: ['per fortnight', 'Fortnightly total'], Monthly: ['per month', 'Monthly total'], 'Per visit': ['per visit', 'Total per visit']};
/** [subtotal note, total label] for a document's billing; one-off gives ['', 'Total']. */
export const billingLabels = doc => billingWords[doc?.billing] || ['', 'Total'];
/** Column headings for the item table: by item (Qty / Unit) or by the hour (Hours / Rate). */
// Hourly work often repeats: how often, on which days, how long each visit and from what time.
export const visitPatterns = ['Daily', 'Weekly', 'Fortnightly', 'Monthly', 'Specific days'];
export const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dayNames = {Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday'};
const andList = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
export const clockTime = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); if (!m) return ''; const h = Number(m[1]); return `${(h % 12) || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`; };
/** Plain-English parts of a visit schedule, e.g. {days: 'Monday and Thursday', hours: '3 hours each visit', start: 'Starting Monday 21 December, 11:30 AM'}. */
export function visitParts(doc = {}) {
  if (doc.priceBy !== 'hour') return {};
  const days = weekDays.filter(d => (doc.visitDays || []).includes(d)).map(d => dayNames[d]), p = doc.visitPattern;
  const when = p === 'Daily' ? 'Every day' : !days.length ? p || '' : p === 'Specific days' || !p ? andList(days) : `${p} on ${andList(days)}`;
  const hrs = Number(doc.visitHours) || 0;
  const startDay = doc.serviceDate ? new Intl.DateTimeFormat('en-GB', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(doc.serviceDate + 'T12:00:00Z')).replace(',', '') : '';
  const start = [startDay, clockTime(doc.startTime)].filter(Boolean).join(', ');
  return {days: when, hours: hrs ? `${hrs} hour${hrs === 1 ? '' : 's'} each visit` : '', start: start ? 'Starting ' + start : ''};
}
export const visitLine = doc => { const v = visitParts(doc); return [v.days, v.hours, clockTime(doc.startTime) && 'from ' + clockTime(doc.startTime)].filter(Boolean).join(' · '); };
export const priceColumns = doc => doc?.priceBy === 'hour' ? ['Hours', 'Rate (£)'] : ['Qty', 'Unit (£)'];
export const weekdayDate = s => s ? new Intl.DateTimeFormat('en-GB', {weekday: 'long', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z')) + ' ' + longDate(s) : '';
export const bankText = bankDetails.map(([k, v]) => `${k}: ${v}`).join('\n');
/** Payment line choices on an invoice. "Due by date" shows the due date instead. */
export const paymentTerms = ['Due on completion', 'Due by date', 'Paid in advance', 'Due on receipt'];

/**
 * Numbers follow the document date: INV-18122026-01, then -02 for a second invoice that day.
 * `taken` is every number already used; `day` is YYYY-MM-DD.
 */
export function datedNumber(kind, day, taken = []) {
  const [y, m, d] = String(day || '').split('-');
  const stem = `${kind === 'invoice' ? 'INV' : 'QUO'}-${d}${m}${y}-`;
  const used = new Set(taken.filter(n => String(n).startsWith(stem)).map(n => parseInt(String(n).slice(stem.length), 10)).filter(Number.isFinite));
  let n = 1; while (used.has(n)) n++;
  return stem + String(n).padStart(2, '0');
}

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

/** "Due on completion", "Due by 2 January 2027" and so on; older invoices only have a due date. */
export function paymentLine(doc = {}) {
  const term = doc.paymentTerm || (doc.dueDate ? 'Due by date' : '');
  if (term === 'Due by date') return doc.dueDate ? `Due by ${longDate(doc.dueDate)}` : '';
  return term;
}

/** Plain text version for WhatsApp, email and copying. */
export function docText(kind, doc) {
  const t = docTotals(doc), isQuote = kind === 'quote', out = [];
  const first = String(doc.customer?.name || '').trim().split(/\s+/)[0];
  out.push(first ? `Hi ${first},` : 'Hi,', '');
  if (doc.intro) out.push(doc.intro, '');
  out.push(`${isQuote ? '🧾 Quote' : '🧾 Invoice'} ${doc.number || ''}${doc.title ? ' – ' + doc.title : ''}`.trim(), '');
  const [per, totalLabel] = billingLabels(doc), hourly = doc.priceBy === 'hour';
  for (const i of t.items) out.push(`• ${i.name}${hourly ? ` (${i.qty} hrs × ${money(i.unitPence)})` : Number(i.qty) !== 1 ? ` × ${i.qty}` : ''}: ${money(i.totalPence)}`);
  if (t.adjustments.length || t.vat) out.push('', `Subtotal: ${money(t.subtotal)}`);
  for (const a of t.adjustments) out.push(`${a.kind === 'discount' ? '🎁' : '➕'} ${a.label || (a.kind === 'discount' ? 'Discount' : 'Charge')}${a.mode === 'percent' ? ` (${a.value}%)` : ''}: ${a.kind === 'discount' ? '−' : ''}${money(Math.abs(a.amountPence))}`);
  if (t.vat) out.push(`VAT (${doc.vat.rate}%): ${money(t.vat)}`);
  out.push(`💷 ${isQuote || per ? totalLabel : 'Amount due'}: ${money(t.total)}`);
  const included = lines(doc.included);
  if (included.length) out.push('', "What's included:", ...included.map(l => '✅ ' + l));
  if (doc.extras) out.push('', 'Optional extras: ' + doc.extras);
  if (isQuote && doc.validUntil) out.push('', `This quote is valid until ${longDate(doc.validUntil)}.`);
  if (doc.serviceDate) out.push('', `📅 ${isQuote ? 'Start date' : 'Service date'}: ${isQuote ? weekdayDate(doc.serviceDate) : longDate(doc.serviceDate)}`);
  if (visitLine(doc)) out.push(`🗓️ Visits: ${visitLine(doc)}`);
  if (doc.billing) out.push(`🔁 Billing: ${doc.billing}`);
  if (!isQuote) { const due = paymentLine(doc); if (due) out.push('', `Payment: ${due}`); }
  out.push('', 'How to pay (bank transfer):', doc.payment || bankText);
  if (doc.number) out.push(`Reference: ${doc.number}`);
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
    issuedAt: day(raw.issuedAt), serviceDate: day(raw.serviceDate), paymentTerm: paymentTerms.includes(raw.paymentTerm) ? raw.paymentTerm : '',
    billing: billingOptions.some(([v]) => v && v === raw.billing) ? raw.billing : '', priceBy: raw.priceBy === 'hour' ? 'hour' : 'item', visitPattern: visitPatterns.includes(raw.visitPattern) ? raw.visitPattern : '', visitDays: weekDays.filter(d => Array.isArray(raw.visitDays) && raw.visitDays.includes(d)), visitHours: Math.round(num(raw.visitHours, 0, 24) * 4) / 4 || null, startTime: /^\d{2}:\d{2}$/.test(String(raw.startTime || '')) ? raw.startTime : '', signature: raw.signature !== false, validUntil: day(raw.validUntil), dueDate: day(raw.dueDate),
    customer: {name: str(c.name, 200), phone: str(c.phone, 60), email: str(c.email, 254), address: str(c.address, 400)},
    items, adjustments, vat: {on: raw.vat?.on === true, rate: Math.round(num(raw.vat?.rate ?? 20, 0, 100) * 100) / 100},
    intro: str(raw.intro, 2000), included: str(raw.included, 4000), extras: str(raw.extras, 1000),
    notes: str(raw.notes, 2000), terms: str(raw.terms, 2000), payment: str(raw.payment, 1000),
    fromQuote: str(raw.fromQuote, 60), updatedAt: new Date().toISOString(),
  };
}
