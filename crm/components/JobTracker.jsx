'use client';
import {useEffect, useMemo, useRef, useState} from 'react';
import Link from 'next/link';
import {
  AlertTriangle, ArrowRight, BadgeCheck, Ban, Camera, CheckCircle2, ClipboardCheck, ClipboardList, Clock3, Columns3,
  ExternalLink, ImageOff, LayoutList, MapPin, Phone, Play, RefreshCw, RotateCcw, Search, Send, ShieldCheck, UserCheck, X,
} from 'lucide-react';
import {API_ORIGIN} from '../lib/api';
import {checks} from '../lib/demo';
import {has} from '../lib/permissions.mjs';
import {finance, gbp} from '../lib/operations.mjs';
import Pagination, {usePagination} from './Pagination';
import {Avatar, Badge, Empty, PageHeading} from './ui';

/** Main delivery stages, left to right, plus the two exception states. */
const mainStages = [
  {key: 'Unassigned', label: 'To assign', icon: ClipboardList},
  {key: 'Assigned', label: 'Assigned', icon: UserCheck},
  {key: 'In progress', label: 'Cleaning', icon: Play},
  {key: 'Awaiting review', label: 'In review', icon: ShieldCheck},
  {key: 'Completed', label: 'Completed', icon: BadgeCheck},
];
const exceptionStages = [
  {key: 'Re-clean requested', label: 'Re-clean', icon: RotateCcw},
  {key: 'Cancelled', label: 'Cancelled', icon: Ban},
];
const stageOrder = [...mainStages, ...exceptionStages].map(s => s.key);
const periods = ['All dates', 'Today', 'Next 7 days', 'Past'];

