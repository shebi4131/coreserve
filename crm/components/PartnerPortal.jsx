'use client';
// Partner portals: subcontractors see the jobs we assign them and accept or decline each one;
// contractors send us job requests and follow each one from received to completed.
import {useState} from 'react';
import Link from 'next/link';
import {Check, ClipboardList, MapPin, Send, X} from 'lucide-react';
import {api} from '../lib/api';
import {gbp, ukToday} from '../lib/operations.mjs';
import {useToast} from './Toaster';
import {OpField} from './OperationFields';
import {MultiSelect} from './SmartSelect';

const shortDate = s => s ? new Intl.DateTimeFormat('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z')) : 'Date to confirm';

function usePerform(refresh) {
  const notify = useToast(), [busy, setBusy] = useState(false);
  async function perform(action, message) {
    if (busy) return false; setBusy(true);
    try { await action(); await refresh(); notify(message); return true; }
    catch (e) { notify(e.message, 'error'); return false; }
    finally { setBusy(false); }
  }
  return [perform, busy];
}

/* ---------------- Subcontractor ---------------- */
export function SubcontractorJobs({state, user, refresh}) {
  const [perform, busy] = usePerform(refresh), [tab, setTab] = useState('offered'), [declining, setDeclining] = useState('');
  const mine = state.jobs.filter(j => j.cleaner === user.id);
  const groups = {
    offered: mine.filter(j => j.assignmentStatus === 'Offered'),
    active: mine.filter(j => j.assignmentStatus !== 'Offered' && !['Completed', 'Cancelled'].includes(j.status)),
    done: mine.filter(j => ['Completed', 'Cancelled'].includes(j.status)),
  };
  const list = [...groups[tab]].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const pay = j => j.yourPayPence ?? j.cleanerPayPence;
  const respond = (j, response, note = '') => perform(() => api(`/portal/jobs/${j.id}/respond`, {method: 'POST', body: {response, note, version: j.version}}), response === 'Accepted' ? 'Job accepted. It is now in your active jobs.' : 'Job declined. The office has been told.').then(ok => { if (ok) setDeclining(''); });
  return <>
    <div className="page-heading"><div><span className="eyebrow">SUBCONTRACTOR PORTAL</span><h1>Jobs for {user.name}</h1><p>Accept or decline each job we offer you. Accepted jobs open with the checklist and photo upload.</p></div></div>
    <div className="op-mini-stats"><div><span>Waiting for your answer</span><strong>{groups.offered.length}</strong></div><div><span>Active jobs</span><strong>{groups.active.length}</strong></div><div><span>Completed</span><strong>{groups.done.length}</strong></div>{mine.some(j => pay(j) != null) && <div><span>Pay on active jobs</span><strong>{gbp(groups.active.reduce((a, j) => a + (Number(pay(j)) || 0), 0))}</strong></div>}</div>
    <div className="op-tabs">{[['offered', 'Offered to you'], ['active', 'Active'], ['done', 'Completed']].map(([k, l]) => <button key={k} className={tab === k ? 'selected' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}<span>{groups[k].length}</span></button>)}</div>
    <div className="portal-cards">
      {list.map(j => <article className="panel padded portal-card" key={j.id}>
        <div className="portal-card-head"><div><strong>{j.title}</strong><small>{j.service}</small></div><span className="op-tag">{j.assignmentStatus === 'Offered' ? 'Offered' : j.status}</span></div>
        <p className="portal-when">{shortDate(j.date)} · {j.time}–{j.end}</p>
        <p className="portal-where"><MapPin size={15} />{[j.address, j.postcode].filter(Boolean).join(', ')}</p>
        {j.notes && <p className="muted">{j.notes}</p>}
        {pay(j) != null && <p><small className="muted">Your pay</small> <strong>{gbp(pay(j))}</strong></p>}
        <div className="op-row-actions">
          {j.assignmentStatus === 'Offered' ? (declining === j.id
            ? <form className="decline-form" onSubmit={e => { e.preventDefault(); respond(j, 'Declined', new FormData(e.currentTarget).get('note')); }}><input name="note" placeholder="Reason (optional)" aria-label="Reason for declining" autoFocus /><button className="button secondary" disabled={busy}>Confirm decline</button><button type="button" className="text-link" onClick={() => setDeclining('')}>Cancel</button></form>
            : <><button className="button" disabled={busy} onClick={() => respond(j, 'Accepted')}><Check size={16} />Accept job</button><button className="button secondary" disabled={busy} onClick={() => setDeclining(j.id)}><X size={16} />Decline</button></>)
            : <Link className="button secondary" href={'/jobs/detail/?id=' + j.id}>Open job</Link>}
        </div>
      </article>)}
      {!list.length && <div className="op-empty panel"><ClipboardList size={28} /><h3>{tab === 'offered' ? 'No jobs waiting for your answer.' : 'Nothing here yet.'}</h3><p>New jobs we assign to you appear under Offered to you.</p></div>}
    </div>
  </>;
}

