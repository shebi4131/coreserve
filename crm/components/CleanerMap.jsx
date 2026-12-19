'use client';
// Cleaner map: every cleaner on a map at their base postcode, coloured by whether they are free on the chosen day,
// with their travel range. "Find a cleaner" drops a job on the map and lists the nearest cleaners, with Assign.
import 'leaflet/dist/leaflet.css';
import {useEffect, useMemo, useRef, useState} from 'react';
import {CalendarDays, Crosshair, Expand, MapPinOff, Phone, Search, UserCheck} from 'lucide-react';
import Link from 'next/link';
import {api} from '../lib/api';
import {has} from '../lib/permissions.mjs';
import {days, ukToday} from '../lib/operations.mjs';
import {isRegular, nextVisit, plannedDates} from '../lib/regular.mjs';
import {availableOn, cleanerPostcode, fmtMiles, geocode, miles, normPostcode, recordPostcode, slotFor, weekday} from '../lib/geo.mjs';

const STATUS = {
  free: ['Free', 'No job booked that day. Blinks so you spot them first.'],
  busy: ['On a job', 'Already has work booked that day.'],
  applicant: ['Applicant', 'Applied but not approved yet.'],
  off: ['Paused / left', 'Not taking work.'],
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const niceDate = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}) : '';
const unavailable = c => ['Paused', 'Left', 'Applicant'].includes(c.cleanerStatus);

