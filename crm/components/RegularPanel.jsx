'use client';
// Regular cleaning on a job: the repeat schedule, the visit list (Done / Missed / Skipped), pauses, and the weekly
// amount due (visits done × price per visit) with a payment recorded against each week.
import {Fragment, useState} from 'react';
import {CalendarClock, Check, ChevronLeft, ChevronRight, PauseCircle, PencilLine, PlayCircle, Repeat, StopCircle, Trash2, Wallet, X} from 'lucide-react';
import {api} from '../lib/api';
import {has} from '../lib/permissions.mjs';
import {gbp, paymentMethods, ukToday} from '../lib/operations.mjs';
import {docTotals, visitPatterns, weekDays} from '../lib/documents.mjs';
import {addDays, isRegular, nextVisit, regularLine, visitList, weekOf, weeklyLedger} from '../lib/regular.mjs';

const nice = (d, o = {weekday: 'short', day: 'numeric', month: 'short'}) => d ? new Intl.DateTimeFormat('en-GB', {...o, timeZone: 'UTC'}).format(new Date(d + 'T12:00:00Z')) : '';
const pounds = p => p == null || p === '' ? '' : (Number(p) / 100).toFixed(2);
const toPence = v => { const s = String(v ?? '').trim(); if (!s) return null; if (!/^\d+(\.\d{1,2})?$/.test(s)) throw Error('Money values must be positive with up to two decimal places.'); return Math.round(Number(s) * 100); };

