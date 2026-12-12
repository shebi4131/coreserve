'use client';
// Team locations: who is sharing now, a map that can be reset once sharing stops, and the full history of each
// sharing session (route, time taken, distance) kept for 90 days.
import {useEffect, useMemo, useRef, useState} from 'react';
import {Clock3, Eraser, History, LocateFixed, MapPin, Navigation, RefreshCw, Route} from 'lucide-react';
import {api} from '../lib/api';
import {useToast} from './Toaster';
import Pagination, {usePagination} from './Pagination';

const fmtTime = s => s ? new Date(s).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : '—';
const span = ms => { if (!Number.isFinite(ms)) return '—'; const m = Math.round(Math.max(0, ms) / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
export const duration = (from, to) => span(Date.parse(to) - Date.parse(from));
const km = m => !m ? '0 m' : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 2 : 1)} km`;
const routeOf = s => (s?.path?.length ? s.path : s?.lat != null ? [[s.lat, s.lng, s.accuracy, s.captured]] : []).map(([lat, lng, acc, at]) => ({lat, lng, acc, at}));

/** OpenStreetMap view framed on the whole route, with a marker on the last position. */
function MapFrame({session, label}) {
  const route = routeOf(session); if (!route.length) return null;
  const lats = route.map(p => p.lat), lngs = route.map(p => p.lng), end = route.at(-1);
  const pad = Math.max(.004, (Math.max(...lats) - Math.min(...lats)) * .25, (Math.max(...lngs) - Math.min(...lngs)) * .25);
  const bbox = [Math.min(...lngs) - pad * 1.4, Math.min(...lats) - pad, Math.max(...lngs) + pad * 1.4, Math.max(...lats) + pad].join(',');
  return <iframe key={session.id + bbox} title={label} loading="lazy" referrerPolicy="no-referrer" src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${end.lat}%2C${end.lng}`} />;
}

