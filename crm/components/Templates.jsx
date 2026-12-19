'use client';
// Ready-made customer and team messages. Pick a template, fill it from a lead or job (or type),
// see the finished message live, then copy it or open WhatsApp or email. Templates can be edited and saved.
import {useMemo, useState} from 'react';
import {CalendarCheck, Check, ClipboardCopy, CopyPlus, FileText, Mail, MessageCircle, Pencil, PhoneCall, Plus, ReceiptText, RotateCcw, Search, Sparkles, Star, Trash2, UserRound, Users} from 'lucide-react';
import {Dialog} from './LeadDialogs';
import {api} from '../lib/api';
import {has} from '../lib/permissions.mjs';
import {clockTime, company, docTotals, lines, money, visitParts} from '../lib/documents.mjs';
import {rowsForOperations} from '../lib/operations.mjs';
import {useToast} from './Toaster';
import {EmailButton, whatsappLink} from './Documents';

export const builtInTemplates = [
  {key: 'first-followup', category: 'Follow-up', name: 'First reply: ask for details', body: `Hi {customer}, it's {staff} from Coreserve Facilities Group!

Thank you for your enquiry about {service} for your {property}. Before we send your final quote, could you please confirm:

1. 🛁 How many bathrooms / toilets are there?
2. 🍳 How many kitchens?
3. 🧶 Are there any carpeted rooms? If so, how many?

Also, which date this week would suit you? We'll send your best quote straight away!`},
  {key: 'quotation', category: 'Quote', name: 'Quotation', body: `Hi {customer}, thanks for the details!

{opening}

🧹 {service} – {price}
{offer}

What's included:
{included}

Also included, at no extra cost:
🧴 All cleaning solutions and products
🧹 All equipment
🚗 Travel
No hidden charges.

Optional extras: {extras}

Which day suits you better, {dates}? Just let us know your preferred time (9am–7pm), and we'll lock it in!

Kind regards,
Coreserve Facilities Group`},
  {key: 'quote-chase', category: 'Follow-up', name: 'Quote follow-up', body: `Hi {customer}, it's {staff} from Coreserve Facilities Group.

Just checking you received our quote for {service} ({price}). We still have availability on {dates}, so let us know and we'll lock in your slot.

Any questions at all, just reply here. 😊`},
  {key: 'booking-confirmation', category: 'Booking', name: 'Booking confirmation', body: `Hi {customer},

Thank you for choosing Coreserve | Coreserve Facilities Group

✅ Your Cleaning Booking is Confirmed!

📅 Date: {date}
🕛 Time: {time}
📍 Address: {address}

Cleaning Services Booked:

{services}
• All cleaning products and equipment included

💷 Total Quoted Price: {price}
{breakdown}

Our professional cleaning team will arrive at the scheduled time.

Thank you for booking with us!

Coreserve Facilities Group
📞 ${company.phone}`},
  {key: 'reminder', category: 'Booking', name: 'Reminder the day before', body: `Hi {customer}, a quick reminder from Coreserve Facilities Group 👋

Your clean is booked for tomorrow:
📅 {date}
🕛 {time}
📍 {address}

Please make sure we can get in (keys, codes or someone home) and that parking is available nearby. If anything has changed, just reply here.

See you tomorrow!`},
  {key: 'job-sheet', category: 'Team', name: 'Job sheet for the cleaner', body: `📋 JOB SHEET – {CUSTOMER}

📅 Date: {date}
🕛 Time: {time}
📍 Address: {address}
📞 Customer: {phone}

🏠 Property: {property}
🛁 Bathrooms: {bathrooms}
🍳 Kitchens: {kitchens}
🧶 Carpets: {carpets}

✅ Services Booked:
{services}

❌ NOT included: {notIncluded}

💳 Payment: {payment}

⚠️ Notes:
{notes}`},
  {key: 'job-sheet-regular', category: 'Team', name: 'Job sheet – regular cleaning', body: `📋 JOB SHEET – {CUSTOMER}

📅 Date: {date}
🕛 Time: {time}
📍 Address: {address}
📞 Customer: {phone}

🏠 Property: {property}
🛁 Bathrooms: {bathrooms}
🍳 Kitchens: {kitchens}

✅ Services Booked:
{regularServices}

💳 Payment: {billing}

NOTE: {notes}`},
  {key: 'payment-request', category: 'Payment', name: 'Invoice / payment request', body: `Hi {customer},

Thank you for choosing Coreserve Facilities Group. Your invoice {invoiceNumber} for {price} is attached.

Payment is due by {due}.
{paymentDetails}

Please use {invoiceNumber} as the payment reference. Any questions, just reply here.

Kind regards,
Coreserve Facilities Group`},
  {key: 'review-request', category: 'After the job', name: 'Review request', body: `Hi {customer}, thank you for choosing Coreserve Facilities Group! 🙏

We hope you're happy with your {service}. If you have a minute, a quick Google review would really help our team:
⭐ {reviewLink}

If anything wasn't right, please tell us first and we'll put it right.`},
];