/* ---------------- Contractor ---------------- */
const progress = r => r.kind === 'job'
  ? (r.status === 'Completed' ? 'Completed' : r.status === 'Cancelled' ? 'Cancelled' : `Scheduled ${shortDate(r.date)}${r.time ? ' · ' + r.time : ''}`)
  : ({'New': 'Received', 'Contacted': 'Received', 'Quote Sent': 'Quoted', 'Follow-up': 'Quoted', 'Booked': 'Booked', 'Lost': 'Closed', 'Not Interested': 'Closed'})[r.stage] || 'Received';

export function ContractorRequests({state, user}) {
  const [query, setQuery] = useState(''), requests = (state.portalRequests || []).filter(r => [r.name, r.address, r.postcode, r.service, r.ref].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a, b) => (b.receivedAt || '').localeCompare(a.receivedAt || ''));
  const all = state.portalRequests || [];
  return <>
    <div className="page-heading"><div><span className="eyebrow">CONTRACTOR PORTAL</span><h1>Your job requests</h1><p>Everything {user.name} has sent us, and where each request is now.</p></div><Link className="button" href="/portal-new"><Send size={16} />Request a job</Link></div>
    <div className="op-mini-stats"><div><span>Requests sent</span><strong>{all.length}</strong></div><div><span>Waiting / quoted</span><strong>{all.filter(r => r.kind === 'lead' && !['Booked', 'Lost', 'Not Interested'].includes(r.stage)).length}</strong></div><div><span>Scheduled</span><strong>{all.filter(r => r.kind === 'job' && !['Completed', 'Cancelled'].includes(r.status)).length}</strong></div><div><span>Completed</span><strong>{all.filter(r => r.status === 'Completed').length}</strong></div></div>
    <div className="op-toolbar"><label className="op-search"><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search site, address, postcode or reference…" aria-label="Search requests" /></label></div>
    <section className="panel op-table"><div className="table-scroll"><table><thead><tr><th>Site / customer</th><th>Work</th><th>Sent</th><th>Progress</th><th>Price</th></tr></thead><tbody>
      {requests.map(r => <tr key={r.id}>
        <td><strong>{r.name}</strong><small>{r.ref}</small><small>{[r.address, r.postcode].filter(Boolean).join(', ')}</small></td>
        <td>{r.service || 'Service to confirm'}<small>{r.preferredDate ? 'Wanted ' + shortDate(r.preferredDate) : ''}</small></td>
        <td>{r.receivedAt ? shortDate(r.receivedAt) : '—'}</td>
        <td><span className="op-tag">{progress(r)}</span></td>
        <td>{r.quotePence ? gbp(r.quotePence) : <span className="muted">To be quoted</span>}</td>
      </tr>)}
    </tbody></table></div>{!requests.length && <div className="op-empty"><ClipboardList size={28} /><h3>{all.length ? 'No match.' : 'No requests yet.'}</h3><p>Use Request a job to send us the details.</p></div>}</section>
  </>;
}

export function ContractorRequestForm({state, refresh}) {
  const [perform, busy] = usePerform(refresh), [sent, setSent] = useState(null);
  const services = (state.services || []).filter(s => s.active !== false).map(s => s.name);
  if (sent) return <section className="panel padded portal-sent"><Check size={30} /><h1>Request sent</h1><p>Reference <strong>{sent.ref}</strong>. We will be in touch with a quote and a date. You can follow it in Your job requests.</p><div className="op-row-actions"><Link className="button" href="/portal-requests">See your requests</Link><button className="button secondary" onClick={() => setSent(null)}>Send another</button></div></section>;
  return <>
    <div className="page-heading"><div><span className="eyebrow">CONTRACTOR PORTAL</span><h1>Request a job</h1><p>Send us the site and the work needed. It reaches our team straight away.</p></div></div>
    <form className="panel padded" onSubmit={e => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); let result; perform(async () => { result = await api('/portal/requests', {method: 'POST', body}); }, 'Job request sent.').then(ok => { if (ok) setSent(result); }); }}>
      <fieldset className="op-section"><legend>Site</legend><div className="op-fields">
        <OpField name="name" label="Site or customer name" required />
        <OpField name="phone" label="Site contact phone" type="tel" />
        <OpField name="address" label="Property address" required />
        <OpField name="postcode" label="Postcode" />
      </div></fieldset>
      <fieldset className="op-section"><legend>Work needed</legend><div className="op-fields">
        {services.length ? <MultiSelect name="service" label="Services" options={services} /> : <OpField name="service" label="Service" />}
        <OpField name="propertyType" label="Property type" />
        <OpField name="bedrooms" label="Bedrooms" type="number" min="0" max="100" />
        <OpField name="preferredDate" label="Preferred date" type="date" min={ukToday()} />
        <OpField name="preferredTime" label="Preferred time" options={['', 'Morning', 'Afternoon', 'Evening', 'Flexible']} />
        <OpField name="details" label="Details, access and instructions" type="textarea" />
      </div></fieldset>
      <div className="op-dialog-actions"><button className="button" disabled={busy}><Send size={16} />{busy ? 'Sending…' : 'Send request'}</button></div>
    </form>
  </>;
}
