import './crm.css';
import './tracker.css';
import './leads.css';
import Providers from '../components/Providers';
import Workspace from '../components/LiveWorkspace';
export const metadata = { title: 'CoreServe Workspace', description: 'Private CoreServe operations workspace', robots: { index: false, follow: false } };
export const viewport = { themeColor: '#062c50' };
// The workspace lives in the root layout so it stays mounted while moving between
// pages: navigation swaps content in place instead of reloading and re-fetching everything.
export default function Layout({ children }) { return <html lang="en-GB"><body><Providers><Workspace />{children}</Providers></body></html>; }