/** A drawing of the route itself (start to finish), since the embedded map shows one marker only. */
function RouteSketch({session}) {
  const route = routeOf(session);
  if (route.length < 2) return <p className="muted route-note">One position recorded, so there is no route to draw yet.</p>;
  const lats = route.map(p => p.lat), lngs = route.map(p => p.lng), w = 320, h = 150, m = 14;
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const span = Math.max(maxLat - minLat, (maxLng - minLng) * Math.cos(minLat * Math.PI / 180), 1e-5);
  const xy = p => [m + ((p.lng - minLng) * Math.cos(minLat * Math.PI / 180) / span) * (w - 2 * m), h - m - ((p.lat - minLat) / span) * (h - 2 * m)];
  const pts = route.map(xy), start = pts[0], end = pts.at(-1);
  return <figure className="route-sketch"><svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Route with ${route.length} recorded positions`}>
    <polyline points={pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')} />
    <circle cx={start[0]} cy={start[1]} r="6" className="start" /><circle cx={end[0]} cy={end[1]} r="6" className="end" />
  </svg><figcaption><span><i className="dot start" />Start {fmtTime(route[0].at)}</span><span><i className="dot end" />Last {fmtTime(route.at(-1).at)}</span></figcaption></figure>;
}

export default function LocationBoard({jobs, team, locations, user, canClear = true}) {
  const notify = useToast(), lastError = useRef('');
  const [sessions, setSessions] = useState([]), [history, setHistory] = useState([]), [selected, setSelected] = useState(''), [error, setError] = useState(''), [updated, setUpdated] = useState(''), [tick, setTick] = useState(Date.now()), [busy, setBusy] = useState(false), [tab, setTab] = useState('live');
  async function load(manual = false) {
    try {
      const [live, past] = await Promise.all([api('/tracking'), api('/tracking/history')]);
      setSessions(live.sessions); setHistory(past.sessions); setUpdated(live.serverTime); setTick(Date.parse(live.serverTime)); setError(''); lastError.current = '';
      if (manual) notify('Location view updated.');
    } catch (e) { setError(e.message); if (manual || lastError.current !== e.message) notify(e.message, 'error'); lastError.current = e.message; }
  }
  useEffect(() => { load(); const interval = setInterval(() => { setTick(Date.now()); if (document.visibilityState === 'visible') load(); }, 30000); return () => clearInterval(interval); }, []);
  async function clear(sessionId) {
    if (busy) return; setBusy(true);
    try { const r = await api('/tracking/clear', {method: 'POST', body: sessionId ? {sessionId} : {}}); setSelected(''); await load(); notify(r.cleared ? `Map reset. ${r.cleared} finished session${r.cleared === 1 ? '' : 's'} moved to the history.` : 'Nothing to clear: only stopped sessions can be cleared.'); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(false); }
  }
  const status = s => s.stopped ? 'Stopped' : tick - Date.parse(s.captured) > 120000 ? 'Stale' : 'Sharing';
  const jobTitle = id => jobs.find(j => j.id === id)?.title || 'Assigned job';
  const name = id => team.find(t => t.id === id)?.name || 'Team member';
  const pool = tab === 'live' ? sessions : history;
  const session = pool.find(s => s.id === selected) || (tab === 'live' ? sessions[0] : null);
  const stoppedCount = sessions.filter(s => s.stopped).length;
  const pager = usePagination(history, {pageSize: 10, resetKey: history.length});
  const checks = usePagination(locations, {pageSize: 10});
  const totals = useMemo(() => ({time: history.reduce((a, s) => a + Math.max(0, Date.parse(s.stopped || s.updated) - Date.parse(s.started)), 0), distance: history.reduce((a, s) => a + (s.distance || 0), 0)}), [history]);

  return <>
    <div className="page-heading"><div><span className="eyebrow">TEAM VISIBILITY</span><h1>Where the work is happening.</h1><p>Device updates from team members who choose to share during a job. Every session is kept in the history with its route and time taken.</p></div>
      <div className="page-actions">{canClear && <button className="button secondary" disabled={busy || !stoppedCount} onClick={() => clear()} title={stoppedCount ? 'Hide finished sessions from the live map' : 'No finished sessions on the map'}><Eraser size={17} />Reset map{stoppedCount ? ` (${stoppedCount})` : ''}</button>}<button className="button secondary" onClick={() => load(true)}><RefreshCw size={17} />Refresh</button></div></div>
    <div className="location-summary"><span><i className="live-dot" />{sessions.filter(s => status(s) === 'Sharing').length} sharing now</span><span>{sessions.filter(s => status(s) === 'Stale').length} stale</span><span>{history.length} sessions in 90 days</span><small>{updated ? 'Updated ' + new Date(updated).toLocaleTimeString('en-GB') : 'Loading locations…'} · Refreshes every 30 seconds</small></div>
    {error && <p className="notice error" role="alert">{error}</p>}
    <div className="op-tabs"><button className={tab === 'live' ? 'selected' : ''} aria-pressed={tab === 'live'} onClick={() => { setTab('live'); setSelected(''); }}><MapPin size={15} />Live map<span>{sessions.length}</span></button><button className={tab === 'history' ? 'selected' : ''} aria-pressed={tab === 'history'} onClick={() => { setTab('history'); setSelected(history[0]?.id || ''); }}><History size={15} />Location history<span>{history.length}</span></button></div>

    {tab === 'live' ? <div className="location-layout">
      <section className="panel padded location-people"><h2>Sharing today</h2>{sessions.length ? sessions.map(s => <button className={`location-person ${session?.id === s.id ? 'selected' : ''}`} key={s.id} onClick={() => setSelected(s.id)}><span className="avatar"><MapPin size={19} /></span><span><strong>{s.name}</strong><small>{jobTitle(s.job_id)}</small><small>{duration(s.started, s.stopped || s.captured)} · {km(s.distance)} · ±{Math.round(s.accuracy)} m</small></span><span className={'location-status ' + status(s).toLowerCase()}>{status(s)}</span></button>)
        : <div className="access-intro"><LocateFixed size={34} /><p>The live map is clear. When someone starts a job and shares their location, it shows here. Past sessions are under Location history.</p></div>}</section>
      <section className="panel location-map">{session ? <>
        <MapFrame session={session} label={'Position of ' + session.name} />
        <div className="padded location-detail">
          <div className="location-detail-head"><strong>{session.name} · {status(session)}</strong>{session.stopped && canClear && <button className="text-link" disabled={busy} onClick={() => clear(session.id)}><Eraser size={14} />Clear from map</button>}</div>
          <dl className="location-facts"><div><dt>Job</dt><dd>{jobTitle(session.job_id)}</dd></div><div><dt>Started</dt><dd>{fmtTime(session.started)}</dd></div><div><dt>{session.stopped ? 'Stopped' : 'Last update'}</dt><dd>{fmtTime(session.stopped || session.captured)}</dd></div><div><dt>Time sharing</dt><dd>{duration(session.started, session.stopped || session.captured)}</dd></div><div><dt>Distance</dt><dd>{km(session.distance)}</dd></div><div><dt>Updates</dt><dd>{session.points || 1}</dd></div></dl>
          <RouteSketch session={session} />
          <small className="muted">Map data © OpenStreetMap contributors. {status(session) !== 'Sharing' ? 'This is a previous position, not a current live location.' : 'Device positions are approximate.'}</small>
        </div></> : <div className="map-placeholder"><MapPin size={42} /><p>No one is on the map. Choose Location history to see past routes.</p></div>}</section>
    </div> : <div className="location-layout history">
      <section className="panel">
        <div className="panel-head"><h2>Location history</h2><span className="muted">{span(totals.time)} shared · {km(totals.distance)} in total</span></div>
        <div className="table-scroll"><table><thead><tr><th>Team member</th><th>Job</th><th>Started</th><th>Time taken</th><th>Distance</th><th>Updates</th><th /></tr></thead><tbody>
          {pager.items.map(s => <tr key={s.id} className={session?.id === s.id ? 'row-selected' : ''}><td><strong>{s.name || name(s.user_id)}</strong><small>{s.stopped ? 'Stopped ' + fmtTime(s.stopped) : 'Still sharing'}</small></td><td>{jobTitle(s.job_id)}</td><td>{fmtTime(s.started)}</td><td><Clock3 size={13} /> {duration(s.started, s.stopped || s.updated)}</td><td>{km(s.distance)}</td><td>{s.points || 1}</td><td><button className="text-link" onClick={() => setSelected(s.id)}><Route size={14} />View route</button></td></tr>)}
        </tbody></table></div>
        <Pagination pager={pager} label="sessions" />{!history.length && <p className="padded muted-text">No location sharing in the last 90 days.</p>}
      </section>
      <section className="panel location-map">{session ? <><MapFrame session={session} label={'Route of ' + session.name} /><div className="padded location-detail"><div className="location-detail-head"><strong><Navigation size={15} /> {session.name} · {jobTitle(session.job_id)}</strong></div><dl className="location-facts"><div><dt>Started</dt><dd>{fmtTime(session.started)}</dd></div><div><dt>Finished</dt><dd>{session.stopped ? fmtTime(session.stopped) : 'Still sharing'}</dd></div><div><dt>Time taken</dt><dd>{duration(session.started, session.stopped || session.updated)}</dd></div><div><dt>Distance</dt><dd>{km(session.distance)}</dd></div></dl><RouteSketch session={session} /></div></> : <div className="map-placeholder"><Route size={42} /><p>Choose View route to see where the session went.</p></div>}</section>
    </div>}

    <p className="notice">Sharing needs device permission and an open workspace. A locked phone, lost connection or closed browser can pause updates. “Stale” means the last position is over two minutes old. Reset map hides finished sessions from the live map only; their route, times and distance stay in Location history for 90 days.</p>
    <section className="panel"><div className="panel-head"><h2>Check-in & check-out history</h2></div><div className="table-scroll"><table><thead><tr><th>Team member</th><th>Job</th><th>Action</th><th>Coordinates</th><th>Recorded</th></tr></thead><tbody>{checks.items.map(l => <tr key={l.id}><td>{name(l.actor)}</td><td>{jobTitle(l.jobId)}</td><td>{l.action}</td><td>{l.lat.toFixed(5)}, {l.lng.toFixed(5)}<small>±{Math.round(l.accuracy)} m</small></td><td>{new Date(l.created).toLocaleString('en-GB')}</td></tr>)}</tbody></table></div><Pagination pager={checks} label="check-ins" />{!locations.length && <p className="padded muted-text">No check-ins recorded yet.</p>}</section>
  </>;
}
