'use client';
import {useMemo, useState} from 'react';
import Link from 'next/link';
import {ArrowRight, CalendarClock, CheckCircle2, Clock3, Download, FileText, HandCoins, Inbox, MessageCircle, Phone, Search, TrendingUp} from 'lucide-react';
import {api} from '../lib/api';
import {has} from '../lib/permissions.mjs';
import {finance, gbp, leadSources, paymentStatuses} from '../lib/operations.mjs';
import {addDays, allLeads, breakdown, dailySeries, followupBuckets, hasQuote, inRange, isBooked, isLost, leadDate, leadStatus, monthKey, monthLabel, openStages, pipelineStages, ranges, shortDate, summary, ukToday} from '../lib/leads.mjs';
import {useToast} from './Toaster';
import Pagination, {usePagination} from './Pagination';

const stageTone = {'New': 'new', 'Contacted': 'contacted', 'Quote Sent': 'quote', 'Follow-up': 'follow', 'Booked': 'booked', 'Lost': 'lost', 'Not Interested': 'lost'};
const pageCopy = {
  leads: ['LEADS & SALES', 'Leads overview', 'Where your enquiries come from, how many turn into work and what needs doing today.'],
  pipeline: ['LEADS & SALES', 'Pipeline', 'Every open lead by stage. Move a card when the conversation moves on.'],
  quotes: ['LEADS & SALES', 'Quotes', 'Quotes waiting for an answer, and the ones you have won or lost.'],
  followups: ['LEADS & SALES', 'Follow-ups', 'Who to call back, and when. Overdue first.'],
  bookings: ['LEADS & SALES', 'Bookings & payments', 'Leads that became jobs, with what has been paid and what is still owed.'],
  'lead-reports': ['LEADS & SALES', 'Lead reports', 'Which sources, services and areas bring work that converts.'],
};

const openHref = (r, action) => r.collection === 'jobs' ? '/jobs/detail/?id=' + r.id : `/enquiries/?open=${r.id}${action ? '&action=' + action : ''}`;
const waLink = phone => { const d = String(phone || '').replace(/\D/g, ''); return d ? 'https://wa.me/' + (d.startsWith('0') ? '44' + d.slice(1) : d) : ''; };

function StageTag({status}) { return <span className={`lead-stage stage-${stageTone[status] || 'new'}`}>{status}</span>; }

