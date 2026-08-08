import { Link, useLocation } from 'react-router-dom';
import { Grid, Users, Activity, Bell, Settings } from 'lucide-react';

export default function Sidebar() {
  const loc = useLocation();
  const nav = [
    { to: '/dashboard', label: 'Dashboard', icon: <Grid size={16} /> },
    { to: '/workspaces', label: 'Workspaces', icon: <Users size={16} /> },
    { to: '/activity', label: 'Activity', icon: <Activity size={16} /> },
    { to: '/notifications', label: 'Notifications', icon: <Bell size={16} /> },
    { to: '/settings', label: 'Settings', icon: <Settings size={16} /> },
  ];

  return (
    <aside className="w-60 bg-[#0b0b0f] border-r border-white/6 p-4 hidden lg:block">
      <div className="mb-6 text-sm text-zinc-400">Navigation</div>
      <nav className="flex flex-col gap-2">
        {nav.map((n) => (
          <Link key={n.to} to={n.to} className={`flex items-center gap-3 p-3 rounded-md hover:bg-white/5 ${loc.pathname === n.to ? 'bg-white/5' : ''}`}>
            <div className="text-zinc-200">{n.icon}</div>
            <div className="text-sm text-white">{n.label}</div>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
