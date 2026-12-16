'use client';
// The bell: a panel of recent notifications (with unread count), mark all as read, open all, and turning on
// push notifications for this device. The Notifications page lists everything.
import {useCallback, useEffect, useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {api} from '../lib/api';
import {Icon} from './ui';
import {useToast} from './Toaster';

const look = {
  lead: ['Inbox', 'blue'], applicant: ['UserPlus', 'blue'], assigned: ['BriefcaseBusiness', 'blue'], unassigned: ['BriefcaseBusiness', 'grey'],
  'job-changed': ['PencilLine', 'amber'], 'job-status': ['BadgeCheck', 'green'], 'job-started': ['Play', 'teal'], 'job-finished': ['CircleCheckBig', 'green'],
  photo: ['Camera', 'teal'], issue: ['TriangleAlert', 'red'], checkin: ['MapPinCheck', 'teal'], 'location-on': ['Navigation', 'teal'], 'location-off': ['MapPinOff', 'grey'],
  'job-accepted': ['ThumbsUp', 'green'], 'job-declined': ['ThumbsDown', 'red'],
};
export function ago(iso) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  if (s < 7 * 86400) return Math.floor(s / 86400) + ' d ago';
  return new Date(iso).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'});
}
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); };

/** Push on this device: 'unsupported', 'off', 'on' or 'blocked'. */
export function usePush() {
  const [status, setStatus] = useState('off'), [busy, setBusy] = useState(false);
  const supported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const check = useCallback(async () => {
    if (!supported) return setStatus('unsupported');
    if (Notification.permission === 'denied') return setStatus('blocked');
    const reg = await navigator.serviceWorker.getRegistration('/');
    setStatus(reg && await reg.pushManager.getSubscription() ? 'on' : 'off');
  }, [supported]);
  useEffect(() => { check().catch(() => {}); if (supported) navigator.serviceWorker.register('/sw.js').catch(() => {}); }, [check, supported]);
  async function enable() {
    setBusy(true);
    try {
      const {key} = await api('/push/key'); if (!key) throw new Error('Push is not set up on this workspace yet.');
      if (await Notification.requestPermission() !== 'granted') { await check(); throw new Error('Notifications are blocked for this site. Allow them in the browser settings.'); }
      const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64(key)});
      await api('/push/subscribe', {method: 'POST', body: sub.toJSON()}); setStatus('on'); return true;
    } finally { setBusy(false); }
  }
  async function disable() {
    setBusy(true);
    try { const reg = await navigator.serviceWorker.getRegistration('/'), sub = await reg?.pushManager.getSubscription(); if (sub) { await api('/push/subscribe', {method: 'DELETE', body: {endpoint: sub.endpoint}}).catch(() => {}); await sub.unsubscribe(); } setStatus('off'); }
    finally { setBusy(false); }
  }
  return {status, busy, enable, disable};
}

/** One notification row: icon, title, message and time. */
export function NotificationItem({n, onOpen, full = false}) {
  const [icon, tone] = look[n.kind] || ['Bell', 'blue'];
  return <button type="button" className={`nt-item${n.read_at ? '' : ' unread'}${full ? ' full' : ''}`} onClick={() => onOpen(n)}>
    <span className={`nt-icon tone-${tone}`}><Icon name={icon} size={17} /></span>
    <span className="nt-text"><strong>{n.title}</strong><span className={full ? 'nt-body' : 'nt-body clamp'}>{n.body}</span><small>{ago(n.created)}</small></span>
    {!n.read_at && <i className="nt-dot" aria-label="Unread" />}
  </button>;
}

export function PushCard({compact = false}) {
  const push = usePush(), notify = useToast();
  if (push.status === 'unsupported') return compact ? null : <p className="muted small">This browser can’t receive push notifications. On iPhone, add the Workspace to your Home Screen first (Share → Add to Home Screen), then open it from there.</p>;
  if (push.status === 'on') return compact ? null : <div className="nt-push on"><Icon name="BellRing" size={17} /><span><strong>Push notifications are on for this device.</strong><small>You’ll get alerts even when the Workspace is closed.</small></span><button className="text-link" disabled={push.busy} onClick={() => push.disable().then(() => notify('Push notifications turned off on this device.'))}>Turn off</button></div>;
  return <div className="nt-push"><Icon name={push.status === 'blocked' ? 'BellOff' : 'BellRing'} size={17} />
    <span><strong>{push.status === 'blocked' ? 'Notifications are blocked' : 'Get alerts on this device'}</strong><small>{push.status === 'blocked' ? 'Allow notifications for this site in your browser settings, then reload.' : 'New leads, job updates and photos, even with the Workspace closed.'}</small></span>
    {push.status !== 'blocked' && <button className="button small" disabled={push.busy} onClick={() => push.enable().then(() => notify('Push notifications are on for this device.')).catch(e => notify(e.message, 'error'))}>{push.busy ? 'Turning on…' : 'Turn on'}</button>}
  </div>;
}

