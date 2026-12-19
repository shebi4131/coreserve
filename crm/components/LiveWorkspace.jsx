'use client';
import {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import {usePathname, useRouter} from 'next/navigation';
import {api, API_ORIGIN} from '../lib/api';
import {nav, checks} from '../lib/demo';
import {explicit, has, pagePermission} from '../lib/permissions.mjs';
import RoleAccess from './RoleAccess';
import LocationBoard from './LocationBoard';
import CleanerMap from './CleanerMap';
import RegularPanel from './RegularPanel';
import {expandForCalendar, isRegular, nextVisit, regularLine, addDays as addDay} from '../lib/regular.mjs';
import {useToast} from './Toaster';
import {useTracking} from './TrackingProvider';
import OperationsPage from './OperationsPage';
import OperationsDashboard from './OperationsDashboard';
import OperationsReports from './OperationsReports';
import LeadsHub from './LeadsHub';
import AuthScreen from './AuthScreen';
import JobTracker from './JobTracker';
import {ContractorRequestForm, ContractorRequests, SubcontractorJobs} from './PartnerPortal';
import Pagination, {usePagination} from './Pagination';
import SortSelect, {useSort} from './SortSelect';
import {sortRows} from '../lib/sorting.mjs';
import {MultiSelect, SelectEnhancer} from './SmartSelect';
import {PhotoGallery, PhotoUploader} from './PhotoGallery';
import Schedule from './Schedule';
import RowMenu from './RowMenu';
import Templates from './Templates';
import {NotificationBell, NotificationsList} from './Notifications';
import {BookingDialog, LeadPicker, RemoveStageDialog} from './LeadDialogs';
import {Avatar, Badge, Empty, Field, Icon, PageHeading} from './ui';
import {DeliveryFields, JobBusinessFields, MoneyFields, PaymentsPanel, readOperationForm} from './OperationFields';
import {finance, gbp} from '../lib/operations.mjs';

/** Coverage, travel and availability only matter for cleaners (people who do the work, not the office). */
const isCleaner = p => p?.roleId === 'cleaner' || (!p?.owner && (p?.permissions || []).includes('jobs.work') && !(p?.permissions || []).includes('jobs.view_all'));
const empty = {jobs: [], team: [], customers: [], properties: [], enquiries: [], evidence: [], issues: [], locations: [], audit: [], roles: [], cleaners: [], agents: [], services: [], areas: [], propertyTypes: [], options: [], portalRequests: []};
const stages = ['Unassigned', 'Assigned', 'In progress', 'Awaiting review', 'Completed', 'Cancelled', 'Re-clean requested'];
const today = () => new Date().toLocaleDateString('en-CA', {timeZone: 'Europe/London'});
// Menus grouped by how they are used. Each group opens with its overview and ends with its reports.
const navGroups = [
  ['Leads', ['leads', 'enquiries', 'pipeline', 'followups', 'lead-reports']],
  ['Quotes → Bookings → Jobs', ['quotes', 'bookings', 'jobs', 'invoices']],
  ['Jobs & delivery', ['dashboard', 'schedule', 'tracker', 'locations', 'cleaner-map', 'reports']],
  ['Customers & messages', ['customers', 'templates']],
  ['Subcontractor portal', ['portal-jobs']],
  ['Contractor portal', ['portal-requests', 'portal-new']],
  ['Other', ['cleaners', 'agents', 'catalog']],
  ['Admin', ['team', 'access', 'settings']],
]; // Properties menu is hidden for now; its records and permissions remain.
// Friendly addresses: the Leads overview lives at /leads-overview and All leads at /all-leads.
// The old /leads and /enquiries addresses still work and move to the new ones.
const slugPage = {'leads-overview': 'leads', 'all-leads': 'enquiries'};
const pageSlug = {leads: 'leads-overview', enquiries: 'all-leads'};
export const pageHref = key => '/' + (pageSlug[key] || key);
const portalPages = ['portal-jobs', 'portal-requests', 'portal-new'];
const authPages = ['login', 'signup', 'forgot-password', 'auth'];

/** Date helpers for the schedule week strip (dates are YYYY-MM-DD strings). */
const toDate = s => new Date(s + 'T12:00:00Z');
const toKey = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return toKey(d); };
const weekStart = s => addDays(s, -((toDate(s).getUTCDay() + 6) % 7));

function PagedGrid({items, render, label, className = 'card-grid', pageSize = 12, sizes = [12, 24, 48], resetKey = ''}) {
  const pager = usePagination(items, {pageSize, resetKey});
  return <>
    <div className={className}>{pager.items.map(render)}</div>
    <Pagination pager={pager} label={label} sizes={sizes} />
  </>;
}

/** One icon per row that opens Open / Edit / Delete. The list floats above the page so table scrolling never clips it. */

