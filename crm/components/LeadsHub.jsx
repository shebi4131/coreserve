'use client';
import {useMemo, useState} from 'react';
import Link from 'next/link';
import {ArrowRight, BriefcaseBusiness, CalendarCheck, CalendarDays, CalendarClock, CheckCircle2, Clock3, Download, FileText, GripVertical, HandCoins, Inbox, MessageCircle, Phone, Plus, Search, XCircle} from 'lucide-react';
import {api} from '../lib/api';
import {has} from '../lib/permissions.mjs';
import {customOptions, finance, gbp, leadSources} from '../lib/operations.mjs';
import {addDays, allLeads, bookingDate, breakdown, dailySeries, followupBuckets, hasQuote, inRange, isBooked, isLost, leadDate, leadStatus, monthKey, monthLabel, openStages, pipelineStages, quoteDate, ranges, shortDate, summary, ukToday, withinRange} from '../lib/leads.mjs';
import {BookingDialog, DeleteLeadDialog, Dialog, LeadPicker, LostDialog, RemoveStageDialog, stageBefore} from './LeadDialogs';
import RowMenu from './RowMenu';
import {DocumentBuilder, DocumentPreview} from './Documents';
import {docTotals} from '../lib/documents.mjs';
import {useToast} from './Toaster';
import Pagination, {usePagination} from './Pagination';
import SortSelect, {useSort} from './SortSelect';
import {sortRows} from '../lib/sorting.mjs';
import {isRegular, visitList, weekOf, addDays as addDay} from '../lib/regular.mjs';
/** This week on a regular job, e.g. "Regular · this week 1 of 2 done". */
const regularWeek = r => { const t = ukToday(), w = weekOf(t), v = visitList(r, w, addDay(w, 6), t), done = v.filter(x => x.status === 'Done').length, plan = v.filter(x => x.status !== 'Skipped').length; return r.regular.status === 'Ended' ? 'Regular · ended' : `Regular · this week ${done} of ${plan} done`; };

const stageTone = {'New': 'new', 'Contacted': 'contacted', 'Quote Sent': 'quote', 'Follow-up': 'follow', 'Booked': 'booked', 'Lost': 'lost', 'Not Interested': 'lost', 'Completed': 'booked', 'Regular': 'booked'};
const pageCopy = {
  leads: ['LEADS & SALES', 'Leads overview', 'Where your enquiries come from, how many turn into work and what needs doing today.'],
  pipeline: ['LEADS & SALES', 'Pipeline', 'Each lead moves through these stages. Drag a card, or use Move to, when the conversation moves on.'],
  quotes: ['LEADS & SALES', 'Quotes', 'How many quotes you sent and for how much, which were won, and why the others were not.'],
  followups: ['LEADS & SALES', 'Follow-ups', 'Leads to call back, and when. Overdue first.'],
  bookings: ['LEADS & SALES', 'Bookings', 'Leads you have booked. Create the job, assign it, then track the work and payments on the job.'],
  'lead-reports': ['LEADS & SALES', 'Lead reports', 'Which sources, services and areas bring work that converts.'],
  invoices: ['SALES FLOW', 'Invoices', 'Invoices for booked work: what is paid, what is due and what is overdue. Preview, send or edit each one.'],
};
for (const k of ['quotes', 'bookings']) pageCopy[k][0] = 'SALES FLOW';

const openHref = (r, action) => r.collection === 'jobs' ? '/jobs/detail/?id=' + r.id : `/all-leads/?open=${r.id}${action ? '&action=' + action : ''}`;
const waLink = phone => { const d = String(phone || '').replace(/\D/g, ''); return d ? 'https://wa.me/' + (d.startsWith('0') ? '44' + d.slice(1) : d) : ''; };

function StageTag({status}) { return <span className={`lead-stage stage-${stageTone[status] || 'new'}`}>{status}</span>; }

function RangeSelect({range, setRange, custom = false}) {
  return <label className="op-filter lead-range"><CalendarClock size={16} /><select aria-label="Date range" value={range} onChange={e => setRange(e.target.value)}>{ranges.map(([v, l]) => <option key={v} value={v}>{l}</option>)}{custom && <option value="custom">Custom dates…</option>}</select></label>;
}
/** Pipeline columns: the lead stages, then Completed for jobs that are finished. */
const boardStages = [...pipelineStages.slice(0, pipelineStages.indexOf('Booked') + 1), 'Regular', 'Completed', ...pipelineStages.slice(pipelineStages.indexOf('Booked') + 1)];
// Regular jobs sit in Regular while visits continue and move to Completed when regular cleaning ends.
const boardStage = r => r.collection === 'jobs' && isRegular(r) ? (r.regular.status === 'Ended' ? 'Completed' : 'Regular') : r.collection === 'jobs' && r.status === 'Completed' ? 'Completed' : leadStatus(r);

function Kpis({items}) {
  return <div className="dashboard-kpis" style={{'--cols': items.length}}>
    {items.map(({label, value, note, icon: I, href, tone}) => <Link className={`dashboard-kpi tone-${tone}`} href={href} key={label}>
      <div className="kpi-top"><span>{label}</span><i><I size={19} /></i></div>
      <strong>{value}</strong><small>{note}<ArrowRight size={15} /></small>
    </Link>)}
  </div>;
}

function Panel({title, sub, action, children, className = ''}) {
  return <section className={`panel dash-panel ${className}`}>
    <div className="panel-head"><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{action}</div>
    <div className="dash-body">{children}</div>
  </section>;
}