export default function CleanerMap({state, user, run, busy}) {
  const cleaners = state.cleaners || [];
  const [day, setDay] = useState(ukToday());
  const [show, setShow] = useState({ranges: true, applicants: false, off: false});
  const [skill, setSkill] = useState('');
  const [coords, setCoords] = useState({});
  const [looking, setLooking] = useState(true);
  const [pick, setPick] = useState('');
  const [typed, setTyped] = useState({postcode: '', time: ''});
  const [target, setTarget] = useState(null);
  const [selected, setSelected] = useState('');
  const [limit, setLimit] = useState(8);
  const canAssign = has(user, 'jobs.assign');

  // Work that still needs a cleaner: upcoming jobs with nobody assigned, and bookings not turned into jobs yet.
  const today = ukToday();
  const openWork = useMemo(() => [
    ...(state.jobs || []).map(j => isRegular(j) ? (j.regular.status === 'Ended' ? null : {...j, date: nextVisit(j, today) || '', time: j.regular.start || j.time}) : j).filter(j => j && !j.cleaner && !j.cleanerProfileId && !['Cancelled', 'Completed'].includes(j.status) && (j.date || '') >= today)
      .map(j => ({key: 'job:' + j.id, kind: 'job', record: state.jobs.find(x => x.id === j.id), date: j.date, time: j.time, postcode: recordPostcode(j), label: `${niceDate(j.date)} · ${j.service || j.title || 'Job'} · ${j.customer || j.name || ''}`})),
    ...(state.enquiries || []).filter(l => l.leadStatus === 'Booked' && !l.cleanerProfileId && (l.preferredDate || today) >= today)
      .map(l => ({key: 'lead:' + l.id, kind: 'lead', record: l, date: l.preferredDate || today, time: '', postcode: recordPostcode(l), label: `${l.preferredDate ? niceDate(l.preferredDate) : 'No date'} · ${l.service || 'Booking'} · ${l.name || ''} (booking)`})),
  ].sort((a, b) => String(a.date).localeCompare(String(b.date))), [state.jobs, state.enquiries, today]);

  // Each cleaner's postcode, then the location of every postcode we need.
  const places = useMemo(() => Object.fromEntries(cleaners.map(c => [c.id, cleanerPostcode(c)])), [cleaners]);
  useEffect(() => {
    const list = [...Object.values(places).map(p => p.postcode), target?.postcode, ...openWork.map(w => w.postcode)].filter(Boolean);
    let live = true; setLooking(true);
    geocode(list).then(found => { if (live) { setCoords(c => ({...c, ...found})); setLooking(false); } });
    return () => { live = false; };
  }, [places, target?.postcode, openWork]);

  // Jobs and bookings each cleaner already has on the chosen day.
  const workOn = useMemo(() => {
    const by = {};
    // Regular jobs count on each day a visit is planned.
    for (const j of state.jobs || []) if (j.cleanerProfileId && j.status !== 'Cancelled' && (isRegular(j) ? plannedDates(j, day, day).length : j.date === day)) (by[j.cleanerProfileId] ||= []).push(isRegular(j) ? {...j, time: j.regular.start || j.time} : j);
    for (const l of state.enquiries || []) if (l.cleanerProfileId && l.leadStatus === 'Booked' && l.preferredDate === day) (by[l.cleanerProfileId] ||= []).push(l);
    return by;
  }, [state.jobs, state.enquiries, day]);
  const statusOf = c => ['Paused', 'Left'].includes(c.cleanerStatus) ? 'off' : c.cleanerStatus === 'Applicant' ? 'applicant'
    : workOn[c.id]?.length ? 'busy' : 'free';

  const people = useMemo(() => cleaners.map(c => {
    const place = places[c.id] || {}, at = place.postcode ? coords[place.postcode] : null, status = statusOf(c);
    const distance = target?.at && at ? miles(target.at, at) : null;
    return {c, place, at, status, distance, inRange: distance != null && c.travelMiles ? distance <= c.travelMiles : null};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [cleaners, places, coords, workOn, day, target]);
  const term = skill.trim().toLowerCase();
  const visible = people.filter(p => p.at && (show.applicants || p.status !== 'applicant') && (show.off || p.status !== 'off')
    && (!term || [p.c.name, p.c.skills, p.c.coverage].join(' ').toLowerCase().includes(term)));
  const missing = people.filter(p => !p.at);
  const counts = Object.fromEntries(Object.keys(STATUS).map(k => [k, people.filter(p => p.at && p.status === k).length]));
  const rank = p => ({yes: 0, unset: 1, no: 2})[availableOn(p.c, day, target?.time)];
  const nearest = target?.at ? people.filter(p => p.at && !['off', 'applicant'].includes(p.status) && (!term || [p.c.name, p.c.skills].join(' ').toLowerCase().includes(term)))
    .sort((a, b) => (a.status === 'free' ? 0 : 1) - (b.status === 'free' ? 0 : 1) || rank(a) - rank(b) || a.distance - b.distance) : [];

  // The map itself (Leaflet with OpenStreetMap tiles), created once.
  const mapEl = useRef(null), mapRef = useRef(null), layerRef = useRef(null), lineRef = useRef(null), pinsRef = useRef({}), LRef = useRef(null), fitted = useRef('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let gone = false;
    import('leaflet').then(mod => {
      if (gone || mapRef.current || !mapEl.current) return;
      const L = mod.default || mod; LRef.current = L;
      const map = L.map(mapEl.current, {scrollWheelZoom: true}).setView([53.7632, -2.7031], 10);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'}).addTo(map);
      layerRef.current = L.layerGroup().addTo(map); lineRef.current = L.layerGroup().addTo(map); mapRef.current = map; setReady(true);
    });
    return () => { gone = true; mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  const fitAll = () => {
    const L = LRef.current, map = mapRef.current; if (!L || !map) return;
    const points = [...visible.map(p => p.at), ...openWork.map(w => coords[w.postcode]), target?.at].filter(Boolean);
    if (points.length === 1) map.setView(points[0], 12); else if (points.length) map.fitBounds(L.latLngBounds(points), {padding: [40, 40], maxZoom: 13});
  };

  // Draw pins, travel ranges and the job.
  useEffect(() => {
    const L = LRef.current, map = mapRef.current, layer = layerRef.current; if (!ready || !L || !map) return;
    layer.clearLayers(); pinsRef.current = {};
    const seen = {};
    for (const p of visible) {
      // Several cleaners in one postcode area: spread them in a small ring so each pin can be clicked.
      const key = p.at.join(','), n = (seen[key] = (seen[key] || 0) + 1) - 1, angle = n * 2.4, r = n ? 0.0035 * Math.sqrt(n) : 0;
      const at = [p.at[0] + r * Math.cos(angle), p.at[1] + r * 1.6 * Math.sin(angle)];
      if (show.ranges && p.c.travelMiles && !['off', 'applicant'].includes(p.status))
        L.circle(at, {radius: p.c.travelMiles * 1609.34, className: 'cm-range cm-range-' + p.status, weight: 1, interactive: false}).addTo(layer);
      const html = `<span class="cm-pin ${p.status}" data-id="${esc(p.c.id)}">${esc(initials(p.c.name))}</span>`;
      const week = days.map(d => `<span class="${(p.c.availability?.[d] || []).length ? 'on' : ''}">${d[0]}</span>`).join('');
      const jobs = (workOn[p.c.id] || []).map(j => `<li>${esc(j.time || '')} ${esc(j.service || j.title || 'Job')} · ${esc(recordPostcode(j))}</li>`).join('');
      const popup = `<div class="cm-pop"><strong>${esc(p.c.name)}</strong><em class="cm-tag ${p.status}">${STATUS[p.status][0]}</em>`
        + `<p>📍 ${esc(p.place.postcode)}${p.place.guessed ? ' <small>(from Areas covered)</small>' : ''}${p.c.travelMiles ? ` · travels ${esc(p.c.travelMiles)} mi` : ''}</p>`
        + (p.distance != null ? `<p>📏 ${fmtMiles(p.distance)} from the job${p.inRange === false ? ' · outside their range' : ''}</p>` : '')
        + (p.c.phone ? `<p>📞 <a href="tel:${esc(p.c.phone)}">${esc(p.c.phone)}</a></p>` : '')
        + (p.c.skills ? `<p>🧽 ${esc(String(p.c.skills).slice(0, 140))}</p>` : '')
        + `<div class="cm-week">${week}</div>` + (jobs ? `<p><b>${niceDate(day)}:</b></p><ul>${jobs}</ul>` : '') + `</div>`;
      pinsRef.current[p.c.id] = at;
      L.marker(at, {icon: L.divIcon({className: 'cm-icon', html, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -14]}), title: p.c.name, zIndexOffset: p.status === 'free' ? 500 : 0})
        .bindPopup(popup, {maxWidth: 280}).on('click', () => setSelected(p.c.id)).addTo(layer);
    }
    // Every job or booking that still needs a cleaner blinks red. Click one to find the nearest cleaners.
    const jobSeen = {};
    for (const w of openWork) {
      const at0 = coords[w.postcode]; if (!at0 || w.key === target?.key) continue;
      const k = at0.join(','), n = (jobSeen[k] = (jobSeen[k] || 0) + 1) - 1, at = n ? [at0[0] + 0.003 * n, at0[1] - 0.004 * n] : at0;
      L.marker(at, {icon: L.divIcon({className: 'cm-icon', html: '<span class="cm-pin target small">JOB</span>', iconSize: [30, 30], iconAnchor: [15, 15]}), zIndexOffset: 800, title: w.label + ' · click to find a cleaner'})
        .on('click', () => choose(w.key)).addTo(layer);
    }
    if (target?.at) {
      L.marker(target.at, {icon: L.divIcon({className: 'cm-icon', html: '<span class="cm-pin target">JOB</span>', iconSize: [36, 36], iconAnchor: [18, 18]}), zIndexOffset: 1000, title: target.label})
        .bindPopup(`<div class="cm-pop"><strong>${esc(target.label)}</strong><p>📍 ${esc(target.postcode)}</p></div>`).addTo(layer);
    }
    const fitKey = (target?.postcode || '') + '|' + visible.length + '|' + openWork.filter(w => coords[w.postcode]).length;
    if (fitted.current !== fitKey && (visible.length || target?.at)) { fitted.current = fitKey; fitAll(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, visible.map(p => p.c.id + p.status + p.at).join(), show.ranges, target, workOn, openWork, coords]);

  // The chosen cleaner gets a ring, and a dashed line joins them to the job. Pins are not redrawn, so an open popup stays.
  const lineTo = target?.at ? (nearest.find(p => p.c.id === selected) || nearest[0])?.c.id : '';
  useEffect(() => {
    const L = LRef.current, lines = lineRef.current; if (!ready || !L || !lines) return;
    mapEl.current?.querySelectorAll('.cm-pin[data-id]').forEach(el => el.classList.toggle('selected', el.dataset.id === selected));
    lines.clearLayers(); const end = lineTo && pinsRef.current[lineTo];
    if (target?.at && end) L.polyline([target.at, end], {className: 'cm-line', weight: 2, dashArray: '6 6', interactive: false}).addTo(lines);
  }, [ready, selected, lineTo, target, visible.length, show.ranges]);

  function choose(key) {
    setPick(key); setSelected(''); setLimit(8);
    const w = openWork.find(x => x.key === key);
    if (!w) { setTarget(null); return; }
    setDay(w.date || today);
    setTarget({...w, at: coords[w.postcode] || null});
  }
  function findTyped(e) {
    e.preventDefault(); const postcode = normPostcode(typed.postcode); if (!postcode) return;
    setPick(''); setSelected(''); setLimit(8);
    setTarget({kind: 'postcode', postcode, date: day, time: typed.time, label: `${postcode}${typed.time ? ' at ' + typed.time : ''} on ${niceDate(day)}`, at: coords[postcode] || null});
  }
  // A target's location arrives after the lookup finishes.
  useEffect(() => { if (target && !target.at && coords[target.postcode]) setTarget(t => ({...t, at: coords[t.postcode]})); }, [coords, target]);

  function assign(p) {
    const w = target; if (!w?.record) return;
    const body = w.kind === 'job'
      ? {cleaner: 'directory:' + p.c.id, version: w.record.version, ...(has(user, 'jobs.edit') && w.record.status === 'Unassigned' ? {status: 'Assigned'} : {})}
      : {cleanerProfileId: p.c.id, version: w.record.version};
    run(() => api(`/records/${w.kind === 'job' ? 'jobs' : 'enquiries'}/${w.record.id}`, {method: 'PATCH', body}), `${p.c.name} assigned to ${w.label}.`)
      .then(ok => { if (ok) { setTarget(null); setPick(''); } });
  }

  const dayName = weekday(day), slot = slotFor(target?.time);
  return <>
    <div className="page-heading"><div><span className="eyebrow">Team coverage</span><h1>Cleaner map</h1>
      <p>Where your cleaners are based and who is free. Pick a job that needs a cleaner to see the nearest ones and assign in one click.</p></div>
      <div className="page-actions"><button className="button secondary" onClick={fitAll}><Expand size={17} />Fit all</button></div></div>

    <div className="cm-key">
      {['free', 'busy', 'applicant', 'off'].map(k => <div key={k} className="cm-key-item"><span className={'cm-pin ' + k}>{counts[k]}</span><div><b>{STATUS[k][0]}</b><small>{STATUS[k][1]}</small></div></div>)}
      <div className="cm-key-item"><span className="cm-pin target">{openWork.length}</span><div><b>Needs a cleaner</b><small>Jobs and bookings with nobody yet. Blinks; click one to find the nearest.</small></div></div>
    </div>

    <div className="cm-toolbar">
      <label className="op-filter"><CalendarDays size={16} /><input type="date" value={day} onChange={e => { setDay(e.target.value || today); }} aria-label="Day" /></label>
      <label className="op-filter"><Search size={16} /><input value={skill} onChange={e => setSkill(e.target.value)} placeholder="Skill, name or area" aria-label="Filter cleaners" /></label>
      <label className="cm-check"><input type="checkbox" checked={show.ranges} onChange={e => setShow({...show, ranges: e.target.checked})} />Travel ranges</label>
      <label className="cm-check"><input type="checkbox" checked={show.applicants} onChange={e => setShow({...show, applicants: e.target.checked})} />Applicants</label>
      <label className="cm-check"><input type="checkbox" checked={show.off} onChange={e => setShow({...show, off: e.target.checked})} />Paused / left</label>
      <span className="muted">{looking ? 'Finding postcodes…' : `${visible.length} on the map · ${dayName} ${niceDate(day).split(' ').slice(1).join(' ')}`}</span>
    </div>

    <div className="cm-layout">
      <section className="panel cm-mapwrap"><div ref={mapEl} className="cm-map" role="application" aria-label="Map of cleaners" /></section>

      <aside className="panel padded cm-side">
        <div className="section-title"><div><h2>Find a cleaner</h2><p>Choose work that needs a cleaner, or type any postcode.</p></div><Crosshair size={20} /></div>
        <label className="op-field"><span>Needs a cleaner ({openWork.length})</span>
          <select value={pick} onChange={e => choose(e.target.value)}>
            <option value="">{openWork.length ? 'Choose a job or booking' : 'Everything upcoming has a cleaner'}</option>
            {openWork.map(w => <option key={w.key} value={w.key}>{w.label}{w.postcode ? ' · ' + w.postcode : ' · no postcode'}</option>)}
          </select></label>
        <form className="cm-typed" onSubmit={findTyped}>
          <input value={typed.postcode} onChange={e => setTyped({...typed, postcode: e.target.value})} placeholder="Or a postcode, e.g. PR2 6AB" aria-label="Postcode" />
          <input type="time" value={typed.time} onChange={e => setTyped({...typed, time: e.target.value})} aria-label="Start time" />
          <button className="button small" disabled={!normPostcode(typed.postcode)}>Find</button>
        </form>

        {target && <div className="cm-target">
          <strong>{target.label}</strong>
          <span>{target.postcode ? '📍 ' + target.postcode : 'This record has no postcode. Add one to see distances.'}{target.at ? '' : target.postcode ? (looking ? ' · finding…' : ' · postcode not found') : ''}</span>
          <span>Matching {dayName}{slot ? ' ' + slot.toLowerCase() : ''} availability</span>
          <button className="text-link" onClick={() => { setTarget(null); setPick(''); }}>Clear</button>
        </div>}

        {target?.at && <ol className="cm-results">
          {nearest.slice(0, limit).map(p => {
            const jobs = workOn[p.c.id]?.length || 0, a = availableOn(p.c, day, target.time);
            return <li key={p.c.id} className={selected === p.c.id ? 'selected' : ''} onMouseEnter={() => setSelected(p.c.id)}>
              <span className={'cm-pin ' + p.status}>{initials(p.c.name)}</span>
              <div>
                <b>{p.c.name}</b>
                <small><strong>{fmtMiles(p.distance)}</strong>{p.c.travelMiles ? (p.inRange ? ` · within their ${p.c.travelMiles} mi` : ` · outside their ${p.c.travelMiles} mi`) : ' · range not set'}</small>
                <small className={'cm-avail ' + a}>{a === 'yes' ? `Free ${dayName}${slot ? ' ' + slot.toLowerCase() : ''}` : a === 'no' ? `Day not marked as available (${dayName}${slot ? ' ' + slot.toLowerCase() : ''})` : 'Availability not set'}{jobs ? ` · ${jobs} job${jobs > 1 ? 's' : ''} that day` : ''}</small>
              </div>
              <div className="cm-actions">
                {p.c.phone && <a className="button small secondary" href={'tel:' + p.c.phone} title={'Call ' + p.c.name}><Phone size={14} /></a>}
                {canAssign && target.record && !unavailable(p.c) && <button className="button small" disabled={busy} onClick={() => assign(p)}><UserCheck size={14} />Assign</button>}
              </div>
            </li>;
          })}
          {!nearest.length && <li className="muted">No active cleaners on the map yet.</li>}
          {nearest.length > limit && <li><button className="text-link" onClick={() => setLimit(limit + 10)}>Show {Math.min(10, nearest.length - limit)} more</button></li>}
        </ol>}
        {target?.at && <p className="muted cm-note">Free cleaners first (those who marked the day available at the top), then by straight-line distance. Assigning sends them the job as usual.</p>}
        {!target && <p className="muted cm-note">Click any pin for the cleaner’s details, phone, week and jobs that day.</p>}
      </aside>
    </div>

    {!looking && missing.length > 0 && <section className="panel padded cm-missing">
      <div className="section-title"><div><h2><MapPinOff size={18} /> Not on the map ({missing.length})</h2>
        <p>Add a Base postcode in the cleaner directory to place them. {people.filter(p => p.place.guessed && p.at).length ? `${people.filter(p => p.place.guessed && p.at).length} cleaner(s) are placed from the postcode written in “Areas covered”; check and save a Base postcode for them.` : ''}</p></div>
        <Link className="button small secondary" href="/cleaners/">Open cleaner directory</Link></div>
      <ul>{missing.map(p => <li key={p.c.id}><b>{p.c.name}</b><small>{p.place.postcode ? `${p.place.postcode} not found` : 'No postcode'} · {p.c.cleanerStatus || 'Available'}</small></li>)}</ul>
    </section>}
  </>;
}