function SetupForm({job, user, busy, onSave, onCancel}) {
  const r = job.regular || {}, doc = [job.invoiceDoc, job.quoteDoc].find(d => d?.priceBy === 'hour' && d.visitPattern) || {};
  const [f, setF] = useState({
    pattern: r.pattern || doc.visitPattern || 'Weekly', days: r.days || doc.visitDays || [], hours: r.hours ?? doc.visitHours ?? '', start: r.start || doc.startTime || job.time || '',
    from: r.from || doc.serviceDate || job.date || ukToday(), until: r.until || '',
    price: pounds(r.pricePence ?? (doc.items?.length ? docTotals(doc).total : null)), pay: pounds(r.payPence),
  });
  const set = (k, v) => setF({...f, [k]: v}), money = has(user, 'finance.edit');
  const needsDays = ['Weekly', 'Fortnightly', 'Specific days'].includes(f.pattern);
  function submit(e) {
    e.preventDefault();
    try { onSave({action: 'setup', pattern: f.pattern, days: needsDays ? f.days : [], hours: f.hours === '' ? null : Number(f.hours), start: f.start, from: f.from, until: f.until, ...(money ? {pricePence: toPence(f.price), payPence: toPence(f.pay)} : {})}); }
    catch (err) { alert(err.message); }
  }
  return <form className="reg-form" onSubmit={submit}>
    <div className="reg-grid">
      <label className="op-field"><span>How often</span><select value={f.pattern} onChange={e => set('pattern', e.target.value)}>{visitPatterns.map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="op-field"><span>Hours each visit</span><input type="number" min="0" max="24" step="0.25" value={f.hours} onChange={e => set('hours', e.target.value)} /></label>
      <label className="op-field"><span>Start time</span><input type="time" value={f.start} onChange={e => set('start', e.target.value)} /></label>
      <label className="op-field"><span>First visit</span><input type="date" required value={f.from} onChange={e => set('from', e.target.value)} /></label>
      <label className="op-field"><span>Last visit (optional)</span><input type="date" value={f.until} onChange={e => set('until', e.target.value)} /></label>
      {money && <label className="op-field"><span>Customer price per visit (£)</span><input inputMode="decimal" value={f.price} onChange={e => set('price', e.target.value)} placeholder="e.g. 45.00" /></label>}
      {money && <label className="op-field"><span>Cleaner pay per visit (£)</span><input inputMode="decimal" value={f.pay} onChange={e => set('pay', e.target.value)} placeholder="Optional" /></label>}
    </div>
    {needsDays && <div className="doc-days reg-days" role="group" aria-label="Days">{weekDays.map(d => <button type="button" key={d} className={f.days.includes(d) ? 'on' : ''} aria-pressed={f.days.includes(d)} onClick={() => set('days', f.days.includes(d) ? f.days.filter(x => x !== d) : [...f.days, d])}>{d}</button>)}</div>}
    <p className="muted reg-hint">{f.pattern === 'Monthly' ? 'Monthly visits fall on the same date as the first visit.' : f.pattern === 'Daily' ? 'A visit every day from the first visit.' : f.pattern === 'Fortnightly' ? 'Every other week on the chosen days.' : 'Every week on the chosen days.'} The weekly amount due is visits marked Done × price per visit.</p>
    <div className="reg-buttons"><button className="button" disabled={busy}>{job.regular ? 'Save schedule' : 'Make regular'}</button><button type="button" className="button secondary" onClick={onCancel}>Cancel</button></div>
  </form>;
}

export default function RegularPanel({job, user, busy, run}) {
  const today = ukToday(), regular = isRegular(job), r = job.regular || {};
  const [mode, setMode] = useState(''), [offset, setOffset] = useState(0), [paying, setPaying] = useState(null), [allWeeks, setAllWeeks] = useState(false);
  const [pause, setPause] = useState({from: today, to: '', note: ''});
  const edit = has(user, 'jobs.edit'), work = edit || (has(user, 'jobs.work') && [job.cleaner, job.supervisor].includes(user.id));
  const seeMoney = has(user, 'finance.view'), takeMoney = has(user, 'finance.edit');
  const call = (body, msg) => run(() => api(`/jobs/${job.id}/regular`, {method: 'POST', body: {...body, version: job.version}}), msg).then(ok => { if (ok) { setMode(''); setPaying(null); } return ok; });

  if (!regular) {
    if (!edit) return null;
    return <section className="panel padded regular-panel">
      <div className="section-title"><span className="section-icon"><Repeat size={18} /></span><div><h2>Regular cleaning</h2><p>A one-off job. Make it regular for repeat visits, e.g. weekly on Monday and Thursday, paid weekly.</p></div>
        {mode !== 'setup' && <button className="button secondary small" onClick={() => setMode('setup')}><Repeat size={15} />Make regular</button>}</div>
      {mode === 'setup' && <SetupForm job={job} user={user} busy={busy} onSave={b => call(b, 'This job is now regular.')} onCancel={() => setMode('')} />}
    </section>;
  }

  const ended = r.status === 'Ended', pausedNow = (r.pauses || []).find(p => today >= p.from && (!p.to || today <= p.to));
  const next = !ended && nextVisit(job, today);
  const from = addDays(weekOf(today), -14 + offset * 14), to = addDays(from, 27);
  const visits = visitList(job, from, to, today);
  const ledger = weeklyLedger(job, today).reverse(), due = ledger.reduce((a, w) => a + w.duePence, 0), paid = (job.payments || []).reduce((a, p) => a + (Number(p.amountPence) || 0), 0);
  const upto = addDays(today, -1), last = r.until && r.until < upto ? r.until : upto;
  const toConfirm = r.from <= last ? visitList(job, r.from, last, today).filter(v => v.status === 'To confirm').length : 0;

  return <section className="panel padded regular-panel">
    <div className="section-title"><span className="section-icon"><Repeat size={18} /></span><div><h2>Regular cleaning</h2><p>{regularLine(r) || r.pattern}</p></div>
      <span className={`reg-state ${ended ? 'ended' : pausedNow ? 'paused' : 'active'}`}>{ended ? 'Ended' : pausedNow ? 'Paused' : 'Active'}</span></div>

    <dl className="reg-facts">
      <div><dt>Started</dt><dd>{nice(r.from, {day: 'numeric', month: 'short', year: 'numeric'})}</dd></div>
      <div><dt>{ended ? 'Ended' : 'Next visit'}</dt><dd>{ended ? nice(r.until, {day: 'numeric', month: 'short', year: 'numeric'}) : next ? nice(next) + (r.start ? ' · ' + r.start : '') : 'None planned'}</dd></div>
      {seeMoney && <div><dt>Price per visit</dt><dd>{r.pricePence != null ? gbp(r.pricePence) : 'Not set'}</dd></div>}
      {seeMoney && <div><dt>Outstanding</dt><dd className={due - paid > 0 ? 'owed' : ''}>{gbp(Math.max(0, due - paid))}</dd></div>}
    </dl>
    {pausedNow && <p className="notice">Paused {nice(pausedNow.from)}{pausedNow.to ? ' – ' + nice(pausedNow.to) : ' until further notice'}{pausedNow.note ? ': ' + pausedNow.note : ''}</p>}
    {toConfirm > 0 && work && <p className="notice warning">{toConfirm} past visit{toConfirm > 1 ? 's' : ''} not marked yet. Mark them Done or Missed so the weekly amount is right.</p>}

    {edit && !mode && <div className="reg-buttons">
      <button className="button secondary small" onClick={() => setMode('setup')}><PencilLine size={15} />Edit schedule</button>
      {!ended && <button className="button secondary small" onClick={() => setMode('pause')}><PauseCircle size={15} />Pause visits</button>}
      {ended ? <button className="button secondary small" disabled={busy} onClick={() => call({action: 'resume'}, 'Regular cleaning resumed.')}><PlayCircle size={15} />Resume</button>
        : <button className="button secondary small" disabled={busy} onClick={() => { if (confirm('End regular cleaning from today? Past visits and payments are kept.')) call({action: 'end', until: today}, 'Regular cleaning ended.'); }}><StopCircle size={15} />End regular cleaning</button>}
    </div>}
    {mode === 'setup' && <SetupForm job={job} user={user} busy={busy} onSave={b => call(b, 'Schedule saved.')} onCancel={() => setMode('')} />}
    {mode === 'pause' && <form className="reg-form" onSubmit={e => { e.preventDefault(); call({action: 'pause', ...pause}, 'Visits paused.'); }}>
      <div className="reg-grid">
        <label className="op-field"><span>Pause from</span><input type="date" required value={pause.from} onChange={e => setPause({...pause, from: e.target.value})} /></label>
        <label className="op-field"><span>Back on (last paused day)</span><input type="date" value={pause.to} onChange={e => setPause({...pause, to: e.target.value})} /></label>
        <label className="op-field reg-wide"><span>Reason</span><input value={pause.note} onChange={e => setPause({...pause, note: e.target.value})} placeholder="e.g. Christmas break, customer away" /></label>
      </div>
      <div className="reg-buttons"><button className="button" disabled={busy}>Pause visits</button><button type="button" className="button secondary" onClick={() => setMode('')}>Cancel</button></div>
    </form>}

    <div className="reg-head"><h3><CalendarClock size={16} />Visits</h3>
      <div className="reg-nav"><button className="icon-button bordered" aria-label="Earlier visits" onClick={() => setOffset(offset - 1)}><ChevronLeft size={16} /></button>
        <span>{nice(from, {day: 'numeric', month: 'short'})} – {nice(to, {day: 'numeric', month: 'short'})}</span>
        <button className="icon-button bordered" aria-label="Later visits" onClick={() => setOffset(offset + 1)}><ChevronRight size={16} /></button>
        {offset !== 0 && <button className="text-link" onClick={() => setOffset(0)}>This week</button>}</div></div>
    <ul className="reg-visits">
      {visits.map(v => <li key={v.date} className={`v-${v.status.replace(' ', '-').toLowerCase()}${v.date === today ? ' today' : ''}`}>
        <span className="reg-date"><b>{nice(v.date, {weekday: 'short'})}</b>{nice(v.date, {day: 'numeric', month: 'short'})}</span>
        <span className="reg-time">{r.start || '—'}{r.hours ? ` · ${r.hours} h` : ''}</span>
        <span className="reg-chip">{v.date === today && v.status === 'Planned' ? 'Today' : v.status}</span>
        {work && <span className="reg-actions">{[['Done', Check], ['Missed', X], ['Skipped', PauseCircle]].map(([s, I]) =>
          <button key={s} className={`chip-button${v.status === s ? ' on' : ''}`} disabled={busy || (s === 'Done' && v.date > today)} title={v.status === s ? 'Clear' : 'Mark ' + s.toLowerCase()} onClick={() => call({action: 'visit', date: v.date, status: v.status === s ? '' : s}, v.status === s ? 'Visit cleared.' : `Visit marked ${s.toLowerCase()}.`)}><I size={13} />{s === 'Skipped' ? 'Skip' : s}</button>)}</span>}
      </li>)}
      {!visits.length && <li className="muted">No visits in these weeks{(r.pauses || []).length ? ' (paused)' : ''}.</li>}
    </ul>

    {(r.pauses || []).length > 0 && <div className="reg-pauses"><h3><PauseCircle size={16} />Pauses</h3>
      <ul>{r.pauses.map((p, i) => <li key={i}><span>{nice(p.from)}{p.to ? ' – ' + nice(p.to) : ' onwards'}{p.note ? ' · ' + p.note : ''}</span>{edit && <button className="text-link" disabled={busy} onClick={() => call({action: 'unpause', index: i}, 'Pause removed.')}><Trash2 size={13} />Remove</button>}</li>)}</ul></div>}

    {seeMoney && <div className="reg-ledger">
      <div className="reg-head"><h3><Wallet size={16} />Weekly payments</h3><span className="muted">Due {gbp(due)} · Paid {gbp(paid)}</span></div>
      {r.pricePence == null && <p className="notice">Set a price per visit in Edit schedule to work out what is due each week.</p>}
      <div className="table-scroll"><table className="reg-table"><thead><tr><th>Week of</th><th>Visits done</th><th>Due</th><th>Paid</th><th>Status</th>{takeMoney && <th />}</tr></thead>
        <tbody>{(allWeeks ? ledger : ledger.slice(0, 6)).map(w => <Fragment key={w.week}><tr>
          <td>{nice(w.week, {day: 'numeric', month: 'short', year: 'numeric'})}{w.week === weekOf(today) ? ' (this week)' : ''}</td>
          <td>{w.done} of {w.planned}{w.missed ? ` · ${w.missed} missed` : ''}</td><td>{gbp(w.duePence)}</td><td>{gbp(w.paidPence)}</td>
          <td><span className={'reg-pay ' + w.state.replace(' ', '-').toLowerCase()}>{w.state}</span></td>
          {takeMoney && <td>{w.duePence > w.paidPence && paying?.week !== w.week ? <button className="button small secondary" onClick={() => setPaying({week: w.week, amount: pounds(w.duePence - w.paidPence), method: 'Bank transfer'})}>Record payment</button> : null}</td>}
        </tr>
        {takeMoney && paying?.week === w.week && <tr className="reg-payrow"><td colSpan={6}>
          <form className="reg-payform" onSubmit={e => { e.preventDefault(); let amountPence; try { amountPence = toPence(paying.amount); } catch (err) { alert(err.message); return; } call({action: 'pay', week: w.week, amountPence, method: paying.method}, 'Payment recorded.'); }}>
            <span>Payment for week of {nice(w.week, {day: 'numeric', month: 'short'})}</span>
            <label>£<input inputMode="decimal" aria-label="Amount" value={paying.amount} onChange={e => setPaying({...paying, amount: e.target.value})} /></label>
            <select aria-label="Method" value={paying.method} onChange={e => setPaying({...paying, method: e.target.value})}>{paymentMethods.map(m => <option key={m}>{m}</option>)}</select>
            <button className="button small" disabled={busy}>Save payment</button><button type="button" className="text-link" onClick={() => setPaying(null)}>Cancel</button></form>
        </td></tr>}</Fragment>)}</tbody></table></div>
      {ledger.length > 6 && <button className="text-link" onClick={() => setAllWeeks(!allWeeks)}>{allWeeks ? 'Show recent weeks' : `Show all ${ledger.length} weeks`}</button>}
    </div>}

    {edit && <button className="text-link reg-remove" disabled={busy} onClick={() => { if (confirm('Make this a one-off job? The schedule and visit list are removed; payments are kept.')) call({action: 'remove'}, 'This job is one-off again.'); }}>Make this a one-off job</button>}
  </section>;
}
