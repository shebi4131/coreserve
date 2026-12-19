'use client';
// Quotes and invoices: a builder with a live preview, and a preview with PDF, image, WhatsApp, email and copy.
// The printed layout follows the company's existing invoice (logo, address, item table, balance, payment details).
import {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Check, ChevronDown, Copy, Send, FileText, Image as ImageIcon, Mail, MessageCircle, Minus, Pencil, Plus, Printer, Share2, Trash2, X} from 'lucide-react';
import {api} from '../lib/api';
import {has} from '../lib/permissions.mjs';
import {ukToday} from '../lib/operations.mjs';
import {bankDetails, billingLabels, billingOptions, company, datedNumber, docText, docTotals, invoiceStatuses, lines, longDate, money, paymentLine, paymentTerms, priceColumns, quoteStatuses, visitLine, visitPatterns, weekDays, weekdayDate} from '../lib/documents.mjs';
import {useToast} from './Toaster';

const LOGO = '/brand/coreserve-logo-doc.png';
const PAYMENT_KEY = '__invoice_payment';
const uid = () => (globalThis.crypto?.randomUUID?.() || String(Math.random()).slice(2));
const plus = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = v => String(v ?? '').replace(/[^\d.]/g, '');
const shortMoney = p => ((Number(p) || 0) / 100).toFixed(2);
export const STANDARD_INCLUDED = ['Deep cleaning of kitchen, cupboards and worktops (inside and out)', 'Hob and extractor hood cleaning', 'Bathroom deep clean and sanitisation', 'Toilet limescale removal and shower tray cleaning', 'Bath/shower, sink, taps and mirrors cleaned', 'Bedrooms fully cleaned, wardrobes and drawers inside and out', 'Dusting and wiping all surfaces', 'Doors, handles, skirting boards and frames', 'Internal windows, glass and window sills', 'Cobwebs removed', 'Carpets vacuumed and hard floors mopped', 'Radiators, light fittings, switches and sockets wiped', 'All cleaning products, equipment and travel included'].join('\n');

/** Numbers already used for quotes or invoices, leaving out the record being edited. */
const takenNumbers = (kind, state, exceptId) => [...(state.enquiries || []), ...(state.jobs || [])].filter(r => r.id !== exceptId).map(r => r[kind === 'invoice' ? 'invoiceDoc' : 'quoteDoc']?.number).filter(Boolean);
/** Next number for a date, e.g. INV-18122026-01, then -02 for the second that day. */
export const nextNumber = (kind, state, day = ukToday(), exceptId) => datedNumber(kind, day, takenNumbers(kind, state, exceptId));
/**
 * Email: a plain mailto link does nothing when the computer has no email app set up, so this offers
 * Gmail and Outlook in the browser as well as the email app.
 */
export function EmailButton({to = '', subject = '', body = ''}) {
  const [open, setOpen] = useState(false), [pos, setPos] = useState(null), box = useRef(null), list = useRef(null), e = encodeURIComponent;
  // The menu floats above everything (so dialogs never cut it off) and opens down or up, wherever there is room.
  function toggle() {
    if (open) { setOpen(false); return; }
    const r = box.current.getBoundingClientRect(), width = 240, left = Math.max(8, Math.min(r.left, innerWidth - width - 8));
    setPos(innerHeight - r.bottom >= 200 || r.top < 200 ? {left, top: r.bottom + 6, width} : {left, bottom: innerHeight - r.top + 6, width});
    setOpen(true);
  }
  useEffect(() => {
    if (!open) return;
    const close = ev => { if (!box.current?.contains(ev.target) && !list.current?.contains(ev.target)) setOpen(false); }, esc = ev => { if (ev.key === 'Escape') setOpen(false); }, away = ev => { if (!list.current?.contains(ev.target)) setOpen(false); };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc); addEventListener('resize', away); document.addEventListener('scroll', away, true);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); removeEventListener('resize', away); document.removeEventListener('scroll', away, true); };
  }, [open]);
  const links = [
    ['Gmail', `https://mail.google.com/mail/?view=cm&fs=1&to=${e(to)}&su=${e(subject)}&body=${e(body)}`, true],
    ['Outlook', `https://outlook.office.com/mail/deeplink/compose?to=${e(to)}&subject=${e(subject)}&body=${e(body)}`, true],
    ['Email app on this computer', `mailto:${e(to)}?subject=${e(subject)}&body=${e(body)}`, false],
  ];
  return <div className="email-menu" ref={box}>
    <button type="button" className="button secondary" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Mail size={16} />Email<ChevronDown size={14} /></button>
    {open && pos && createPortal(<div className="email-menu-list" role="menu" ref={list} style={pos}>
      {to ? <small>To {to}</small> : <small>No customer email saved. Type it in the email.</small>}
      {links.map(([label, href, web]) => <a key={label} role="menuitem" href={href} target={web ? '_blank' : undefined} rel="noreferrer" onClick={() => setOpen(false)}><Mail size={15} />{label}</a>)}
    </div>, document.body)}
  </div>;
}

