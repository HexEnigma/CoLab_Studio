import { useEffect, useState } from 'react';
import { Activity as ActivityIcon, Clock3, Loader2 } from 'lucide-react';
import AppShell from '../components/AppShell';
import api from '../services/api';

export default function Activity() {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api.get('workspaces/activity/')
      .then((res) => { if (mounted) setLogs(res.data); })
      .catch((err) => console.error("Failed to fetch logs", err))
      .finally(() => { if (mounted) setIsLoading(false); });
    
    return () => { mounted = false; };
  }, []);

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl pt-10 pb-24">
        
        {/* Cinematic Header */}
        <div className="mb-12">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">System Logs</h2>
          <h1 className="font-serif text-4xl font-normal tracking-tight text-white sm:text-5xl drop-shadow-lg">
            Activity Ledger
          </h1>
          <p className="mt-4 text-sm font-light leading-relaxed text-zinc-400">
            An immutable timeline of architectural modifications, communications, and clearance updates across all active workspaces.
          </p>
        </div>

        {/* Glassmorphic Ledger Container */}
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
          
          <div className="flex items-center gap-4 border-b border-white/5 p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 text-[#2dd4bf] shadow-inner">
              <ActivityIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-serif text-white">Recent Operations</h2>
              <p className="mt-1 text-sm text-zinc-500 font-light">Monitoring active synchronization.</p>
            </div>
          </div>

          <div className="divide-y divide-white/5">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
                <Loader2 className="h-8 w-8 animate-spin text-[#2dd4bf] mb-4" />
                <p className="text-sm font-medium">Extracting system logs...</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Clock3 className="h-10 w-10 text-zinc-600 opacity-50 mb-4" />
                <div className="text-base font-medium text-zinc-300">Awaiting Input</div>
                <p className="mt-2 text-sm font-light text-zinc-500">
                  Architectural updates will materialize here once actions are taken.
                </p>
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="group flex items-start gap-6 p-6 sm:px-8 transition-colors hover:bg-white/[0.02]">
                  <div className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#2dd4bf] shadow-[0_0_10px_rgba(45,212,191,0.8)]" />
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-zinc-200">{log.title}</h3>
                    <div className="mt-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs font-mono text-zinc-500">
                      <span className="rounded bg-white/5 px-2 py-1 uppercase tracking-widest text-[#2dd4bf]">{log.workspace}</span>
                      <span className="hidden sm:inline border-l border-white/10 h-3"></span>
                      <span>{log.time}</span>
                      <span className="hidden sm:inline border-l border-white/10 h-3"></span>
                      <span className="text-zinc-400">User: {log.actor}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}