/** Area chart of leads per day with booked leads as a line on the same scale. */
function TrendChart({rows, range}) {
  const {buckets, bucketDays} = dailySeries(rows, range);
  const max = Math.max(2, ...buckets.map(b => b.leads));
  const W = 600, H = 180, n = buckets.length, x = i => n < 2 ? W / 2 : i / (n - 1) * W, y = v => H - v / max * (H - 8);
  const line = key => buckets.map((b, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(b[key]).toFixed(1)}`).join('');
  const total = buckets.reduce((a, b) => a + b.leads, 0), booked = buckets.reduce((a, b) => a + b.booked, 0);
  const ticks = [0, Math.round(max / 2), max];
  const labelEvery = Math.max(1, Math.ceil(n / 6));
  return <div className="lead-trend">
    <div className="chart-legend"><span><i className="sw sw-1" />Leads received</span><span><i className="sw sw-line" />Booked</span><span className="muted">{total} leads · {booked} booked{bucketDays > 1 ? ' · weekly totals' : ''}</span></div>
    <div className="trend-plot">
      <div className="trend-axis">{ticks.slice().reverse().map(t => <span key={t}>{t}</span>)}</div>
      <div className="trend-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {ticks.map(t => <line key={t} x1="0" x2={W} y1={y(t)} y2={y(t)} className="grid" />)}
          <path d={`${line('leads')}L${x(n - 1)},${H}L${x(0)},${H}Z`} className="area" />
          <path d={line('leads')} className="stroke-1" vectorEffect="non-scaling-stroke" />
          <path d={line('booked')} className="stroke-2" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="trend-hits" style={{'--n': n}}>
          {buckets.map(b => <div key={b.date} className="hit" tabIndex={0} aria-label={`${shortDate(b.date)}: ${b.leads} leads, ${b.booked} booked`}>
            <span className="tip"><strong>{bucketDays > 1 ? 'Week of ' : ''}{shortDate(b.date)}</strong>{b.leads} leads<br />{b.booked} booked</span>
          </div>)}
        </div>
      </div>
    </div>
    <div className="trend-dates">{buckets.map((b, i) => <span key={b.date}>{i % labelEvery === 0 ? shortDate(b.date) : ''}</span>)}</div>
  </div>;
}

/** Horizontal funnel: one bar per stage, length = share of the largest stage. */
function StageBars({rows}) {
  const counts = pipelineStages.map(s => [s, rows.filter(r => leadStatus(r) === s).length]);
  const max = Math.max(1, ...counts.map(c => c[1]));
  return <div className="stage-bars">
    {counts.map(([s, c]) => <Link href="/pipeline" className="stage-row" key={s} title={`${s}: ${c} (${rows.length ? Math.round(c / rows.length * 100) : 0}%)`}>
      <span className="stage-name">{s}</span>
      <span className="stage-track"><span className={`stage-fill stage-${stageTone[s]}`} style={{width: `${c / max * 100}%`}} /></span>
      <strong>{c}</strong><small>{rows.length ? Math.round(c / rows.length * 100) : 0}%</small>
    </Link>)}
  </div>;
}

/** Stacked bar per group: booked (teal) then the rest (grey), with conversion %. */
function ConversionBars({groups, limit = 6}) {
  const list = groups.slice(0, limit), max = Math.max(1, ...list.map(g => g.total));
  if (!list.length) return <p className="muted">No leads in this period.</p>;
  return <div className="conv-bars">
    <div className="chart-legend"><span><i className="sw sw-2" />Booked</span><span><i className="sw sw-neutral" />Not booked yet / lost</span></div>
    {list.map(g => <div className="conv-row" key={g.name} title={`${g.name}: ${g.total} leads, ${g.booked} booked (${g.conversion}%)`}>
      <span className="conv-name">{g.name}</span>
      <span className="conv-track" style={{width: `${g.total / max * 100}%`}}>
        {g.booked > 0 && <span className="seg booked" style={{flex: g.booked}} />}
        {g.total - g.booked > 0 && <span className="seg rest" style={{flex: g.total - g.booked}} />}
      </span>
      <strong>{g.total}</strong><small>{g.conversion}% booked</small>
    </div>)}
  </div>;
}

function LeadLine({r, children}) {
  return <div className="lead-line">
    <div><Link className="text-link" href={openHref(r)}>{r.name || r.customer || 'Unnamed lead'}</Link><small>{r.service || 'Service to confirm'}{r.area || r.postcode ? ' · ' + [r.area, r.postcode].filter(Boolean).join(' ') : ''}</small></div>
    {children}
  </div>;
}

function ContactButtons({r}) {
  const wa = waLink(r.phone);
  return <>{r.phone && <a className="icon-button small" href={'tel:' + r.phone.replace(/\s/g, '')} aria-label={'Call ' + (r.name || '')} title={r.phone}><Phone size={16} /></a>}
    {wa && <a className="icon-button small" href={wa} target="_blank" rel="noopener noreferrer" aria-label={'WhatsApp ' + (r.name || '')}><MessageCircle size={16} /></a>}</>;
}


export default function LeadsHub({page, state, user, refresh}) {
  const notify = useToast(), today = ukToday(), financial = has(user, 'finance.view'), seeQuotes = financial || has(user, 'quotes.view'), canEdit = has(user, 'enquiries.edit');
  const canQuote = canEdit && has(user, 'quotes.manage'), canBook = canEdit && has(user, 'bookings.manage');
  const [range, setRange] = useState(page === 'pipeline' ? 'all' : '30'), [from, setFrom] = useState(''), [to, setTo] = useState(''), [query, setQuery] = useState(''), [source, setSource] = useState('All'), [tab, setTab] = useState('all'), [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null), [dragId, setDragId] = useState(''), [over, setOver] = useState('');
  const leads = useMemo(() => allLeads(state), [state]);
  const sources = [...new Set([...leadSources.filter(s => s !== 'Other'), ...customOptions(state, 'leadSources'), 'Other'])];
  const matches = r => (source === 'All' || (r.source || 'Other') === source) && Object.values(r).filter(v => typeof v === 'string').join(' ').toLowerCase().includes(query.toLowerCase());
  const [eyebrow, title, copy] = pageCopy[page];

  async function perform(action, message) {
    if (busy) return false; setBusy(true);
    try { await action(); await refresh(); notify(message); return true; }
    catch (e) { notify(e.message, 'error'); return false; }
    finally { setBusy(false); }
  }
  // Leads save to the lead record; once booked into a job, the follow-up date lives on the job.
  const patch = (r, changes, message) => perform(() => api((r.collection === 'jobs' ? '/operations/jobs/' : '/records/enquiries/') + r.id, {method: 'PATCH', body: {...changes, version: r.version}}), message);
  const canMove = r => r.collection !== 'jobs' && canEdit;
  /** Move one lead to another stage. Quote, booking and lost each ask for their details first. */
  function move(r, stage) {
    if (!stage || !canMove(r) || stage === leadStatus(r)) return;
    if (stage === 'Booked') { if (canBook) setDialog({type: 'book', lead: r}); else notify('Your role cannot book leads.', 'error'); return; }
    if (stage === 'Quote Sent' && canQuote && !hasQuote(r)) { setDialog({type: 'doc', kind: 'quote', lead: r}); return; }
    if (['Lost', 'Not Interested'].includes(stage)) { setDialog({type: 'lost', lead: r, stage}); return; }
    patch(r, {leadStatus: stage}, `${r.name || 'Lead'} moved to ${stage}.`);
  }
  const close = () => setDialog(null);
  /** Follow-up done: the lead moves to the stage chosen. Quote, booking and lost ask for their details first. */
  function doneChoose(r, stage, date) {
    if (stage === 'keep') return patch(r, {followupDate: ''}, 'Follow-up done.').then(ok => ok && close());
    if (stage === 'Contacted') return patch(r, {followupDate: '', leadStatus: 'Contacted'}, `Follow-up done. ${r.name || 'Lead'} moved to Contacted.`).then(ok => ok && close());
    if (stage === 'Follow-up') return patch(r, {followupDate: date, leadStatus: 'Follow-up'}, `Next follow-up set for ${shortDate(date)}.`).then(ok => ok && close());
    if (stage === 'Quote Sent') return setDialog({type: 'doc', kind: 'quote', lead: r});
    if (stage === 'Booked') return setDialog({type: 'book', lead: r, clearFollowup: true});
    setDialog({type: 'lost', lead: r, stage});
  }
  // Pickers list every lead that is not booked yet (and has not become a job).
  const openLeads = leads.filter(r => r.collection !== 'jobs' && !isBooked(r));
  const modal = dialog && <>
    {dialog.type === 'book' && <BookingDialog lead={dialog.lead} state={state} user={user} perform={perform} busy={busy} onClose={close} clearFollowup={dialog.clearFollowup} />}
    {dialog.type === 'doc' && <DocumentBuilder kind={dialog.kind} record={dialog.lead} state={state} user={user} perform={perform} busy={busy} onClose={close} />}
    {dialog.type === 'preview' && <DocumentPreview kind={dialog.kind} record={dialog.lead} onClose={close} onEdit={canQuote || has(user, 'finance.edit') ? () => setDialog({...dialog, type: 'doc'}) : null} />}
    {dialog.type === 'done' && <DoneDialog lead={dialog.lead} busy={busy} canQuote={canQuote} canBook={canBook} onClose={close} onChoose={(stage, date) => doneChoose(dialog.lead, stage, date)} />}
    {dialog.type === 'pick-invoice' && <LeadPicker title="Invoice which booking?" leads={leads.filter(r => isBooked(r) && !r.invoiceDoc)} empty="Every booking already has an invoice." foot="booked leads and jobs without an invoice" onClose={close} onPick={lead => setDialog({type: 'doc', kind: 'invoice', lead})} />}
    {dialog.type === 'lost' && <LostDialog lead={dialog.lead} stage={dialog.stage} state={state} perform={perform} busy={busy} onClose={close} />}
    {dialog.type === 'remove' && <RemoveStageDialog lead={dialog.lead} what={dialog.what} perform={perform} busy={busy} onClose={close} />}
    {dialog.type === 'delete' && <DeleteLeadDialog lead={dialog.lead} perform={perform} busy={busy} onClose={close} />}
    {dialog.type === 'pick-quote' && <LeadPicker title="Add a quote to which lead?" leads={openLeads} empty="No leads to quote. Add the lead first from All leads." onClose={close} onPick={lead => setDialog({type: 'doc', kind: 'quote', lead})} />}
    {dialog.type === 'pick-book' && <LeadPicker title="Which lead was booked?" leads={openLeads} empty="No open leads to book." onClose={close} onPick={lead => setDialog({type: 'book', lead})} />}
  </>;

  const extra = page === 'quotes' && canQuote ? <button className="button secondary" onClick={() => setDialog({type: 'pick-quote'})}><Plus size={16} />Add a quote</button>
    : page === 'bookings' && canBook ? <button className="button secondary" onClick={() => setDialog({type: 'pick-book'})}><CalendarCheck size={16} />Book a lead</button>
    : page === 'invoices' && (canQuote || has(user, 'finance.edit')) ? <button className="button" onClick={() => setDialog({type: 'pick-invoice'})}><Plus size={16} />Create invoice</button> : null;
  const heading = <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{copy}</p></div>
    <div className="page-actions">{['leads', 'pipeline', 'quotes', 'bookings', 'lead-reports', 'invoices'].includes(page) && <RangeSelect range={range} setRange={setRange} custom={page === 'pipeline'} />}
      {page === 'pipeline' && range === 'custom' && <div className="date-span"><label><span>From</span><input type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /></label><label><span>To</span><input type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></label></div>}{extra}{page === 'leads' && has(user, 'jobs.view') && <Link className="button" href="/schedule/?view=month"><CalendarDays size={17} />See schedule</Link>}</div></div>;
  // Quotes, bookings and invoices share one Sort menu; each page remembers its own choice.
  const docSorts = {quotes: {doc: ['Quote date (newest)', quoteDate, 'desc']}, bookings: {soonest: ['Booking date (soonest)', bookingDate, 'asc'], latest: ['Booking date (latest)', bookingDate, 'desc']}, invoices: {doc: ['Invoice date (newest)', r => r.invoiceDoc?.issuedAt, 'desc'], number: ['Invoice number', r => r.invoiceDoc?.number, 'desc']}}[page];
  const [sort, setSort] = useSort(page);
  const toolbar = <div className="op-toolbar"><label className="op-search"><Search size={18} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, phone, postcode or service…" aria-label="Search leads" /></label>
    <label className="op-filter"><Inbox size={16} /><select aria-label="Lead source" value={source} onChange={e => setSource(e.target.value)}>{['All', ...sources].map(s => <option key={s} value={s}>{s === 'All' ? 'All sources' : s}</option>)}</select></label>{docSorts && <SortSelect value={sort} onChange={setSort} extra={docSorts} />}</div>;

  /* ---------- Overview ---------- */
  if (page === 'leads') {
    const rows = inRange(leads, range), s = summary(rows), due = followupBuckets(leads);
    const dueNow = [...due.overdue, ...due.today];
    const recent = [...rows].sort((a, b) => leadDate(b).localeCompare(leadDate(a))).slice(0, 6);
    const kpis = [
      {label: 'New leads', value: s.total, note: `${s.fresh} still to contact`, icon: Inbox, href: '/all-leads', tone: 'blue'},
      {label: 'Quotes sent', value: s.quotesSent, note: seeQuotes ? `${gbp(s.quotedValue)} quoted` : 'Leads with a quote', icon: FileText, href: seeQuotes ? '/quotes' : '/pipeline', tone: 'navy'},
      {label: 'Booked', value: s.booked, note: `${s.conversion}% of leads converted`, icon: CheckCircle2, href: '/bookings', tone: 'green'},
      ...(seeQuotes ? [{label: 'Booked value', value: gbp(s.bookedValue), note: 'Agreed prices of booked leads', icon: HandCoins, href: '/bookings', tone: 'teal'}] : []),
      {label: 'Follow-ups due', value: dueNow.length, note: `${due.overdue.length} overdue · ${due.today.length} today`, icon: Clock3, href: '/followups', tone: dueNow.length ? 'amber' : 'green'},
    ];
    return <>{heading}<Kpis items={kpis} />
      <div className="lead-grid">
        <Panel title="Leads trend" sub={ranges.find(r => r[0] === range)[1]} className="span-2"><TrendChart rows={leads} range={range} /></Panel>
        <Panel title="Pipeline" sub={`${s.total} leads in this period`} action={<Link className="text-link" href="/pipeline">Open board</Link>}><StageBars rows={rows} /></Panel>
        <Panel title="Where leads come from" sub="Booked share by source" action={<Link className="text-link" href="/lead-reports">Full report</Link>} className="span-2"><ConversionBars groups={breakdown(rows, r => r.source || 'Other')} /></Panel>
        <Panel title="Follow-up today" sub={dueNow.length ? `${dueNow.length} to call back` : 'Nothing due'} action={<Link className="text-link" href="/followups">All follow-ups</Link>}>
          {dueNow.length ? <div className="lead-lines">{dueNow.slice(0, 5).map(r => <LeadLine r={r} key={r.id}><span className={r.followupDate < today ? 'op-tag overdue' : 'op-tag'}>{r.followupDate < today ? 'Overdue ' + shortDate(r.followupDate) : 'Today'}</span><ContactButtons r={r} /></LeadLine>)}</div>
            : <div className="dashboard-quiet"><CheckCircle2 size={28} /><strong>All caught up</strong><p className="muted">Set a follow-up date on a lead and it shows here.</p></div>}
        </Panel>
        <Panel title="Latest leads" action={<Link className="text-link" href="/all-leads">All leads</Link>} className="span-3">
          {recent.length ? <div className="lead-lines cols">{recent.map(r => <LeadLine r={r} key={r.id}><small className="muted">{shortDate(leadDate(r))} · {r.source || 'Other'}</small><StageTag status={leadStatus(r)} /></LeadLine>)}</div> : <p className="muted">No leads in this period.</p>}
        </Panel>
      </div>
    </>;
  }

  /* ---------- Pipeline board: one card per lead, dragged or moved between stages ---------- */
  if (page === 'pipeline') {
    // Date filter uses the date each lead came in.
    const dated = range === 'custom' ? leads.filter(r => { const d = leadDate(r); return d && (!from || d >= from) && (!to || d <= to); }) : inRange(leads, range);
    const rows = dated.filter(matches);
    const drop = stage => e => { e.preventDefault(); const r = rows.find(x => x.id === (dragId || e.dataTransfer.getData('text/plain'))); setDragId(''); setOver(''); if (r) move(r, stage); };
    return <>{heading}{toolbar}
      {canEdit && <p className="pipeline-hint"><GripVertical size={15} />Drag a card to another stage, or use <strong>Move to</strong>. Quote sent, Booked and Lost ask for their details. Jobs move to Completed when the job is marked complete.<span className="pipeline-count">{rows.length} lead{rows.length === 1 ? '' : 's'} shown</span></p>}
      <div className="pipeline-board">
        {boardStages.map(stage => {
          const cards = rows.filter(r => boardStage(r) === stage).sort((a, b) => leadDate(b).localeCompare(leadDate(a)));
          const value = cards.reduce((a, r) => a + finance(r).quote, 0);
          return <section className={`pipeline-col col-${stageTone[stage]}${over === stage ? ' drop-over' : ''}`} key={stage} aria-label={stage}
            onDragOver={e => { if (dragId && !['Completed', 'Regular'].includes(stage)) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== stage) setOver(stage); } }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(o => o === stage ? '' : o); }}
            onDrop={drop(stage)}>
            <header><StageTag status={stage} /><strong>{cards.length}</strong>{seeQuotes && value > 0 && <small>{gbp(value)}</small>}</header>
            <div className="pipeline-cards">
              {cards.slice(0, 40).map(r => <article className={`pipeline-card${dragId === r.id ? ' dragging' : ''}${canMove(r) ? ' movable' : ''}`} key={r.id} draggable={canMove(r) && !busy}
                onDragStart={e => { e.dataTransfer.setData('text/plain', r.id); e.dataTransfer.effectAllowed = 'move'; setDragId(r.id); }}
                onDragEnd={() => { setDragId(''); setOver(''); }}>
                <Link className="text-link" href={openHref(r)} draggable={false}>{r.name || r.customer || 'Unnamed lead'}</Link>
                <small>{r.service || 'Service to confirm'}</small>
                <small>{[r.area, r.postcode].filter(Boolean).join(' ') || 'Area to confirm'} · {shortDate(leadDate(r)) || 'No date'}</small>
                <div className="pipeline-meta">{seeQuotes && finance(r).quote > 0 && <b>{gbp(finance(r).quote)}</b>}{r.followupDate && r.collection !== 'jobs' && <span className={r.followupDate <= today ? 'op-tag overdue' : 'op-tag'}>{shortDate(r.followupDate)}</span>}<span className="muted">{r.source || 'Other'}</span></div>
                {r.collection === 'jobs' && isRegular(r) ? <small className="pipeline-job"><BriefcaseBusiness size={13} />{regularWeek(r)}</small>
                  : r.collection === 'jobs' ? <small className="pipeline-job"><BriefcaseBusiness size={13} />Job · {r.status}</small>
                  : leadStatus(r) === 'Booked' && canBook ? <button className="chip-button" disabled={busy} onClick={() => setDialog({type: 'book', lead: r})}>Create job</button> : null}
                {(stage === 'Lost' || stage === 'Not Interested') && r.lostReason && <small className="muted">{r.lostReason}</small>}
                {canMove(r) && <select aria-label={`Move ${r.name} to another stage`} value="" disabled={busy} onChange={e => move(r, e.target.value)}>
                  <option value="">Move to…</option>
                  {pipelineStages.filter(s => s !== stage).map(s => <option key={s} value={s}>{s === 'Booked' ? 'Booked (create job)' : s}</option>)}
                </select>}
              </article>)}
              {cards.length > 40 && <Link className="text-link" href="/all-leads">+{cards.length - 40} more in All leads</Link>}
              {!cards.length && <p className="pipeline-empty">{dragId && !['Completed', 'Regular'].includes(stage) ? 'Drop here' : stage === 'Completed' ? 'Completed jobs show here' : stage === 'Regular' ? 'Regular cleaning customers show here' : 'No leads'}</p>}
            </div>
          </section>;
        })}
      </div>
      {modal}
    </>;
  }

  /* ---------- Quotes: what was quoted, what was won, and why the rest was not ---------- */
  if (page === 'quotes') {
    const quoted = withinRange(leads.filter(hasQuote), range, quoteDate);
    const groups = {all: quoted, waiting: quoted.filter(r => openStages.includes(leadStatus(r))), won: quoted.filter(isBooked), lost: quoted.filter(isLost)};
    const value = list => list.reduce((a, r) => a + finance(r).quote, 0);
    const decided = groups.won.length + groups.lost.length, view = groups[tab] ? tab : 'all';
    const rows = sortRows(groups[view].filter(matches), sort, docSorts);
    const pager = usePaginationSafe(rows, view + source + query + range);
    const reasons = breakdown(groups.lost, r => r.lostReason || '', 'Reason not recorded');
    const reasonMax = Math.max(1, ...reasons.map(r => r.total));
    const tile = (label, list, note) => <div><span>{label}</span><strong>{list.length}</strong>{(seeQuotes || note) && <small>{[seeQuotes ? gbp(value(list)) : '', note].filter(Boolean).join(' · ')}</small>}</div>;
    return <>{heading}
      <div className="op-mini-stats quote-stats">
        {tile('Quotes sent', groups.all)}
        {tile('Won', groups.won, decided ? Math.round(groups.won.length / decided * 100) + '% win rate' : '')}
        {tile('Lost', groups.lost)}
        {tile('Waiting for answer', groups.waiting)}
      </div>
      <div className="quote-layout">
        <div>
          <div className="op-tabs">{[['all', 'All quotes'], ['waiting', 'Waiting'], ['won', 'Won'], ['lost', 'Lost']].map(([k, l]) => <button key={k} className={view === k ? 'selected' : ''} aria-pressed={view === k} onClick={() => setTab(k)}>{l}<span>{groups[k].length}</span></button>)}</div>
          {toolbar}
          <section className="panel op-table"><div className="table-scroll"><table><thead><tr><th>Customer</th><th>Work & area</th>{seeQuotes && <th>Quote</th>}<th>Sent</th><th>Outcome</th><th /></tr></thead><tbody>
            {pager.items.map(r => <tr key={r.id}>
              <td><Link className="text-link" href={openHref(r)}>{r.name || r.customer}</Link><small>{r.ref} · {r.source || 'Other'}</small></td>
              <td><strong>{r.service || 'Service to confirm'}</strong><small>{[r.area, r.postcode].filter(Boolean).join(' ')}</small>{r.quoteNotes && <small>{r.quoteNotes}</small>}</td>
              {seeQuotes && <td>{finance(r).quote ? <strong>{gbp(finance(r).quote)}</strong> : <span className="muted">Amount not entered</span>}{r.quoteDoc && <small>{r.quoteDoc.number} · {r.quoteDoc.status}</small>}</td>}
              <td>{shortDate(quoteDate(r)) || '—'}</td>
              <td><StageTag status={leadStatus(r)} />{isLost(r) && <small>{r.lostReason || 'Reason not recorded'}</small>}{isBooked(r) && <small>{r.collection === 'jobs' ? 'Job created' : 'Job to create'}</small>}</td>
              <td className="cell-action"><RowMenu label={r.name || 'quote'} items={[
                r.quoteDoc && {label: 'Preview & send quote', icon: 'Send', onClick: () => setDialog({type: 'preview', kind: 'quote', lead: r})},
                canQuote && r.collection !== 'jobs' && {label: r.quoteDoc ? 'Edit quote' : 'Prepare quote', icon: 'FileText', onClick: () => setDialog({type: 'doc', kind: 'quote', lead: r})},
                ...(openStages.includes(leadStatus(r)) && r.collection !== 'jobs' && canEdit ? [
                  canBook && {label: 'Won – book', icon: 'CalendarCheck', disabled: busy, onClick: () => setDialog({type: 'book', lead: r})},
                  {label: 'Chase in 2 days', icon: 'AlarmClock', disabled: busy, onClick: () => patch(r, {followupDate: addDays(today, 2), leadStatus: 'Follow-up'}, 'Follow-up set for ' + shortDate(addDays(today, 2)) + '.')},
                  {label: 'Mark as lost', icon: 'XCircle', danger: true, disabled: busy, onClick: () => setDialog({type: 'lost', lead: r, stage: 'Lost'})},
                ] : []),
                {label: r.collection === 'jobs' ? 'Open job' : 'Open lead', icon: 'SquareArrowOutUpRight', href: openHref(r)},
              ]} /></td>
            </tr>)}
          </tbody></table></div><Pagination pager={pager} label="quotes" />{!rows.length && <div className="op-empty"><FileText size={28} /><h3>No quotes here.</h3><p>Record each quote you send with Add a quote, or from the lead. Fresh leads do not need one.</p></div>}</section>
        </div>
        <Panel title="Why quotes were lost" sub={groups.lost.length ? `${groups.lost.length} lost${seeQuotes ? ' · ' + gbp(value(groups.lost)) : ''}` : 'No lost quotes in this period'} className="lost-reasons">
          {reasons.length ? <div className="reason-bars">{reasons.map(g => <div className="reason-row" key={g.name} title={`${g.name}: ${g.total}`}>
            <span className="reason-name">{g.name}</span>
            <span className="reason-track"><span style={{width: `${g.total / reasonMax * 100}%`}} /></span>
            <strong>{g.total}</strong>{seeQuotes && <small>{gbp(g.quotedValue)}</small>}
          </div>)}</div> : <p className="muted">When you mark a quote as lost, choose the reason. It shows here.</p>}
        </Panel>
      </div>
      {modal}
    </>;
  }

  /* ---------- Follow-ups ---------- */
  if (page === 'followups') {
    const b = followupBuckets(leads.filter(matches));
    const sections = [['overdue', 'Overdue', 'amber'], ['today', 'Today', 'blue'], ['week', 'Next 7 days', 'navy'], ['later', 'Later', 'navy'], ['none', 'Open leads with no follow-up date yet', 'grey']];
    return <>{heading}
      <div className="op-mini-stats">{sections.slice(0, 4).map(([k, l]) => <div key={k}><span>{l}</span><strong>{b[k].length}</strong></div>)}</div>
      {toolbar}
      {sections.map(([k, label, tone]) => b[k].length > 0 && <section className={`panel followup-group tone-${tone}`} key={k}>
        <div className="panel-head"><h2>{label}</h2><span className="op-tag">{b[k].length}</span></div>
        <div className="followup-rows">{[...b[k]].sort((x, y) => (x.followupDate || '').localeCompare(y.followupDate || '')).slice(0, 60).map(r => <div className="followup-row" key={r.id}>
          <LeadLine r={r}><StageTag status={leadStatus(r)} />{r.collection === 'jobs' && <span className="op-tag">Job · {r.status}</span>}</LeadLine>
          <div className="followup-when">{r.followupDate ? shortDate(r.followupDate) : 'No date'}{r.phone && <small>{r.phone}</small>}</div>
          <div className="followup-actions"><ContactButtons r={r} />
            {canEdit && <>{r.followupDate && <button className="chip-button done" disabled={busy} onClick={() => r.collection === 'jobs' ? patch(r, {followupDate: ''}, 'Follow-up done.') : setDialog({type: 'done', lead: r})}><CheckCircle2 size={14} />Done</button>}
              <RowMenu label={r.name || 'lead'} items={[...[1, 3, 7].map(d => ({label: `${r.followupDate ? 'Move' : 'Set'} to ${shortDate(addDays(today, d))} (+${d}d)`, icon: 'AlarmClock', disabled: busy, onClick: () => patch(r, {followupDate: addDays(today, d)}, `Follow-up moved to ${shortDate(addDays(today, d))}.`)})),
                r.collection !== 'jobs' && canQuote && {label: r.quoteDoc ? 'Edit quote' : 'Prepare quote', icon: 'FileText', onClick: () => setDialog({type: 'doc', kind: 'quote', lead: r})},
                {label: r.collection === 'jobs' ? 'Open job' : 'Open lead', icon: 'SquareArrowOutUpRight', href: openHref(r)}]} /></>}
          </div>
        </div>)}</div>
      </section>)}
      {!Object.values(b).some(l => l.length) && <div className="op-empty panel"><CheckCircle2 size={28} /><h3>No follow-ups.</h3><p>Set a follow-up date on a lead and it shows here.</p></div>}
      {modal}
    </>;
  }

  /* ---------- Bookings: booked leads, then the job created from each ---------- */
  if (page === 'bookings') {
    const booked = withinRange(leads.filter(isBooked), range, bookingDate);
    const groups = {all: booked, todo: booked.filter(r => r.collection !== 'jobs'), jobs: booked.filter(r => r.collection === 'jobs')};
    const view = groups[tab] ? tab : 'all';
    const rows = sortRows(groups[view].filter(matches), sort, docSorts);
    const pager = usePaginationSafe(rows, view + range + source + query);
    const assignee = r => state.cleaners.find(c => c.id === r.cleanerProfileId)?.name || state.team.find(t => t.id === r.cleaner)?.name;
    return <>{heading}
      <div className="op-mini-stats"><div><span>Bookings</span><strong>{booked.length}</strong></div><div><span>Jobs to create</span><strong>{groups.todo.length}</strong></div><div><span>Jobs created</span><strong>{groups.jobs.length}</strong></div>{seeQuotes && <div><span>Booked value</span><strong>{gbp(booked.reduce((a, r) => a + finance(r).quote, 0))}</strong></div>}</div>
      <div className="op-tabs">{[['all', 'All bookings'], ['todo', 'Job to create'], ['jobs', 'Job created']].map(([k, l]) => <button key={k} className={view === k ? 'selected' : ''} aria-pressed={view === k} onClick={() => setTab(k)}>{l}<span>{groups[k].length}</span></button>)}</div>
      {toolbar}
      <section className="panel op-table"><div className="table-scroll"><table><thead><tr><th>Customer</th><th>Service & date</th>{seeQuotes && <th>Agreed price</th>}<th>Job</th><th /></tr></thead><tbody>
        {pager.items.map(r => <tr key={r.id}>
          <td><Link className="text-link" href={openHref(r)}>{r.name || r.customer}</Link><small>{r.ref || r.id.slice(0, 8)} · {r.source || 'Other'}</small><small>Booked {shortDate(bookingDate(r))}</small></td>
          <td><strong>{r.service || r.title || 'Service to confirm'}</strong><small>{r.date ? shortDate(r.date) + (r.time ? ' · ' + r.time : '') : r.preferredDate ? 'Planned ' + shortDate(r.preferredDate) : 'Date to confirm'}</small><small>{[r.area, r.postcode].filter(Boolean).join(' ')}</small></td>
          {seeQuotes && <td>{finance(r).quote ? <strong>{gbp(finance(r).quote)}</strong> : <span className="muted">Not entered</span>}</td>}
          <td>{r.collection === 'jobs' ? <><span className="op-tag">{r.status}</span><small>{assignee(r) || 'Not assigned'}{r.assignmentStatus ? ' · ' + r.assignmentStatus : ''}</small></> : <span className="op-tag overdue">Job not created</span>}</td>
          <td className="cell-action"><RowMenu label={r.name || 'booking'} items={[
            r.collection === 'jobs' ? {label: 'Open job', icon: 'SquareArrowOutUpRight', href: openHref(r)} : canBook && {label: 'Create job', icon: 'BriefcaseBusiness', disabled: busy, onClick: () => setDialog({type: 'book', lead: r})},
            (canQuote || has(user, 'finance.edit')) && {label: r.invoiceDoc ? 'Edit invoice' : r.quoteDoc ? 'Convert quote to invoice' : 'Create invoice', icon: 'ReceiptText', onClick: () => setDialog({type: 'doc', kind: 'invoice', lead: r})},
            r.invoiceDoc && {label: 'Preview & send invoice', icon: 'Send', onClick: () => setDialog({type: 'preview', kind: 'invoice', lead: r})},
            r.quoteDoc && {label: 'Preview quote', icon: 'FileText', onClick: () => setDialog({type: 'preview', kind: 'quote', lead: r})},
            r.collection !== 'jobs' && {label: 'Open lead', icon: 'SquareArrowOutUpRight', href: openHref(r)},
            canBook && (r.collection === 'jobs' ? has(user, 'jobs.edit') || has(user, 'jobs.delete') : true) && {label: r.collection === 'jobs' ? 'Remove job (back to Bookings)' : `Remove booking (back to ${stageBefore(r)})`, icon: 'Undo2', danger: true, disabled: busy, onClick: () => setDialog({type: 'remove', lead: r, what: r.collection === 'jobs' ? 'job' : 'booking'})},
          ]} /></td>
        </tr>)}
      </tbody></table></div><Pagination pager={pager} label="bookings" />{!rows.length && <div className="op-empty"><CheckCircle2 size={28} /><h3>No bookings here.</h3><p>Use Book a lead, or drag a lead to Booked on the Pipeline.</p></div>}</section>
      <p className="notice">Payments, costs, delivery and the customer review are recorded on each job.</p>
      {modal}
    </>;
  }

  /* ---------- Invoices ---------- */
  if (page === 'invoices') {
    const total = r => docTotals(r.invoiceDoc).total, paidOf = r => Math.min(Number(r.amountPaidPence) || 0, total(r));
    const status = r => { const s = r.invoiceDoc.status; if (['Draft', 'Cancelled', 'Paid'].includes(s)) return s; if (total(r) && paidOf(r) >= total(r)) return 'Paid'; if (r.invoiceDoc.dueDate && r.invoiceDoc.dueDate < today) return 'Overdue'; return paidOf(r) ? 'Part paid' : 'Sent'; };
    const due = r => status(r) === 'Paid' || status(r) === 'Cancelled' ? 0 : total(r) - paidOf(r);
    const all = withinRange(leads.filter(r => r.invoiceDoc), range, r => r.invoiceDoc.issuedAt || bookingDate(r));
    const live = all.filter(r => !['Draft', 'Cancelled'].includes(status(r)));
    const groups = {all, unpaid: all.filter(r => ['Sent', 'Part paid', 'Overdue'].includes(status(r))), overdue: all.filter(r => status(r) === 'Overdue'), paid: all.filter(r => status(r) === 'Paid'), draft: all.filter(r => status(r) === 'Draft')};
    const view = groups[tab] ? tab : 'all';
    const rows = sortRows(groups[view].filter(matches), sort, docSorts);
    const pager = usePaginationSafe(rows, view + range + source + query);
    const tone = {Paid: 'booked', Overdue: 'lost', 'Part paid': 'follow', Sent: 'quote', Draft: 'new', Cancelled: 'lost'};
    return <>{heading}
      <div className="op-mini-stats"><div><span>Invoiced</span><strong>{gbp(live.reduce((a, r) => a + total(r), 0))}</strong><small>{live.length} invoice{live.length === 1 ? '' : 's'}</small></div><div><span>Paid</span><strong>{gbp(live.reduce((a, r) => a + (status(r) === 'Paid' ? total(r) : paidOf(r)), 0))}</strong></div><div><span>Outstanding</span><strong>{gbp(live.reduce((a, r) => a + due(r), 0))}</strong><small>{groups.unpaid.length} unpaid</small></div><div><span>Overdue</span><strong>{groups.overdue.length}</strong><small>{gbp(groups.overdue.reduce((a, r) => a + due(r), 0))}</small></div></div>
      <div className="op-tabs">{[['all', 'All invoices'], ['unpaid', 'Unpaid'], ['overdue', 'Overdue'], ['paid', 'Paid'], ['draft', 'Drafts']].map(([k, l]) => <button key={k} className={view === k ? 'selected' : ''} aria-pressed={view === k} onClick={() => setTab(k)}>{l}<span>{groups[k].length}</span></button>)}</div>
      {toolbar}
      <section className="panel op-table"><div className="table-scroll"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Issued / due</th><th>Amount</th><th>Status</th><th /></tr></thead><tbody>
        {pager.items.map(r => <tr key={r.id}>
          <td><button className="text-link strong" onClick={() => setDialog({type: 'preview', kind: 'invoice', lead: r})}>{r.invoiceDoc.number}</button>{r.invoiceDoc.fromQuote && <small>From {r.invoiceDoc.fromQuote}</small>}</td>
          <td><Link className="text-link" href={openHref(r)}>{r.invoiceDoc.customer?.name || r.name}</Link><small>{r.service || r.title}</small></td>
          <td>{shortDate(r.invoiceDoc.issuedAt) || '—'}<small>{r.invoiceDoc.dueDate ? 'Due ' + shortDate(r.invoiceDoc.dueDate) : 'No due date'}</small></td>
          <td><strong>{gbp(total(r))}</strong>{paidOf(r) > 0 && status(r) !== 'Paid' && <small>{gbp(due(r))} left</small>}</td>
          <td><span className={`lead-stage stage-${tone[status(r)] || 'new'}`}>{status(r)}</span></td>
          <td className="cell-action"><RowMenu label={r.invoiceDoc.number} items={[
            {label: 'Preview & send', icon: 'Send', onClick: () => setDialog({type: 'preview', kind: 'invoice', lead: r})},
            (canQuote || has(user, 'finance.edit')) && {label: 'Edit invoice', icon: 'Pencil', onClick: () => setDialog({type: 'doc', kind: 'invoice', lead: r})},
            {label: r.collection === 'jobs' ? 'Open job (payments)' : 'Open lead', icon: 'SquareArrowOutUpRight', href: openHref(r)},
          ]} /></td>
        </tr>)}
      </tbody></table></div><Pagination pager={pager} label="invoices" />{!rows.length && <div className="op-empty"><FileText size={28} /><h3>No invoices here.</h3><p>Create one from a booking, or with Create invoice. A booking's quote is copied in, so you only add any extra discount or charge.</p></div>}</section>
      <p className="notice">Payments recorded on the job count towards each invoice. Mark an invoice Paid by hand if it was settled another way.</p>
      {modal}
    </>;
  }

  /* ---------- Reports ---------- */
  const rows = inRange(leads, range), s = summary(rows);
  const months = [...new Set(leads.map(r => monthKey(leadDate(r))).filter(Boolean))].sort().slice(-12);
  const byMonth = months.map(m => ({name: monthLabel(m), ...summary(leads.filter(r => monthKey(leadDate(r)) === m))}));
  const monthMax = Math.max(1, ...byMonth.map(m => m.total));
  function exportCsv() {
    const cols = ['ref', 'name', 'phone', 'email', 'source', 'service', 'area', 'postcode', 'receivedAt', 'leadStatus', 'quoteSentAt', 'lostReason', 'followupDate', ...(seeQuotes ? ['quote'] : [])];
    const esc = v => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const lines = [cols.join(','), ...rows.map(r => cols.map(c => esc(c === 'quote' ? finance(r).quote / 100 : c === 'leadStatus' ? leadStatus(r) : c === 'receivedAt' ? leadDate(r) : r[c])).join(','))];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], {type: 'text/csv'}));
    Object.assign(document.createElement('a'), {href: url, download: `coreserve-leads-${today}.csv`}).click(); URL.revokeObjectURL(url);
  }
  const table = (titleText, groups) => <section className="panel op-table report-table"><div className="panel-head"><h2>{titleText}</h2></div><div className="table-scroll"><table><thead><tr><th>{titleText.replace('By ', '')}</th><th>Leads</th><th>Quoted</th><th>Booked</th><th>Conversion</th>{seeQuotes && <><th>Quoted value</th><th>Booked value</th></>}</tr></thead><tbody>
    {groups.map(g => <tr key={g.name}><td><strong>{g.name}</strong></td><td>{g.total}</td><td>{g.quoted}</td><td>{g.booked}</td><td><span className="conv-cell"><span style={{width: g.conversion + '%'}} /></span>{g.conversion}%</td>{seeQuotes && <><td>{gbp(g.quotedValue)}</td><td>{gbp(g.bookedValue)}</td></>}</tr>)}
    {!groups.length && <tr><td colSpan={7} className="muted">No leads in this period.</td></tr>}
  </tbody></table></div></section>;
  return <>{heading}
    <div className="op-mini-stats"><div><span>Leads</span><strong>{s.total}</strong></div><div><span>Booked</span><strong>{s.booked}</strong></div><div><span>Conversion</span><strong>{s.conversion}%</strong></div><div><span>Lost / not interested</span><strong>{s.lost}</strong></div>{seeQuotes && <div><span>Booked value</span><strong>{gbp(s.bookedValue)}</strong></div>}</div>
    <div className="report-actions"><button className="button secondary" onClick={exportCsv} disabled={!rows.length}><Download size={16} />Export these leads (CSV)</button></div>
    <Panel title="Leads by month" sub="All time, last 12 months with leads" className="report-months">
      <div className="chart-legend"><span><i className="sw sw-1" />Leads</span><span><i className="sw sw-2" />Booked</span></div>
      <div className="month-bars">{byMonth.map(m => <div className="month" key={m.name} tabIndex={0} aria-label={`${m.name}: ${m.total} leads, ${m.booked} booked`}>
        <div className="month-stack" style={{height: `${m.total / monthMax * 100}%`}}>{m.total - m.booked > 0 && <span className="seg lead" style={{flex: m.total - m.booked}} />}{m.booked > 0 && <span className="seg booked" style={{flex: m.booked}} />}</div>
        <span className="tip"><strong>{m.name}</strong>{m.total} leads<br />{m.booked} booked ({m.conversion}%)</span>
        <small>{m.name}</small>
      </div>)}{!byMonth.length && <p className="muted">No dated leads yet.</p>}</div>
    </Panel>
    {table('By source', breakdown(rows, r => r.source || 'Other'))}
    {table('By service', breakdown(rows, 'service', 'Service to confirm'))}
    {table('By area', breakdown(rows, r => r.area || r.postcode || '', 'Area not recorded'))}
  </>;
}

// Hooks must run in the same order every render; each page above calls this at most once (LeadsHub is keyed by page).
function usePaginationSafe(rows, key) { return usePagination(rows, {pageSize: 15, resetKey: key}); }

/** "Follow-up done": choose where the lead goes next. */
function DoneDialog({lead, busy, canQuote, canBook, onChoose, onClose}) {
  const [date, setDate] = useState(addDays(ukToday(), 3)), current = leadStatus(lead);
  const options = [
    ['keep', 'Keep as ' + current, 'Only clear this follow-up date.', current],
    current !== 'Contacted' && ['Contacted', 'Contacted', 'You spoke to them. No quote yet.', 'Contacted'],
    canQuote && ['Quote Sent', lead.quoteDoc ? 'Edit or resend the quote' : 'Send a quote', 'Opens the quote builder.', 'Quote Sent'],
    ['Follow-up', 'Follow up again', 'Choose the next date below.', 'Follow-up'],
    canBook && ['Booked', 'Booked', 'They said yes. Book it and create the job.', 'Booked'],
    ['Lost', 'Lost', 'Record the reason.', 'Lost'],
    ['Not Interested', 'Not interested', 'Record the reason.', 'Not Interested'],
  ].filter(Boolean);
  return <Dialog title={`Follow-up done: ${lead.name || 'lead'}`} eyebrow="MOVE TO WHICH STAGE?" wide={false} onClose={onClose}>
    <div className="done-options">{options.map(([key, label, help, stage]) => <div key={key} className="done-option">
      <button type="button" disabled={busy} onClick={() => onChoose(key, date)}><StageTag status={stage} /><span><strong>{label}</strong><small>{help}</small></span><ArrowRight size={16} /></button>
      {key === 'Follow-up' && <label className="done-date"><span>Next follow-up</span><input type="date" value={date} min={ukToday()} onChange={e => setDate(e.target.value)} /></label>}
    </div>)}</div>
  </Dialog>;
}