const fmtTime = iso => iso ? new Date(iso).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : '';
const fmtDate = d => d ? new Intl.DateTimeFormat('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}).format(new Date(d + 'T12:00:00Z')) : 'No date';
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/**
 * Derive the cleaning process for one job from the records the user can see:
 * Booked → Assigned → Checked in → Before photos → Checklist → After photos → Review → Completed.
 */
function processFor(job, ctx) {
  const {state, canSeePhotos, canSeeLocations} = ctx;
  const cleaner = state.cleaners.find(c => c.id === job.cleanerProfileId);
  const member = state.team.find(t => t.id === job.cleaner);
  const supervisor = state.team.find(t => t.id === job.supervisor);
  const photos = state.evidence.filter(e => e.jobId === job.id).sort((a, b) => String(a.created).localeCompare(String(b.created)));
  const before = photos.filter(p => p.stage === 'Before'), after = photos.filter(p => p.stage === 'After');
  const visits = state.locations.filter(l => l.jobId === job.id).sort((a, b) => String(a.created).localeCompare(String(b.created)));
  const checkIn = visits.find(v => v.action === 'Check in'), checkOut = [...visits].reverse().find(v => v.action === 'Check out');
  const ticked = (job.checklist || []).filter(Boolean).length;
  const status = job.status || 'Unassigned';
  const started = ['In progress', 'Awaiting review', 'Completed', 'Re-clean requested'].includes(status);
  const submitted = ['Awaiting review', 'Completed'].includes(status);
  const completed = status === 'Completed';
  const assigneeName = cleaner?.name || member?.name || '';
  const actorName = id => state.team.find(t => t.id === id)?.name || 'Team member';

  const steps = [
    {key: 'booked', label: 'Booked', icon: ClipboardList, done: true, detail: `${job.service || 'Cleaning job'} · ${fmtDate(job.date)} ${job.time || ''}–${job.end || ''}`},
    {key: 'assigned', label: 'Assigned', icon: UserCheck, done: !!assigneeName, detail: assigneeName ? `${assigneeName}${supervisor ? ' · supervised by ' + supervisor.name : ''}` : 'Waiting for a cleaner'},
    {key: 'checkin', label: 'Checked in', icon: MapPin, done: !!checkIn || started,
      detail: checkIn ? `${actorName(checkIn.actor)} · ${fmtTime(checkIn.created)}${checkOut ? ' · checked out ' + fmtTime(checkOut.created) : ''}` : started ? (canSeeLocations ? 'Started without a recorded check-in' : 'Job started') : 'Not on site yet'},
    {key: 'before', label: 'Before photos', icon: Camera, done: before.length > 0 || (!canSeePhotos && started),
      detail: !canSeePhotos ? 'Photos are private to your role' : before.length ? `${before.length} photo${before.length > 1 ? 's' : ''} · ${fmtTime(before[0].created)}` : 'No before photos yet'},
    {key: 'checklist', label: 'Cleaning checklist', icon: ClipboardCheck, done: ticked === checks.length || submitted, detail: `${ticked} of ${checks.length} tasks done`, partial: ticked > 0 && ticked < checks.length},
    {key: 'after', label: 'After photos', icon: Camera, done: after.length > 0 || (!canSeePhotos && submitted),
      detail: !canSeePhotos ? 'Photos are private to your role' : after.length ? `${after.length} photo${after.length > 1 ? 's' : ''} · ${fmtTime(after[after.length - 1].created)}` : 'No after photos yet'},
    {key: 'review', label: 'Submitted for review', icon: Send, done: submitted, detail: submitted ? `Reviewer: ${supervisor?.name || 'any supervisor'}` : 'Not submitted yet'},
    {key: 'complete', label: 'Approved & complete', icon: BadgeCheck, done: completed, detail: completed ? 'Signed off' : 'Awaiting approval'},
  ];
  const blocked = status === 'Cancelled';
  const currentIndex = blocked || completed ? -1 : steps.findIndex(s => !s.done);
  steps.forEach((s, i) => { s.state = blocked ? 'blocked' : s.done ? 'done' : i === currentIndex ? 'current' : 'pending'; });
  const doneCount = steps.filter(s => s.done).length;
  return {
    steps, before, after, photos, visits, checkIn, checkOut, ticked, status, cleaner, member, supervisor, assigneeName,
    current: currentIndex >= 0 ? steps[currentIndex] : null,
    percent: blocked ? 0 : Math.round(doneCount / steps.length * 100),
    issues: state.issues.filter(i => i.jobId === job.id),
  };
}

function Stepper({steps, compact = false}) {
  return (
    <ol className={`stepper${compact ? ' compact' : ''}`} aria-label="Cleaning process">
      {steps.map(s => (
        <li key={s.key} className={`step ${s.state}${s.partial ? ' partial' : ''}`} title={`${s.label}: ${s.detail}`}>
          <span className="step-dot" aria-hidden="true">{s.state === 'done' ? <CheckCircle2 size={compact ? 12 : 15} /> : <s.icon size={compact ? 11 : 14} />}</span>
          {!compact && <span className="step-label">{s.label}</span>}
          <span className="sr">{s.label}: {s.state === 'done' ? 'done' : s.state}</span>
        </li>
      ))}
    </ol>
  );
}

function Assignee({p}) {
  return p.assigneeName
    ? <span className="person"><Avatar name={p.assigneeName} size="small" /><span>{p.assigneeName}</span></span>
    : <span className="unassigned-pill">Unassigned</span>;
}

function TrackerDialog({title, onClose, children}) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement, node = ref.current;
    node.querySelector('button')?.focus();
    const listener = e => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const nodes = [...node.querySelectorAll('button,a[href],input,select,textarea')].filter(n => !n.disabled && n.offsetParent !== null);
      if (!nodes.length) return;
      const first = nodes[0], last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', listener);
    return () => { document.removeEventListener('keydown', listener); previous?.focus(); };
  }, [onClose]);
  return (
    <div className="op-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="op-dialog tracker-dialog" role="dialog" aria-modal="true" aria-labelledby="tracker-dialog-title" ref={ref}>
        <header>
          <div><span className="eyebrow">Live job tracker</span><h2 id="tracker-dialog-title">{title}</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close job details"><X size={20} /></button>
        </header>
        <div className="op-dialog-body">{children}</div>
      </section>
    </div>
  );
}

