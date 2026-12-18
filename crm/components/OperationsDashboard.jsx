'use client';
// Operations overview: booked work, cleaners and money. Lead numbers live on the Leads overview, so they are not repeated here.
import Link from 'next/link';
import {AlertTriangle, ArrowRight, BriefcaseBusiness, CalendarDays, CheckCircle2, ClipboardCheck, HandCoins, Plus, Receipt, Sparkles, Users} from 'lucide-react';
import {has} from '../lib/permissions.mjs';
import {finance, gbp, isDue, ukToday} from '../lib/operations.mjs';
import {docTotals} from '../lib/documents.mjs';

// Fixed categorical order, validated for colour-vision deficiency (see dataviz validator run).
// Unassigned uses a neutral grey because it is "no state yet", not a category.
const statusGroups = [
  ['Unassigned', ['Unassigned'], 'var(--chart-neutral)'],
  ['Assigned', ['Assigned'], 'var(--chart-1)'],
  ['In progress', ['In progress'], 'var(--chart-2)'],
  ['Awaiting review', ['Awaiting review'], 'var(--chart-3)'],
  ['Completed', ['Completed'], 'var(--chart-4)'],
  ['Cancelled / re-clean', ['Cancelled', 'Re-clean requested'], 'var(--chart-5)'],
];
const cleanerGroups = [
  ['Available', 'Ready to take work'], ['Active', 'Working regularly'], ['Busy', 'Fully booked for now'], ['Trial', 'On a trial clean'],
  ['Applicant', 'Applied, not yet checked'], ['Paused', 'Not taking work'], ['Left', 'No longer with us'],
];

