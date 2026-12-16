// Notifications. Each one is stored for the person it is for (the bell panel and the Notifications page)
// and also sent as a browser push to every device where that person turned push on.
// Push uses the standard Web Push protocol (VAPID + aes128gcm), so it needs no paid service.
// Keys: VAPID_PUBLIC and VAPID_PRIVATE (wrangler secrets). Without them notifications still appear in the bell.
import {has} from './access.mjs';

const enc = new TextEncoder();
const now = () => new Date().toISOString();
const t = (v, max) => String(v ?? '').trim().slice(0, max);
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = s => { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(s + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0)); };
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
// Only the browser push services are contacted, never an address someone typed.
const pushHost = h => /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com|wns2-[a-z0-9-]+\.notify\.windows\.com)$/.test(h);

/** Active people, with their permissions, so events can be sent to the right roles. */
async function people(env) {
  const rows = (await env.DB.prepare("SELECT users.id, users.email, users.name, roles.id AS role_id, roles.permissions FROM users LEFT JOIN roles ON roles.id = COALESCE(users.role_key, lower(users.role)) WHERE users.status = 'Active'").all()).results;
  return rows.map(r => ({id: r.id, name: r.name, roleId: r.role_id, owner: r.email === env.SUPERADMIN_EMAIL, permissions: JSON.parse(r.permissions || '[]')}));
}
/** Office staff: admins, managers and Superadmin (anyone who sees every job), or every lead handler for lead events. */
export async function staff(env, permission = 'jobs.view_all') {
  return (await people(env)).filter(p => p.owner || has(p, permission)).map(p => p.id);
}

/**
 * Store a notification for each person in `to` (except the person who caused it) and push it to their devices.
 * n: {kind, title, body, link, recordId}
 */