function RangeSelect({range, setRange}) {
  return <label className="op-filter lead-range"><CalendarClock size={16} /><select aria-label="Date range" value={range} onChange={e => setRange(e.target.value)}>{ranges.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
}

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
  const notify = useToast(), today = ukToday(), financial = has(user, 'finance.view'), canEdit = has(user, 'enquiries.edit');
  const [range, setRange] = useState('30'), [query, setQuery] = useState(''), [source, setSource] = useState('All'), [tab, setTab] = useState('open'), [pay, setPay] = useState('All'), [busy, setBusy] = useState('');
  const leads = useMemo(() => allLeads(state), [state]);
  const matches = r => (source === 'All' || (r.source || 'Other') === source) && Object.values(r).filter(v => typeof v === 'string').join(' ').toLowerCase().includes(query.toLowerCase());
  const [eyebrow, title, copy] = pageCopy[page];

  async function patch(r, changes, message) {
    if (busy) return; setBusy(r.id);
    try { await api(r.collection === 'jobs' ? '/operations/jobs/' + r.id : '/records/enquiries/' + r.id, {method: 'PATCH', body: {...changes, version: r.version}}); await refresh(); notify(message); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(''); }
  }
  const editable = r => r.collection === 'jobs' ? has(user, 'jobs.edit') : canEdit;

  const heading = <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{copy}</p></div>
    <div className="page-actions">{['leads', 'bookings', 'lead-reports'].includes(page) && <RangeSelect range={range} setRange={setRange} />}{has(user, 'enquiries.create') && <Link className="button" href="/enquiries/?open=new">Add enquiry</Link>}</div></div>;
  const toolbar = <div className="op-toolbar"><label className="op-search"><Search size={18} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, phone, postcode or service…" aria-label="Search leads" /></label>
    <label className="op-filter"><Inbox size={16} /><select aria-label="Lead source" value={source} onChange={e => setSource(e.target.value)}>{['All', ...leadSources].map(s => <option key={s} value={s}>{s === 'All' ? 'All sources' : s}</option>)}</select></label></div>;

  /* ---------- Overview ---------- */
  if (page === 'leads') {
    const rows = inRange(leads, range), s = summary(rows), due = followupBuckets(leads);
    const dueNow = [...due.overdue, ...due.today];
    const recent = [...rows].sort((a, b) => leadDate(b).localeCompare(leadDate(a))).slice(0, 6);
    const kpis = [
      {label: 'New leads', value: s.total, note: `${s.fresh} still to contact`, icon: Inbox, href: '/enquiries', tone: 'blue'},
      {label: 'Quotes sent', value: s.quotesSent, note: `${s.quoted} leads with a price`, icon: FileText, href: '/quotes', tone: 'navy'},
      {label: 'Booked', value: s.booked, note: `${s.conversion}% of leads converted`, icon: CheckCircle2, href: '/bookings', tone: 'green'},
      ...(financial ? [{label: 'Quoted value', value: gbp(s.quotedValue), note: `${gbp(s.bookedValue)} booked`, icon: HandCoins, href: '/quotes', tone: 'teal'}] : []),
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
        <Panel title="Latest leads" action={<Link className="text-link" href="/enquiries">All leads</Link>} className="span-3">
          {recent.length ? <div className="lead-lines cols">{recent.map(r => <LeadLine r={r} key={r.id}><small className="muted">{shortDate(leadDate(r))} · {r.source || 'Other'}</small><StageTag status={leadStatus(r)} /></LeadLine>)}</div> : <p className="muted">No leads in this period.</p>}
        </Panel>
      </div>
    </>;
  }

  /* ---------- Pipeline board ---------- */
  if (page === 'pipeline') {
    const rows = leads.filter(matches);
    return <>{heading}{toolbar}
      <div className="pipeline-board">
        {pipelineStages.map(stage => {
          const cards = rows.filter(r => leadStatus(r) === stage).sort((a, b) => leadDate(b).localeCompare(leadDate(a)));
          const value = cards.reduce((a, r) => a + finance(r).quote, 0);
          return <section className={`pipeline-col col-${stageTone[stage]}`} key={stage} aria-label={stage}>
            <header><StageTag status={stage} /><strong>{cards.length}</strong>{financial && value > 0 && <small>{gbp(value)}</small>}</header>
            <div className="pipeline-cards">
              {cards.slice(0, 40).map(r => <article className="pipeline-card" key={r.id}>
                <Link className="text-link" href={openHref(r)}>{r.name || r.customer || 'Unnamed lead'}</Link>
                <small>{r.service || 'Service to confirm'}</small>
                <small>{[r.area, r.postcode].filter(Boolean).join(' ') || 'Area to confirm'} · {shortDate(leadDate(r)) || 'No date'}</small>
                <div className="pipeline-meta">{financial && hasQuote(r) && <b>{gbp(finance(r).quote)}</b>}{r.followupDate && <span className={r.followupDate <= today ? 'op-tag overdue' : 'op-tag'}>{shortDate(r.followupDate)}</span>}<span className="muted">{r.source || 'Other'}</span></div>
                {r.collection !== 'jobs' && editable(r) && <select aria-label={`Move ${r.name} to another stage`} value={stage} disabled={busy === r.id} onChange={e => e.target.value === 'Booked' ? (window.location.href = openHref(r, 'book')) : patch(r, {leadStatus: e.target.value}, `${r.name} moved to ${e.target.value}.`)}>
                  {pipelineStages.map(s => <option key={s} value={s}>{s === 'Booked' ? 'Book a job…' : 'Move to ' + s}</option>)}
                </select>}
              </article>)}
              {cards.length > 40 && <Link className="text-link" href="/enquiries">+{cards.length - 40} more in All leads</Link>}
              {!cards.length && <p className="pipeline-empty">No leads</p>}
            </div>
          </section>;
        })}
      </div>
    </>;
  }

  /* ---------- Quotes ---------- */
  if (page === 'quotes') {
    const quoted = leads.filter(r => hasQuote(r) || leadStatus(r) === 'Quote Sent');
    const groups = {open: quoted.filter(r => openStages.includes(leadStatus(r))), won: quoted.filter(isBooked), lost: quoted.filter(isLost)};
    const rows = groups[tab].filter(matches).sort((a, b) => (a.followupDate || '9').localeCompare(b.followupDate || '9'));
    const decided = groups.won.length + groups.lost.length, openValue = groups.open.reduce((a, r) => a + finance(r).quote, 0);
    const pager = usePaginationSafe(rows, tab + source + query);
    return <>{heading}
      <div className="op-mini-stats"><div><span>Open quotes</span><strong>{groups.open.length}</strong></div>{financial && <div><span>Open quote value</span><strong>{gbp(openValue)}</strong></div>}{financial && <div><span>Average quote</span><strong>{gbp(quoted.length ? quoted.reduce((a, r) => a + finance(r).quote, 0) / quoted.length : 0)}</strong></div>}<div><span>Win rate</span><strong>{decided ? Math.round(groups.won.length / decided * 100) : 0}%</strong></div></div>
      <div className="op-tabs">{[['open', 'Waiting for answer'], ['won', 'Won'], ['lost', 'Lost']].map(([k, l]) => <button key={k} className={tab === k ? 'selected' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}<span>{groups[k].length}</span></button>)}</div>
      {toolbar}
      <section className="panel op-table"><div className="table-scroll"><table><thead><tr><th>Customer</th><th>Work & area</th>{financial && <th>Quote</th>}<th>Status</th><th>Follow-up</th><th /></tr></thead><tbody>
        {pager.items.map(r => <tr key={r.id}>
          <td><Link className="text-link" href={openHref(r)}>{r.name || r.customer}</Link><small>{r.ref} · {r.source || 'Other'}</small><small>Received {shortDate(leadDate(r)) || '—'}</small></td>
          <td><strong>{r.service || 'Service to confirm'}</strong><small>{[r.area, r.postcode].filter(Boolean).join(' ')}</small></td>
          {financial && <td>{hasQuote(r) ? <strong>{gbp(finance(r).quote)}</strong> : <span className="muted">Price not entered</span>}</td>}
          <td><StageTag status={leadStatus(r)} /></td>
          <td>{r.followupDate ? <span className={r.followupDate <= today ? 'op-tag overdue' : 'op-tag'}>{shortDate(r.followupDate)}</span> : <span className="muted">Not set</span>}</td>
          <td><div className="op-row-actions">{tab === 'open' && r.collection !== 'jobs' && editable(r) ? <>
            {has(user, 'jobs.create') && <Link className="button secondary" href={openHref(r, 'book')}>Book</Link>}
            <button className="text-link" disabled={busy === r.id} onClick={() => patch(r, {followupDate: addDays(today, 2), leadStatus: 'Follow-up'}, 'Follow-up set for ' + shortDate(addDays(today, 2)) + '.')}>Chase in 2 days</button>
            <button className="text-link danger" disabled={busy === r.id} onClick={() => patch(r, {leadStatus: 'Lost'}, r.name + ' marked as lost.')}>Lost</button>
          </> : <Link className="text-link" href={openHref(r)}>Open</Link>}</div></td>
        </tr>)}
      </tbody></table></div><Pagination pager={pager} label="quotes" />{!rows.length && <div className="op-empty"><FileText size={28} /><h3>No quotes here.</h3><p>Add a quote amount to a lead and it appears in this list.</p></div>}</section>
    </>;
  }

  /* ---------- Follow-ups ---------- */
  if (page === 'followups') {
    const b = followupBuckets(leads.filter(matches));
    const sections = [['overdue', 'Overdue', 'amber'], ['today', 'Today', 'blue'], ['week', 'Next 7 days', 'navy'], ['later', 'Later', 'navy'], ['none', 'Open leads with no follow-up date', 'grey']];
    return <>{heading}
      <div className="op-mini-stats">{sections.slice(0, 4).map(([k, l]) => <div key={k}><span>{l}</span><strong>{b[k].length}</strong></div>)}</div>
      {toolbar}
      {sections.map(([k, label, tone]) => b[k].length > 0 && <section className={`panel followup-group tone-${tone}`} key={k}>
        <div className="panel-head"><h2>{label}</h2><span className="op-tag">{b[k].length}</span></div>
        <div className="followup-rows">{[...b[k]].sort((x, y) => (x.followupDate || '').localeCompare(y.followupDate || '')).slice(0, 60).map(r => <div className="followup-row" key={r.id}>
          <LeadLine r={r}><StageTag status={leadStatus(r)} /></LeadLine>
          <div className="followup-when">{r.followupDate ? shortDate(r.followupDate) : 'No date'}{r.phone && <small>{r.phone}</small>}</div>
          <div className="followup-actions"><ContactButtons r={r} />
            {editable(r) && <>{[1, 3, 7].map(d => <button key={d} className="chip-button" disabled={busy === r.id} onClick={() => patch(r, {followupDate: addDays(today, d)}, `Follow-up moved to ${shortDate(addDays(today, d))}.`)}>+{d}d</button>)}
              {r.followupDate && <button className="chip-button done" disabled={busy === r.id} onClick={() => patch(r, {followupDate: '', ...(leadStatus(r) === 'New' ? {leadStatus: 'Contacted'} : {})}, 'Follow-up done.')}><CheckCircle2 size={14} />Done</button>}</>}
          </div>
        </div>)}</div>
      </section>)}
      {!Object.values(b).some(l => l.length) && <div className="op-empty panel"><CheckCircle2 size={28} /><h3>No follow-ups.</h3><p>Set a follow-up date on a lead and it shows here.</p></div>}
    </>;
  }

  /* ---------- Bookings & payments ---------- */
  if (page === 'bookings') {
    const booked = inRange(leads.filter(isBooked), range), s = summary(booked);
    const rows = booked.filter(r => matches(r) && (pay === 'All' || (r.paymentStatus || 'Unpaid') === pay)).sort((a, b) => (b.date || leadDate(b)).localeCompare(a.date || leadDate(a)));
    const pager = usePaginationSafe(rows, range + pay + source + query);
    return <>{heading}
      <div className="op-mini-stats"><div><span>Bookings</span><strong>{s.total}</strong></div>{financial && <><div><span>Booked value</span><strong>{gbp(s.bookedValue)}</strong></div><div><span>Collected</span><strong>{gbp(s.paid)}</strong></div><div><span>Still owed</span><strong>{gbp(s.balance)}</strong></div></>}</div>
      <div className="op-toolbar"><label className="op-search"><Search size={18} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search customer, postcode or service…" aria-label="Search bookings" /></label>
        {financial && <label className="op-filter"><HandCoins size={16} /><select aria-label="Payment status" value={pay} onChange={e => setPay(e.target.value)}>{['All', ...paymentStatuses].map(p => <option key={p} value={p}>{p === 'All' ? 'All payments' : p}</option>)}</select></label>}</div>
      <section className="panel op-table"><div className="table-scroll"><table><thead><tr><th>Customer</th><th>Service & date</th><th>Job status</th>{financial && <><th>Payment</th><th>Quote / paid / balance</th></>}<th /></tr></thead><tbody>
        {pager.items.map(r => { const f = finance(r); return <tr key={r.id}>
          <td><Link className="text-link" href={openHref(r)}>{r.name || r.customer}</Link><small>{r.ref || r.id.slice(0, 8)} · {r.source || 'Other'}</small></td>
          <td><strong>{r.service || r.title || 'Service to confirm'}</strong><small>{r.date ? shortDate(r.date) + (r.time ? ' · ' + r.time : '') : 'Date to confirm'}</small><small>{[r.area, r.postcode].filter(Boolean).join(' ')}</small></td>
          <td><span className="op-tag">{r.status || r.bookingStatus || 'Booked'}</span></td>
          {financial && <><td><span className={`op-tag${(r.paymentStatus || 'Unpaid') === 'Unpaid' && f.quote ? ' overdue' : ''}`}>{r.paymentStatus || 'Unpaid'}</span></td><td><strong>{gbp(f.quote)}</strong><small>{gbp(f.paid)} paid · {gbp(Math.max(0, f.balance))} owed</small></td></>}
          <td>{r.collection === 'jobs' ? <Link className="button secondary" href={openHref(r)}>Open job</Link> : <Link className="text-link" href={openHref(r)}>Open</Link>}</td>
        </tr>; })}
      </tbody></table></div><Pagination pager={pager} label="bookings" />{!rows.length && <div className="op-empty"><CheckCircle2 size={28} /><h3>No bookings in this period.</h3><p>Book a lead from Quotes or the Pipeline and it shows here.</p></div>}</section>
    </>;
  }

  /* ---------- Reports ---------- */
  const rows = inRange(leads, range), s = summary(rows);
  const months = [...new Set(leads.map(r => monthKey(leadDate(r))).filter(Boolean))].sort().slice(-12);
  const byMonth = months.map(m => ({name: monthLabel(m), ...summary(leads.filter(r => monthKey(leadDate(r)) === m))}));
  const monthMax = Math.max(1, ...byMonth.map(m => m.total));
  function exportCsv() {
    const cols = ['ref', 'name', 'phone', 'email', 'source', 'service', 'area', 'postcode', 'receivedAt', 'leadStatus', 'followupDate', ...(financial ? ['quote', 'paid', 'paymentStatus'] : [])];
    const esc = v => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const lines = [cols.join(','), ...rows.map(r => cols.map(c => esc(c === 'quote' ? finance(r).quote / 100 : c === 'paid' ? finance(r).paid / 100 : c === 'leadStatus' ? leadStatus(r) : c === 'receivedAt' ? leadDate(r) : r[c])).join(','))];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], {type: 'text/csv'}));
    Object.assign(document.createElement('a'), {href: url, download: `coreserve-leads-${today}.csv`}).click(); URL.revokeObjectURL(url);
  }
  const table = (titleText, groups) => <section className="panel op-table report-table"><div className="panel-head"><h2>{titleText}</h2></div><div className="table-scroll"><table><thead><tr><th>{titleText.replace('By ', '')}</th><th>Leads</th><th>Quoted</th><th>Booked</th><th>Conversion</th>{financial && <><th>Quoted value</th><th>Booked value</th></>}</tr></thead><tbody>
    {groups.map(g => <tr key={g.name}><td><strong>{g.name}</strong></td><td>{g.total}</td><td>{g.quoted}</td><td>{g.booked}</td><td><span className="conv-cell"><span style={{width: g.conversion + '%'}} /></span>{g.conversion}%</td>{financial && <><td>{gbp(g.quotedValue)}</td><td>{gbp(g.bookedValue)}</td></>}</tr>)}
    {!groups.length && <tr><td colSpan={7} className="muted">No leads in this period.</td></tr>}
  </tbody></table></div></section>;
  return <>{heading}
    <div className="op-mini-stats"><div><span>Leads</span><strong>{s.total}</strong></div><div><span>Booked</span><strong>{s.booked}</strong></div><div><span>Conversion</span><strong>{s.conversion}%</strong></div><div><span>Lost / not interested</span><strong>{s.lost}</strong></div>{financial && <div><span>Booked value</span><strong>{gbp(s.bookedValue)}</strong></div>}</div>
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

// Hooks must run in the same order every render; each page above calls this at most once.
function usePaginationSafe(rows, key) { return usePagination(rows, {pageSize: 15, resetKey: key}); }
