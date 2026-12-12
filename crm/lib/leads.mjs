// Shared lead calculations for the Leads & sales pages. A "lead" is every enquiry
// plus every job (booking turns an enquiry into a job, so jobs are converted leads).
import {finance, isDue, rowsForOperations, ukToday} from './operations.mjs';

export const pipelineStages = ['New', 'Contacted', 'Quote Sent', 'Follow-up', 'Booked', 'Lost', 'Not Interested'];
export const openStages = ['New', 'Contacted', 'Quote Sent', 'Follow-up'];
export const closedLost = ['Lost', 'Not Interested'];

export const addDays = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const shortDate = s => s ? new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'}).format(new Date(s + 'T12:00:00Z')) : '';
export const monthKey = s => (s || '').slice(0, 7);
export const monthLabel = k => new Intl.DateTimeFormat('en-GB', {month: 'short', year: '2-digit', timeZone: 'UTC'}).format(new Date(k + '-15T12:00:00Z'));

export const leadDate = r => r.receivedAt || r.date || '';
export const leadStatus = r => r.collection === 'jobs' ? 'Booked' : (r.leadStatus || 'New');
export const isBooked = r => leadStatus(r) === 'Booked';
export const isLost = r => closedLost.includes(leadStatus(r));
export const isOpen = r => openStages.includes(leadStatus(r));
export const hasQuote = r => finance(r).quote > 0 || !!r.quoteSentAt;
/** Date a quote was sent, falling back to when the lead arrived. */
export const quoteDate = r => r.quoteSentAt || leadDate(r);
/** Date a lead was booked: the booking date, else the job date, else when it arrived. */
export const bookingDate = r => r.bookedAt || r.date || leadDate(r);
export function withinRange(rows, range, dateOf, today = ukToday()) {
  if (range === 'all') return rows;
  const from = addDays(today, -(Number(range) - 1));
  return rows.filter(r => { const d = dateOf(r); return d && d >= from && d <= today; });
}

export function allLeads(state) { return rowsForOperations(state); }

export const ranges = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months'], ['all', 'All time']];
export function inRange(rows, range, today = ukToday()) {
  if (range === 'all') return rows;
  const from = addDays(today, -(Number(range) - 1));
  return rows.filter(r => { const d = leadDate(r); return d && d >= from && d <= today; });
}

export function summary(rows) {
  const quoted = rows.filter(hasQuote), booked = rows.filter(isBooked);
  const sum = (list, key) => list.reduce((a, r) => a + finance(r)[key], 0);
  return {
    total: rows.length,
    fresh: rows.filter(r => leadStatus(r) === 'New').length,
    open: rows.filter(isOpen).length,
    quotesSent: quoted.length,
    quoted: quoted.length,
    booked: booked.length,
    lost: rows.filter(isLost).length,
    conversion: rows.length ? Math.round(booked.length / rows.length * 100) : 0,
    quotedValue: sum(quoted, 'quote'),
    bookedValue: sum(booked, 'quote'),
    paid: sum(booked, 'paid'),
    balance: booked.reduce((a, r) => a + Math.max(0, finance(r).balance), 0),
  };
}

/** Daily counts for the trend chart: [{date, leads, booked}] across the range. */
export function dailySeries(rows, range, today = ukToday()) {
  const span = range === 'all' ? 90 : Math.min(Number(range), 365);
  const bucketDays = span > 120 ? 7 : 1;
  const start = addDays(today, -(span - 1));
  const buckets = [];
  for (let d = start; d <= today; d = addDays(d, bucketDays)) buckets.push({date: d, leads: 0, booked: 0});
  for (const r of rows) {
    const d = leadDate(r); if (!d || d < start || d > today) continue;
    const i = Math.min(buckets.length - 1, Math.floor((Date.parse(d) - Date.parse(start)) / 864e5 / bucketDays));
    buckets[i].leads++; if (isBooked(r)) buckets[i].booked++;
  }
  return {buckets, bucketDays};
}

/** Group rows by a field and return conversion figures, biggest first. */
export function breakdown(rows, key, fallback = 'Not recorded') {
  const map = new Map();
  for (const r of rows) {
    const name = (typeof key === 'function' ? key(r) : r[key]) || fallback;
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(r);
  }
  return [...map].map(([name, list]) => ({name, ...summary(list)})).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

export function followupBuckets(rows, today = ukToday()) {
  // Every lead or job with a follow-up date counts, booked or not. "No date" lists open leads still waiting for one.
  const dated = rows.filter(r => r.followupDate);
  const week = addDays(today, 7);
  return {
    overdue: dated.filter(r => r.followupDate < today),
    today: dated.filter(r => r.followupDate === today),
    week: dated.filter(r => r.followupDate > today && r.followupDate <= week),
    later: dated.filter(r => r.followupDate > week),
    none: rows.filter(r => !r.followupDate && r.collection !== 'jobs' && !isBooked(r) && !isLost(r) && isOpen(r)),
  };
}

export {isDue, ukToday};
