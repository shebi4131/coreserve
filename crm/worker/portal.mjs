// Partner portals.
// Contractors are companies that send us work: they submit job requests, which arrive as new leads,
// and follow their progress. Subcontractors are companies we give work to: a job assigned to their
// account is offered to them, and they accept or decline it before starting.
import {has,need,deny} from './access.mjs';
import {notify,staff,jobText} from './notifications.mjs';

const t = (value, max = 1000) => typeof value === 'string' ? value.trim().slice(0, max) : '';
function date(v) { const value = t(v, 10); if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) deny('Enter a valid date.', 400); return value; }

/** 'Offered' when the job is assigned to a subcontractor account, so they can accept or decline it. */
export async function offerStatus(env, userId) {
  if (!userId) return '';
  const user = await env.DB.prepare('SELECT users.id, roles.permissions FROM users LEFT JOIN roles ON roles.id = COALESCE(users.role_key, lower(users.role)) WHERE users.id = ?').bind(userId).first();
  return user && JSON.parse(user.permissions || '[]').includes('portal.subcontract') ? 'Offered' : '';
}

/** What a contractor may see about their own requests: no internal notes, costs or other customers. */
export function contractorView(record, kind) {
  const job = kind === 'jobs';
  return {
    id: record.id, ref: record.ref, kind: job ? 'job' : 'lead',
    name: record.name || record.customer, phone: record.phone, address: record.address, postcode: record.postcode,
    service: record.service, propertyType: record.propertyType, bedrooms: record.bedrooms, bathrooms: record.bathrooms,
    preferredDate: record.preferredDate, preferredTime: record.preferredTime, details: record.details,
    receivedAt: record.receivedAt, stage: job ? 'Booked' : (record.leadStatus || 'New'),
    date: job ? record.date : '', time: job ? record.time : '', end: job ? record.end : '', status: job ? record.status : '',
    quotePence: record.quotePence ?? null,
  };
}

export async function portal(req, env, u, {path, method, body, all, one, save, audit, json, cors}) {
  if (path === '/api/portal/requests' && method === 'POST') {
    need(u, 'portal.contract');
    const b = await body(req), name = t(b.name, 200), address = t(b.address, 500);
    if (!name || !address) deny('Add the site or customer name and the property address.', 400);
    const today = new Date().toISOString().slice(0, 10);
    const data = {
      name, address, postcode: t(b.postcode, 20), phone: t(b.phone, 40), email: '',
      service: t(b.service, 200), propertyType: t(b.propertyType, 200), bedrooms: b.bedrooms === '' || b.bedrooms == null ? null : Math.min(100, Math.max(0, Number(b.bedrooms) || 0)),
      preferredDate: date(b.preferredDate), preferredTime: t(b.preferredTime, 40), details: t(b.details, 4000),
      source: 'Contractor portal', leadStatus: 'New', stage: 'New', bookingStatus: 'Not booked', receivedAt: today,
      ref: 'CS-' + crypto.randomUUID().slice(0, 8).toUpperCase(), contractorId: u.id, contractorName: u.name,
    };
    const record = await save(env, 'enquiries', data);
    await audit(env, u, 'Contractor sent a job request', record.id);
    await notify(env, await staff(env, 'enquiries.view'), {kind: 'lead', title: `New job request from ${u.name}`, body: `${name} · ${data.service || 'Service to confirm'}\n📍 ${[address, data.postcode].filter(Boolean).join(', ')}${data.preferredDate ? '\n📅 Wanted ' + data.preferredDate : ''}`, link: '/all-leads/?open=' + record.id, recordId: record.id}, u.id);
    return json(contractorView(record, 'enquiries'), 201, cors);
  }
  const respond = path.match(/^\/api\/portal\/jobs\/([^/]+)\/respond$/);
  if (respond && method === 'POST') {
    need(u, 'portal.subcontract');
    const b = await body(req), job = await one(env, respond[1], 'jobs');
    if (!job || job.cleaner !== u.id) deny('Job not found.', 404);
    if (!['Accepted', 'Declined'].includes(b.response)) deny('Choose accept or decline.', 400);
    if (job.assignmentStatus !== 'Offered') deny('This job is no longer waiting for your answer.', 409);
    const data = {...job}; delete data.id; delete data.version;
    if (b.response === 'Accepted') data.assignmentStatus = 'Accepted';
    else Object.assign(data, {assignmentStatus: 'Declined', cleaner: '', status: 'Unassigned', declinedBy: u.name, declineNote: t(b.note, 500)});
    const record = await save(env, 'jobs', data, job.id, Number(b.version) || 0);
    await audit(env, u, b.response === 'Accepted' ? 'Subcontractor accepted a job' : 'Subcontractor declined a job', record.id);
    await notify(env, [...await staff(env), job.supervisor], {kind: b.response === 'Accepted' ? 'job-accepted' : 'job-declined', title: `${u.name} ${b.response === 'Accepted' ? 'accepted' : 'declined'} ${jobText.jobName(job)} on ${job.date || ''}`, body: `📍 ${jobText.place(job)}${b.response === 'Declined' ? '\nThe job is unassigned again. ' + (t(b.note, 500) ? 'Reason: ' + t(b.note, 500) : '') : ''}`, link: jobText.jobLink(job), recordId: job.id}, u.id);
    return json({ok: true}, 200, cors);
  }
  return null;
}

/** Requests a contractor has sent, for their portal. */
export async function contractorRequests(env, u, all) {
  if (!has(u, 'portal.contract')) return [];
  const mine = r => r.contractorId === u.id;
  return [...(await all(env, 'enquiries')).filter(mine).map(r => contractorView(r, 'enquiries')), ...(await all(env, 'jobs')).filter(mine).map(r => contractorView(r, 'jobs'))];
}
