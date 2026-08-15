import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Layers3, MoreHorizontal } from 'lucide-react';

export default function WorkspaceCard({ workspace }) {
  return (
    <Link to={`/workspace/${workspace.slug}`} className="theme-workspace-card group flex min-h-60 flex-col rounded-xl border border-white/[0.07] bg-[#151519] p-5 shadow-lg shadow-black/5 transition duration-200 hover:-translate-y-0.5 hover:border-violet-500/35 hover:bg-[#18171d] hover:shadow-xl hover:shadow-violet-950/10 focus:outline-none focus:ring-2 focus:ring-violet-500/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-300"><Layers3 className="h-5 w-5" /></div>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold tracking-tight text-zinc-100 transition group-hover:text-white">{workspace.name}</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500"><CalendarDays className="h-3 w-3" />Updated {new Date(workspace.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
        <MoreHorizontal className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:text-violet-200" />
      </div>
      <p className="mt-5 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-zinc-500">{workspace.schema_code?.slice(0, 120) || 'No schema preview available for this workspace yet.'}</p>
      <div className="mt-auto flex items-center justify-between border-t border-white/[0.06] pt-4">
        <div className="flex -space-x-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#151519] bg-violet-600 text-[10px] font-semibold text-white">A</div><div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#151519] bg-indigo-500 text-[10px] font-semibold text-white">B</div><div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#151519] bg-fuchsia-600 text-[10px] font-semibold text-white">C</div>
        </div>
        <div className="flex items-center gap-1 text-xs font-medium text-violet-300 transition group-hover:text-violet-200">Open workspace <ArrowUpRight className="h-3.5 w-3.5" /></div>
      </div>
    </Link>
  );
}
