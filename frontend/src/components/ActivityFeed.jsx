import { Activity, Clock3 } from 'lucide-react';

export default function ActivityFeed({ items = [] }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-2xl p-7 shadow-2xl xl:sticky xl:top-24">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="font-serif text-xl font-normal text-white">Recent Activity</h3>
          <p className="mt-1 text-xs font-medium uppercase tracking-widest text-zinc-500">System Logs</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2dd4bf]/20 bg-[#2dd4bf]/10 text-[#2dd4bf] shadow-inner">
          <Activity className="h-5 w-5" />
        </div>
      </div>
      
      <div className="flex flex-col gap-4 text-sm text-zinc-400">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-10 text-center">
            <Clock3 className="mx-auto mb-3 h-6 w-6 text-zinc-600 opacity-50" />
            <div className="text-sm font-medium text-zinc-300">Awaiting Input</div>
            <p className="mt-1 text-xs font-light leading-relaxed text-zinc-500">
              Architectural updates will materialize here.
            </p>
          </div>
        ) : (
          items.map((it, idx) => (
            <div key={idx} className="group flex items-start gap-4 rounded-2xl px-3 py-3 transition hover:bg-white/[0.04]">
              <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2dd4bf] shadow-[0_0_8px_rgba(45,212,191,0.8)]" />
              <div>
                <div className="text-sm font-medium text-zinc-200 transition group-hover:text-white">{it.title}</div>
                <div className="mt-1 text-xs font-mono text-zinc-600">{it.time}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}