/** "Insert standard" for one quote field: the active lists for that use from Catalogue → Standards (the built-in list if none yet). */
function StandardInsert({state, purpose, value, onInsert, inline = false}) {
  const lists = (state?.standards || []).filter(x => x.active !== false && (x.purpose || 'included') === purpose);
  const options = lists.length ? lists : purpose === 'included' ? [{id: 'builtin', name: 'Standard list', items: STANDARD_INCLUDED}] : [];
  if (!options.length) return null;
  const add = item => { const text = inline ? item.items.split('\n').map(l => l.trim()).filter(Boolean).join(', ') : item.items.trim(); onInsert(value ? value + (inline ? ', ' : '\n') + text : text); };
  if (options.length === 1) return <button type="button" className="text-link" onClick={() => add(options[0])}>Insert standard{purpose === 'included' ? ' list' : ''}</button>;
  return <select className="std-pick" aria-label="Insert a standard list" value="" onChange={e => { const item = options.find(o => o.id === e.target.value); if (item) add(item); }}>
    <option value="">Insert standard…</option>{options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select>;
}

const customerOf = r => ({name: r.name || r.customer || '', phone: r.phone || '', email: r.email || '', address: [r.address, r.postcode].filter(Boolean).join('\n')});
function catalogueItems(record, state) {
  const wanted = String(record.service || '').split(',').map(s => s.trim()).filter(Boolean);
  const services = (state.services || []).filter(s => s.active !== false);
  const key = v => String(v || '').toLowerCase().replace(/cleaning|clean|&|-|\//g, ' ').replace(/[^a-z]+/g, ' ').trim();
  const match = w => services.find(x => key(x.name) === key(w)) || services.find(x => key(x.name) && key(w) && (key(w).includes(key(x.name)) || key(x.name).includes(key(w))));
  const items = wanted.map(w => { const s = match(w); return {id: uid(), name: s?.name || w, details: '', qty: '1', unit: s?.startingPricePence ? shortMoney(s.startingPricePence) : ''}; });
  if (items.length === 1 && !items[0].unit && record.quotePence) items[0].unit = shortMoney(record.quotePence);
  return items.length ? items : [{id: uid(), name: 'Cleaning service', details: '', qty: '1', unit: record.quotePence ? shortMoney(record.quotePence) : ''}];
}
const toForm = doc => ({...doc, items: (doc.items || []).map(i => ({...i, qty: String(i.qty ?? 1), unit: shortMoney(i.unitPence)})), adjustments: (doc.adjustments || []).map(a => ({...a, value: a.mode === 'amount' ? shortMoney(a.value) : String(a.value)})), vat: {on: !!doc.vat?.on, rate: String(doc.vat?.rate ?? 20)}});
function fromForm(f) {
  return {...f, items: f.items.filter(i => i.name.trim()).map(i => ({id: i.id, name: i.name.trim(), details: (i.details || '').trim(), qty: Number(i.qty) || 0, unitPence: Math.round((Number(i.unit) || 0) * 100)})),
    adjustments: f.adjustments.map(a => ({...a, value: a.mode === 'amount' ? Math.round((Number(a.value) || 0) * 100) : Number(a.value) || 0})), vat: {on: !!f.vat.on, rate: Number(f.vat.rate) || 0}};
}
const paymentDefault = state => (state.templates || []).find(t => t.key === PAYMENT_KEY);

/** Starting point for a new quote or invoice. An invoice copies the lead's quote when there is one. */
export function draftDoc(kind, record, state) {
  const today = ukToday(), serviceDate = record.date || record.preferredDate || '';
  if (kind === 'quote') return record.quoteDoc ? toForm(record.quoteDoc) : {
    number: nextNumber('quote', state, today, record.id), status: 'Draft', issuedAt: today, serviceDate, validUntil: plus(today, 14), title: record.service ? record.service.split(',')[0].trim() : '',
    customer: customerOf(record), items: catalogueItems(record, state), adjustments: [], vat: {on: false, rate: '20'},
    intro: 'Thanks for the details! Here is your quote.', included: '', extras: '', notes: '', terms: 'All cleaning products, equipment and travel included. No hidden charges.', payment: '',
  };
  if (record.invoiceDoc) return toForm(record.invoiceDoc);
  const base = record.quoteDoc ? toForm(record.quoteDoc) : {items: catalogueItems(record, state), adjustments: [], vat: {on: false, rate: '20'}, title: record.service || ''};
  return {...base, number: nextNumber('invoice', state, today, record.id), status: 'Draft', issuedAt: today, serviceDate: serviceDate || base.serviceDate || '', paymentTerm: 'Due on completion', dueDate: plus(today, 14), validUntil: '', customer: customerOf(record),
    fromQuote: record.quoteDoc?.number || '', intro: 'Thank you for choosing Coreserve. Here is your invoice.', included: base.included || '', extras: '', notes: '',
    terms: base.terms || 'All cleaning products, equipment and travel included. No hidden charges.', payment: paymentDefault(state)?.body || ''};
}

/** The printable page, as an HTML string with inline styles (used for the preview, PDF and image). */
export function docHtml(kind, doc, {logo = LOGO, paidPence = 0} = {}) {
  const t = docTotals(doc), isQuote = kind === 'quote', paid = isQuote ? 0 : Math.min(paidPence, t.total);
  const [per, totalLabel] = billingLabels(doc), [qtyHead, unitHead] = priceColumns(doc);
  const line = 'border-bottom:1px solid #e5e7eb';
  const row = (k, v, strong) => `<tr><td style="padding:9px 0;${line};color:${strong ? '#111' : '#444'};${strong ? 'font-size:17px;' : ''}">${esc(k)}</td><td style="padding:9px 0;${line};text-align:right;${strong ? 'font-size:17px;font-weight:700;' : ''}">${esc(v)}</td></tr>`;
  const meta = [
    row(isQuote ? 'Quote number' : 'Invoice number', doc.number || '—', true),
    row(isQuote ? 'Quote date' : 'Invoice date', longDate(doc.issuedAt) || '—'),
    isQuote && doc.validUntil && row('Valid until', longDate(doc.validUntil)),
    doc.serviceDate && row(isQuote ? 'Start date' : 'Service date', isQuote ? weekdayDate(doc.serviceDate) : longDate(doc.serviceDate)),
    visitLine(doc) && row('Visits', visitLine(doc)),
    doc.billing && row('Billing', doc.billing),
    !isQuote && paymentLine(doc) && row('Payment', paymentLine(doc)),
    !isQuote && doc.fromQuote && row('Quote reference', doc.fromQuote),
  ].filter(Boolean).join('');
  const cell = 'padding:11px 8px;' + line + ';vertical-align:top';
  const items = t.items.map(i => `<tr style="break-inside:avoid;page-break-inside:avoid"><td style="${cell}">${esc(i.name)}${i.details ? `<div style="color:#9ca3af;font-size:12px;margin-top:3px;white-space:pre-line">${esc(i.details)}</div>` : ''}</td><td style="${cell};text-align:center">${esc(i.qty)}</td><td style="${cell};text-align:right">${shortMoney(i.unitPence)}</td><td style="${cell};text-align:right">${shortMoney(i.totalPence)}</td></tr>`).join('');
  const sums = [];
  if (t.adjustments.length || t.vat || paid || per) sums.push(row(per ? `Subtotal (${per})` : 'Subtotal', money(t.subtotal)));
  for (const a of t.adjustments) sums.push(row(`${a.label || (a.kind === 'discount' ? 'Discount' : 'Charge')}${a.mode === 'percent' ? ` (${a.value}%)` : ''}`, (a.kind === 'discount' ? '−' : '+') + money(Math.abs(a.amountPence))));
  if (t.vat) sums.push(row(`VAT (${doc.vat.rate}%)`, money(t.vat)));
  if (paid) { sums.push(row(totalLabel, money(t.total))); sums.push(row('Paid', '−' + money(paid))); }
  sums.push(`<tr><td style="padding:14px 0 4px;font-size:24px;font-weight:700">${paid ? 'Balance due' : esc(totalLabel)}</td><td style="padding:14px 0 4px;text-align:right;font-size:24px;font-weight:700">${money(t.total - paid)}</td></tr>`);
  const included = lines(doc.included);
  const pay = (doc.payment?.trim() ? lines(doc.payment) : bankDetails.map(([k, v]) => `${k}: ${v}`)).map(l => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ['', l]; });
  const stamp = !isQuote && doc.status === 'Paid' ? '<div style="position:absolute;top:250px;right:70px;transform:rotate(-12deg);border:4px solid #16a34a;color:#16a34a;font-size:34px;font-weight:800;letter-spacing:4px;padding:6px 18px;border-radius:10px;opacity:.85">PAID</div>' : '';
  const sign = isQuote && doc.signature !== false ? `<div style="margin-top:18px;break-inside:avoid;page-break-inside:avoid"><div style="font-size:14px;font-weight:700">Customer acceptance</div><div style="color:#6b7280;font-size:12px;margin-top:4px">I accept this quotation and the terms above.</div>
<div style="display:grid;grid-template-columns:1.25fr 1fr .65fr;gap:32px;margin-top:38px">${['Signature', 'Name', 'Date'].map(l => `<div style="border-top:1.5px solid #9ca3af;padding-top:6px;color:#6b7280;font-size:12.5px">${l}</div>`).join('')}</div></div>` : '';
  const box = 'border:1px solid #e5e7eb;border-radius:12px;padding:16px 20px;box-sizing:border-box';
  return `<div class="doc-page" style="position:relative;width:794px;min-height:1123px;box-sizing:border-box;padding:40px 54px 36px;background:#fff;color:#1f2328;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.45;display:flex;flex-direction:column">${stamp}
<div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:22px;${line}"><img src="${esc(logo)}" alt="Coreserve" style="width:200px;height:auto;display:block;margin-top:8px"/><div style="width:300px"><div style="font-size:19px;font-weight:700;margin-bottom:10px">${esc(company.legalName)}</div>${company.address.split(', ').map(esc).join('<br/>')}<br/>United Kingdom<div style="margin-top:10px;color:#555">${esc(company.phone)} · ${esc(company.email)}</div></div></div>
<div style="font-size:44px;font-weight:700;margin:18px 0 14px;letter-spacing:-.5px">${isQuote ? 'Quote' : 'Invoice'}</div>
<div style="display:flex;justify-content:space-between;gap:30px"><div style="flex:1"><div style="font-size:15px;font-weight:700;margin-bottom:4px">${esc(doc.customer?.name)}</div><div style="white-space:pre-line;color:#444">${esc(doc.customer?.address)}</div>${[doc.customer?.phone, doc.customer?.email].filter(Boolean).map(v => `<div style="color:#444;margin-top:2px">${esc(v)}</div>`).join('')}</div><table style="width:300px;border-collapse:collapse">${meta}</table></div>
${doc.title ? `<div style="margin:26px 0 0;font-size:15px;font-weight:700">${esc(doc.title)}</div>` : '<div style="height:8px"></div>'}
<table style="width:100%;border-collapse:collapse;margin-top:12px"><thead><tr style="background:#e9eaec"><th style="text-align:left;padding:10px 8px;font-weight:700">Item</th><th style="width:90px;padding:10px 8px;font-weight:700;text-align:center">${qtyHead}</th><th style="width:100px;text-align:right;padding:10px 8px;font-weight:700">${unitHead}</th><th style="width:100px;text-align:right;padding:10px 8px;font-weight:700">Total (£)</th></tr></thead><tbody>${items}</tbody></table>
<div style="display:flex;justify-content:flex-end;break-inside:avoid;page-break-inside:avoid"><table style="width:300px;border-collapse:collapse;margin-top:2px">${sums.join('')}</table></div>
${included.length ? `<div style="margin-top:22px;break-inside:avoid;page-break-inside:avoid"><div style="font-size:14px;font-weight:700;margin-bottom:8px">What's included${per ? ' in every visit' : ''}</div><div style="display:grid;grid-template-columns:1fr 1fr;column-gap:40px;row-gap:5px">${included.map(l => `<div style="padding:0 0 0 22px;position:relative;break-inside:avoid;page-break-inside:avoid"><span style="position:absolute;left:2px;color:#16a34a">✓</span>${esc(l)}</div>`).join('')}</div></div>` : ''}
${doc.extras ? `<div style="margin-top:16px"><span style="font-weight:700">Optional extras: </span>${esc(doc.extras)}</div>` : ''}
${doc.notes ? `<div style="margin-top:16px;white-space:pre-line">${esc(doc.notes)}</div>` : ''}
${doc.terms ? `<div style="margin-top:14px;color:#6b7280;font-size:12px;white-space:pre-line">${esc(doc.terms)}</div>` : ''}
${sign}
<div style="flex:1;min-height:20px"></div>
<div style="display:grid;grid-template-columns:1.12fr 1fr;gap:22px;align-items:start;break-inside:avoid;page-break-inside:avoid">${pay.length ? `<div style="${box}"><div style="font-size:14px;font-weight:700;margin-bottom:8px">Bank details</div><table style="width:100%;border-collapse:collapse">${[...pay, ['Reference', doc.number]].map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#333;white-space:nowrap">${esc(k)}</td><td style="padding:3px 0;text-align:right;white-space:nowrap">${esc(v)}</td></tr>`).join('')}</table></div>` : '<div></div>'}
<div style="${box};text-align:center;padding:18px 20px"><div style="font-weight:700;font-size:14px">${isQuote ? 'Ready to book? Just reply to confirm.' : 'Thank you for choosing Coreserve.'}</div><div style="color:#333;margin-top:10px">${esc(company.phone)} · ${esc(company.web)}</div></div></div>
</div>`;
}

