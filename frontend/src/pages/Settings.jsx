import { useMemo, useState } from 'react';
import { Mail, ShieldCheck, Bell, UserRound, KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useAuthStore } from '../store/authStore';
import { useWorkspaces } from '../hooks/useWorkspaces';
import defaultProfile from '../assets/default-profile.png';
import api from '../services/api';

export default function Settings() {
  const user = useAuthStore((state) => state.user);
  const { workspaces, isLoading } = useWorkspaces();
  
  const [pwdData, setPwdData] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [pwdStatus, setPwdStatus] = useState({ loading: false, error: '', success: '' });

  const accountEmail = useMemo(() => {
    if (user?.email) return user.email;
    const userId = user?.id ?? user?.user_id ?? user?.sub;
    const membership = workspaces.flatMap((workspace) => workspace.members || []).find((member) => String(member.user) === String(userId));
    return membership?.email || '';
  }, [user, workspaces]);
  
  const emailLabel = accountEmail || (isLoading ? 'Synchronizing account details...' : 'Designation unavailable.');

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdStatus({ loading: true, error: '', success: '' });
    if (pwdData.new_password !== pwdData.confirm_password) {
      setPwdStatus({ loading: false, error: 'New passcodes do not match.', success: '' });
      return;
    }
    try {
      await api.post('auth/password-change/', { old_password: pwdData.old_password, new_password: pwdData.new_password });
      setPwdStatus({ loading: false, error: '', success: 'Passcode securely updated.' });
      setPwdData({ old_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPwdStatus({ loading: false, error: err.response?.data?.error || 'Authentication failure.', success: '' });
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl pt-10">
        
        <div className="mb-12">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Control Panel</h2>
          <h1 className="font-serif text-4xl font-normal tracking-tight text-white sm:text-5xl drop-shadow-lg">
            System Preferences
          </h1>
          <p className="mt-4 text-sm font-light leading-relaxed text-zinc-400">
            Manage your operational designation and security configurations.
          </p>
        </div>

        <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] mb-8">
          <div className="flex items-center gap-6 border-b border-white/5 p-8">
            <div className="relative">
              <img src={defaultProfile} alt="Profile" className="h-20 w-20 rounded-full border border-white/10 object-cover grayscale opacity-80 shadow-lg" />
              <div className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-[#020e11] bg-[#2dd4bf] shadow-[0_0_10px_rgba(45,212,191,0.5)]"></div>
            </div>
            <div>
              <h2 className="text-xl font-serif text-white">{user?.username || user?.name || 'Architect Identity'}</h2>
              <p className="mt-1.5 text-sm font-mono text-[#2dd4bf]/80">{emailLabel}</p>
            </div>
          </div>
          <div className="divide-y divide-white/5">
            <div className="group flex items-center gap-5 p-6 sm:px-8 hover:bg-white/[0.02]">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2dd4bf]/20 bg-[#2dd4bf]/10 text-[#2dd4bf] shadow-inner"><Mail size={18} /></div>
              <div><h3 className="text-sm font-bold text-zinc-200">Communication Route</h3><p className="mt-1 text-sm text-zinc-500 font-light">{emailLabel}</p></div>
            </div>
            <div className="group flex items-center gap-5 p-6 sm:px-8 hover:bg-white/[0.02]">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2dd4bf]/20 bg-[#2dd4bf]/10 text-[#2dd4bf] shadow-inner"><ShieldCheck size={18} /></div>
              <div><h3 className="text-sm font-bold text-zinc-200">Clearance Level</h3><p className="mt-1 text-sm text-zinc-500 font-light">Authenticated connection active.</p></div>
            </div>
            <div className="flex items-center justify-between p-6 sm:px-8">
              <div className="flex items-center gap-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-400 shadow-inner"><UserRound size={18} /></div>
                <div><h3 className="text-sm font-bold text-zinc-200">Environment Aesthetics</h3><p className="mt-1 text-sm text-zinc-500 font-light">System locked into Cinematic Mode.</p></div>
              </div>
              <div className="inline-flex rounded-full border border-[#2dd4bf]/30 bg-[#2dd4bf]/10 px-4 py-2"><span className="text-xs font-bold uppercase tracking-wider text-[#2dd4bf]">Locked</span></div>
            </div>
          </div>
        </section>

        {/* Security / Password Change Section */}
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] p-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-300"><KeyRound size={16} /></div>
            <h2 className="text-xl font-serif text-white">Authentication Override</h2>
          </div>
          
          {pwdStatus.error && <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{pwdStatus.error}</div>}
          {pwdStatus.success && <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#2dd4bf]/20 bg-[#2dd4bf]/10 p-3 text-sm text-[#2dd4bf]"><CheckCircle2 size={16} /> {pwdStatus.success}</div>}

          <form onSubmit={handlePasswordChange} className="space-y-5 max-w-lg">
            <input type="password" required placeholder="Current Passcode" value={pwdData.old_password} onChange={(e) => setPwdData({...pwdData, old_password: e.target.value})} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-medium text-white outline-none focus:border-[#2dd4bf]/50 focus:bg-white/[0.05]" />
            <input type="password" required placeholder="New Passcode" value={pwdData.new_password} onChange={(e) => setPwdData({...pwdData, new_password: e.target.value})} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-medium text-white outline-none focus:border-[#2dd4bf]/50 focus:bg-white/[0.05]" />
            <input type="password" required placeholder="Confirm New Passcode" value={pwdData.confirm_password} onChange={(e) => setPwdData({...pwdData, confirm_password: e.target.value})} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-medium text-white outline-none focus:border-[#2dd4bf]/50 focus:bg-white/[0.05]" />
            
            <button type="submit" disabled={pwdStatus.loading} className="rounded-full bg-[#2dd4bf] px-6 py-2.5 text-sm font-bold text-[#022c22] transition hover:bg-[#14b8a6] shadow-[0_0_15px_rgba(45,212,191,0.2)] disabled:opacity-50 flex items-center gap-2">
              {pwdStatus.loading ? <Loader2 size={16} className="animate-spin" /> : null} Update Credentials
            </button>
          </form>
        </section>

      </div>
    </AppShell>
  );
}