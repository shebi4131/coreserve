'use client';
// Dialogs that move one lead through its stages: quote sent, lost (with a reason), booked (and turned into a job), deleted.
import {useEffect, useRef, useState} from 'react';
import {AlertTriangle, Check, ChevronRight, Search, Trash2, Undo2, X} from 'lucide-react';
import {api} from '../lib/api';
import {has} from '../lib/permissions.mjs';
import {customOptions, gbp, lostReasons, moneyInput, ukToday} from '../lib/operations.mjs';
import {OpField, OptionSelect} from './OperationFields';

export function Dialog({title, children, onClose, wide = true, eyebrow = 'CORESERVE OPERATIONS', centered = !wide}) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement, node = ref.current;
    node.querySelector('input,select,textarea,button:not(.icon-button)')?.focus();
    const listener = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const nodes = [...node.querySelectorAll('button,input,select,textarea,a[href]')].filter(n => !n.disabled && n.offsetParent !== null);
        if (!nodes.length) return;
        const first = nodes[0], last = nodes.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', listener);
    return () => { document.removeEventListener('keydown', listener); previous?.focus(); };
  }, []);
  return <div className={`op-backdrop${centered ? ' centered' : ''}`} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className={`op-dialog${wide ? '' : ' narrow'}`} role="dialog" aria-modal="true" aria-labelledby="op-dialog-title" ref={ref}>
      <header><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2 id="op-dialog-title">{title}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
      <div className="op-dialog-body">{children}</div>
    </section>
  </div>;
}

const today = () => ukToday();
const plusDays = n => { const d = new Date(today() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function pence(value) {
  if (value === '' || value == null) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(value))) throw Error('Enter a money amount with up to two decimal places.');
  return Math.round(Number(value) * 100);
}
const values = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
const leadName = lead => lead.name || lead.customer || 'this lead';

/** Record the quote that was sent. The lead moves to Quote Sent. */
export function QuoteDialog({lead, perform, onClose, busy}) {
  const [error, setError] = useState('');
  return <Dialog title={'Quote for ' + leadName(lead)} onClose={onClose} wide={false}>
    <LeadSummary lead={lead} />
    <form onSubmit={e => {
      const f = values(e); let quotePence;
      try { quotePence = pence(f.quote); } catch (err) { setError(err.message); return; }
      if (!quotePence) { setError('Enter the amount you quoted.'); return; }
      perform(() => api('/records/enquiries/' + lead.id, {method: 'PATCH', body: {quotePence, quoteSentAt: f.quoteSentAt, quoteNotes: f.quoteNotes, followupDate: f.followupDate, leadStatus: 'Quote Sent', version: lead.version}}), `Quote of ${gbp(quotePence)} recorded for ${leadName(lead)}.`).then(ok => { if (ok) onClose(); });
    }}>
      <div className="op-fields">
        <OpField name="quote" label="Amount quoted (£)" type="number" min="0.01" step="0.01" required value={moneyInput(lead.quotePence)} />
        <OpField name="quoteSentAt" label="Date sent" type="date" required value={lead.quoteSentAt || today()} />
        <OpField name="followupDate" label="Chase on" type="date" value={lead.followupDate || plusDays(2)} help="Shows in Follow-ups on this date." />
        <OpField name="quoteNotes" label="What the quote covers" type="textarea" value={lead.quoteNotes} />
      </div>
      {error && <p className="notice error">{error}</p>}
      <div className="op-dialog-actions"><button className="button" disabled={busy}><Check size={17} />Save quote</button><button type="button" className="button secondary" onClick={onClose}>Cancel</button></div>
    </form>
  </Dialog>;
}

/** Close a lead as Lost or Not Interested, with the reason, so the Quotes page can show why work was not won. */
export function LostDialog({lead, stage = 'Lost', state, perform, onClose, busy}) {
  return <Dialog title={`${leadName(lead)}: ${stage === 'Lost' ? 'mark as lost' : 'not interested'}`} onClose={onClose} wide={false}>
    <form onSubmit={e => { const f = values(e); perform(() => api('/records/enquiries/' + lead.id, {method: 'PATCH', body: {leadStatus: stage, lostReason: f.lostReason, lostNotes: f.lostNotes, followupDate: '', version: lead.version}}), `${leadName(lead)} moved to ${stage}.`).then(ok => { if (ok) onClose(); }); }}>
      <div className="op-fields">
        <OptionSelect name="lostReason" label="Reason" required builtIn={lostReasons} custom={customOptions(state, 'lostReasons')} value={lead.lostReason || ''} />
        <OpField name="lostNotes" label="Notes" type="textarea" value={lead.lostNotes} />
      </div>
      <div className="op-dialog-actions"><button className="button" disabled={busy}><Check size={17} />Save</button><button type="button" className="button secondary" onClick={onClose}>Cancel</button></div>
    </form>
  </Dialog>;
}

