import { useEffect, useMemo, useState } from 'react';
import { Mail, ShieldCheck, Bell, Moon, Sun } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useAuthStore } from '../store/authStore';
import { useWorkspaces } from '../hooks/useWorkspaces';
import defaultProfile from '../assets/default-profile.png';

export default function Settings() {
  const user = useAuthStore((state) => state.user);
  const { workspaces, isLoading } = useWorkspaces();
  const [theme, setTheme] = useState(() => localStorage.getItem('colab-theme') || 'dark');
  const accountEmail = useMemo(() => {
    if (user?.email) return user.email;
    const userId = user?.id ?? user?.user_id ?? user?.sub;
    const membership = workspaces.flatMap((workspace) => workspace.members || []).find((member) => String(member.user) === String(userId));
    return membership?.email || '';
  }, [user, workspaces]);
  useEffect(() => { document.documentElement.classList.toggle('theme-light', theme === 'light'); localStorage.setItem('colab-theme', theme); }, [theme]);
  const emailLabel = accountEmail || (isLoading ? 'Loading your account email…' : 'Email is unavailable for this account.');
  const rows = [{ icon: <Mail />, title: 'Account email', value: emailLabel }, { icon: <Bell />, title: 'Notifications', value: 'Workspace updates and team activity' }, { icon: <ShieldCheck />, title: 'Security', value: 'Authenticated session active' }];
  return <AppShell><p className="text-sm font-medium text-violet-300">Account</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Settings</h1><p className="mt-2 text-sm text-slate-400">Manage your profile and application preferences.</p><section className="mt-8 overflow-hidden rounded-2xl border border-indigo-200/[0.12] bg-[#151a2c]/90"><div className="flex items-center gap-4 border-b border-white/[0.07] p-5 sm:p-7"><img src={defaultProfile} alt="Profile" className="h-16 w-16 rounded-full border-2 border-violet-400/70 bg-[#aeb8d9] object-cover" /><div><h2 className="font-semibold text-white">{user?.username || user?.name || 'Account'}</h2><p className="mt-1 text-sm text-slate-400">{emailLabel}</p></div></div><div>{rows.map((row, index) => <div key={index} className="flex items-center gap-4 border-b border-white/[0.07] p-5 sm:px-7"><div className="text-violet-300">{row.icon}</div><div><h3 className="text-sm font-medium text-slate-100">{row.title}</h3><p className="mt-1 text-sm text-slate-500">{row.value}</p></div></div>)}<div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7"><div className="flex items-center gap-4"><div className="text-violet-300"><Moon /></div><div><h3 className="text-sm font-medium text-slate-100">Appearance</h3><p className="mt-1 text-sm text-slate-500">Choose your preferred application theme.</p></div></div><div className="inline-flex rounded-xl border border-indigo-200/[0.14] bg-[#0d1427] p-1"><button onClick={() => setTheme('dark')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${theme === 'dark' ? 'bg-violet-600 text-white shadow-lg shadow-violet-950/35' : 'text-slate-400 hover:text-white'}`}><Moon className="h-4 w-4" />Dark</button><button onClick={() => setTheme('light')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${theme === 'light' ? 'bg-violet-600 text-white shadow-lg shadow-violet-950/35' : 'text-slate-400 hover:text-white'}`}><Sun className="h-4 w-4" />Light</button></div></div></div></section></AppShell>;
}
