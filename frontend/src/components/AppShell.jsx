import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function AppShell({ children }) {
  return <div className="dashboard-shell min-h-screen bg-[#0b1020] bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(99,102,241,0.18),transparent_68%),radial-gradient(ellipse_45%_40%_at_100%_40%,rgba(124,58,237,0.09),transparent_72%)] text-white"><Navbar /><div className="flex min-h-[calc(100vh-86px)]"><Sidebar /><main className="min-w-0 flex-1"><div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</div></main></div></div>;
}