/** Book the lead: agreed price and date, then (normally) create the job straight away with a cleaner or subcontractor. */
export function BookingDialog({lead, state, user, perform, onClose, busy, clearFollowup = false}) {
  const canJob = has(user, 'jobs.create'), canPrice = has(user, 'quotes.manage') || has(user, 'finance.edit'), seePrice = has(user, 'quotes.view') || has(user, 'finance.view');
  const [createJob, setCreateJob] = useState(canJob), [error, setError] = useState('');
  const workers = [
    ...(state.cleaners || []).filter(c => !['Paused', 'Left', 'Applicant'].includes(c.cleanerStatus)).map(c => ({value: 'directory:' + c.id, label: c.name + ' · cleaner'})),
    ...(state.team || []).filter(t => t.status === 'Active' && has(t, 'jobs.view') && has(t, 'jobs.work')).map(t => ({value: t.id, label: t.name + ' · ' + t.role})),
  ];
  return <Dialog title={'Book ' + leadName(lead)} onClose={onClose}>
    <form onSubmit={e => {
      const f = values(e); let quotePence;
      try { quotePence = seePrice && canPrice ? pence(f.quote) : undefined; } catch (err) { setError(err.message); return; }
      const price = quotePence === undefined ? {} : {quotePence};
      const action = createJob
        ? () => api(`/enquiries/${lead.id}/book`, {method: 'POST', body: {date: f.date, time: f.time, end: f.end, address: f.address, postcode: f.postcode, notes: f.notes, cleaner: f.cleaner || '', ...price, ...(clearFollowup ? {followupDate: ''} : {}), version: lead.version}})
        : () => api('/records/enquiries/' + lead.id, {method: 'PATCH', body: {leadStatus: 'Booked', bookedAt: today(), preferredDate: f.date, address: f.address, postcode: f.postcode, ...price, ...(clearFollowup ? {followupDate: ''} : {}), version: lead.version}});
      perform(action, createJob ? `${leadName(lead)} booked. The job is created${f.cleaner ? ' and assigned' : ''}.` : `${leadName(lead)} marked as booked. Create the job from Bookings when ready.`).then(ok => { if (ok) onClose(); });
    }}>
      <LeadSummary lead={lead} showPrice={seePrice} />
      <p className="notice">This is the same lead moving to Booked. Its details, quote and history stay together{createJob ? ', and it becomes a job you can assign, track and take payments on' : ''}.</p>
      <fieldset className="op-section"><legend>Booking</legend><div className="op-fields">
        {seePrice && <OpField name="quote" label="Agreed price (£)" type="number" min="0" step="0.01" value={moneyInput(lead.quotePence)} disabled={!canPrice} help={lead.quotePence ? 'Quoted ' + gbp(lead.quotePence) + '. Change it if you agreed a different price.' : undefined} />}
        <OpField name="date" label="Job date" type="date" required value={lead.preferredDate && lead.preferredDate >= today() ? lead.preferredDate : today()} />
        <OpField name="time" label="Start" type="time" value="09:00" required />
        <OpField name="end" label="Finish" type="time" value="12:00" required />
        <OpField name="address" label="Property address" required value={lead.address} />
        <OpField name="postcode" label="Postcode" value={lead.postcode} />
      </div></fieldset>
      {canJob && <fieldset className="op-section"><legend>Job</legend><div className="op-fields">
        <label className="check-field"><input type="checkbox" checked={createJob} onChange={e => setCreateJob(e.target.checked)} /><span>Create the job now</span></label>
        {createJob && has(user, 'jobs.assign') && <OpField name="cleaner" label="Assign to" value={lead.cleanerProfileId ? 'directory:' + lead.cleanerProfileId : ''} options={[{value: '', label: 'Assign later'}, ...workers]} help="Subcontractor accounts get the job as an offer to accept in their portal." />}
        {createJob && <OpField name="notes" label="Instructions for the job" type="textarea" value={lead.details} />}
      </div></fieldset>}
      {error && <p className="notice error">{error}</p>}
      <div className="op-dialog-actions"><button className="button" disabled={busy}><Check size={17} />{createJob ? 'Book and create job' : 'Mark as booked'}</button><button type="button" className="button secondary" onClick={onClose}>Cancel</button></div>
    </form>
  </Dialog>;
}

export function DeleteLeadDialog({lead, perform, onClose, busy}) {
  return <Dialog title="Delete this lead?" eyebrow="" onClose={onClose} wide={false}>
    <div className="confirm-body">
      <span className="confirm-icon danger"><AlertTriangle size={24} /></span>
      <div><p><strong>{leadName(lead)}</strong>{lead.ref ? <span className="lead-id">{lead.ref}</span> : null}</p>
        <p className="muted">The lead, its quote and its notes are removed from the CRM. This cannot be undone.</p></div>
    </div>
    <div className="confirm-actions"><button type="button" className="button secondary" onClick={onClose}>Keep lead</button><button type="button" className="button danger" disabled={busy} onClick={() => perform(() => api('/records/enquiries/' + lead.id, {method: 'DELETE'}), leadName(lead) + ' deleted.').then(ok => { if (ok) onClose(); })}><Trash2 size={16} />{busy ? 'Deleting…' : 'Delete lead'}</button></div>
  </Dialog>;
}