export async function notify(env, to, n, actorId = '') {
  try {
    const ids = [...new Set((to || []).filter(Boolean))].filter(id => id !== actorId);
    if (!ids.length) return;
    const created = now(), title = t(n.title, 160), body = t(n.body, 1500), link = t(n.link, 300), kind = t(n.kind, 40) || 'info';
    await env.DB.batch(ids.map(id => env.DB.prepare('INSERT INTO notifications(id,user_id,kind,title,body,link,record_id,created) VALUES(?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), id, kind, title, body, link, t(n.recordId, 80), created)));
    const work = pushAll(env, ids, {title, body: body.length > 220 ? body.slice(0, 217) + '…' : body, link, tag: n.tag || kind + ':' + (n.recordId || created)});
    if (env.waitUntil) env.waitUntil(work); else await work;
  } catch (e) { console.error('Notification failed', e.message); }
}

async function pushAll(env, ids, message) {
  if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE) return;
  const marks = ids.map(() => '?').join(',');
  const subs = (await env.DB.prepare(`SELECT * FROM push_subscriptions WHERE user_id IN (${marks}) ORDER BY created DESC LIMIT 25`).bind(...ids).all()).results;
  const payload = enc.encode(JSON.stringify(message));
  await Promise.all(subs.map(async s => {
    try {
      const r = await sendPush(env, s, payload);
      if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM push_subscriptions WHERE id=?').bind(s.id).run();
    } catch (e) { console.error('Push failed', e.message); }
  }));
}

/** RFC 8291 (aes128gcm) encryption and RFC 8292 (VAPID) sign-in for one subscription. */
async function sendPush(env, sub, payload) {
  const endpoint = new URL(sub.endpoint);
  if (endpoint.protocol !== 'https:' || !pushHost(endpoint.hostname)) throw new Error('Unknown push service');
  const uaPublic = fromB64u(sub.p256dh), auth = fromB64u(sub.auth);
  const local = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({name: 'ECDH', public: uaKey}, local.privateKey, 256));
  const hkdf = async (salt, ikm, info, bytes) => new Uint8Array(await crypto.subtle.deriveBits({name: 'HKDF', hash: 'SHA-256', salt, info}, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), bytes * 8));
  const ikm = await hkdf(auth, secret, join(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: nonce}, key, join(payload, new Uint8Array([2]))));
  const header = new Uint8Array(21); header.set(salt); new DataView(header.buffer).setUint32(16, 4096); header[20] = 65;
  return fetch(sub.endpoint, {method: 'POST', body: join(header, asPublic, cipher), headers: {
    Authorization: `vapid t=${await vapidToken(env, endpoint.origin)}, k=${env.VAPID_PUBLIC}`,
    'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high',
  }});
}
async function vapidToken(env, audience) {
  const pub = fromB64u(env.VAPID_PUBLIC);
  const key = await crypto.subtle.importKey('jwk', {kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVATE, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true}, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
  const part = o => b64u(enc.encode(JSON.stringify(o)));
  const unsigned = part({typ: 'JWT', alg: 'ES256'}) + '.' + part({aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:admin@coreservegroup.co.uk'});
  return unsigned + '.' + b64u(await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, key, enc.encode(unsigned)));
}

/** /api/notifications and /api/push routes for the signed-in person. */
export async function notificationRoutes(req, env, u, {path, method, body, json, cors}) {
  if (path === '/api/notifications' && method === 'GET') {
    const limit = Math.min(200, Math.max(1, Number(new URL(req.url).searchParams.get('limit')) || 12));
    const items = (await env.DB.prepare('SELECT id,kind,title,body,link,record_id,created,read_at FROM notifications WHERE user_id=? ORDER BY created DESC LIMIT ?').bind(u.id, limit).all()).results;
    const unread = (await env.DB.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND read_at IS NULL').bind(u.id).first()).n;
    return json({items, unread, push: !!(env.VAPID_PUBLIC && env.VAPID_PRIVATE)}, 200, cors);
  }
  if (path === '/api/notifications/read' && method === 'POST') {
    const b = await body(req), ids = Array.isArray(b.ids) ? b.ids.slice(0, 200).map(x => t(x, 80)) : [];
    if (b.all) await env.DB.prepare('UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL').bind(now(), u.id).run();
    else if (ids.length) await env.DB.batch(ids.map(id => env.DB.prepare('UPDATE notifications SET read_at=? WHERE id=? AND user_id=? AND read_at IS NULL').bind(now(), id, u.id)));
    return json({ok: true}, 200, cors);
  }
  if (path === '/api/push/key' && method === 'GET') return json({key: env.VAPID_PUBLIC || ''}, 200, cors);
  if (path === '/api/push/subscribe' && ['POST', 'DELETE'].includes(method)) {
    const b = await body(req), endpoint = t(b.endpoint, 1000);
    let host = ''; try { const url = new URL(endpoint); if (url.protocol === 'https:') host = url.hostname; } catch {}
    if (!host || !pushHost(host)) return json({error: 'This browser’s push service is not supported.'}, 400, cors);
    if (method === 'DELETE') { await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint=? AND user_id=?').bind(endpoint, u.id).run(); return json({ok: true}, 200, cors); }
    const p256dh = t(b.keys?.p256dh, 200), auth = t(b.keys?.auth, 100);
    if (fromB64u(p256dh).length !== 65 || fromB64u(auth).length !== 16) return json({error: 'Invalid push subscription.'}, 400, cors);
    await env.DB.prepare('INSERT INTO push_subscriptions(id,user_id,endpoint,p256dh,auth,device,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,device=excluded.device').bind(crypto.randomUUID(), u.id, endpoint, p256dh, auth, t(req.headers.get('User-Agent'), 200), now()).run();
    return json({ok: true}, 201, cors);
  }
  return null;
}

/* ---------- Messages for each event ---------- */
const day = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return d || 'date to confirm'; return new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}); };
const place = j => [j.address, j.postcode].filter(Boolean).join(', ');
const jobLink = j => '/jobs/detail/?id=' + encodeURIComponent(j.id);
const jobName = j => j.service || j.title || 'Clean';

/** The full job sheet a cleaner receives when a job is assigned to them. No prices. */
export function jobSheet(j) {
  const rooms = [j.propertyType, j.bedrooms != null && j.bedrooms !== '' ? j.bedrooms + ' bed' : '', j.bathrooms != null && j.bathrooms !== '' ? j.bathrooms + ' bath' : ''].filter(Boolean).join(' · ');
  return [
    `📅 ${day(j.date)}, ${j.time || '09:00'}–${j.end || ''}`.replace(/–$/, ''),
    `📍 ${place(j) || 'Address to confirm'}`,
    `🧽 ${jobName(j)}${rooms ? ' · ' + rooms : ''}`,
    j.customer || j.name ? `👤 Customer: ${j.customer || j.name}` : '',
    j.notes ? `📝 ${j.notes}` : '',
    j.assignmentStatus === 'Offered' ? 'Please accept or decline this job in your portal.' : 'Open the job to see the checklist. Start it when you arrive and upload before and after photos.',
  ].filter(Boolean).join('\n');
}

/** Work out who to tell after a job was saved: the cleaner about assignments and changes, the office about the cleaner's progress. */
export async function jobChanged(env, u, before, job, extra = {}) {
  const office = [...await staff(env), job.supervisor].filter(Boolean), cleaner = job.cleaner;
  const byWorker = !!before && [before.cleaner, before.supervisor].includes(u.id) && !has(u, 'jobs.view_all');
  const tasks = [];
  if (cleaner && cleaner !== before?.cleaner) tasks.push(notify(env, [cleaner], {kind: 'assigned', title: `New job: ${jobName(job)} on ${day(job.date)}`, body: jobSheet(job), link: jobLink(job), recordId: job.id}, u.id));
  if (before?.cleaner && before.cleaner !== cleaner) tasks.push(notify(env, [before.cleaner], {kind: 'unassigned', title: `Removed from job: ${jobName(before)} on ${day(before.date)}`, body: `${u.name} took you off this job. You no longer need to attend ${place(before) || 'it'}.`, link: '/jobs', recordId: job.id}, u.id));
  if (before && cleaner && cleaner === before.cleaner && !byWorker) {
    const labels = {date: 'date', time: 'start time', end: 'finish time', address: 'address', postcode: 'postcode', notes: 'instructions', title: 'job title', service: 'service'};
    const changed = Object.keys(labels).filter(k => String(before[k] ?? '') !== String(job[k] ?? ''));
    if (changed.length) tasks.push(notify(env, [cleaner], {kind: 'job-changed', title: `Job updated: ${jobName(job)} on ${day(job.date)}`, body: `${u.name} changed the ${changed.map(k => labels[k]).join(', ')}.\n\n${jobSheet(job)}`, link: jobLink(job), recordId: job.id}, u.id));
    if (job.status !== before.status && ['Completed', 'Re-clean requested', 'Cancelled'].includes(job.status)) {
      const words = {Completed: ['Job approved ✅', 'The office reviewed your work and marked the job complete. Thank you!'], 'Re-clean requested': ['Re-clean requested', 'The office asked for a re-clean. Open the job to see what needs doing; the checklist has been reset.'], Cancelled: ['Job cancelled', 'This job has been cancelled. You no longer need to attend.']}[job.status];
      tasks.push(notify(env, [cleaner], {kind: 'job-status', title: `${words[0]}: ${jobName(job)}`, body: `${words[1]}\n📍 ${place(job)}\n📅 ${day(job.date)}`, link: jobLink(job), recordId: job.id}, u.id));
    }
  }
  if (byWorker && job.status !== before.status) {
    if (job.status === 'In progress') tasks.push(notify(env, office, {kind: 'job-started', title: `${u.name} started ${jobName(job)}`, body: `📍 ${place(job)}\n📅 ${day(job.date)} · booked ${job.time || ''}–${job.end || ''}\nStarted at ${new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London'})}.`, link: jobLink(job), recordId: job.id}, u.id));
    if (job.status === 'Awaiting review') {
      const photos = extra.photos ?? 0, issues = extra.issues ?? 0;
      tasks.push(notify(env, office, {kind: 'job-finished', title: `Job finished: ${jobName(job)} · ${job.customer || job.name || ''}`.replace(/ · $/, ''), body: `${u.name} finished the job and sent it for review.\n✅ Checklist: all 6 done\n📷 Photos: ${photos}\n${issues ? `⚠️ Issues reported: ${issues}` : '👍 No issues reported'}\n📍 ${place(job)}\nOpen the job to review and mark it complete.`, link: jobLink(job), recordId: job.id}, u.id));
    }
  }
  await Promise.all(tasks);
}
export const jobText = {day, place, jobLink, jobName};
