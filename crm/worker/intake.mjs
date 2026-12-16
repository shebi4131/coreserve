// Website forms post here as well as to the Google Sheet: quote requests become leads (and customers),
// cleaner applications become "Applicant" profiles in the cleaner directory. No sign-in; limited per IP.
import {normalizeOperation,ensureCustomer} from './operations.mjs';
import {days,slots} from '../lib/operations.mjs';
import {notify,staff} from './notifications.mjs';

const websiteOrigin = o => /^https:\/\/((www\.)?coreservegroup\.co\.uk|([a-z0-9-]+\.)?coreserve-csq\.pages\.dev)$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(o);
const site = {owner: true}; // records from the website are created with full field access
const ukDay = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/London'}).format(new Date());
const whole = v => { const n = parseInt(String(v || ''), 10); return Number.isFinite(n) && n >= 0 && n <= 100 ? n : undefined; };
const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : '';
const validDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T12:00:00Z')) ? v : '';

export async function intake(req, env, {path, method, all, save, json, fail, publicLimit}) {
  const type = {'/api/intake/quote': 'quote', '/api/intake/application': 'application'}[path];
  if (!type) return null;
  const origin = req.headers.get('Origin') || '';
  const cors = websiteOrigin(origin) ? {'Access-Control-Allow-Origin': origin, Vary: 'Origin'} : {};
  if (method === 'OPTIONS') return new Response(null, {headers: {...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type'}});
  if (method !== 'POST') fail('Method not allowed.', 405);
  if (!cors['Access-Control-Allow-Origin']) fail('Request origin rejected.', 403);
  if (Number(req.headers.get('Content-Length')) > 32768) fail('Request is too large.', 413);
  await publicLimit(req, env);
  let form;
  try { form = await req.formData(); } catch { fail('Invalid form.'); }
  const g = (k, max = 1000) => String(form.get(k) || '').trim().slice(0, max);
  if (g('website')) return json({ok: true}, 200, cors); // honeypot field filled: a bot
  if (!g('name') || !g('phone') && !g('email')) fail('Name and a phone number or email are required.');
  const context = {all, save};

  if (type === 'quote') {
    const location = g('location', 200), postcode = (location.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i) || [''])[0].toUpperCase();
    const details = [['Bathrooms', g('bathrooms')], ['Occupancy', g('occupancy')], ['When', g('timing')], ['Preferred date', g('date')], ['Access', g('access')], ['Extras', g('extras')], ['Message', g('message', 3000)], ['Form', g('source')], ['Page', g('servicePage') || g('pageUrl')]]
      .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
    const body = {
      name: g('name', 200), phone: g('phone', 40), email: validEmail(g('email', 254)), postcode, area: location.replace(postcode ? new RegExp(postcode.replace(/\s+/g, '\\s*'), 'i') : /$^/, '').replace(/[\s,]+$/, '').trim() || location, address: '',
      service: g('cleaningServices', 500), propertyType: g('propertyType', 120), preferredTime: g('timing', 120), details,
      source: 'Website Quote Form', leadStatus: 'New', receivedAt: ukDay(), ref: 'WEB-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
      ...(whole(g('bedrooms')) !== undefined ? {bedrooms: whole(g('bedrooms'))} : {}), ...(whole(g('bathrooms')) !== undefined ? {bathrooms: whole(g('bathrooms'))} : {}),
      ...(validDate(g('date')) ? {preferredDate: g('date')} : {}),
    };
    // The website sends this copy whether or not the Google Sheet save worked, so a visitor who retries
    // would arrive twice. Same day, same phone or email, same services: keep the first one.
    const tail = v => String(v || '').replace(/\D/g, '').slice(-10);
    const repeat = (await all(env, 'enquiries')).some(e => e.source === 'Website Quote Form' && e.receivedAt === body.receivedAt
      && (body.phone && tail(e.phone) === tail(body.phone) || body.email && String(e.email || '').toLowerCase() === body.email.toLowerCase())
      && String(e.service || '') === body.service);
    if (repeat) return json({ok: true, duplicate: true}, 200, cors);
    const lead = await save(env, 'enquiries', normalizeOperation('enquiries', body, {}, site));
    await ensureCustomer(env, lead, context);
    await notify(env, await staff(env, 'enquiries.view'), {kind: 'lead', title: `🌐 New website quote: ${lead.name}`, body: `${lead.service || 'Service to confirm'}${lead.propertyType ? ' · ' + lead.propertyType : ''}${lead.bedrooms != null ? ' · ' + lead.bedrooms + ' bed' : ''}\n📍 ${[lead.area, lead.postcode].filter(Boolean).join(' ') || 'Location not given'}\n📞 ${lead.phone || lead.email}${lead.preferredDate ? '\n📅 Wanted ' + lead.preferredDate : ''}`, link: '/all-leads/?open=' + lead.id, recordId: lead.id});
    return json({ok: true}, 201, cors);
  }

  // Cleaner application. Availability arrives as "Monday=Morning,Evening" style fields.
  const availability = {};
  for (const d of days) {
    const long = {Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday'}[d];
    availability[d] = g(long).split(',').map(s => s.trim()).filter(s => slots.includes(s));
  }
  const body = {
    name: g('name', 200), phone: g('phone', 40), email: validEmail(g('email', 254)), address: g('address', 400),
    coverage: g('coverage', 500), travel: g('travel', 300), skills: '', availability, appliedDate: ukDay(), cleanerStatus: 'Applicant',
    rightToWork: g('rightToWork', 200), visaStatus: g('visaStatus', 300), notes: 'Applied through the website careers form.',
  };
  const applicant = await save(env, 'cleaners', normalizeOperation('cleaners', body, {}, site));
  await notify(env, await staff(env, 'cleaners.view'), {kind: 'applicant', title: `New cleaner application: ${applicant.name}`, body: `${applicant.coverage ? '📍 ' + applicant.coverage + '\n' : ''}📞 ${applicant.phone || applicant.email}\nReview it in the Cleaner directory (status: Applicant).`, link: '/cleaners', recordId: applicant.id});
  return json({ok: true}, 201, cors);
}