/** The lead stage a booking goes back to (the stage it had before it was booked). Matches the server. */
export const stageBefore = r => { const s = r.stageBeforeBooking; return s && !['Booked', 'Lost', 'Not Interested'].includes(s) ? s : r.quoteDoc || r.quoteSentAt ? 'Quote Sent' : 'Contacted'; };

/** Step back one stage: a job goes back to Bookings, a booking goes back to its earlier lead stage. Nothing is deleted. */
export function RemoveStageDialog({lead, what, perform, onClose, busy, after}) {
  const job = what === 'job', target = job ? 'Bookings' : stageBefore(lead);
  const started = job && ['In progress', 'Awaiting review', 'Completed', 'Re-clean requested'].includes(lead.status);
  const run = () => perform(() => api(`/leads/${lead.id}/remove-${what}`, {method: 'POST', body: {version: lead.version}}), job ? `Job removed. ${leadName(lead)} is back in Bookings.` : `Booking removed. ${leadName(lead)} is back at ${target}.`).then(ok => { if (ok) { onClose(); after?.(); } });
  return <Dialog title={job ? 'Remove this job?' : 'Remove this booking?'} eyebrow="" onClose={onClose} wide={false}>
    <div className="confirm-body">
      <span className="confirm-icon neutral"><Undo2 size={24} /></span>
      <div><p><strong>{leadName(lead)}</strong>{lead.ref ? <span className="lead-id">{lead.ref}</span> : null}</p>
        <p className="muted">{job
          ? <>The job comes off the schedule and goes back to <strong>Bookings</strong>. Customer details, quote, invoice and price are kept; the date, time, cleaner and checklist are cleared{lead.cleaner || lead.cleanerProfileId ? ', and the cleaner is told' : ''}.</>
          : <>The booking goes back to the lead stage <strong>{target}</strong> on the pipeline. Its details, quote and notes are kept.</>}</p>
        {started && <p className="notice warning">This job has already started. Only a Superadmin can remove it.</p>}
        <p className="muted small">{job ? 'From Bookings you can remove the booking too, and then delete the lead for good.' : 'To remove it for good afterwards, delete the lead from All leads.'}</p></div>
    </div>
    <div className="confirm-actions"><button type="button" className="button secondary" onClick={onClose}>Keep {job ? 'job' : 'booking'}</button><button type="button" className="button" disabled={busy} onClick={run}><Undo2 size={16} />{busy ? 'Moving…' : `Move back to ${target}`}</button></div>
  </Dialog>;
}

/** The lead's existing details, shown at the top of quote and booking forms. */
export function LeadSummary({lead, showPrice = true}) {
  const items = [['Lead ID', lead.ref], ['Phone', lead.phone], ['Email', lead.email], ['Service', lead.service], ['Property', [lead.address, lead.postcode].filter(Boolean).join(', ')], ['Source', lead.source], ['Stage', lead.leadStatus || 'New'], ...(showPrice && lead.quotePence ? [['Quoted', gbp(lead.quotePence)]] : [])].filter(([, v]) => v);
  return <div className="lead-summary"><strong>{leadName(lead)}</strong><dl>{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>;
}

/** Choose an existing lead, for "Add a quote" and "Book a lead": customer name and lead ID, searchable. */
export function LeadPicker({title, leads, onPick, onClose, empty = 'No leads to choose from.', foot = 'booked leads are not listed', eyebrow = 'CHOOSE A LEAD', extra = null}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = leads.filter(r => [r.name, r.customer, r.ref, r.phone, r.postcode, r.service, r.address].join(' ').toLowerCase().includes(q))
    .sort((a, b) => String(b.receivedAt || '').localeCompare(String(a.receivedAt || ''))).slice(0, 60);
  return <Dialog title={title} eyebrow={eyebrow} onClose={onClose} wide={false}>
    <label className="op-search picker-search"><Search size={18} /><input type="search" autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search customer name, lead ID, phone or postcode…" aria-label="Search leads" /></label>
    <div className="lead-picker" role="listbox" aria-label="Leads">
      {list.map(r => <button key={r.id} type="button" role="option" aria-selected="false" onClick={() => onPick(r)}>
        <span className="lead-picker-main"><strong>{leadName(r)}</strong><small>{[r.service, [r.area, r.postcode].filter(Boolean).join(' ')].filter(Boolean).join(' · ') || 'Details to confirm'}</small></span>
        <span className="lead-picker-meta"><span className="lead-id">{r.ref || 'No ID'}</span><small>{r.leadStatus || 'New'}</small></span>
        <ChevronRight size={18} className="lead-picker-go" />
      </button>)}
      {!list.length && <p className="muted picker-empty">{leads.length ? 'No lead matches “' + query + '”.' : empty}</p>}
    </div>
    <p className="picker-foot muted">{leads.length} available · {foot}</p>
    {extra && <div className="picker-extra">{extra}</div>}
  </Dialog>;
}
