// Regular (repeating) jobs: one job with a schedule, a list of visits and a weekly amount due.
// job.regular = {pattern, days[], hours, start 'HH:MM', from, until, pricePence (per visit), payPence (cleaner, per visit),
//                status 'Active'|'Paused'|'Ended', pauses:[{from,to,note}]}
// job.visits  = [{date, status 'Done'|'Missed'|'Skipped', note}]  (only visits someone has marked)
import {visitLine, weekDays} from './documents.mjs';

export const visitStatuses = ['Done', 'Missed', 'Skipped'];
const toDate = s => new Date(s + 'T12:00:00Z');
const key = d => d.toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return key(d); };
export const weekOf = s => addDays(s, -((toDate(s).getUTCDay() + 6) % 7));
const dayOf = s => weekDays[(toDate(s).getUTCDay() + 6) % 7];
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

export const isRegular = j => !!(j?.regular && j.regular.pattern);
export const regularLine = r => r ? visitLine({priceBy: 'hour', visitPattern: r.pattern, visitDays: r.days, visitHours: r.hours, startTime: r.start}) : '';
export const endTime = (start, hours) => {
  const m = /^(\d{2}):(\d{2})$/.exec(start || ''); if (!m || !hours) return '';
  const t = Number(m[1]) * 60 + Number(m[2]) + Math.round(hours * 60); return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/** Dates the schedule plans between from and to (inclusive), leaving out pauses and anything after an end. */
export function plannedDates(job, from, to) {
  const r = job?.regular; if (!r?.pattern || !isDate(r.from)) return [];
  const start = r.from > from ? r.from : from, stop = r.until && r.until < to ? r.until : to; if (start > stop) return [];
  const chosen = (r.days || []).length ? r.days : [dayOf(r.from)], out = [];
  const paused = d => (r.pauses || []).some(p => d >= p.from && (!p.to || d <= p.to));
  for (let d = start, n = 0; d <= stop && n < 800; d = addDays(d, 1), n++) {
    let hit;
    if (r.pattern === 'Daily') hit = true;
    else if (r.pattern === 'Monthly') { const day = Number(r.from.slice(8)), last = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate(); hit = Number(d.slice(8)) === Math.min(day, last); }
    else { hit = chosen.includes(dayOf(d)); if (hit && r.pattern === 'Fortnightly') hit = Math.round((toDate(weekOf(d)) - toDate(weekOf(r.from))) / 6048e5) % 2 === 0; }
    if (hit && !paused(d)) out.push(d);
  }
  return out;
}

/** Visits between from and to: planned dates plus any marked visit (even on another day), with their status. */
export function visitList(job, from, to, today) {
  const marked = Object.fromEntries((job?.visits || []).map(v => [v.date, v]));
  const dates = [...new Set([...plannedDates(job, from, to), ...Object.keys(marked).filter(d => d >= from && d <= to)])].sort();
  return dates.map(date => { const v = marked[date]; return {date, status: v?.status || (date < today ? 'To confirm' : 'Planned'), note: v?.note || ''}; });
}
export const doneCount = job => (job?.visits || []).filter(v => v.status === 'Done').length;
export const nextVisit = (job, today) => plannedDates(job, today, addDays(today, 120)).find(d => !(job.visits || []).some(v => v.date === d && v.status !== 'Done'));

/** Week by week from the first visit to this week: visits done, amount due (done × price per visit) and paid. */
export function weeklyLedger(job, today) {
  const r = job?.regular; if (!r?.from) return [];
  const price = Number(r.pricePence) || 0, payments = job.payments || [], last = weekOf(r.until && r.until < today ? r.until : today), rows = [];
  for (let w = weekOf(r.from), n = 0; w <= last && n < 260; w = addDays(w, 7), n++) {
    const end = addDays(w, 6), visits = visitList(job, w, end, today);
    const done = visits.filter(v => v.status === 'Done').length, paid = payments.filter(p => p.week === w).reduce((a, p) => a + (Number(p.amountPence) || 0), 0);
    rows.push({week: w, planned: visits.filter(v => v.status !== 'Skipped').length, done, missed: visits.filter(v => v.status === 'Missed').length, toConfirm: visits.filter(v => v.status === 'To confirm').length, duePence: done * price, paidPence: paid});
  }
  // Payments not tied to a week count against the oldest unpaid weeks.
  let loose = payments.filter(p => !p.week).reduce((a, p) => a + (Number(p.amountPence) || 0), 0);
  for (const row of rows) { const gap = Math.max(0, row.duePence - row.paidPence), use = Math.min(gap, loose); row.paidPence += use; loose -= use; }
  return rows.map(row => ({...row, state: !row.duePence ? (row.paidPence ? 'Paid' : row.toConfirm ? 'To confirm' : 'Nothing due') : row.paidPence >= row.duePence ? 'Paid' : row.paidPence ? 'Part paid' : 'Unpaid'}));
}

/** Totals kept on the job so reports and the dashboard stay right: price = visits done × price per visit. */
export function regularTotals(job) {
  const r = job.regular || {}, done = doneCount(job);
  return {quotePence: r.pricePence != null ? done * r.pricePence : job.quotePence ?? null, cleanerPayPence: r.payPence != null ? done * r.payPence : job.cleanerPayPence ?? null};
}

/** Each planned or marked visit as its own entry for the calendar (the job opens when clicked). */
export function expandForCalendar(jobs, from, to, today) {
  const label = {Done: 'Visit done', Missed: 'Visit missed', Skipped: 'Visit skipped', 'To confirm': 'To confirm', Planned: 'Regular visit'};
  return jobs.flatMap(j => !isRegular(j) ? [j] : visitList(j, from, to, today).map(v => ({...j, date: v.date, time: j.regular.start || j.time, end: endTime(j.regular.start, j.regular.hours) || j.end, status: label[v.status], visitStatus: v.status, title: '🔁 ' + j.title})));
}