const addDays = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const weekday = s => new Intl.DateTimeFormat('en-GB', {weekday: 'short', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z'));
const shortDate = s => s ? new Intl.DateTimeFormat('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z')) : '';
const monthLabel = s => new Intl.DateTimeFormat('en-GB', {month: 'short', timeZone: 'UTC'}).format(new Date(s + '-15T12:00:00Z'));
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

function Panel({eyebrow, title, sub, action, children, className = ''}) {
  return (
    <section className={`panel dash-panel ${className}`}>
      <div className="panel-head">
        <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2>{sub && <p className="muted">{sub}</p>}</div>
        {action}
      </div>
      <div className="dash-body">{children}</div>
    </section>
  );
}

const Quiet = ({icon: Icon, title, copy}) => <div className="dashboard-quiet"><Icon size={26} /><div><h3>{title}</h3><p>{copy}</p></div></div>;

export default function OperationsDashboard({state, user, createJob, jobsTable}) {
  const today = ukToday();
  const cleaners = state.cleaners || [];
  const financial = has(user, 'finance.view');
  const seeJobs = has(user, 'jobs.view');
  const cleanerName = j => cleaners.find(c => c.id === j.cleanerProfileId)?.name || (state.team || []).find(t => t.id === j.cleaner)?.name || '';

  // Booked work = live jobs plus leads marked Booked that have not been turned into a job yet.
  // Booking a lead turns that record into a job, so nothing is counted twice.
  const jobs = state.jobs || [];
  const liveJobs = jobs.filter(j => j.status !== 'Cancelled' && j.bookingStatus !== 'Cancelled');
  const bookedLeads = (state.enquiries || []).filter(r => r.leadStatus === 'Booked').map(r => ({...r, date: r.date || r.preferredDate, pending: true}));
  const booked = [...liveJobs, ...bookedLeads];
  const upcoming = booked.filter(j => j.date && j.date >= today && j.status !== 'Completed').sort((a, b) => a.date.localeCompare(b.date));
  const undated = booked.filter(j => !j.date && j.status !== 'Completed');

  // Money. Invoiced = invoices that are not cancelled. Outstanding = what is left to pay on them.
  const records = [...(state.enquiries || []), ...jobs];
  const invoices = records.filter(r => r.invoiceDoc && r.invoiceDoc.status !== 'Cancelled').map(r => {
    const total = docTotals(r.invoiceDoc).total, paid = finance(r).paid, doc = r.invoiceDoc;
    const dueOn = doc.paymentTerm === 'Due by date' ? doc.dueDate : doc.paymentTerm === 'Paid in advance' ? doc.serviceDate || doc.issuedAt : doc.paymentTerm === 'Due on receipt' ? doc.issuedAt : doc.serviceDate || doc.issuedAt;
    return {r, total, paid: Math.min(paid, total), left: Math.max(0, total - paid), dueOn, draft: doc.status === 'Draft'};
  });
  const invoiced = invoices.reduce((s, i) => s + i.total, 0);
  const paidOnInvoices = invoices.reduce((s, i) => s + i.paid, 0);
  const unpaid = invoices.filter(i => i.left > 0);
  const outstanding = unpaid.reduce((s, i) => s + i.left, 0);
  const overdue = unpaid.filter(i => i.dueOn && i.dueOn < today);
  const received = records.reduce((s, r) => s + finance(r).paid, 0);
  const payers = records.filter(r => finance(r).paid > 0).length;
  const deposits = records.filter(r => !r.invoiceDoc && finance(r).paid > 0).reduce((s, r) => s + finance(r).paid, 0);
  const notInvoiced = booked.filter(r => !r.invoiceDoc && finance(r).quote > 0);
  const notInvoicedValue = notInvoiced.reduce((s, r) => s + Math.max(0, finance(r).quote - finance(r).paid), 0);
  const profitJobs = liveJobs.filter(j => finance(j).quote > 0);
  const revenue = profitJobs.reduce((s, j) => s + finance(j).quote, 0);
  const profit = profitJobs.reduce((s, j) => s + finance(j).profit, 0);
  const noCost = profitJobs.filter(j => !finance(j).cost).length;
  const collected = pct(paidOnInvoices, invoiced);

  // Last six months: what was invoiced (by invoice date) against what came in (by payment date).
  const months = Array.from({length: 6}, (_, i) => { const d = new Date(today.slice(0, 7) + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 5 + i); return d.toISOString().slice(0, 7); });
  const monthly = months.map(m => ({
    m,
    invoiced: invoices.filter(i => (i.r.invoiceDoc.issuedAt || '').startsWith(m)).reduce((s, i) => s + i.total, 0),
    received: records.reduce((s, r) => s + (r.payments?.length ? r.payments.filter(p => (p.date || '').startsWith(m)).reduce((a, p) => a + (Number(p.amountPence) || 0), 0) : 0), 0),
  }));
  const monthMax = Math.max(1, ...monthly.flatMap(x => [x.invoiced, x.received]));
  const hasMonthly = monthly.some(x => x.invoiced || x.received);

  const jobsToday = jobs.filter(j => j.date === today);
  const week = Array.from({length: 7}, (_, i) => addDays(today, i)).map(d => ({date: d, count: booked.filter(j => j.date === d && j.status !== 'Cancelled').length}));
  const weekMax = Math.max(1, ...week.map(d => d.count));
  const weekTotal = week.reduce((s, d) => s + d.count, 0);

  const status = statusGroups.map(([label, keys, color]) => ({label, color, count: jobs.filter(j => keys.includes(j.status)).length}));
  const statusTotal = status.reduce((s, x) => s + x.count, 0);

  const services = [...new Set(booked.map(r => r.service || 'Service to confirm'))].map(name => {
    const list = booked.filter(r => (r.service || 'Service to confirm') === name);
    return {name, count: list.length, value: list.reduce((s, r) => s + finance(r).quote, 0)};
  }).sort((a, b) => b.value - a.value || b.count - a.count).slice(0, 6);
  const serviceMax = Math.max(1, ...services.map(s => financial ? s.value : s.count));

  const team = cleanerGroups.map(([label, copy]) => ({label, copy, count: cleaners.filter(c => (c.cleanerStatus || 'Applicant') === label).length})).filter(g => g.count);
  const teamMax = Math.max(1, ...team.map(g => g.count));
  const ready = cleaners.filter(c => ['Available', 'Active'].includes(c.cleanerStatus));
  const busyIds = new Set(upcoming.map(j => j.cleanerProfileId).filter(Boolean));
  const noCleaner = upcoming.filter(j => !j.cleanerProfileId && !j.cleaner);

  const agentDue = (state.agents || []).filter(a => isDue(a.followupDate) && a.outreachStatus !== 'Not interested');
  const attention = [
    [seeJobs, noCleaner.length, 'Upcoming work with no cleaner', 'Assign someone before the day so the customer is covered.', '/bookings'],
    [has(user, 'jobs.review'), jobs.filter(j => j.status === 'Awaiting review').length, 'Finished jobs to review', 'Check the photos and checklist, then mark them complete.', '/jobs'],
    [financial, booked.filter(r => r.status === 'Completed' && !r.invoiceDoc).length, 'Completed work not invoiced', 'Send the invoice while the clean is fresh in the customer’s mind.', '/invoices'],
    [financial, overdue.length, 'Invoices past their due date', overdue.length ? `${gbp(overdue.reduce((s, i) => s + i.left, 0))} to chase. A friendly reminder usually does it.` : 'Nobody owes you money past the agreed date.', '/invoices'],
    [has(user, 'cleaners.view'), cleaners.filter(c => c.cleanerStatus === 'Applicant').length, 'Cleaner applicants to review', 'Call them, check right to work, then set them to Available.', '/cleaners'],
    [has(user, 'cleaners.sensitive'), cleaners.filter(c => !['Applicant', 'Left'].includes(c.cleanerStatus) && c.rtwDocsChecked !== 'Yes').length, 'Working cleaners without a document check', 'Self-reported right to work is not the same as a completed check.', '/cleaners'],
    [has(user, 'agents.view'), agentDue.length, 'Agency follow-ups due', 'Estate and letting agents waiting for your next call.', '/agents'],
  ].filter(([visible]) => visible);
  const attentionCount = attention.reduce((s, [, n]) => s + n, 0);

  const firstName = user.name.split(' ')[0];
  const hour = Number(new Intl.DateTimeFormat('en-GB', {hour: 'numeric', hour12: false, timeZone: 'Europe/London'}).format(new Date()));
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const kpis = [
    {label: 'Jobs today', value: jobsToday.length, note: `${jobs.filter(j => j.status === 'In progress').length} in progress now`, icon: CalendarDays, href: '/schedule', tone: 'teal', visible: seeJobs},
    {label: 'Booked ahead', value: upcoming.length, note: `${weekTotal} in the next 7 days${undated.length ? ` · ${undated.length} without a date` : ''}`, icon: BriefcaseBusiness, href: '/bookings', tone: 'blue', visible: seeJobs},
    {label: 'Cleaners ready', value: ready.length, note: `${busyIds.size} booked on upcoming work · ${cleaners.length} on file`, icon: Users, href: '/cleaners', tone: 'navy', visible: has(user, 'cleaners.view')},
    {label: 'Needs attention', value: attentionCount, note: attentionCount ? 'See your next steps below' : 'Everything is in hand', icon: attentionCount ? AlertTriangle : CheckCircle2, href: '#next-steps', tone: attentionCount ? 'amber' : 'green', visible: attention.length > 0},
  ].filter(k => k.visible);

  const money = [
    {label: 'Invoiced', value: invoiced, note: invoices.length ? `${plural(invoices.length, 'invoice')}${invoices.some(i => i.draft) ? ` · ${invoices.filter(i => i.draft).length} still draft` : ''}` : 'No invoices yet', help: 'Total of every invoice you have raised, except cancelled ones.'},
    {label: 'Received', value: received, note: payers ? `From ${plural(payers, 'customer')}${deposits ? ` · ${gbp(deposits)} as deposits` : ''}` : 'No payments logged yet', help: 'Every payment logged on a booking or job, deposits included.'},
    {label: 'Outstanding', value: outstanding, note: unpaid.length ? `${plural(unpaid.length, 'invoice')} unpaid${overdue.length ? ` · ${overdue.length} overdue` : ''}` : 'Every invoice is paid', help: 'Still to come in on the invoices you have sent.', tone: overdue.length ? 'warn' : ''},
    {label: 'Gross profit', value: profit, note: profitJobs.length ? `${pct(profit, revenue)}% margin on ${plural(profitJobs.length, 'job')}` : 'Appears once jobs have a price', help: noCost ? `${plural(noCost, 'job')} ${noCost === 1 ? 'has' : 'have'} no cleaner pay entered yet, so profit looks higher than it will be.` : 'Job prices minus cleaner pay and materials.', tone: noCost ? 'warn' : ''},
  ];

  return (
    <div className="operations-dashboard">
      <header className="dashboard-welcome">
        <div>
          <span className="eyebrow">{new Intl.DateTimeFormat('en-GB', {dateStyle: 'full', timeZone: 'Europe/London'}).format(new Date())}</span>
          <h1>{greeting}, {firstName}.</h1>
          <p>Your booked work, cleaners and money in one place. Leads have their own overview.</p>
        </div>
        <div className="page-actions">
          {has(user, 'enquiries.view') && <Link className="button secondary" href="/leads-overview">Leads overview<ArrowRight size={17} /></Link>}
          {has(user, 'jobs.create') && <button className="button" onClick={createJob}><Plus size={17} />Create job</button>}
        </div>
      </header>

      {!!kpis.length && <div className="dashboard-kpis" style={{'--cols': kpis.length}}>
        {kpis.map(({label, value, note, icon: Icon, href, tone}) => (
          <Link className={`dashboard-kpi tone-${tone}`} href={href} key={label}>
            <div className="kpi-top"><span>{label}</span><i><Icon size={19} /></i></div>
            <strong>{value}</strong>
            <small>{note}<ArrowRight size={15} /></small>
          </Link>
        ))}
      </div>}

      {financial && <section className="dashboard-money" aria-label="Money at a glance">
        <div className="money-heading">
          <span><HandCoins size={22} /></span>
          <div><h2>Money at a glance</h2><p>Invoices, payments and profit across all bookings and jobs</p></div>
        </div>
        <div className="money-grid">
          {money.map(({label, value, note, help, tone}) => <article key={label} className={tone ? 'money-' + tone : ''}><small>{label}</small><strong>{gbp(value)}</strong><span className="money-note">{note}</span><p>{help}</p></article>)}
        </div>
        <div className="money-progress">
          <div><span>Collected against invoices</span><strong>{invoiced ? `${collected}% · ${gbp(paidOnInvoices)} of ${gbp(invoiced)}` : 'No invoices yet'}</strong></div>
          <div className="meter" role="meter" aria-label="Share of invoiced value received" aria-valuemin={0} aria-valuemax={100} aria-valuenow={collected}><i style={{width: collected + '%'}} /></div>
          {notInvoiced.length > 0 && <p className="money-foot"><Receipt size={15} />{gbp(notInvoicedValue)} of booked work is not invoiced yet ({plural(notInvoiced.length, 'booking')}). <Link href="/invoices">Raise invoices <ArrowRight size={14} /></Link></p>}
        </div>
      </section>}

      <div className="dashboard-row">
        {seeJobs && <Panel eyebrow="Coming up" title="Upcoming bookings" sub={upcoming.length ? `${plural(upcoming.length, 'booking')} from today, soonest first` : 'Nothing booked from today'} action={<Link className="text-link" href="/bookings">All bookings <ArrowRight size={15} /></Link>}>
          {upcoming.length
            ? <ul className="upcoming-list">{upcoming.slice(0, 6).map(j => {
                const who = cleanerName(j);
                return <li key={j.id}>
                  <span className="upcoming-date"><b>{shortDate(j.date).split(' ').slice(1).join(' ')}</b><small>{weekday(j.date)}{j.time ? ' · ' + j.time : ''}</small></span>
                  <div><strong>{j.customer || j.name || j.title || 'Customer'}</strong><small>{[j.service, j.postcode || j.area].filter(Boolean).join(' · ') || 'Details to confirm'}</small></div>
                  <span className="upcoming-meta">{financial && finance(j).quote > 0 && <b>{gbp(finance(j).quote)}</b>}{j.pending ? <span className="op-tag">Job not created</span> : who ? <small>{who}</small> : <span className="op-tag overdue">No cleaner</span>}</span>
                </li>;
              })}</ul>
            : <Quiet icon={CalendarDays} title="No bookings ahead." copy="Book a lead from the pipeline and it appears here." />}
          {undated.length > 0 && <p className="field-hint">{plural(undated.length, 'booking')} still {undated.length === 1 ? 'needs' : 'need'} a date.</p>}
        </Panel>}

        {seeJobs && <Panel eyebrow="Next 7 days" title="The week ahead" sub="Booked work per day, including leads booked but not yet made into jobs" action={<Link className="text-link" href="/schedule">Schedule <ArrowRight size={15} /></Link>}>
          <div className="week-chart" role="img" aria-label={`Bookings over the next seven days: ${week.map(d => `${weekday(d.date)} ${d.count}`).join(', ')}`}>
            {week.map((d, i) => (
              <div className={`week-col${i === 0 ? ' today' : ''}`} key={d.date} title={`${weekday(d.date)} ${d.date}: ${plural(d.count, 'booking')}`}>
                <div className="week-bar"><i style={{height: d.count ? Math.max(6, d.count / weekMax * 100) + '%' : '0'}} /></div>
                <strong>{d.count}</strong>
                <span>{i === 0 ? 'Today' : weekday(d.date)}</span>
              </div>
            ))}
          </div>
          <p className="field-hint">{weekTotal ? `${plural(weekTotal, 'booking')} this week. ${ready.length ? `${plural(ready.length, 'cleaner')} ready to cover them.` : 'No cleaners are marked ready.'}` : 'Nothing booked this week yet.'}</p>
        </Panel>}
      </div>

      <div className="dashboard-row">
        <Panel eyebrow="What needs attention" title="Your next steps" sub="Each line opens the page where you can sort it" className="next-steps">
          <div className="focus-list" id="next-steps">
            {attention.map(([, count, label, copy, href]) => (
              <Link className="focus-row" href={href} key={label}>
                <span className={count ? 'focus-count' : 'focus-count clear'}>{count || <CheckCircle2 size={17} aria-label="All clear" />}</span>
                <div><strong>{label}</strong><small>{copy}</small></div>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </Panel>

        {seeJobs && <Panel eyebrow="Delivery" title="Jobs by status" sub={statusTotal ? `Where all ${plural(statusTotal, 'job')} stand right now` : ''} action={<Link className="text-link" href="/tracker">Live tracker <ArrowRight size={15} /></Link>}>
          {statusTotal
            ? <>
                <div className="stacked-bar" role="img" aria-label={status.map(s => `${s.label} ${s.count}`).join(', ')}>
                  {status.filter(s => s.count).map(s => <i key={s.label} style={{flexGrow: s.count, background: s.color}} title={`${s.label}: ${s.count}`} />)}
                </div>
                <ul className="status-legend">
                  {status.map(s => <li key={s.label}><span className="swatch" style={{background: s.color}} /><span>{s.label}</span><strong>{s.count}</strong><small>{pct(s.count, statusTotal)}%</small></li>)}
                </ul>
                <p className="field-hint">Unassigned jobs need a cleaner. Awaiting review means the cleaner has finished and the photos need checking.</p>
              </>
            : <Quiet icon={BriefcaseBusiness} title="No jobs yet." copy="Status totals appear once work is booked." />}
        </Panel>}
      </div>

      {seeJobs && <section className="panel dashboard-jobs">
        <div className="panel-head">
          <div><span className="eyebrow">On the calendar</span><h2>Today’s work</h2></div>
          <Link className="text-link" href="/jobs">All jobs <ArrowRight size={15} /></Link>
        </div>
        {jobsToday.length
          ? jobsTable(jobsToday, {pageSize: 5})
          : <Quiet icon={CalendarDays} title="A little room in the diary." copy="No jobs are scheduled for today. Plan the next booking when you’re ready." />}
      </section>}

      <div className="dashboard-row">
        {seeJobs && <Panel eyebrow="What you deliver" title="Booked work by service" sub={financial ? 'Value of all booked work, largest first' : 'Number of bookings per service'}>
          {services.length
            ? <div className="funnel">{services.map(s => <div className="funnel-row" key={s.name} title={`${s.name}: ${plural(s.count, 'booking')}${financial ? ' · ' + gbp(s.value) : ''}`}>
                <span>{s.name}<small>{plural(s.count, 'booking')}</small></span>
                <div className="bar-track"><i style={{width: (financial ? s.value : s.count) / serviceMax * 100 + '%'}} /></div>
                <strong className={financial ? 'wide' : ''}>{financial ? gbp(s.value) : s.count}</strong>
              </div>)}</div>
            : <Quiet icon={Sparkles} title="No booked work yet." copy="Services appear here once you book a job." />}
        </Panel>}

        {has(user, 'cleaners.view') && <Panel eyebrow="Your team" title="Cleaner capacity" sub={`${plural(cleaners.length, 'cleaner')} on file · ${ready.length} ready for work`} action={<Link className="text-link" href="/cleaners">Cleaners <ArrowRight size={15} /></Link>}>
          {team.length
            ? <div className="funnel">{team.map(g => <div className="funnel-row" key={g.label} title={`${g.label}: ${g.count}`}>
                <span>{g.label}<small>{g.copy}</small></span>
                <div className="bar-track"><i style={{width: g.count / teamMax * 100 + '%'}} /></div>
                <strong>{g.count}</strong>
              </div>)}</div>
            : <Quiet icon={Users} title="No cleaners yet." copy="Add cleaners or share the careers form." />}
          {upcoming.length > 0 && <p className="field-hint">{busyIds.size} of {ready.length} ready cleaners are booked on upcoming work.{noCleaner.length ? ` ${plural(noCleaner.length, 'booking')} still ${noCleaner.length === 1 ? 'needs' : 'need'} someone.` : ''}</p>}
        </Panel>}
      </div>

      <div className="dashboard-row">
        {financial && <Panel eyebrow="Last six months" title="Invoiced and received" sub="Invoices by the date raised, payments by the date they came in">
          {hasMonthly
            ? <>
                <div className="month-chart" role="img" aria-label={monthly.map(x => `${monthLabel(x.m)}: invoiced ${gbp(x.invoiced)}, received ${gbp(x.received)}`).join('; ')}>
                  {monthly.map(x => <div className="month-col" key={x.m} title={`${monthLabel(x.m)}: invoiced ${gbp(x.invoiced)} · received ${gbp(x.received)}`}>
                    <div className="month-bars"><i className="inv" style={{height: x.invoiced / monthMax * 100 + '%'}} /><i className="rec" style={{height: x.received / monthMax * 100 + '%'}} /></div>
                    <span>{monthLabel(x.m)}</span>
                  </div>)}
                </div>
                <ul className="status-legend inline"><li><span className="swatch" style={{background: 'var(--chart-1)'}} /><span>Invoiced</span></li><li><span className="swatch" style={{background: 'var(--chart-4)'}} /><span>Received</span></li></ul>
              </>
            : <Quiet icon={Receipt} title="Nothing invoiced yet." copy="Raise an invoice on a booking and log payments to see the trend." />}
        </Panel>}
        <Panel eyebrow="Latest" title="Recent activity" sub="The last changes made by your team" action={<Link className="text-link" href="/notifications">View all <ArrowRight size={15} /></Link>}>
          {state.audit.length
            ? <ul className="mini-timeline">{state.audit.slice(0, 6).map(a => <li key={a.id}><strong>{a.action}</strong><small>{a.name} · {new Date(a.created).toLocaleString('en-GB')}</small></li>)}</ul>
            : <Quiet icon={ClipboardCheck} title="No activity yet." copy="Your updates will appear here." />}
        </Panel>
      </div>
    </div>
  );
}