/** The bell in the top bar. Checks for new notifications every 40 seconds and when the tab comes back into view. */
export function NotificationBell({active}) {
  const router = useRouter(), notify = useToast(), ref = useRef(null), seen = useRef(null);
  const [open, setOpen] = useState(false), [data, setData] = useState({items: [], unread: 0});
  const load = useCallback(async (announce = false) => {
    const d = await api('/notifications?limit=8'); setData(d);
    const newest = d.items[0];
    if (announce && seen.current && newest && !newest.read_at && newest.id !== seen.current && document.visibilityState === 'visible') notify(newest.title);
    if (newest) seen.current = newest.id;
  }, [notify]);
  useEffect(() => {
    load().catch(() => {});
    const tick = () => { if (document.visibilityState === 'visible') load(true).catch(() => {}); };
    const timer = setInterval(tick, 40000), onMessage = e => { if (e.data?.type === 'crm-notification') load(true).catch(() => {}); };
    document.addEventListener('visibilitychange', tick); navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); navigator.serviceWorker?.removeEventListener('message', onMessage); };
  }, [load]);
  useEffect(() => {
    if (!open) return;
    const onClick = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, [open]);
  async function readAll() { await api('/notifications/read', {method: 'POST', body: {all: true}}).catch(e => notify(e.message, 'error')); load().catch(() => {}); }
  function openOne(n) { setOpen(false); if (!n.read_at) api('/notifications/read', {method: 'POST', body: {ids: [n.id]}}).then(() => load()).catch(() => {}); if (n.link) router.push(n.link); }
  const count = data.unread > 99 ? '99+' : data.unread;
  return <div className="nt-wrap" ref={ref}>
    <button className={`icon-button bell ${active || open ? 'active' : ''}`} aria-haspopup="dialog" aria-expanded={open} aria-label={`Notifications${data.unread ? `, ${data.unread} unread` : ''}`} onClick={() => { setOpen(!open); if (!open) load().catch(() => {}); }}>
      <Icon name="Bell" />{data.unread > 0 && <span className="nt-count">{count}</span>}
    </button>
    {open && <div className="nt-panel" role="dialog" aria-label="Recent notifications">
      <div className="nt-head"><div><strong>Notifications</strong><small>{data.unread ? `${data.unread} unread` : 'You’re all caught up'}</small></div>
        {data.unread > 0 && <button className="text-link" onClick={readAll}><Icon name="CheckCheck" size={15} />Mark all as read</button>}</div>
      <div className="nt-list">
        {data.items.length ? data.items.map(n => <NotificationItem key={n.id} n={n} onOpen={openOne} />)
          : <div className="nt-empty"><span><Icon name="BellRing" size={22} /></span><strong>No notifications yet</strong><small>New leads, job updates and messages for you will show here.</small></div>}
      </div>
      <PushCard compact />
      <div className="nt-foot"><button className="button secondary" onClick={() => { setOpen(false); router.push('/notifications'); }}>Open all notifications<Icon name="ArrowRight" size={15} /></button></div>
    </div>}
  </div>;
}

/** The full list on the Notifications page, with unread / all filters. */
export function NotificationsList() {
  const router = useRouter(), notify = useToast();
  const [data, setData] = useState(null), [filter, setFilter] = useState('all');
  const load = useCallback(() => api('/notifications?limit=200').then(setData).catch(e => notify(e.message, 'error')), [notify]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <p className="muted">Loading notifications…</p>;
  const items = data.items.filter(n => filter === 'all' || !n.read_at);
  const open = n => { if (!n.read_at) api('/notifications/read', {method: 'POST', body: {ids: [n.id]}}).then(load).catch(() => {}); if (n.link) router.push(n.link); };
  return <>
    <PushCard />
    <div className="nt-toolbar">
      <div className="op-tabs">{[['all', 'All', data.items.length], ['unread', 'Unread', data.unread]].map(([k, l, c]) => <button key={k} className={filter === k ? 'selected' : ''} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}<span>{c}</span></button>)}</div>
      {data.unread > 0 && <button className="button secondary small" onClick={() => api('/notifications/read', {method: 'POST', body: {all: true}}).then(load)}><Icon name="CheckCheck" size={15} />Mark all as read</button>}
    </div>
    <div className="nt-page">{items.length ? items.map(n => <NotificationItem key={n.id} n={n} onOpen={open} full />)
      : <div className="nt-empty"><span><Icon name="BellRing" size={22} /></span><strong>{filter === 'unread' ? 'Nothing unread' : 'No notifications yet'}</strong><small>New leads, job updates and messages for you will show here.</small></div>}</div>
  </>;
}