function JobsTable({jobs, state, user, onOpen, onEdit, onDelete, onRemove, busy, resetKey = '', pageSize = 10}) {
  const pager = usePagination(jobs, {pageSize, resetKey});
  if (!jobs.length) return <Empty text="No jobs match this view." hint="Try another date, search or status." icon="BriefcaseBusiness" />;
  const assignee = j => state.cleaners.find(c => c.id === j.cleanerProfileId)?.name || state.team.find(t => t.id === j.cleaner)?.name;
  const canEdit = has(user, 'jobs.edit') || has(user, 'jobs.assign'), canDelete = has(user, 'jobs.delete');
  return <>
    <div className="table-scroll">
      <table>
        <thead><tr><th scope="col">Job / property</th><th scope="col">Schedule</th><th scope="col">Assigned to</th><th scope="col">Status</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
        <tbody>
          {pager.items.map(j => {
            const who = assignee(j);
            return <tr key={j.id}>
              <td><button className="text-link strong" onClick={() => onOpen(j)}>{j.title}</button><small>{[j.customer, j.address].filter(Boolean).join(' · ')}</small></td>
              <td>{j.date}<small>{j.time}–{j.end}</small></td>
              <td>{who ? <span className="person"><Avatar name={who} size="small" />{who}</span> : <span className="muted-text">{j.assignmentStatus === 'Declined' ? `Declined by ${j.declinedBy || 'subcontractor'}` : 'Unassigned'}</span>}{j.assignmentStatus === 'Offered' && <small>Waiting for acceptance</small>}</td>
              <td><Badge>{j.status}</Badge></td>
              <td className="cell-action"><div className="row-actions"><button className="button secondary small" onClick={() => onOpen(j)}><Icon name="SquareArrowOutUpRight" size={15} />Open</button>
                <RowMenu label={j.title} items={[{label: 'Open full job', icon: 'SquareArrowOutUpRight', onClick: () => onOpen(j)}, canEdit && {label: 'Edit job', icon: 'Pencil', disabled: busy, onClick: () => onEdit(j)}, onRemove && has(user, 'bookings.manage') && (has(user, 'jobs.edit') || canDelete) && {label: 'Remove job (back to Bookings)', icon: 'Undo2', disabled: busy, onClick: () => onRemove(j)}, canDelete && onDelete && {label: 'Delete job', icon: 'Trash2', danger: true, disabled: busy, onClick: () => onDelete(j)}]} /></div></td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    <Pagination pager={pager} label="jobs" />
  </>;
}

export default function LiveWorkspace() {
  const pathname = usePathname(), router = useRouter();
  const segments = pathname.split('/').filter(Boolean), page = slugPage[segments[0]] || segments[0] || 'home';
  const [user, setUser] = useState(null), [state, setState] = useState(empty), [ready, setReady] = useState(false), [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(''), [error, setError] = useState(''), [drawer, setDrawer] = useState(null);
  const [jobSort, setJobSort] = useSort('jobs'), [recordSort, setRecordSort] = useSort('customers');
  const [query, setQuery] = useState(''), [filter, setFilter] = useState('All jobs'), [menu, setMenu] = useState(false), [collapsed, setCollapsed] = useState(false), [userMenu, setUserMenu] = useState(false);
  const userMenuRef = useRef(null), firstPath = useRef(true);
  const [jobId, setJobId] = useState(''), [date, setDate] = useState(today()), [resetToken, setResetToken] = useState('');
  const notify = useToast(), tracking = useTracking();
  const canReview = has(user, 'jobs.review');
  // Completed jobs: checklist, photos and job actions are locked for everyone except a Superadmin.
  const isSuper = !!user?.owner || user?.roleId === 'superadmin';
  // A menu item shows only when the role holds its permission. Portal items follow the role itself (see explicit()).
  const allowed = nav.filter(([key]) => key === 'settings' || (key === 'access' && (has(user, 'roles.manage') || has(user, 'users.manage'))) || (portalPages.includes(key) ? explicit(user, pagePermission[key]) : has(user, pagePermission[key]))).map(([key]) => key);
  const auth = authPages.includes(page);
  const job = state.jobs.find(j => j.id === jobId);
  const locked = job?.status === 'Completed' && !isSuper;

  async function refresh() { const me = await api('/me'); setUser(me.user); if (me.user) setState(await api('/state')); else setState(empty); }
  useEffect(() => { refresh().catch(e => setError(e.message)).finally(() => setReady(true)); }, []);
  useEffect(() => { if (page === 'evidence') router.replace('/tracker'); }, [page, router]);
  useEffect(() => { const old = segments[0]; if (pageSlug[old]) router.replace(pageHref(old) + '/' + window.location.search); }, [segments[0], router]);
  // Home: people who handle enquiries land on the Leads overview; everyone else on the operations overview.
  useEffect(() => {
    if (page !== 'home' || !user) return;
    router.replace(has(user, 'enquiries.view') ? '/leads-overview' : explicit(user, 'portal.contract') ? '/portal-requests' : explicit(user, 'portal.subcontract') ? '/portal-jobs' : has(user, 'dashboard.view') ? '/dashboard' : has(user, 'jobs.view') ? '/jobs' : '/settings');
  }, [page, user, router]);
  useEffect(() => { try { setCollapsed(localStorage.getItem('crm.sidebar') === 'collapsed'); } catch {} }, []);
  function toggleCollapsed() { const next = !collapsed; setCollapsed(next); try { localStorage.setItem('crm.sidebar', next ? 'collapsed' : 'expanded'); } catch {} }
  useEffect(() => { if (message) { notify(message); setMessage(''); } }, [message, notify]);
  useEffect(() => { if (error) notify(error, 'error'); }, [error, notify]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setJobId(params.get('id') || ''); setResetToken(params.get('token') || '');
    setQuery(''); setFilter('All jobs'); setMenu(false); setUserMenu(false);
    // Keep records fresh when moving between pages, quietly in the background (no loading screen).
    if (firstPath.current) { firstPath.current = false; return; }
    refresh().catch(() => {});
  }, [pathname]);
  useEffect(() => {
    if (!userMenu) return;
    const onClick = e => { if (!userMenuRef.current?.contains(e.target)) setUserMenu(false); };
    const onKey = e => { if (e.key === 'Escape') { setUserMenu(false); userMenuRef.current?.querySelector('button')?.focus(); } };
    document.addEventListener('mousedown', onClick); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, [userMenu]);
  useEffect(() => {
    if (!menu) return;
    const close = e => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [menu]);
  useEffect(() => {
    if (!drawer) return;
    const previous = document.activeElement;
    const close = e => {
      if (e.key === 'Escape') setDrawer(null);
      if (e.key === 'Tab') {
        const nodes = document.querySelectorAll('.drawer button,.drawer input,.drawer textarea,.drawer select');
        if (!nodes.length) return;
        if (e.shiftKey && document.activeElement === nodes[0]) { e.preventDefault(); nodes[nodes.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === nodes[nodes.length - 1]) { e.preventDefault(); nodes[0].focus(); }
      }
    };
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('keydown', close); previous?.focus(); };
  }, [drawer]);

  async function run(action, success) {
    if (busy) return false;
    setBusy(true); setError(''); setMessage('');
    try { await action(); await refresh(); if (success) setMessage(success); return true; }
    catch (e) { setError(e.message); return false; }
    finally { setBusy(false); }
  }
  async function logout() { await tracking.stop(true); await run(() => api('/logout', {method: 'POST'})); router.push('/login'); }
  function formData(e) { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); }
  const openJob = j => { setJobId(j.id); router.push(`/jobs/detail/?id=${encodeURIComponent(j.id)}`); };
  // Keyed by its label so buttons built in a loop (Check in / Check out) are unique siblings.
  const button = (text, fn, secondary = false, icon) => <button key={text} disabled={busy} className={`button ${secondary ? 'secondary' : ''}`} onClick={fn}>{icon && <Icon name={icon} size={17} />}{text}</button>;
  function showRecord(kind, record = null) { setError(''); setDrawer({kind, record}); }
  // New jobs start from a booking: pick the booked lead, then add the date, time and cleaner. A job without a booking is still possible.
  const [jobFlow, setJobFlow] = useState(null), [removing, setRemoving] = useState(null);
  const bookedLeads = (state.enquiries || []).filter(r => r.leadStatus === 'Booked');
  function newJob() { if (has(user, 'enquiries.view') && has(user, 'bookings.manage')) setJobFlow({step: 'pick'}); else showRecord('jobs'); }
  const flowPerform = async (action, success) => { const ok = await run(action); if (ok && success) notify(success); return ok; };
  async function patchJob(changes) { await run(() => api(`/records/jobs/${job.id}`, {method: 'PATCH', body: {...job, ...changes}}), 'Job updated.'); }
  const assigneeName = j => state.cleaners.find(c => c.id === j.cleanerProfileId)?.name || state.team.find(t => t.id === j.cleaner)?.name || 'Unassigned';
  const jobsTable = (jobs, props = {}) => <JobsTable jobs={jobs} state={state} user={user} busy={busy} onOpen={openJob} onEdit={j => showRecord('jobs', j)} onDelete={j => setDrawer({kind: 'delete', record: j, collection: 'jobs'})} onRemove={j => setRemoving(j)} {...props} />;

  if (!ready) return <div className="loading" role="status"><Icon name="LoaderCircle" size={22} /><span>Opening CoreServe Workspace…</span></div>;

  if (auth || !user) {
    const submit = async e => {
      const values = formData(e);
      await run(async () => {
        if (page === 'signup') { const r = await api('/signup', {method: 'POST', body: values}); setMessage(r.message); }
        else if (page === 'forgot-password') { const r = await api(resetToken ? '/reset' : '/reset-request', {method: 'POST', body: resetToken ? {token: resetToken, password: values.password} : values}); setMessage(r.message); }
        else { await api('/login', {method: 'POST', body: values}); router.push('/'); }
      });
    };
    return <AuthScreen page={page} busy={busy} error={error} resetToken={resetToken} onSubmit={submit} />;
  }

  const navItem = key => nav.find(n => n[0] === key);
  const pageLabel = page === 'jobs' && segments.length > 1 ? 'Job detail' : page === 'notifications' ? 'Notifications' : page === 'tour' ? 'Workspace guide' : navItem(page)?.[1] || page;
  const jobSorts = {soonest: ['Job date (soonest)', j => j.date, 'asc'], latest: ['Job date (latest)', j => j.date, 'desc']};
  const jobsList = sortRows(state.jobs.filter(j => (filter === 'All jobs' || j.status === filter) && `${j.title} ${j.address} ${j.customer}`.toLowerCase().includes(query.toLowerCase())), jobSort, jobSorts);
  const week = Array.from({length: 7}, (_, i) => addDays(weekStart(date), i));

  return <div className={`workspace${collapsed ? ' collapsed' : ''}`}>
    <SelectEnhancer />
    <a className="skip" href="#main-content">Skip to content</a>
    <aside className={`sidebar ${menu ? 'mobile-open' : ''}`} aria-label="Workspace navigation">
      <div className="sidebar-top">
        <Link href="/" className="sidebar-brand" aria-label="CoreServe Workspace overview">
          <img className="brand-full" src="/brand/coreserve-logo-light.png" alt="" />
          <img className="brand-mark" src="/brand/coreserve-mark-light.png" alt="" />
        </Link>
        <button className="sidebar-toggle" onClick={toggleCollapsed} aria-pressed={collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><Icon name={collapsed ? 'ChevronsRight' : 'ChevronsLeft'} size={16} /></button>
        <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMenu(false)}><Icon name="X" /></button>
      </div>
      <div className="workspace-name">
        <span className="org-icon" aria-hidden="true">C</span>
        <div><strong>CoreServe Operations</strong><small>{user.role} access</small></div>
      </div>
      <nav>
        {navGroups.map(([group, keys]) => {
          const items = keys.filter(k => allowed.includes(k)).map(navItem).filter(Boolean);
          if (!items.length) return null;
          return <div className="nav-group" key={group}>
            <span className="nav-label">{group}</span>
            {items.map(([href, label, icon]) => {
              const text = user.role === 'Cleaner' && href === 'jobs' ? 'My jobs' : label;
              return <Link key={href} href={pageHref(href)} className={page === href ? 'active' : ''} aria-current={page === href ? 'page' : undefined} title={collapsed ? text : undefined} onClick={() => setMenu(false)}>
                <Icon name={icon} size={18} /><span className="nav-text">{text}</span>
              </Link>;
            })}
          </div>;
        })}
      </nav>
      <div className="sidebar-bottom">
        <button className="signout" onClick={logout} title={collapsed ? 'Sign out' : undefined}><Icon name="LogOut" size={18} /><span className="nav-text">Sign out</span></button>
      </div>
    </aside>
    {menu && <div className="sidebar-backdrop" onClick={() => setMenu(false)} aria-hidden="true" />}

    <div className="workspace-main">
      <header className="topbar">
        <button className="icon-button mobile-toggle" aria-label="Open navigation" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="Menu" /></button>
        <div className="breadcrumb"><span>Workspace</span><Icon name="ChevronRight" size={14} /><strong>{pageLabel}</strong></div>
        <div className="top-actions">
          <NotificationBell active={page === 'notifications'} />
          <div className="user-menu" ref={userMenuRef}>
            <button className={`user-chip${userMenu ? ' open' : ''}`} aria-haspopup="menu" aria-expanded={userMenu} aria-label={`Account menu for ${user.name}`} onClick={() => setUserMenu(!userMenu)}>
              <Avatar name={user.name} />
              <span><strong>{user.name}</strong><small>{user.role}</small></span>
              <Icon name="ChevronDown" size={16} />
            </button>
            {userMenu && <div className="user-dropdown" role="menu">
              <div className="user-dropdown-head"><Avatar name={user.name} /><div><strong>{user.name}</strong><small>{user.email}</small></div></div>
              <Link role="menuitem" href="/settings" onClick={() => setUserMenu(false)}><Icon name="UserRound" size={17} />My profile</Link>
              <button role="menuitem" className="danger-item" onClick={() => { setUserMenu(false); logout(); }}><Icon name="LogOut" size={17} />Sign out</button>
            </div>}
          </div>
        </div>
      </header>

      <main className="content" id="main-content" tabIndex={-1}>
        {page === 'home' ? null : !allowed.includes(page) && !['tour', 'notifications'].includes(page)
          ? <Empty text="Your role does not have access to this area." hint="Ask an administrator if you need access." icon="Lock" />
          : <>
            {page === 'dashboard' && <OperationsDashboard state={state} user={user} createJob={newJob} jobsTable={jobsTable} />}
            {['cleaners', 'agents', 'catalog', 'enquiries'].includes(page) && <OperationsPage page={page} state={state} user={user} refresh={refresh} />}
            {page === 'templates' && <Templates state={state} user={user} refresh={refresh} />}
            {['leads', 'pipeline', 'quotes', 'followups', 'bookings', 'lead-reports', 'invoices'].includes(page) && <LeadsHub key={page} page={page} state={state} user={user} refresh={refresh} />}
            {page === 'portal-jobs' && <SubcontractorJobs state={state} user={user} refresh={refresh} />}
            {page === 'portal-requests' && <ContractorRequests state={state} user={user} />}
            {page === 'portal-new' && <ContractorRequestForm state={state} refresh={refresh} />}

            {page === 'jobs' && segments.length === 1 && <>
              <PageHeading eyebrow="Job management" title={user.role === 'Cleaner' ? 'My jobs' : 'Jobs'} copy="Assignments and progress, with one clear next step.">
                {has(user, 'jobs.create') && button('Create a job', newJob, false, 'Plus')}
              </PageHeading>
              <div className="status-chips" role="group" aria-label="Filter jobs by status">
                {['All jobs', ...stages].map(s => {
                  const count = s === 'All jobs' ? state.jobs.length : state.jobs.filter(j => j.status === s).length;
                  return <button key={s} className={filter === s ? 'selected' : ''} aria-pressed={filter === s} onClick={() => setFilter(s)}>{s}<span>{count}</span></button>;
                })}
              </div>
              <section className="panel">
                <div className="panel-toolbar">
                  <label className="search"><Icon name="Search" size={17} /><input type="search" aria-label="Search jobs" placeholder="Search jobs, customers or addresses" value={query} onChange={e => setQuery(e.target.value)} /></label>
                  <SortSelect value={jobSort} onChange={setJobSort} extra={jobSorts} />
                </div>
                {jobsTable(jobsList, {resetKey: filter + '|' + query + '|' + jobSort})}
              </section>
            </>}

            {page === 'jobs' && segments.length > 1 && (job ? <>
              <Link className="back-link" href="/jobs"><Icon name="ArrowLeft" size={16} />All jobs</Link>
              {(() => {
                // Where the job is, and the one step that moves it on. Buttons that do not fit the status are hidden.
                const flow = ['Unassigned', 'Assigned', 'In progress', 'Awaiting review', 'Completed'];
                const at = flow.indexOf(job.status), off = ['Cancelled', 'Re-clean requested'].includes(job.status), done = job.status === 'Completed';
                const m = finance(job), money = has(user, 'finance.view') && m.quote > 0;
                const regular = isRegular(job), nextOn = regular && job.regular.status !== 'Ended' && nextVisit(job, today());
                const canStart = !regular && has(user, 'jobs.work') && ['Unassigned', 'Assigned', 'Re-clean requested'].includes(job.status);
                const canSubmit = !regular && has(user, 'jobs.work') && job.status === 'In progress';
                const canApprove = !regular && canReview && job.status === 'Awaiting review';
                const next = regular ? (job.regular.status === 'Ended' ? 'Regular cleaning has ended.' : 'Mark each visit Done or Missed in Regular cleaning, and record each week’s payment.') : canStart ? 'Start the job when the cleaner arrives.' : canSubmit ? 'Finish the checklist and photos, then submit for review.' : canApprove ? 'Check the photos and checklist, then approve.' : done ? 'This job is complete.' : job.status === 'Cancelled' ? 'This job was cancelled.' : 'Waiting on the next update.';
                const when = [job.date && new Intl.DateTimeFormat('en-GB', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'}).format(new Date(job.date + 'T12:00:00Z')), job.time && (job.end ? `${job.time}–${job.end}` : job.time)].filter(Boolean).join(' · ') || 'Date to confirm';
                return <>
                  <section className="panel job-hero">
                    <div className="job-hero-top">
                      <div><span className="eyebrow">{job.service || 'Job'}</span><h1>{job.title}</h1><p>{[job.customer, job.postcode].filter(Boolean).join(' · ')}</p></div>
                      <div className="job-hero-badges"><Badge>{job.status}</Badge>{job.paymentStatus && has(user, 'finance.view') && <Badge>{job.paymentStatus}</Badge>}</div>
                    </div>
                    {regular ? <p className="notice reg-hero"><Icon name="Repeat" size={16} /><span><b>Regular cleaning</b> · {regularLine(job.regular)}{nextOn ? ` · next visit ${new Intl.DateTimeFormat('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}).format(new Date(nextOn + 'T12:00:00Z'))}` : job.regular.status === 'Ended' ? ' · ended' : ''}</span></p>
                    : !off ? <ol className="job-steps" aria-label="Job progress">{flow.map((f, k) => <li key={f} className={k < at ? 'done' : k === at ? 'current' : ''}><span>{k < at ? <Icon name="Check" size={14} /> : k + 1}</span>{f}</li>)}</ol>
                      : <p className="notice warning">{job.status === 'Cancelled' ? 'This job is cancelled.' : 'The customer asked for a re-clean. Start the job again when the cleaner goes back.'}</p>}
                    <dl className="job-keyfacts">
                      <div><dt><Icon name="CalendarDays" size={16} />When</dt><dd>{when}</dd></div>
                      <div><dt><Icon name="MapPin" size={16} />Where</dt><dd>{[job.address, job.postcode].filter(Boolean).join(', ') || 'Address to confirm'}</dd></div>
                      <div><dt><Icon name="UserRound" size={16} />Cleaner</dt><dd>{assigneeName(job)}{job.assignmentStatus && job.cleaner ? ` · ${job.assignmentStatus === 'Offered' ? 'waiting for acceptance' : job.assignmentStatus.toLowerCase()}` : ''}{job.assignmentStatus === 'Declined' && !job.cleaner ? ` · declined by ${job.declinedBy || 'subcontractor'}${job.declineNote ? ': ' + job.declineNote : ''}` : ''}</dd></div>
                      {money ? <div><dt><Icon name="PoundSterling" size={16} />Price</dt><dd>{gbp(m.quote)}{m.balance > 0 ? ` · ${gbp(m.balance)} to pay` : ' · paid'}</dd></div>
                        : job.phone ? <div><dt><Icon name="Phone" size={16} />Customer</dt><dd>{job.phone}</dd></div> : null}
                    </dl>
                    <div className="job-nextbar">
                      <p><Icon name="Lightbulb" size={17} /><span><b>Next step</b>{next}</span></p>
                      <fieldset className="plain-fieldset" disabled={locked}>
                        {canStart && button('Start job', () => patchJob({status: 'In progress'}), false, 'Play')}
                        {canSubmit && button('Submit for review', () => patchJob({status: 'Awaiting review'}), false, 'Send')}
                        {canApprove && button('Approve completion', () => patchJob({status: 'Completed'}), false, 'BadgeCheck')}
                        {!done && job.status !== 'Cancelled' && has(user, 'locations.track') && ['Check in', 'Check out'].map(action => button(action, () => {
                        if (!navigator.geolocation) { setError('This device does not support location capture.'); return; }
                        navigator.geolocation.getCurrentPosition(position => run(() => api('/records/locations', {method: 'POST', body: {jobId: job.id, action, lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy, captured: new Date(position.timestamp).toISOString()}}), `${action} location recorded.`).then(() => { if (action === 'Check out') tracking.stop(true); }), () => setError('Location permission was denied or location is unavailable.'), {enableHighAccuracy: true, timeout: 15000});
                      }, true, action === 'Check in' ? 'LogIn' : 'LogOut'))}
                        {!done && has(user, 'jobs.work') && button('Report an issue', () => setDrawer({kind: 'issues', jobId: job.id}), true, 'TriangleAlert')}
                        {(has(user, 'jobs.edit') || has(user, 'jobs.assign')) && button('Edit job', () => showRecord('jobs', job), true, 'PencilLine')}
                      </fieldset>
                    </div>
                    {has(user, 'locations.track') && [job.cleaner, job.supervisor].includes(user.id) && <div className="sharing-controls">
                      <h3>Share my location</h3>
                      <p>Share your device position while working on this job. Start the job first. Keep this workspace open; stop sharing whenever you choose.</p>
                      {tracking.sharing?.jobId === job.id
                        ? <button className="button secondary" onClick={() => tracking.stop()}>Stop sharing</button>
                        : <button className="button secondary" disabled={tracking.busy || job.status !== 'In progress'} onClick={() => tracking.start(job)}>{tracking.busy ? 'Finding your location…' : 'Start sharing location'}</button>}
                    </div>}
                  </section>
                </>;
              })()}
              <div className="detail-grid">
                <div className="detail-col">
                  <RegularPanel key={'reg' + job.version} job={job} user={user} busy={busy} run={run} />
                  <section className="panel padded">
                    <div className="section-title"><span className="section-icon"><Icon name="NotebookPen" size={18} /></span><div><h2>Instructions</h2><p>What the cleaner needs to know before arriving.</p></div></div>
                    <div className="job-notes"><p>{job.notes || 'No additional instructions.'}</p></div>
                  </section>
                  <section className="panel padded">
                    <div className="section-title"><span className="section-icon"><Icon name="ListChecks" size={18} /></span><div><h2>Job checklist</h2><p>Tick each part as it is finished.</p></div><span>{(job.checklist || []).filter(Boolean).length} of {checks.length} done</span></div>
                    <div className="progress-track" role="progressbar" aria-label="Checklist progress" aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={(job.checklist || []).filter(Boolean).length}><span style={{width: `${(job.checklist || []).filter(Boolean).length / checks.length * 100}%`}} /></div>
                    <div className="checklist">
                      {checks.map((c, i) => <label key={c}><input type="checkbox" disabled={busy || locked || !has(user, 'jobs.work')} checked={!!job.checklist?.[i]} onChange={() => { const list = [...(job.checklist || Array(6).fill(false))]; list[i] = !list[i]; patchJob({checklist: list}); }} />{c}</label>)}
                    </div>
                  </section>
                  <section className="panel padded">
                    <div className="section-title"><span className="section-icon"><Icon name="Camera" size={18} /></span><div><h2>Photo evidence</h2><p>Before and after photos for the customer and the review.</p></div></div>
                    {has(user, 'evidence.upload') && <PhotoUploader job={job} count={state.evidence.filter(e => e.jobId === job.id).length} disabled={locked} busy={busy} run={run} />}
                    <PhotoGallery photos={state.evidence.filter(e => e.jobId === job.id).sort((a, b) => String(a.created).localeCompare(String(b.created)))} empty="No photos uploaded for this job yet" />
                  </section>
                  <section className="panel padded">
                    <div className="section-title"><span className="section-icon"><Icon name="TriangleAlert" size={18} /></span><div><h2>Issues</h2><p>Problems reported on site.</p></div></div>
                    {state.issues.filter(i => i.jobId === job.id).map(i => <div className="notice warning" key={i.id}><strong>{i.title}</strong><p>{i.details}</p></div>)}
                    {!state.issues.some(i => i.jobId === job.id) && <p className="muted-text">No issues reported for this job.</p>}
                  </section>
                </div>
                <div className="detail-col">
                  {has(user, 'finance.view') && <section className="panel padded">
                    <div className="section-title"><span className="section-icon"><Icon name="PoundSterling" size={18} /></span><div><h2>Price & costs</h2><p>What the customer pays and what the job costs you.</p></div></div>
                    <form onSubmit={e => { e.preventDefault(); let data; try { data = readOperationForm(e.currentTarget, 'jobs'); } catch (err) { setError(err.message); return; } run(() => api('/operations/jobs/' + job.id, {method: 'PATCH', body: {...data, version: job.version}}), 'Price and costs saved.'); }}>
                      <MoneyFields key={job.version} record={job} user={user} />
                      {has(user, 'finance.edit') && <button className="button secondary" disabled={busy}>Save price & costs</button>}
                    </form>
                  </section>}
                  {has(user, 'finance.view') && <PaymentsPanel key={'pay' + job.version} job={job} user={user} state={state} busy={busy} onSave={payments => run(() => api('/operations/jobs/' + job.id, {method: 'PATCH', body: {payments, version: job.version}}), 'Payments updated.')} />}
                  {(has(user, 'jobs.edit') || has(user, 'jobs.view_all')) && <section className="panel padded">
                    <form onSubmit={e => { e.preventDefault(); let data; try { data = readOperationForm(e.currentTarget, 'jobs'); } catch (err) { setError(err.message); return; } run(() => api('/operations/jobs/' + job.id, {method: 'PATCH', body: {...data, version: job.version}}), 'Delivery and review saved.'); }}>
                      <DeliveryFields key={job.version} record={job} user={user} />
                      {has(user, 'jobs.edit') && <button className="button secondary" disabled={busy}>Save delivery & review</button>}
                    </form>
                  </section>}
                  {((has(user, 'bookings.manage') && (has(user, 'jobs.edit') || has(user, 'jobs.delete'))) || has(user, 'jobs.delete')) && <section className="panel padded danger-zone">
                    <div className="section-title"><span className="section-icon"><Icon name="Settings2" size={18} /></span><div><h2>Manage this job</h2><p>Move it back to Bookings to rebook it, or delete it for good.</p></div></div>
                    <fieldset className="plain-fieldset action-grid" disabled={locked}>
                      {has(user, 'bookings.manage') && (has(user, 'jobs.edit') || has(user, 'jobs.delete')) && <button disabled={busy} className="button secondary" onClick={() => setRemoving(job)}><Icon name="Undo2" size={17} />Back to Bookings</button>}
                      {has(user, 'jobs.delete') && <button disabled={busy} className="button danger-outline" onClick={() => setDrawer({kind: 'delete', record: job, collection: 'jobs'})}><Icon name="Trash2" size={17} />Delete job</button>}
                    </fieldset>
                  </section>}
                </div>
              </div>
            </> : <Empty text="Job not found or access denied." hint="Return to the job list and choose another job." icon="SearchX" />)}

            {page === 'schedule' && <>
              <PageHeading eyebrow="Team calendar" title="Schedule" copy="Your jobs by day, week or month. Select a job to open it.">
                {has(user, 'jobs.create') && button('Schedule a job', newJob, false, 'Plus')}
              </PageHeading>
              <Schedule jobs={expandForCalendar(state.jobs, addDay(date, -45), addDay(date, 45), today())} date={date} setDate={setDate} today={today()} onOpen={openJob} assignee={j => assigneeName(j) === 'Unassigned' ? '' : assigneeName(j)} onCreate={has(user, 'jobs.create') ? newJob : null} />
            </>}

            {['customers', 'properties'].includes(page) && <>
              <PageHeading eyebrow={page === 'customers' ? 'Relationships' : 'Property records'} title={page === 'customers' ? 'Customers' : 'Properties'} copy={page === 'customers' ? 'Everyone who has enquired or booked. New customers are added automatically from leads and website quotes.' : 'Every property. Every detail.'}>
                {page === 'customers' && has(user, 'customers.create') && button('Add missing from leads', () => run(async () => { const r = await api('/customers/sync', {method: 'POST'}); notify(r.added ? `${r.added} customer${r.added === 1 ? '' : 's'} added from leads.` : 'Every lead is already a customer.'); }), true, 'UserRoundPlus')}
                {has(user, page + '.create') && button('Add ' + (page === 'customers' ? 'customer' : 'property'), () => showRecord(page), false, 'Plus')}
              </PageHeading>
              {state[page].length > 1 && <div className="op-toolbar"><SortSelect value={recordSort} onChange={setRecordSort} /></div>}
              {state[page].length
                ? <PagedGrid items={sortRows(state[page], recordSort)} label={page} render={r => <article className="panel padded record-card" key={r.id}>
                    <div className="record-top"><span className="record-icon"><Icon name={page === 'properties' ? 'Building2' : 'ContactRound'} /></span>{page === 'enquiries' && <Badge>{r.stage}</Badge>}</div>
                    <h2>{r.name}</h2>
                    <p>{r.address || r.email || 'No address recorded'}</p>
                    <div className="record-detail">
                      {r.phone && <span><Icon name="Phone" size={15} />{r.phone}</span>}
                      {r.details && <span><Icon name="StickyNote" size={15} />{r.details}</span>}
                    </div>
                    <div className="card-actions">
                      {has(user, page + '.edit') && button('Edit', () => showRecord(page, r), true, 'PencilLine')}
                      {has(user, page + '.delete') && <button disabled={busy} className="button ghost-danger" onClick={() => setDrawer({kind: 'delete', record: r, collection: page})}><Icon name="Trash2" size={16} />Delete</button>}
                    </div>
                  </article>} />
                : <Empty icon={page === 'properties' ? 'Building2' : 'ContactRound'} />}
            </>}

            {page === 'team' && <>
              <PageHeading eyebrow="People & availability" title="Workspace accounts" copy="Activate new accounts and manage team access.">
                {has(user, 'users.manage') && button('Add team account', () => showRecord('team'), false, 'UserPlus')}
              </PageHeading>
              <PagedGrid items={state.team.filter(t => !t.owner && t.roleId !== 'superadmin')} label="accounts" render={t => <article className="panel padded person-card" key={t.id}>
                <div className="person-top"><Avatar name={t.name} size="large" /><div><h2>{t.name}</h2><p>{t.email}</p></div></div>
                <div className="badge-row"><Badge>{t.role}</Badge><Badge>{t.status || 'Active'}</Badge></div>
                {isCleaner(t) && <dl className="record-detail">
                  <div><dt>Coverage</dt><dd>{t.profile?.coverage || 'Not set'}</dd></div>
                  <div><dt>Travel</dt><dd>{t.profile?.travel || 'Not set'}</dd></div>
                  <div><dt>Availability</dt><dd>{t.profile?.availability || 'Not set'}</dd></div>
                </dl>}
                {has(user, 'users.manage') && <Link className="button secondary" href="/access/?tab=users">Manage access</Link>}
              </article>} />
            </>}

            {page === 'tracker' && <JobTracker state={state} user={user} busy={busy} refresh={refresh} onPatch={(j, changes) => run(() => api(`/records/jobs/${j.id}`, {method: 'PATCH', body: {...j, ...changes}}), 'Job updated.')} />}

            {page === 'locations' && <LocationBoard jobs={state.jobs} team={state.team} locations={state.locations} canClear={has(user, 'locations.view')} />}
            {page === 'cleaner-map' && <CleanerMap state={state} user={user} run={run} busy={busy} />}
            {page === 'reports' && <OperationsReports state={state} user={user} />}
            {page === 'access' && <RoleAccess user={user} roles={state.roles} team={state.team} refresh={refresh} />}

            {page === 'settings' && (() => {
              const mine = state.jobs.filter(j => j.cleaner === user.id || j.supervisor === user.id);
              const myActivity = state.audit.filter(a => a.actor === user.id).slice(0, 5);
              return <>
                <section className="profile-hero">
                  <div className="profile-cover" aria-hidden="true" />
                  <div className="profile-identity">
                    <Avatar name={user.name} size="xl" />
                    <div className="profile-name">
                      <span className="eyebrow">My profile</span>
                      <h1>{user.name}</h1>
                      <p><Icon name="Mail" size={15} />{user.email}</p>
                    </div>
                    <div className="profile-badges"><Badge>{user.role}</Badge><Badge>{user.status || 'Active'}</Badge>{user.owner && <Badge>Owner</Badge>}</div>
                  </div>
                  <dl className="profile-stats">
                    <div><dt>Assigned jobs</dt><dd>{mine.length}</dd></div>
                    <div><dt>In progress</dt><dd>{mine.filter(j => j.status === 'In progress').length}</dd></div>
                    <div><dt>Completed</dt><dd>{mine.filter(j => j.status === 'Completed').length}</dd></div>
                    <div><dt>Permissions</dt><dd>{(user.permissions || []).length}</dd></div>
                  </dl>
                </section>
                <form className="settings-grid" onSubmit={e => { const values = formData(e); run(async () => { const r = await api('/profile', {method: 'PATCH', body: values}); if (r.reauth) { router.push('/login'); setMessage('Password changed. Please sign in again.'); } }, 'Profile saved.'); }}>
                  <section className="panel padded">
                    <div className="section-title"><span className="section-icon"><Icon name="UserRound" size={18} /></span><div><h2>Personal details</h2><p>How you appear to the rest of the team.</p></div></div>
                    <Field name="name" label="Full name" value={user.name} required autoComplete="name" />
                    <div className="form-row">
                      {user.owner
                        ? <label className="field"><span>Email</span><input value={user.email} readOnly /><small className="field-hint">The owner sign-in email is fixed.</small></label>
                        : <label className="field"><span>Email<i aria-hidden="true"> *</i></span><input name="email" type="email" defaultValue={user.email} required autoComplete="email" /><small className="field-hint">Changing it needs your current password below.</small></label>}
                      <label className="field"><span>Role</span><input value={user.role} readOnly /></label>
                    </div>
                    {isCleaner(user) ? <>
                      <div className="form-row">
                        <Field name="coverage" label="Areas / postcodes I cover" value={user.profile?.coverage} />
                        <Field name="travel" label="Means of travel" value={user.profile?.travel} />
                      </div>
                      <Field name="availability" label="Weekly availability (days and times)" type="textarea" value={user.profile?.availability} />
                    </> : <>{['coverage', 'travel', 'availability'].map(k => <input key={k} type="hidden" name={k} value={user.profile?.[k] || ''} />)}</>}
                  </section>
                  <section className="panel padded">
                    <div className="section-title"><span className="section-icon"><Icon name="ShieldCheck" size={18} /></span><div><h2>Security</h2><p>Enter your current password to change your email or password. Either change signs you out everywhere, so sign in again with the new details.</p></div></div>
                    <Field name="currentPassword" label="Current password" type="password" autoComplete="current-password" />
                    <Field name="newPassword" label="New password (10+ characters)" type="password" autoComplete="new-password" />
                    <h3 className="spaced">Your recent activity</h3>
                    {myActivity.length
                      ? <ul className="mini-timeline">{myActivity.map(a => <li key={a.id}><strong>{a.action}</strong><small>{new Date(a.created).toLocaleString('en-GB')}</small></li>)}</ul>
                      : <p className="muted-text">Your recent actions will appear here.</p>}
                  </section>
                  <div className="settings-actions"><button disabled={busy} className="button"><Icon name="Save" size={17} />{busy ? 'Saving…' : 'Save profile'}</button></div>
                </form>
              </>;
            })()}

            {page === 'notifications' && <>
              <PageHeading eyebrow="Notifications" title="You’re in the loop." copy="Messages for you, and recent changes in the workspace." />
              <section className="panel padded"><NotificationsList /></section>
              <h2 className="section-title">Activity log</h2>
              <section className="panel padded">
                {state.audit.length
                  ? <PagedGrid items={state.audit} label="events" className="activity-list" pageSize={15} sizes={[15, 30, 60]} render={a => <div className="notification-row" key={a.id}>
                      <Avatar name={a.name} size="small" />
                      <div><strong>{a.action}</strong><span>{a.name}</span></div>
                      <small>{new Date(a.created).toLocaleString('en-GB')}</small>
                    </div>} />
                  : <Empty text="No activity yet." hint="Changes you're allowed to see will appear here." icon="Bell" />}
              </section>
            </>}

            {page === 'tour' && <>
              <PageHeading eyebrow="Workspace guide" title="From first hello to job complete." copy="A practical guide to your connected pilot." />
              <div className="card-grid guide-grid">
                {[['team', 'UserRoundCog', 'Approve your team', 'Review pending signups and assign the correct role.'], ['customers', 'ContactRound', 'Add your customers', 'Create customer and property records.'], ['jobs', 'BriefcaseBusiness', 'Plan the work', 'Create jobs, select the cleaner and supervisor, and set the date.'], ['tracker', 'Activity', 'Follow every clean live', 'See each job’s stage, who is on it, checklist progress and before/after photos.'], ['locations', 'MapPin', 'Share during the job', 'Start an assigned job, then choose Start sharing location. Stop whenever you choose.'], ['settings', 'Settings', 'Keep your account secure', 'Change your temporary password from My Profile.']].filter(([p]) => allowed.includes(p)).map(([p, icon, title, copy], i) =>
                  <article className="panel padded guide-card" key={p}><span className="guide-step">{i + 1}</span><span className="record-icon"><Icon name={icon} /></span><h2>{title}</h2><p>{copy}</p><Link className="text-link" href={pageHref(p)}>Open {navItem(p)?.[1] || p} <Icon name="ArrowRight" size={15} /></Link></article>)}
              </div>
            </>}
          </>}
      </main>
      <footer className="workspace-footer"><span>© {new Date().getFullYear()} CoreServe Workspace · Thoughtfully organised. Carefully delivered.</span><span className="app-credit">Developed by <a href="https://www.linkedin.com/in/shoaib-ahmed-bb4186158/" target="_blank" rel="noopener noreferrer">Shoaib Ahmed</a></span></footer>
    </div>

    {jobFlow?.step === 'pick' && <LeadPicker title="Create a job from which booking?" eyebrow="STEP 1 · CHOOSE A BOOKING" leads={bookedLeads} empty="No bookings are waiting for a job. Book a lead first, or create a job without a booking." foot="bookings without a job yet" onClose={() => setJobFlow(null)} onPick={lead => setJobFlow({step: 'book', lead})}
      extra={<><span className="picker-extra-note">No booking for this work?</span><button type="button" className="button" onClick={() => { setJobFlow(null); showRecord('jobs'); }}><Icon name="Plus" size={16} />Create a job without a booking</button></>} />}
    {removing && <RemoveStageDialog lead={removing} what="job" perform={flowPerform} busy={busy} onClose={() => setRemoving(null)} after={() => { if (page === 'jobs' && segments.length > 1) router.push('/bookings'); }} />}
    {jobFlow?.step === 'book' && <BookingDialog lead={jobFlow.lead} state={state} user={user} perform={flowPerform} busy={busy} onClose={() => setJobFlow(null)} />}
    {drawer && <div className={`modal-backdrop${drawer.kind === 'delete' ? ' centered' : ''}`} onMouseDown={e => { if (e.target === e.currentTarget && !busy) setDrawer(null); }}>
      <section className={`drawer${drawer.kind === 'delete' ? ' confirm' : ''}`} role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header className="drawer-head">
          <div><span className="eyebrow">CoreServe operations</span><h2 id="drawer-title">{drawer.kind === 'delete' ? `Delete this ${drawer.collection === 'jobs' ? 'job' : drawer.collection === 'customers' ? 'customer' : 'record'}?` : drawer.kind === 'team' ? 'Request a team account' : drawer.kind === 'issues' ? 'Report an issue' : `${drawer.record ? 'Edit' : 'Create'} ${drawer.kind === 'jobs' ? 'job' : drawer.kind === 'properties' ? 'property' : drawer.kind.replace(/s$/, '')}`}</h2></div>
          <button className="icon-button" aria-label="Close dialog" autoFocus onClick={() => setDrawer(null)}><Icon name="X" /></button>
        </header>
        <div className="drawer-body">
          {error && <div className="notice error" role="alert">{error}</div>}
          {drawer.kind === 'delete'
            ? <div className="confirm-delete">
                <span className="confirm-icon"><Icon name="Trash2" size={22} /></span>
                <div><p><strong>{drawer.record.name || drawer.record.title}</strong></p><p className="muted">{drawer.collection === 'jobs' ? 'The job, its checklist, payments and delivery notes are removed. Photos already uploaded stay in storage. ' : 'It is removed from the CRM. '}This cannot be undone.</p></div>
                <div className="confirm-actions">
                  <button className="button secondary" onClick={() => setDrawer(null)}>Cancel</button>
                  <button disabled={busy} className="button danger" onClick={() => run(async () => { await api(`/records/${drawer.collection}/${drawer.record.id}`, {method: 'DELETE'}); setDrawer(null); if (drawer.collection === 'jobs' && segments.length > 1) router.push('/jobs'); }, drawer.collection === 'jobs' ? 'Job deleted.' : 'Record deleted.')}><Icon name="Trash2" size={16} />{busy ? 'Deleting…' : 'Delete'}</button>
                </div>
              </div>
            : <form onSubmit={e => {
                let values;
                try { values = readOperationForm(e.currentTarget, drawer.kind); e.preventDefault(); } catch (err) { e.preventDefault(); setError(err.message); return; }
                run(async () => {
                  if (drawer.kind === 'team') await api('/signup', {method: 'POST', body: values});
                  else {
                    const record = drawer.record;
                    await api(`/records/${drawer.kind}${record ? '/' + record.id : ''}`, {method: record ? 'PATCH' : 'POST', body: {...values, ...(record ? {version: record.version} : {}), ...(drawer.jobId ? {jobId: drawer.jobId} : {}), ...(drawer.kind === 'jobs' && !record ? {checklist: Array(6).fill(false)} : {})}});
                  }
                  setDrawer(null);
                }, drawer.kind === 'team' ? 'Account created as Pending. Activate it in Team.' : 'Record saved.');
              }}>
                {drawer.kind === 'jobs' ? <>
                  <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="title" label="Job title" value={drawer.record?.title} required />
                  <MultiSelect disabled={!!drawer.record && !has(user, 'jobs.edit')} name="service" label="Services" value={drawer.record?.service} options={state.services.length ? state.services.filter(s => s.active !== false).map(s => s.name) : ['Domestic cleaning', 'Airbnb & Housekeeping', 'Deep cleaning', 'End-of-tenancy', 'Office cleaning', 'After-builders']} />
                  <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="customer" label="Customer" value={drawer.record?.customer} />
                  <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="address" label="Property address" value={drawer.record?.address} required />
                  <div className="form-row">
                    <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="postcode" label="Postcode" value={drawer.record?.postcode} />
                    <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="date" label="Date" type="date" value={drawer.record?.date || today()} required />
                  </div>
                  <div className="form-row">
                    <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="time" label="Start" type="time" value={drawer.record?.time || '09:00'} required />
                    <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="end" label="Finish" type="time" value={drawer.record?.end || '11:00'} required />
                  </div>
                  <div className="form-row">
                    <Field disabled={!has(user, 'jobs.assign')} name="cleaner" label="Cleaner" value={drawer.record?.cleanerProfileId ? 'directory:' + drawer.record.cleanerProfileId : drawer.record?.cleaner} options={[{value: '', label: 'Assign later'}, ...state.cleaners.filter(c => !['Paused', 'Left', 'Applicant'].includes(c.cleanerStatus)).map(c => ({value: 'directory:' + c.id, label: c.name + ' · directory'})), ...state.team.filter(t => has(t, 'jobs.work') && has(t, 'jobs.view') && t.status === 'Active').map(t => ({value: t.id, label: t.name + ' · ' + t.role}))]} />
                    <Field disabled={!has(user, 'jobs.assign')} name="supervisor" label="Supervisor" value={drawer.record?.supervisor} options={[{value: '', label: 'Assign later'}, ...state.team.filter(t => has(t, 'jobs.review') && has(t, 'jobs.view') && t.status === 'Active').map(t => ({value: t.id, label: t.name}))]} />
                  </div>
                  <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="status" label="Status" value={drawer.record?.status} options={stages} />
                  <Field disabled={!!drawer.record && !has(user, 'jobs.edit')} name="notes" label="Instructions" type="textarea" value={drawer.record?.notes} />
                  {(!drawer.record || has(user, 'jobs.edit')) && <JobBusinessFields record={drawer.record || {}} state={state} user={user} />}
                </> : drawer.kind === 'team' ? <>
                  <Field name="name" label="Full name" required />
                  <Field name="email" label="Email" type="email" required />
                  <Field name="password" label="Temporary password (10+ characters)" type="password" required autoComplete="new-password" />
                </> : drawer.kind === 'issues' ? <>
                  <Field name="title" label="Issue title" required />
                  <Field name="details" label="Describe the issue" type="textarea" required />
                </> : <>
                  <Field name="name" label="Name / subject" value={drawer.record?.name} required />
                  <div className="form-row">
                    <Field name="email" label="Email" type="email" value={drawer.record?.email} />
                    <Field name="phone" label="Phone" value={drawer.record?.phone} />
                  </div>
                  <Field name="address" label="Address / postcode" value={drawer.record?.address} />
                  {drawer.kind === 'enquiries' && <Field name="stage" label="Pipeline stage" value={drawer.record?.stage} options={['New enquiry', 'Quote sent', 'Follow-up', 'Booked']} />}
                  <Field name="details" label="Notes / instructions" type="textarea" value={drawer.record?.details} />
                </>}
                <div className="drawer-actions sticky">
                  <button className="button" disabled={busy}><Icon name="Check" size={17} />{busy ? 'Saving…' : 'Save'}</button>
                  <button type="button" className="button secondary" onClick={() => setDrawer(null)} disabled={busy}>Cancel</button>
                </div>
              </form>}
        </div>
      </section>
    </div>}
  </div>;
}