async function asDataUrl(src) {
  const blob = await (await fetch(src)).blob();
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
}
/** Render the page to a PNG blob (twice the size, for sharp text). */
async function toPng(kind, doc, paidPence) {
  const html = docHtml(kind, doc, {logo: await asDataUrl(LOGO), paidPence});
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:-10000px;top:0'; probe.innerHTML = html; document.body.append(probe);
  const height = Math.max(1123, probe.firstElementChild.scrollHeight); probe.remove();
  const xhtml = new XMLSerializer().serializeToString(Object.assign(document.createElement('div'), {innerHTML: html}).firstElementChild);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="794" height="${height}"><foreignObject width="100%" height="100%">${xhtml}</foreignObject></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
  const canvas = Object.assign(document.createElement('canvas'), {width: 794 * 2, height: height * 2}), ctx = canvas.getContext('2d');
  ctx.scale(2, 2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 794, height); ctx.drawImage(img, 0, 0);
  return new Promise(ok => canvas.toBlob(ok, 'image/png'));
}
/** A document a little over one A4 page is scaled down to fit it; a longer one flows onto more pages with each block kept whole. */
export function fitOnePage(d) {
  const page = d.querySelector('.doc-page'); if (!page) return;
  page.style.setProperty('min-height', '0', 'important');
  const height = page.scrollHeight, room = 1070; // usable height of the first A4 page, in CSS pixels
  if (height > room && height <= room * 1.18) { const z = room / height; page.style.zoom = z; page.style.width = 794 / z + 'px'; page.style.setProperty('min-height', `calc(284mm / ${z})`, 'important'); }
  else page.style.removeProperty('min-height');
}
function printPdf(kind, doc, paidPence) {
  const frame = Object.assign(document.createElement('iframe'), {title: 'Print'}); frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(frame);
  const w = frame.contentWindow;
  w.document.open();
  w.document.write(`<!doctype html><html><head><title>${esc(doc.number || kind)} – ${esc(doc.customer?.name || '')}</title><style>@page{size:A4;margin:14mm 0 12mm}@page:first{margin-top:0}html,body{margin:0}.doc-page{min-height:284mm!important;padding-bottom:0!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${docHtml(kind, doc, {logo: location.origin + LOGO, paidPence})}</body></html>`);
  w.document.close();
  const go = () => { fitOnePage(w.document); w.focus(); w.print(); setTimeout(() => frame.remove(), 60000); };
  const img = w.document.querySelector('img'); if (img && !img.complete) img.onload = img.onerror = go; else setTimeout(go, 150);
}
const waPhone = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '44' + d.slice(1); return d; };
export const whatsappLink = (phone, text) => `https://wa.me/${waPhone(phone)}?text=${encodeURIComponent(text)}`;
const download = (blob, name) => { const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

function Shell({title, eyebrow, onClose, children, className = ''}) {
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose(); }; document.addEventListener('keydown', k); const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.removeEventListener('keydown', k); document.body.style.overflow = o; }; }, [onClose]);
  return createPortal(<div className="doc-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className={'doc-shell ' + className} role="dialog" aria-modal="true" aria-label={title}>
      <header className="doc-shell-head"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
      {children}
    </section>
  </div>, document.body);
}

