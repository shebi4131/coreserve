'use client';
// Schedule with three views: Today (a timeline of the chosen day), Week (seven columns) and Month (calendar grid).
import {useEffect, useState} from 'react';
import {CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Clock3, MapPin, Plus, Sun, UserRound} from 'lucide-react';

const toDate = s => new Date(s + 'T12:00:00Z');
const toKey = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return toKey(d); };
const addMonths = (s, n) => { const d = toDate(s); const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return toKey(d); };
const weekStart = s => addDays(s, -((toDate(s).getUTCDay() + 6) % 7));
const fmt = (s, o) => new Intl.DateTimeFormat('en-GB', {...o, timeZone: 'UTC'}).format(toDate(s));
const tone = status => ({'Unassigned': 'grey', 'Assigned': 'blue', 'In progress': 'amber', 'Awaiting review': 'purple', 'Completed': 'green', 'Cancelled': 'red', 'Re-clean requested': 'red', 'Visit done': 'green', 'Visit missed': 'red', 'Visit skipped': 'grey', 'To confirm': 'amber', 'Regular visit': 'blue'})[status] || 'blue';
const byTime = (a, b) => String(a.time || '').localeCompare(String(b.time || ''));
const views = [['day', 'Today', Sun], ['week', 'Week', CalendarRange], ['month', 'Month', CalendarDays]];

export default function Schedule({jobs, date, setDate, today, onOpen, assignee, onCreate, initialView = 'month'}) {
  const [view, setView] = useState(initialView);
  // A link can ask for a view (?view=month); otherwise the last view picked on this device is used.
  useEffect(() => { try { const asked = new URLSearchParams(window.location.search).get('view'), saved = localStorage.getItem('crm.schedule.view'); const pick = [asked, saved].find(v => views.some(x => x[0] === v)); if (pick) setView(pick); } catch {} }, []);
  const choose = v => { setView(v); try { localStorage.setItem('crm.schedule.view', v); } catch {} };
  const on = d => jobs.filter(j => j.date === d).sort(byTime);
  const step = n => setDate(view === 'day' ? addDays(date, n) : view === 'week' ? addDays(date, 7 * n) : addMonths(date, n));
  const start = weekStart(date), week = Array.from({length: 7}, (_, i) => addDays(start, i));
  const label = view === 'day' ? fmt(date, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})
    : view === 'week' ? `${fmt(week[0], {day: 'numeric', month: 'short'})} – ${fmt(week[6], {day: 'numeric', month: 'short', year: 'numeric'})}`
    : fmt(date, {month: 'long', year: 'numeric'});
  const span = view === 'day' ? [date] : view === 'week' ? week : jobs.map(j => j.date).filter(d => d && d.slice(0, 7) === date.slice(0, 7));
  const count = view === 'month' ? span.length : span.reduce((a, d) => a + on(d).length, 0);
  const openDay = d => { setDate(d); choose('day'); };

  const card = j => <button type="button" key={j.id} className={`sched-job tone-${tone(j.status)}`} onClick={() => onOpen(j)}>
    <span className="sched-time"><Clock3 size={13} />{j.time || '—'}{j.end ? '–' + j.end : ''}</span>
    <strong>{j.title}</strong>
    <small><MapPin size={12} />{[j.customer, j.postcode || j.address].filter(Boolean).join(' · ') || 'Address to confirm'}</small>
    <small><UserRound size={12} />{assignee(j) || 'Unassigned'}</small>
    <span className="sched-status">{j.status}</span>
  </button>;

  return <>
    <section className="panel sched-bar">
      <div className="sched-views" role="tablist" aria-label="Calendar view">{views.map(([k, l, I]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'selected' : ''} onClick={() => k === 'day' && view !== 'day' ? (setDate(today), choose('day')) : choose(k)}><I size={15} />{l}</button>)}</div>
      <div className="sched-nav">
        <button className="icon-button bordered" aria-label={`Previous ${view === 'day' ? 'day' : view}`} onClick={() => step(-1)}><ChevronLeft size={18} /></button>
        <strong className="sched-label">{label}</strong>
        <button className="icon-button bordered" aria-label={`Next ${view === 'day' ? 'day' : view}`} onClick={() => step(1)}><ChevronRight size={18} /></button>
        <button className="button secondary small" onClick={() => setDate(today)}>Today</button>
        <label className="sched-date"><span className="sr">Go to date</span><input type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)} /></label>
      </div>
      <span className="sched-count">{count} job{count === 1 ? '' : 's'}</span>
    </section>

    {view === 'day' && <section className="panel sched-day">
      <div className="panel-head"><h2>{fmt(date, {weekday: 'long', day: 'numeric', month: 'long'})}{date === today && <span className="op-tag">Today</span>}</h2>{onCreate && <button className="button secondary small" onClick={onCreate}><Plus size={15} />Schedule a job</button>}</div>
      {on(date).length ? <ol className="sched-timeline">{on(date).map(j => <li key={j.id}><span className="sched-dot" />{card(j)}</li>)}</ol>
        : <div className="sched-empty"><Sun size={30} /><strong>No jobs on this day</strong><p>Pick another day, or switch to Week or Month to see what is coming up.</p></div>}
    </section>}

    {view === 'week' && <section className="sched-week">{week.map(d => <div key={d} className={`sched-col${d === today ? ' is-today' : ''}${d === date ? ' is-selected' : ''}`}>
      <button type="button" className="sched-col-head" onClick={() => openDay(d)} aria-label={`Open ${fmt(d, {weekday: 'long', day: 'numeric', month: 'long'})}`}><small>{fmt(d, {weekday: 'short'})}</small><strong>{toDate(d).getUTCDate()}</strong><span>{on(d).length ? `${on(d).length} job${on(d).length > 1 ? 's' : ''}` : 'Free'}</span></button>
      <div className="sched-col-body">{on(d).map(card)}{!on(d).length && <span className="sched-free">—</span>}</div>
    </div>)}</section>}

    {view === 'month' && (() => {
      const first = date.slice(0, 8) + '01', gridStart = weekStart(first), cells = Array.from({length: 42}, (_, i) => addDays(gridStart, i));
      const rows = cells[35].slice(0, 7) === date.slice(0, 7) ? cells : cells.slice(0, 35);
      return <section className="panel sched-month">
        <div className="sched-month-head">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}</div>
        <div className="sched-month-grid">{rows.map(d => {
          const list = on(d), outside = d.slice(0, 7) !== date.slice(0, 7);
          return <div key={d} className={`sched-cell${outside ? ' outside' : ''}${d === today ? ' is-today' : ''}${d === date ? ' is-selected' : ''}`} onClick={() => openDay(d)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') openDay(d); }} aria-label={`${fmt(d, {day: 'numeric', month: 'long'})}: ${list.length} jobs`}>
            <span className="sched-cell-date">{toDate(d).getUTCDate()}</span>
            {list.slice(0, 3).map(j => <button type="button" key={j.id} className={`sched-chip tone-${tone(j.status)}`} onClick={e => { e.stopPropagation(); onOpen(j); }} title={`${j.time || ''} ${j.title}`}><b>{j.time}</b> {j.title}</button>)}
            {list.length > 3 && <span className="sched-more">+{list.length - 3} more</span>}
          </div>;
        })}</div>
      </section>;
    })()}
  </>;
}
