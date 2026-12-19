export const dynamicParams = false;
export function generateStaticParams() { return ['login','signup','forgot-password','auth/callback','dashboard','jobs','jobs/detail','schedule','team','cleaners','agents','catalog','customers','properties','enquiries','leads','all-leads','leads-overview','pipeline','quotes','followups','bookings','lead-reports','invoices','templates','evidence','tracker','locations','cleaner-map','reports','settings','access','notifications','tour','portal-jobs','portal-requests','portal-new'].map(p=>({path:p.split('/')})); }
// Each path is pre-rendered for static export; the persistent workspace in app/layout.jsx renders it.
export default function Page() { return null; }