/** Scaled live page. */
function Paper({kind, doc, paidPence, scale: maxScale = 0.62}) {
  const ref = useRef(null), box = useRef(null), [h, setH] = useState(1123), [scale, setScale] = useState(maxScale);
  useEffect(() => {
    const parent = box.current?.parentElement; if (!parent) return;
    const fit = () => { const cs = getComputedStyle(parent); const w = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4; setScale(Math.max(0.3, Math.min(maxScale, w / 794))); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(parent); return () => ro.disconnect();
  }, [maxScale]);
  const html = useMemo(() => docHtml(kind, doc, {paidPence}), [kind, doc, paidPence]);
  useEffect(() => { setH(Math.max(1123, ref.current?.firstElementChild?.scrollHeight || 1123)); }, [html]);
  return <div className="doc-paper-wrap" ref={box} style={{width: 794 * scale, height: h * scale}}><div className="doc-paper" style={{transform: `scale(${scale})`}} ref={ref} dangerouslySetInnerHTML={{__html: html}} /></div>;
}

/** Share and export a saved (or just edited) document. */
export function ShareBar({kind, doc, record, paidPence = 0, compact = false}) {
  const notify = useToast(), [busy, setBusy] = useState('');
  const text = docText(kind, doc), name = `${doc.number || kind}-${(doc.customer?.name || 'customer').replace(/[^\w]+/g, '-')}`;
  const phone = doc.customer?.phone || record?.phone, email = doc.customer?.email || record?.email;
  async function image(share) {
    setBusy('image');
    try {
      const blob = await toPng(kind, doc, paidPence), file = new File([blob], name + '.png', {type: 'image/png'});
      if (share && navigator.canShare?.({files: [file]})) await navigator.share({files: [file], title: doc.number, text: `${kind === 'quote' ? 'Quote' : 'Invoice'} ${doc.number}`});
      else download(blob, name + '.png');
    } catch (e) { if (e?.name !== 'AbortError') notify('Could not create the image: ' + (e.message || e), 'error'); }
    finally { setBusy(''); }
  }
  async function copy() { try { await navigator.clipboard.writeText(text); notify('Message copied. Paste it into WhatsApp, SMS or email.'); } catch { notify('Copy failed. Select the text and copy it.', 'error'); } }
  const subject = `${kind === 'quote' ? 'Your cleaning quote' : 'Invoice'} ${doc.number} – ${company.name}`;
  return <div className={'doc-share' + (compact ? ' compact' : '')}>
    <button type="button" className="button secondary" onClick={() => printPdf(kind, doc, paidPence)}><Printer size={16} />PDF / print</button>
    <button type="button" className="button secondary" disabled={!!busy} onClick={() => image(false)}><ImageIcon size={16} />{busy ? 'Creating…' : 'Image'}</button>
    {typeof navigator !== 'undefined' && navigator.canShare && <button type="button" className="button secondary" disabled={!!busy} onClick={() => image(true)}><Share2 size={16} />Share image</button>}
    <a className="button secondary wa" href={whatsappLink(phone, text)} target="_blank" rel="noreferrer" aria-disabled={!phone} onClick={e => { if (!phone) { e.preventDefault(); notify('Add the customer phone number first.', 'error'); } }}><MessageCircle size={16} />WhatsApp</a>
    <EmailButton to={email || ''} subject={subject} body={text + '\n\n(Please find the PDF attached.)'} />
    <button type="button" className="button secondary" onClick={copy}><Copy size={16} />Copy text</button>
  </div>;
}

/** Read-only view of a saved quote or invoice with all export options. */
export function DocumentPreview({kind, record, onClose, onEdit}) {
  const doc = kind === 'quote' ? record.quoteDoc : record.invoiceDoc;
  if (!doc) return null;
  const paid = kind === 'invoice' ? Number(record.amountPaidPence) || 0 : 0;
  return <Shell title={`${kind === 'quote' ? 'Quote' : 'Invoice'} ${doc.number} · ${doc.customer?.name || record.name || ''}`} eyebrow={kind === 'quote' ? 'QUOTE PREVIEW' : 'INVOICE PREVIEW'} onClose={onClose} className="preview">
    <div className="doc-preview-bar"><ShareBar kind={kind} doc={doc} record={record} paidPence={paid} />{onEdit && <button type="button" className="button" onClick={onEdit}><Pencil size={16} />Edit</button>}</div>
    <div className="doc-preview-body"><Paper kind={kind} doc={doc} paidPence={paid} scale={1} /></div>
  </Shell>;
}

function Money({value, onChange, label}) {
  return <span className="doc-money"><span>£</span><input inputMode="decimal" aria-label={label} value={value} onChange={e => onChange(num(e.target.value))} placeholder="0.00" /></span>;
}

/**
 * Build or edit a quote (on a lead) or an invoice (on a booking or job).
 * Saving a quote can also mark the lead as Quote Sent and set the chase date.
 */
export function DocumentBuilder({kind, record, state, user, perform, busy, onClose}) {
  const notify = useToast(), isQuote = kind === 'quote';
  const [f, setF] = useState(() => draftDoc(kind, record, state)), [tab, setTab] = useState('edit');
  const doc = useMemo(() => fromForm(f), [f]), totals = docTotals(doc);
  const paid = isQuote ? 0 : Number(record.amountPaidPence) || 0;
  const set = (k, v) => setF(x => ({...x, [k]: v}));
  // Changing the date moves an automatic number to that day (a number typed by hand is kept).
  const setDate = v => setF(x => ({...x, issuedAt: v, number: v && x.number === nextNumber(kind, state, x.issuedAt, record.id) ? nextNumber(kind, state, v, record.id) : x.number}));
  const setC = (k, v) => setF(x => ({...x, customer: {...x.customer, [k]: v}}));
  const setItem = (id, k, v) => setF(x => ({...x, items: x.items.map(i => i.id === id ? {...i, [k]: v} : i)}));
  const setAdj = (id, k, v) => setF(x => ({...x, adjustments: x.adjustments.map(a => a.id === id ? {...a, [k]: v} : a)}));
  const services = (state.services || []).filter(s => s.active !== false);
  const isJob = record.collection === 'jobs';
  const canFinance = has(user, 'finance.edit');
  const payDefault = paymentDefault(state);

  async function save(markSent) {
    if (!doc.items.length) { notify('Add at least one item.', 'error'); return; }
    if (!doc.customer.name) { notify('Add the customer name.', 'error'); return; }
    const out = {...doc, status: markSent && doc.status === 'Draft' ? 'Sent' : doc.status};
    const body = {[isQuote ? 'quoteDoc' : 'invoiceDoc']: out, version: record.version};
    if (isQuote && markSent && !isJob) Object.assign(body, {quoteSentAt: ukToday(), ...(['New', 'Contacted', 'Follow-up', 'Quote Sent'].includes(record.leadStatus || 'New') ? {leadStatus: 'Quote Sent', followupDate: record.followupDate && record.followupDate > ukToday() ? record.followupDate : plus(ukToday(), 2)} : {})});
    if (!isQuote && (isJob ? canFinance : has(user, 'quotes.manage') || canFinance)) body.quotePence = totals.total;
    const url = (isJob ? '/operations/jobs/' : '/records/enquiries/') + record.id;
    const ok = await perform(() => api(url, {method: 'PATCH', body}), `${isQuote ? 'Quote' : 'Invoice'} ${doc.number} saved${markSent ? ' and marked as sent' : ''}.`);
    if (ok) onClose();
  }
  async function savePayment() {
    const body = {name: 'Invoice payment details', category: 'settings', key: PAYMENT_KEY, body: f.payment};
    await perform(() => api('/records/templates' + (payDefault ? '/' + payDefault.id : ''), {method: payDefault ? 'PATCH' : 'POST', body: payDefault ? {...body, version: payDefault.version} : body}), 'Payment details saved for future invoices.');
  }

  return <Shell title={`${isQuote ? 'Quote' : 'Invoice'} for ${record.name || record.customer || 'customer'}`} eyebrow={isQuote ? 'PREPARE QUOTE' : record.quoteDoc && !record.invoiceDoc ? 'CONVERT QUOTE TO INVOICE' : 'INVOICE'} onClose={onClose}>
    <div className="doc-tabs" role="tablist"><button role="tab" aria-selected={tab === 'edit'} className={tab === 'edit' ? 'selected' : ''} onClick={() => setTab('edit')}><Pencil size={15} />Edit</button><button role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'selected' : ''} onClick={() => setTab('preview')}><FileText size={15} />Preview</button></div>
    <div className={'doc-studio show-' + tab}>
      <div className="doc-form">
        <section className="doc-card"><h3>Details</h3>
          <div className="doc-grid">
            <label><span>{isQuote ? 'Quote number' : 'Invoice number'}</span><input value={f.number} onChange={e => set('number', e.target.value)} /></label>
            <label><span>Status</span><select value={f.status} onChange={e => set('status', e.target.value)}>{(isQuote ? quoteStatuses : invoiceStatuses).map(s => <option key={s}>{s}</option>)}</select></label>
            <label><span>{isQuote ? 'Quote date' : 'Invoice date'}</span><input type="date" value={f.issuedAt} onChange={e => setDate(e.target.value)} /></label>
            <label><span>{isQuote ? 'Start date' : 'Service date'}</span><input type="date" value={f.serviceDate || ''} onChange={e => set('serviceDate', e.target.value)} /></label>
            <label><span>Billing</span><select value={f.billing || ''} onChange={e => set('billing', e.target.value)}>{billingOptions.map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select></label>
            {isQuote ? <label><span>Valid until</span><input type="date" value={f.validUntil} onChange={e => set('validUntil', e.target.value)} /></label>
              : <label><span>Payment</span><select value={f.paymentTerm || (f.dueDate ? 'Due by date' : 'Due on completion')} onChange={e => set('paymentTerm', e.target.value)}>{paymentTerms.map(p => <option key={p}>{p}</option>)}</select></label>}
            {!isQuote && (f.paymentTerm || (f.dueDate ? 'Due by date' : '')) === 'Due by date' && <label><span>Due date</span><input type="date" value={f.dueDate} onChange={e => set('dueDate', e.target.value)} /></label>}
            <label className="span-2"><span>Title (optional)</span><input value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. 1-bedroom flat move-in clean" /></label>
          </div>
        </section>
        <section className="doc-card"><h3>Customer</h3>
          <div className="doc-grid">
            <label><span>Name</span><input value={f.customer.name} onChange={e => setC('name', e.target.value)} /></label>
            <label><span>Phone</span><input value={f.customer.phone} onChange={e => setC('phone', e.target.value)} /></label>
            <label className="span-2"><span>Email</span><input type="email" value={f.customer.email} onChange={e => setC('email', e.target.value)} /></label>
            <label className="span-2"><span>Address</span><textarea rows={3} value={f.customer.address} onChange={e => setC('address', e.target.value)} /></label>
          </div>
        </section>
        <section className="doc-card"><h3>Items</h3>
          <div className="doc-items">
            <div className="doc-priceby" role="radiogroup" aria-label="Price by">{[['item', 'Price per item'], ['hour', 'Price by the hour']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={(f.priceBy || 'item') === v} className={(f.priceBy || 'item') === v ? 'on' : ''} onClick={() => set('priceBy', v)}>{l}</button>)}</div>
            {f.priceBy === 'hour' && <div className="doc-visits">
              <label><span>How often</span><select value={f.visitPattern || ''} onChange={e => set('visitPattern', e.target.value)}><option value="">Not set</option>{visitPatterns.map(p => <option key={p} value={p}>{p === 'Specific days' ? 'Specific days each week' : p}</option>)}</select></label>
              <label><span>Hours each visit</span><input inputMode="decimal" value={f.visitHours ?? ''} onChange={e => set('visitHours', e.target.value.replace(/[^\d.]/g, ''))} placeholder="e.g. 3" /></label>
              <label><span>Start time</span><input type="time" value={f.startTime || ''} onChange={e => set('startTime', e.target.value)} /></label>
              {f.visitPattern !== 'Daily' && <div className="doc-days"><span>Days</span><div role="group" aria-label="Visit days">{weekDays.map(d => { const on = (f.visitDays || []).includes(d); return <button key={d} type="button" aria-pressed={on} className={on ? 'on' : ''} onClick={() => set('visitDays', on ? f.visitDays.filter(x => x !== d) : [...(f.visitDays || []), d])}>{d}</button>; })}</div></div>}
              {visitLine(fromForm(f)) && <p className="doc-visits-sum">{visitLine(fromForm(f))}</p>}
            </div>}
            <div className="doc-item head"><span>Item</span><span>{f.priceBy === 'hour' ? 'Hours' : 'Qty'}</span><span>{f.priceBy === 'hour' ? 'Rate' : 'Unit'}</span><span>Total</span><span /></div>
            {f.items.map(i => { const line = Math.round((Number(i.qty) || 0) * (Number(i.unit) || 0) * 100); return <div className="doc-item" key={i.id}>
              <span className="doc-item-name"><input value={i.name} onChange={e => setItem(i.id, 'name', e.target.value)} placeholder="Service or item" aria-label="Item" /><input className="sub" value={i.details} onChange={e => setItem(i.id, 'details', e.target.value)} placeholder="Details, e.g. add-ons: oven, fridge" aria-label="Item details" /></span>
              <input inputMode="decimal" aria-label="Quantity" value={i.qty} onChange={e => setItem(i.id, 'qty', num(e.target.value))} />
              <Money label="Unit price" value={i.unit} onChange={v => setItem(i.id, 'unit', v)} />
              <strong>{money(line)}</strong>
              <button type="button" className="icon-button" aria-label="Remove item" onClick={() => setF(x => ({...x, items: x.items.filter(y => y.id !== i.id)}))}><Trash2 size={16} /></button>
            </div>; })}
          </div>
          <div className="doc-add">
            <select aria-label="Add from catalogue" value="" onChange={e => { const s = services.find(x => x.id === e.target.value); if (s) setF(x => ({...x, items: [...x.items, {id: uid(), name: s.name, details: '', qty: '1', unit: s.startingPricePence ? shortMoney(s.startingPricePence) : ''}]})); }}>
              <option value="">+ Add from catalogue…</option>{services.map(s => <option key={s.id} value={s.id}>{s.name}{s.startingPricePence ? ' · from ' + money(s.startingPricePence) : ''}</option>)}
            </select>
            <button type="button" className="button secondary" onClick={() => setF(x => ({...x, items: [...x.items, {id: uid(), name: '', details: '', qty: '1', unit: ''}]}))}><Plus size={15} />Custom line</button>
          </div>
        </section>
        <section className="doc-card"><h3>Discounts, charges & VAT</h3>
          {f.adjustments.map(a => <div className="doc-adj" key={a.id}>
            <select aria-label="Type" value={a.kind} onChange={e => setAdj(a.id, 'kind', e.target.value)}><option value="discount">Discount</option><option value="charge">Charge / tax</option></select>
            <input aria-label="Label" value={a.label} onChange={e => setAdj(a.id, 'label', e.target.value)} placeholder={a.kind === 'discount' ? 'e.g. Year-end offer' : 'e.g. Travel, congestion charge'} />
            <select aria-label="Percent or amount" value={a.mode} onChange={e => setAdj(a.id, 'mode', e.target.value)}><option value="percent">%</option><option value="amount">£</option></select>
            <input inputMode="decimal" aria-label="Value" value={a.value} onChange={e => setAdj(a.id, 'value', num(e.target.value))} />
            <button type="button" className="icon-button" aria-label="Remove" onClick={() => setF(x => ({...x, adjustments: x.adjustments.filter(y => y.id !== a.id)}))}><Trash2 size={16} /></button>
          </div>)}
          <div className="doc-add">
            <button type="button" className="button secondary" onClick={() => setF(x => ({...x, adjustments: [...x.adjustments, {id: uid(), kind: 'discount', label: '', mode: 'percent', value: '5'}]}))}><Minus size={15} />Add discount</button>
            <button type="button" className="button secondary" onClick={() => setF(x => ({...x, adjustments: [...x.adjustments, {id: uid(), kind: 'charge', label: '', mode: 'amount', value: ''}]}))}><Plus size={15} />Add charge or tax</button>
            <label className="doc-vat"><input type="checkbox" checked={f.vat.on} onChange={e => set('vat', {...f.vat, on: e.target.checked})} /><span>Add VAT</span>{f.vat.on && <><input inputMode="decimal" aria-label="VAT rate" value={f.vat.rate} onChange={e => set('vat', {...f.vat, rate: num(e.target.value)})} />%</>}</label>
          </div>
          <dl className="doc-totals"><div><dt>Subtotal</dt><dd>{money(totals.subtotal)}</dd></div>{totals.adjustments.map(a => <div key={a.id}><dt>{a.label || (a.kind === 'discount' ? 'Discount' : 'Charge')}</dt><dd>{a.amountPence < 0 ? '−' : '+'}{money(Math.abs(a.amountPence))}</dd></div>)}{totals.vat > 0 && <div><dt>VAT</dt><dd>{money(totals.vat)}</dd></div>}{paid > 0 && <div><dt>Paid</dt><dd>−{money(paid)}</dd></div>}<div className="grand"><dt>{isQuote ? 'Total' : 'Balance due'}</dt><dd>{money(totals.total - paid)}</dd></div></dl>
        </section>
        <section className="doc-card"><h3>{isQuote ? 'What the customer sees' : 'Notes & payment'}</h3>
          <div className="doc-grid">
            <label className="span-2"><span>Message opening (WhatsApp / email)</span><textarea rows={2} value={f.intro} onChange={e => set('intro', e.target.value)} /></label>
            {<label className="span-2"><span className="doc-label-row">What's included (one per line)<StandardInsert state={state} purpose="included" value={f.included} onInsert={v => set('included', v)} /></span><textarea rows={6} value={f.included} onChange={e => set('included', e.target.value)} /></label>}
            {isQuote && <label className="span-2"><span className="doc-label-row">Optional extras<StandardInsert state={state} purpose="extras" value={f.extras} inline onInsert={v => set('extras', v)} /></span><input value={f.extras} onChange={e => set('extras', e.target.value)} placeholder="e.g. Oven deep clean £35, fridge/freezer £25" /></label>}
            {!isQuote && <label className="span-2"><span className="doc-label-row">Payment details (leave empty to use the company bank account)<button type="button" className="text-link" disabled={busy || !f.payment.trim()} onClick={savePayment}>Save as default</button></span><textarea rows={4} value={f.payment} onChange={e => set('payment', e.target.value)} placeholder={bankDetails.map(([k, v]) => `${k}: ${v}`).join('\n')} /></label>}
            <label className="span-2"><span className="doc-label-row">Notes<StandardInsert state={state} purpose="notes" value={f.notes} onInsert={v => set('notes', v)} /></span><textarea rows={2} value={f.notes} onChange={e => set('notes', e.target.value)} /></label>
            {isQuote && <label className="doc-check span-2"><input type="checkbox" checked={f.signature !== false} onChange={e => set('signature', e.target.checked)} /><span>Show the customer acceptance (signature, name, date) section</span></label>}
            <label className="span-2"><span className="doc-label-row">Terms / small print<StandardInsert state={state} purpose="terms" value={f.terms} onInsert={v => set('terms', v)} /></span><textarea rows={2} value={f.terms} onChange={e => set('terms', e.target.value)} /></label>
          </div>
        </section>
      </div>
      <aside className="doc-live">
        <div className="doc-live-head"><span><FileText size={15} />Live preview</span><strong>{money(totals.total - paid)}</strong></div>
        <div className="doc-live-scroll"><Paper kind={kind} doc={doc} paidPence={paid} scale={0.6} /></div>
        <ShareBar kind={kind} doc={doc} record={record} paidPence={paid} compact />
      </aside>
    </div>
    <footer className="doc-foot">
      <span className="muted">{doc.items.length} item{doc.items.length === 1 ? '' : 's'} · {isQuote ? 'Total' : 'Balance due'} <strong>{money(totals.total - paid)}</strong></span>
      <div><button type="button" className="button secondary" onClick={onClose}>Cancel</button>
        <button type="button" className="button secondary" disabled={busy} onClick={() => save(false)}><Check size={16} />Save {isQuote ? 'draft' : 'invoice'}</button>
        <button type="button" className="button" disabled={busy} onClick={() => save(true)}><Send size={16} />Save & mark sent</button></div>
    </footer>
  </Shell>;
}