function JobDetail({job, p, state, user, busy, onPatch}) {
  const canSeePhotos = has(user, 'evidence.view');
  const activity = state.audit.filter(a => a.record_id === job.id).slice(0, 8);
  const f = finance(job);
  const actions = [
    has(user, 'jobs.work') && ['Assigned', 'Re-clean requested'].includes(job.status) && {label: 'Start job', icon: Play, changes: {status: 'In progress'}},
    has(user, 'jobs.work') && job.status === 'In progress' && {label: 'Submit for review', icon: Send, changes: {status: 'Awaiting review'}},
    has(user, 'jobs.review') && job.status === 'Awaiting review' && {label: 'Approve completion', icon: BadgeCheck, changes: {status: 'Completed'}},
    has(user, 'jobs.edit') && job.status === 'Awaiting review' && {label: 'Request re-clean', icon: RotateCcw, changes: {status: 'Re-clean requested'}, secondary: true},
  ].filter(Boolean);
  return (
    <div className="tracker-detail">
      <div className="detail-summary">
        <div className="detail-status">
          <Badge>{job.status}</Badge>
          <div className="detail-progress">
            <div className="progress-track"><span style={{width: p.percent + '%'}} /></div>
            <strong>{p.percent}%</strong>
          </div>
          {p.current && <p>Next step: <strong>{p.current.label}</strong></p>}
        </div>
        <dl className="detail-facts">
          <div><dt>Customer</dt><dd>{job.customer || '—'}</dd></div>
          <div><dt>Service</dt><dd>{job.service || '—'}</dd></div>
          <div><dt>Address</dt><dd>{[job.address, job.postcode].filter(Boolean).join(', ') || '—'}</dd></div>
          <div><dt>When</dt><dd>{fmtDate(job.date)} · {job.time}–{job.end}</dd></div>
          <div><dt>Cleaner</dt><dd>{p.assigneeName || 'Unassigned'}{p.cleaner?.phone && <a className="text-link small" href={`tel:${p.cleaner.phone}`}><Phone size={13} />{p.cleaner.phone}</a>}</dd></div>
          <div><dt>Supervisor</dt><dd>{p.supervisor?.name || 'Not set'}</dd></div>
          {has(user, 'finance.view') && <div><dt>Quote / balance</dt><dd>{gbp(f.quote)} · {gbp(f.balance)} due</dd></div>}
        </dl>
      </div>

      {job.status === 'Re-clean requested' && <div className="notice warning"><strong>Re-clean requested.</strong> The checklist was reset; fresh evidence is needed before resubmitting.</div>}
      {job.status === 'Cancelled' && <div className="notice error"><strong>This job was cancelled.</strong> The process below is paused.</div>}

      <div className="detail-columns">
        <section>
          <h3>Cleaning process</h3>
          <ol className="timeline">
            {p.steps.map(s => (
              <li key={s.key} className={`timeline-step ${s.state}`}>
                <span className="timeline-dot">{s.state === 'done' ? <CheckCircle2 size={16} /> : <s.icon size={15} />}</span>
                <div><strong>{s.label}</strong><small>{s.detail}</small></div>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h3>Checklist <span className="muted-count">{p.ticked}/{checks.length}</span></h3>
          <ul className="check-readout">
            {checks.map((c, i) => <li key={c} className={job.checklist?.[i] ? 'ticked' : ''}>{job.checklist?.[i] ? <CheckCircle2 size={16} /> : <span className="check-empty" />}{c}</li>)}
          </ul>
          {!!p.issues.length && <>
            <h3 className="spaced">Issues</h3>
            {p.issues.map(i => <div className="notice warning" key={i.id}><strong><AlertTriangle size={14} /> {i.title}</strong><p>{i.details}</p></div>)}
          </>}
        </section>
      </div>

      <section className="evidence-compare">
        <h3>Photo evidence</h3>
        {canSeePhotos ? (
          <div className="compare-grid">
            {[['Before', p.before], ['After', p.after]].map(([label, list]) => (
              <div key={label} className="compare-col">
                <div className="compare-head"><Badge>{label}</Badge><span>{list.length} photo{list.length === 1 ? '' : 's'}</span></div>
                {list.length
                  ? <div className="compare-photos">{list.map(e => <a key={e.id} href={`${API_ORIGIN}/api/media/${e.id}`} target="_blank" rel="noopener noreferrer"><img src={`${API_ORIGIN}/api/media/${e.id}`} alt={`${label}: ${e.name}`} loading="lazy" /><small>{fmtTime(e.created)}</small></a>)}</div>
                  : <div className="compare-empty"><ImageOff size={22} /><span>No {label.toLowerCase()} photos yet</span></div>}
              </div>
            ))}
          </div>
        ) : <p className="muted-text">Your role cannot view job photographs.</p>}
      </section>

      {!!activity.length && <section>
        <h3>Job activity</h3>
        <ul className="mini-timeline">{activity.map(a => <li key={a.id}><strong>{a.action}</strong><small>{a.name} · {fmtTime(a.created)}</small></li>)}</ul>
      </section>}

      <div className="op-dialog-actions">
        {actions.map(a => <button key={a.label} className={`button${a.secondary ? ' secondary' : ''}`} disabled={busy} onClick={() => onPatch(job, a.changes)}><a.icon size={17} />{a.label}</button>)}
        <Link className="button secondary" href={`/jobs/detail/?id=${encodeURIComponent(job.id)}`}><ExternalLink size={16} />Open full job</Link>
      </div>
    </div>
  );
}

export default function JobTracker({state, user, busy, refresh, onPatch}) {
  const [view, setView] = useState('board'), [stage, setStage] = useState(''), [query, setQuery] = useState('');
  const [period, setPeriod] = useState('All dates'), [person, setPerson] = useState(''), [openId, setOpenId] = useState('');
  const [updated, setUpdated] = useState(() => new Date()), [refreshing, setRefreshing] = useState(false);
  const today = new Date().toLocaleDateString('en-CA', {timeZone: 'Europe/London'});
  const ctx = {state, canSeePhotos: has(user, 'evidence.view'), canSeeLocations: has(user, 'locations.view')};

  useEffect(() => { try { const v = localStorage.getItem('crm.tracker.view'); if (v === 'list' || v === 'board') setView(v); } catch {} }, []);
  function chooseView(v) { setView(v); try { localStorage.setItem('crm.tracker.view', v); } catch {} }
  async function reload() {
    setRefreshing(true);
    try { await refresh(); setUpdated(new Date()); } catch {} finally { setRefreshing(false); }
  }
  // Live view: refresh every 30 seconds while the tab is visible.
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') reload(); }, 30000);
    return () => clearInterval(t);
  }, []);

  const tracked = useMemo(() => state.jobs.map(job => ({job, p: processFor(job, ctx)})), [state]);
  const people = [...new Set(tracked.map(t => t.p.assigneeName).filter(Boolean))].sort();
  const matches = ({job, p}) => {
    if (person && p.assigneeName !== person) return false;
    if (period === 'Today' && job.date !== today) return false;
    if (period === 'Next 7 days' && !(job.date >= today && job.date <= addDays(today, 6))) return false;
    if (period === 'Past' && !(job.date < today)) return false;
    return `${job.title} ${job.customer} ${job.address} ${job.postcode} ${p.assigneeName}`.toLowerCase().includes(query.toLowerCase());
  };
  const scoped = tracked.filter(matches).sort((a, b) => `${a.job.date} ${a.job.time}`.localeCompare(`${b.job.date} ${b.job.time}`));
  const filtered = stage ? scoped.filter(t => t.job.status === stage) : scoped;
  const count = key => scoped.filter(t => t.job.status === key).length;
  const pager = usePagination([...filtered].sort((a, b) => stageOrder.indexOf(a.job.status) - stageOrder.indexOf(b.job.status) || `${a.job.date} ${a.job.time}`.localeCompare(`${b.job.date} ${b.job.time}`)), {pageSize: 10, resetKey: [stage, query, period, person].join('|')});
  const open = tracked.find(t => t.job.id === openId);
  const live = scoped.filter(t => t.job.status === 'In progress').length;
  const boardStages = [...mainStages, ...exceptionStages.filter(s => count(s.key))].filter(s => !stage || s.key === stage);

  const card = ({job, p}) => (
    <button key={job.id} className={`track-card status-${job.status.toLowerCase().replaceAll(' ', '-')}`} onClick={() => setOpenId(job.id)} aria-label={`${job.title}, ${job.status}. Open details`}>
      <div className="track-card-top">
        <strong>{job.title}</strong>
        <span className="track-pct">{p.percent}%</span>
      </div>
      <small className="track-meta"><Clock3 size={13} />{fmtDate(job.date)} · {job.time}–{job.end}</small>
      <small className="track-meta"><MapPin size={13} />{[job.customer, job.address].filter(Boolean).join(' · ') || 'Address to confirm'}</small>
      <Stepper steps={p.steps} compact />
      <div className="track-card-foot">
        <Assignee p={p} />
        {p.current && <span className="next-step">Next: {p.current.label}</span>}
        {!!p.issues.length && <span className="issue-flag" title={`${p.issues.length} issue(s) reported`}><AlertTriangle size={13} />{p.issues.length}</span>}
      </div>
    </button>
  );

  return <>
    <PageHeading eyebrow="Plan & deliver" title="Live job tracker" copy="Every job’s stage, who is on it and how far the clean has progressed — from assignment to photo evidence.">
      <span className="live-indicator"><i className="live-dot" />{live} cleaning now · updated {updated.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}</span>
      <button className="button secondary" onClick={reload} disabled={refreshing}><RefreshCw size={16} className={refreshing ? 'spin' : ''} />Refresh</button>
    </PageHeading>

    <section className="stage-flow" aria-label="Jobs by stage">
      <div className="stage-main">
        {mainStages.map((s, i) => (
          <div className="stage-cell" key={s.key}>
            <button className={`stage-card${stage === s.key ? ' selected' : ''}`} aria-pressed={stage === s.key} onClick={() => setStage(stage === s.key ? '' : s.key)}>
              <span className="stage-icon"><s.icon size={18} /></span>
              <span className="stage-text"><small>Step {i + 1}</small><strong>{s.label}</strong></span>
              <b>{count(s.key)}</b>
            </button>
            {i < mainStages.length - 1 && <ArrowRight size={16} className="stage-arrow" aria-hidden="true" />}
          </div>
        ))}
      </div>
      <div className="stage-exceptions">
        {exceptionStages.map(s => (
          <button key={s.key} className={`stage-chip${stage === s.key ? ' selected' : ''}`} aria-pressed={stage === s.key} onClick={() => setStage(stage === s.key ? '' : s.key)}>
            <s.icon size={15} />{s.label}<b>{count(s.key)}</b>
          </button>
        ))}
        {stage && <button className="text-link small" onClick={() => setStage('')}>Clear stage filter</button>}
      </div>
    </section>

    <div className="tracker-toolbar">
      <label className="search"><Search size={17} /><input type="search" placeholder="Search job, customer, address or cleaner" aria-label="Search jobs" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <select aria-label="Date range" value={period} onChange={e => setPeriod(e.target.value)}>{periods.map(p => <option key={p}>{p}</option>)}</select>
      <select aria-label="Assigned cleaner" value={person} onChange={e => setPerson(e.target.value)}><option value="">Everyone</option>{people.map(n => <option key={n}>{n}</option>)}</select>
      <div className="view-toggle" role="group" aria-label="Layout">
        <button className={view === 'board' ? 'selected' : ''} aria-pressed={view === 'board'} onClick={() => chooseView('board')}><Columns3 size={16} />Board</button>
        <button className={view === 'list' ? 'selected' : ''} aria-pressed={view === 'list'} onClick={() => chooseView('list')}><LayoutList size={16} />List</button>
      </div>
    </div>

    {!state.jobs.length
      ? <section className="panel"><Empty text="No jobs to track yet." hint="Create or book a job and it will appear here with its live progress." icon="Activity" /></section>
      : view === 'board'
        ? <div className="track-board" style={{'--cols': boardStages.length}}>
            {boardStages.map(s => {
              const items = filtered.filter(t => t.job.status === s.key);
              return <section className="track-column" key={s.key} aria-label={`${s.label}: ${items.length} jobs`}>
                <header><span className="stage-icon small"><s.icon size={15} /></span><strong>{s.label}</strong><b>{items.length}</b></header>
                <div className="track-column-body">{items.length ? items.map(card) : <p className="column-empty">No jobs</p>}</div>
              </section>;
            })}
          </div>
        : <section className="panel track-list">
            {pager.items.length
              ? pager.items.map(({job, p}) => (
                  <button key={job.id} className="track-row" onClick={() => setOpenId(job.id)}>
                    <div className="track-row-main">
                      <strong>{job.title}</strong>
                      <small><Clock3 size={13} />{fmtDate(job.date)} · {job.time}–{job.end}</small>
                      <small><MapPin size={13} />{[job.customer, job.address].filter(Boolean).join(' · ') || 'Address to confirm'}</small>
                    </div>
                    <div className="track-row-steps"><Stepper steps={p.steps} /></div>
                    <div className="track-row-side">
                      <Badge>{job.status}</Badge>
                      <Assignee p={p} />
                      <div className="mini-progress"><div className="progress-track"><span style={{width: p.percent + '%'}} /></div><small>{p.percent}%</small></div>
                    </div>
                  </button>
                ))
              : <Empty text="No jobs match these filters." hint="Try another stage, date range or cleaner." icon="SearchX" />}
            <Pagination pager={pager} label="jobs" />
          </section>}

    {open && <TrackerDialog title={open.job.title} onClose={() => setOpenId('')}>
      <JobDetail job={open.job} p={open.p} state={state} user={user} busy={busy} onPatch={onPatch} />
    </TrackerDialog>}
  </>;
}