const labels = {regularServices: 'Services with visit days and hours', billing: 'Payment frequency, e.g. Weekly', customer: 'Customer first name', CUSTOMER: 'Customer name (capitals)', staff: 'Your name', service: 'Service', property: 'Property', date: 'Date', time: 'Time', address: 'Address', phone: 'Customer phone', price: 'Price', offer: 'Offer line', opening: 'Opening line', included: "What's included", extras: 'Optional extras', dates: 'Dates offered', services: 'Services booked', breakdown: 'Price breakdown', bathrooms: 'Bathrooms', kitchens: 'Kitchens', carpets: 'Carpets', notIncluded: 'Not included', payment: 'Payment', notes: 'Notes for the team', invoiceNumber: 'Invoice number', due: 'Due date', paymentDetails: 'Payment details', reviewLink: 'Review link'};
const multi = ['included', 'regularServices', 'services', 'notes', 'address', 'breakdown', 'paymentDetails'];
const fieldsOf = body => [...new Set([...body.matchAll(/\{(\w+)\}/g)].map(m => m[1]))];
const dayDate = s => s ? new Intl.DateTimeFormat('en-GB', {weekday: 'long', day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z')).replace(',', '') : '';
const niceTime = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, '0')}${h < 12 ? 'AM' : 'PM'}`; };

/** Values a lead or job can fill in. Anything missing stays blank for typing. */
function autofill(r, state, user) {
  const q = r.invoiceDoc || r.quoteDoc, t = q ? docTotals(q) : null, total = t ? t.total : Number(r.quotePence) || 0;
  const disc = q?.adjustments?.find(a => a.kind === 'discount');
  const svc = q?.items?.length ? q.items.map(i => i.name + (i.details ? ` (${i.details})` : '')) : String(r.service || '').split(',').map(s => s.trim()).filter(Boolean);
  const cleaner = (state.cleaners || []).find(c => c.id === r.cleanerProfileId)?.name || (state.team || []).find(m => m.id === r.cleaner)?.name;
  const inv = r.invoiceDoc;
  return {
    customer: String(r.name || r.customer || '').trim().split(/\s+/)[0] || '', CUSTOMER: String(r.name || r.customer || '').trim().split(/\s+/)[0]?.toUpperCase() || '',
    staff: String(user?.name || '').split(' ')[0], service: q?.title || String(r.service || '').split(',')[0].trim(),
    property: [r.bedrooms ? `${r.bedrooms}-bedroom` : '', (r.propertyType || '').toLowerCase()].filter(Boolean).join(' ') || 'property',
    date: dayDate(r.date || r.preferredDate), time: niceTime(r.time) || clockTime(q?.startTime).replace(' ', ''), address: [r.address, r.postcode].filter(Boolean).join('\n'), phone: r.phone || '',
    price: total ? money(total) : '', offer: disc && t ? `🎁 ${disc.label || 'Special offer'}: ${disc.mode === 'percent' ? disc.value + '% off' : money(disc.value) + ' off'} – now just ${money(t.total)}!` : '',
    opening: '', included: lines(q?.included).map(l => '✅ ' + l).join('\n'), extras: q?.extras || '', dates: '',
    services: svc.map(s => '• ' + s).join('\n'), breakdown: '', bathrooms: r.bathrooms ? String(r.bathrooms) : '', kitchens: '1', carpets: '',
    notIncluded: 'oven interior and appliance interiors. If the customer asks, quote them as extras.', payment: 'IN FULL on completion. Collect on the day',
    notes: r.notes || r.details || '', cleaner: cleaner || '', invoiceNumber: inv?.number || '', due: inv?.dueDate ? dayDate(inv.dueDate) : '', paymentDetails: inv?.payment || '',
    reviewLink: 'https://maps.app.goo.gl/xuwAu8BiZMDzqVoL6',
    // Regular work: each service with its visit days, hours and first visit, from an hourly quote or invoice.
    regularServices: (() => { const v = visitParts(q || {}); const day = s => s ? new Intl.DateTimeFormat('en-GB', {weekday: 'long', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z')) : ''; const first = [day(q?.serviceDate || r.date || r.preferredDate), clockTime(q?.startTime) || niceTime(r.time)].filter(Boolean).join(' ');
      const hours = Number(q?.visitHours) ? `${q.visitHours} Hours Each Day` : '';
      return svc.map(name => ['• ' + name, v.days, hours, first && 'Starting from ' + first].filter(Boolean).join('\n')).join('\n\n'); })(),
    billing: q?.billing || '',
  };
}
/** Fill a template. A line that held only an empty field is dropped, so optional lines disappear cleanly. */
export function fillTemplate(body, values) {
  return body.split('\n').filter(line => { const only = line.match(/^\s*\{(\w+)\}\s*$/); return !only || String(values[only[1]] || '').trim(); })
    .map(line => line.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? '').trim() || `[${labels[k] || k}]`)).join('\n').replace(/\n{3,}/g, '\n\n');
}

const groupIcon = {'Follow-up': PhoneCall, Quote: FileText, Booking: CalendarCheck, Team: Users, Payment: ReceiptText, 'After the job': Star};

/** New template: blank, or a copy of an existing one to rename and edit. */
function NewTemplateDialog({list, groups, from, onClose, onCreate, busy}) {
  const [source, setSource] = useState(from?.key || ''), base = list.find(t => t.key === source);
  const [name, setName] = useState(from ? from.name + ' (copy)' : ''), [category, setCategory] = useState(from?.category || 'Custom');
  return <Dialog title={from ? 'Duplicate template' : 'New template'} eyebrow="MESSAGE TEMPLATES" onClose={onClose} wide={false}>
    <form className="tpl-new-form" onSubmit={e => { e.preventDefault(); if (name.trim()) onCreate({name: name.trim(), category: category.trim() || 'Custom', body: base?.body || 'Hi {customer},\n\n\n\nKind regards,\n{staff}\n' + company.name}); }}>
      <label className="field"><span>Template name <i>*</i></span><input value={name} onChange={e => setName(e.target.value)} placeholder="For example: Carpet clean quote" required autoFocus /></label>
      <label className="field"><span>Group</span><input list="tpl-groups" value={category} onChange={e => setCategory(e.target.value)} placeholder="Choose or type a new group" /><datalist id="tpl-groups">{groups.map(g => <option key={g} value={g} />)}</datalist><small>Pick a group or type a new one. It becomes a heading in the list.</small></label>
      <label className="field"><span>Start from</span><select value={source} onChange={e => { setSource(e.target.value); const t = list.find(x => x.key === e.target.value); if (t && !from) setCategory(t.category || 'Custom'); }}>
        <option value="">A blank message</option>{groups.map(g => <optgroup key={g} label={g}>{list.filter(t => (t.category || 'Custom') === g).map(t => <option key={t.key} value={t.key}>{t.name}</option>)}</optgroup>)}</select></label>
      {base && <div className="tpl-new-peek"><small>Starts with this text (you can edit it next)</small><p>{base.body.slice(0, 220)}{base.body.length > 220 ? '…' : ''}</p></div>}
      <div className="op-dialog-actions"><button className="button" disabled={busy || !name.trim()}><Check size={16} />{from ? 'Create copy and edit' : 'Create and edit'}</button><button type="button" className="button secondary" onClick={onClose}>Cancel</button></div>
    </form>
  </Dialog>;
}

const sources = [['lead', 'Leads'], ['booking', 'Bookings'], ['job', 'Jobs']];
const kindOf = r => r.collection === 'jobs' ? 'job' : r.leadStatus === 'Booked' ? 'booking' : 'lead';
const kindLabel = r => r.collection === 'jobs' ? 'Job · ' + (r.status || 'Scheduled') : r.leadStatus === 'Booked' ? 'Booking' : 'Lead · ' + (r.leadStatus || 'New');
/** Which list a template most likely needs. */
const sourceFor = c => ['Booking'].includes(c) ? 'booking' : ['Team', 'Payment', 'After the job'].includes(c) ? 'job' : 'lead';
export default function Templates({state, user, refresh}) {
  const notify = useToast(), canEdit = has(user, 'enquiries.edit');
  const saved = (state.templates || []).filter(t => !String(t.key || '').startsWith('__'));
  const list = useMemo(() => {
    const merged = builtInTemplates.map(b => { const s = saved.find(x => x.key === b.key); return s ? {...b, ...s, builtIn: true, edited: true} : {...b, builtIn: true}; });
    return [...merged, ...saved.filter(s => !builtInTemplates.some(b => b.key === s.key)).map(s => ({...s, custom: true}))];
  }, [state.templates]);
  const [active, setActive] = useState(list[0]?.key), tpl = list.find(t => t.key === active) || list[0];
  const [values, setValues] = useState(() => ({staff: String(user?.name || '').split(' ')[0]})), [recordId, setRecordId] = useState(''), [find, setFind] = useState(''), [source, setSource] = useState('');
  const [editing, setEditing] = useState(false), [draft, setDraft] = useState(''), [meta, setMeta] = useState({name: '', category: ''}), [creating, setCreating] = useState(null), [busy, setBusy] = useState(false);
  const records = useMemo(() => rowsForOperations(state).sort((a, b) => String(b.receivedAt || b.date || '').localeCompare(String(a.receivedAt || a.date || ''))), [state]);
  const suggested = sourceFor(tpl?.category), src = source || suggested;
  const counts = Object.fromEntries(sources.map(([k]) => [k, records.filter(r => kindOf(r) === k).length]));
  const matches = records.filter(r => (find || kindOf(r) === src) && [r.name, r.customer, r.ref, r.phone, r.postcode, r.service, r.email].join(' ').toLowerCase().includes(find.toLowerCase())).slice(0, find ? 40 : 8);
  const record = records.find(r => r.id === recordId);
  const body = editing ? draft : tpl?.body || '';
  const fields = fieldsOf(body), message = fillTemplate(body, values);
  const missing = fields.filter(k => !String(values[k] || '').trim());
  const filled = fields.length - missing.length;

  function pick(r) { setRecordId(r?.id || ''); setValues(r ? autofill(r, state, user) : {staff: String(user?.name || '').split(' ')[0]}); setFind(''); }
  async function act(fn, ok) { if (busy) return; setBusy(true); try { await fn(); await refresh(); notify(ok); return true; } catch (e) { notify(e.message, 'error'); return false; } finally { setBusy(false); } }
  const saveTemplate = () => act(() => {
    const data = {name: meta.name.trim() || tpl.name, category: meta.category.trim() || tpl.category || 'Custom', key: tpl.key, body: draft};
    return tpl.id ? api('/records/templates/' + tpl.id, {method: 'PATCH', body: {...data, version: tpl.version}}) : api('/records/templates', {method: 'POST', body: data});
  }, 'Template saved.').then(ok => ok && setEditing(false));
  const startEdit = (t = tpl, body = t.body) => { setDraft(body); setMeta({name: t.name, category: t.category || 'Custom'}); setEditing(true); };
  const create = data => { const key = 'custom-' + Date.now().toString(36); act(() => api('/records/templates', {method: 'POST', body: {...data, key}}), `Template “${data.name}” created. Edit the text, then save.`).then(ok => { if (ok) { setCreating(null); setActive(key); startEdit({...data, key}, data.body); } }); };
  const reset = () => act(() => api('/records/templates/' + tpl.id, {method: 'DELETE'}), tpl.custom ? 'Template deleted.' : 'Template reset to the original.').then(ok => { if (ok) { setEditing(false); if (tpl.custom) setActive(list[0].key); } });
  async function copy() { try { await navigator.clipboard.writeText(message); notify('Message copied. Paste it into WhatsApp, SMS or email.'); } catch { notify('Copy failed. Select the text and copy it.', 'error'); } }
  const phone = tpl?.category === 'Team' ? '' : values.phone || record?.phone || '';
  const groups = [...new Set(list.map(t => t.category || 'Custom'))];

  return <>
    <div className="page-heading"><div><span className="eyebrow">Customer messages</span><h1>Message templates</h1><p>Pick a message, fill it from a lead or job, check it, then copy or send. Every field stays editable.</p></div></div>
    <div className="tpl-layout">
      <nav className="tpl-list panel" aria-label="Templates">
        <div className="tpl-list-head"><div><strong>Templates</strong><small>{list.length} messages</small></div>{canEdit && <button className="button small" onClick={() => setCreating({})}><Plus size={15} />New template</button>}</div>
        {groups.map(g => { const GroupIcon = groupIcon[g] || Sparkles, items = list.filter(t => (t.category || 'Custom') === g); return <div key={g} className="tpl-group">
          <h3 className="tpl-group-label"><span><GroupIcon size={14} /></span>{g}<em>{items.length}</em></h3>
          <div className="tpl-group-items">{items.map(t => <button key={t.key} className={t.key === tpl?.key ? 'selected' : ''} aria-current={t.key === tpl?.key} onClick={() => { setActive(t.key); setEditing(false); }}>
            <span>{t.name}</span>{t.edited && <small>edited</small>}{t.custom && <small>custom</small>}
          </button>)}</div>
        </div>; })}
      </nav>

      <section className="tpl-fields panel">
        <div className="tpl-source">
          <span className="tpl-step">1</span><div><strong>Fill from a lead, booking or job</strong><small>{record ? `${record.name || record.customer} · ${record.ref || ''} · filled ${filled} of ${fields.length} fields` : 'Pick one and every field it has is filled in. The rest you can type.'}</small></div>
          {record && <button className="text-link" onClick={() => pick(null)}>Clear</button>}
        </div>
        {record ? <div className="tpl-picked"><UserRound size={16} /><span><strong>{record.name || record.customer}</strong><small>{[record.ref, record.service, record.postcode, record.date || record.preferredDate].filter(Boolean).join(' · ')}</small></span><em>{kindLabel(record)}</em><button className="button secondary small" onClick={() => setRecordId('')}>Change</button></div> : <>
        <div className="tpl-src-tabs" role="tablist">{sources.map(([k, label]) => <button key={k} role="tab" aria-selected={src === k} className={src === k ? 'selected' : ''} onClick={() => { setSource(k); setFind(''); }}>{label}<span>{counts[k]}</span>{k === suggested && <small>suggested</small>}</button>)}</div>
        <label className="op-search tpl-find"><Search size={16} /><input type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="Search name, reference, phone, email or postcode…" aria-label="Find a lead, booking or job" /></label>
        <div className="tpl-matches">{!find && <p className="tpl-matches-head">Latest {sources.find(x => x[0] === src)[1].toLowerCase()}</p>}{matches.map(r => <button key={r.id} onClick={() => pick(r)}><UserRound size={15} /><span><strong>{r.name || r.customer}</strong><small>{[r.ref, r.service, r.postcode, r.date || r.preferredDate].filter(Boolean).join(' · ')}</small></span><em>{kindLabel(r)}</em></button>)}{!matches.length && <p className="muted">{find ? 'No match.' : 'None yet.'}</p>}</div>
        </>}
        <div className="tpl-source"><span className="tpl-step">2</span><div><strong>Check the details</strong><small>{missing.length ? `${missing.length} field${missing.length === 1 ? '' : 's'} still empty` : 'All fields filled'}</small></div></div>
        <div className="tpl-inputs">{fields.map(k => <label key={k} className={!String(values[k] || '').trim() ? 'is-empty' : ''}><span>{labels[k] || k}</span>
          {multi.includes(k) ? <textarea rows={k === 'address' ? 3 : 4} value={values[k] || ''} onChange={e => setValues(v => ({...v, [k]: e.target.value}))} /> : <input value={values[k] || ''} onChange={e => setValues(v => ({...v, [k]: e.target.value}))} />}
        </label>)}</div>
      </section>

      <section className="tpl-preview">
        <div className="tpl-phone">
          <div className="tpl-phone-head"><Sparkles size={15} />{tpl?.name}</div>
          <div className="tpl-bubble">{message.split('\n').map((l, i) => <p key={i}>{!l.trim() ? '\u00a0' : l.split(/(\[[^\]]+\])/).map((part, j) => /^\[.+\]$/.test(part) ? <mark key={j}>{part}</mark> : part) || ' '}</p>)}</div>
        </div>
        <div className="tpl-actions">
          <button className="button" onClick={copy}><ClipboardCopy size={16} />Copy message</button>
          <a className="button secondary wa" href={whatsappLink(phone, message)} target="_blank" rel="noreferrer"><MessageCircle size={16} />WhatsApp{phone ? '' : ' (choose chat)'}</a>
          <EmailButton to={record?.email || values.email || ''} subject={tpl?.name + ' – ' + company.name} body={message} />
        </div>
        {canEdit && <div className="tpl-edit panel">
          {!editing ? <div className="tpl-edit-row"><span className="muted">Change the wording for everyone, or copy this one into a new template. Use {'{field}'} for parts that change.</span><span className="tpl-edit-buttons"><button className="button secondary" onClick={() => startEdit()}><Pencil size={15} />Edit template</button><button className="button secondary" onClick={() => setCreating({from: tpl})}><CopyPlus size={15} />Duplicate</button></span></div>
            : <>
              <div className="tpl-meta"><label className="field"><span>Name</span><input value={meta.name} onChange={e => setMeta(m => ({...m, name: e.target.value}))} /></label><label className="field"><span>Group</span><input list="tpl-groups-edit" value={meta.category} onChange={e => setMeta(m => ({...m, category: e.target.value}))} /><datalist id="tpl-groups-edit">{groups.map(g => <option key={g} value={g} />)}</datalist></label></div>
              <label className="tpl-body"><span>Template text</span><textarea rows={14} value={draft} onChange={e => setDraft(e.target.value)} /></label>
              <p className="muted small">Fields: {Object.entries(labels).map(([k]) => `{${k}}`).join(' ')}</p>
              <div className="tpl-edit-row"><button className="button" disabled={busy || !draft.trim()} onClick={saveTemplate}><Check size={15} />Save template</button><button className="button secondary" onClick={() => setEditing(false)}>Cancel</button>
                {tpl.id && <button className="text-link danger" disabled={busy} onClick={reset}>{tpl.custom ? <><Trash2 size={14} />Delete</> : <><RotateCcw size={14} />Reset to original</>}</button>}</div>
            </>}
        </div>}
      </section>
    </div>
    {creating && <NewTemplateDialog list={list} groups={groups} from={creating.from} busy={busy} onClose={() => setCreating(null)} onCreate={create} />}
  </>;
}
