import { useMemo, useRef, useState, useEffect } from 'react';
import { Search, Command, Layers3, UserRound, ArrowUpRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import colabLogo from '../assets/colab-logo.png';

export default function Navbar({ workspaces = [] }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const term = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return { workspaces: [], members: [] };
    const matchedWorkspaces = workspaces.filter((workspace) => workspace.name?.toLowerCase().includes(term)).slice(0, 5);
    const memberMap = new Map();
    workspaces.forEach((workspace) => (workspace.members || []).forEach((member) => {
      const label = member.name || member.email || '';
      if ((label.toLowerCase().includes(term) || member.email?.toLowerCase().includes(term)) && !memberMap.has(member.id)) memberMap.set(member.id, { ...member, workspace });
    }));
    return { workspaces: matchedWorkspaces, members: [...memberMap.values()].slice(0, 5) };
  }, [term, workspaces]);
  const selectWorkspace = (slug) => { setQuery(''); navigate(`/workspace/${slug}`); };
  useEffect(() => { const handler = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); inputRef.current?.focus(); } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler); }, []);
  const hasResults = results.workspaces.length || results.members.length;
  return <header className="sticky top-0 z-40 border-b border-indigo-300/[0.09] bg-[#091126]/90 backdrop-blur-xl"><div className="flex h-[86px] items-center gap-5 px-7 lg:px-8"><Link to="/dashboard" className="flex shrink-0 items-center gap-3"><img src={colabLogo} alt="CoLab Studio" className="h-8 w-8 object-contain" /><span className="hidden text-xl font-semibold tracking-tight text-white sm:block">CoLab Studio</span></Link><div className="relative hidden min-w-0 flex-1 px-5 md:block"><div className="mx-auto flex max-w-[796px] items-center gap-3 rounded-xl border border-indigo-200/[0.11] bg-[#10182e]/75 px-4 py-3 text-slate-400 shadow-inner shadow-black/10 transition focus-within:border-violet-400/45 focus-within:ring-4 focus-within:ring-violet-500/10"><Search size={20} className="shrink-0" /><input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search workspaces, documents, members..." className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-slate-400" /><span className="hidden items-center gap-1 rounded-md border border-white/[0.08] bg-black/10 px-2 py-1 text-xs text-slate-500 lg:flex"><Command className="h-3 w-3" />K</span></div>{term && <div className="absolute left-5 right-5 top-[calc(100%+8px)] mx-auto max-w-[796px] overflow-hidden rounded-xl border border-indigo-200/[0.14] bg-[#121b32] p-2 shadow-2xl shadow-slate-950/60">{hasResults ? <><div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Search results</div>{results.workspaces.length > 0 && <div className="py-1"><div className="px-3 py-1 text-xs font-medium text-violet-300">Workspaces</div>{results.workspaces.map((workspace) => <button key={workspace.id} onMouseDown={(e) => e.preventDefault()} onClick={() => selectWorkspace(workspace.slug)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-violet-500/12"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300"><Layers3 className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-100">{workspace.name}</span><span className="block truncate text-xs text-slate-500">Workspace</span></span><ArrowUpRight className="h-4 w-4 text-slate-500" /></button>)}</div>}{results.members.length > 0 && <div className="border-t border-white/[0.06] py-1"><div className="px-3 py-1 text-xs font-medium text-violet-300">Members</div>{results.members.map((member) => <button key={member.id} onMouseDown={(e) => e.preventDefault()} onClick={() => selectWorkspace(member.workspace.slug)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-violet-500/12"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-200"><UserRound className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-100">{member.name || member.email}</span><span className="block truncate text-xs text-slate-500">{member.email} · {member.workspace.name}</span></span><ArrowUpRight className="h-4 w-4 text-slate-500" /></button>)}</div>}</> : <div className="px-3 py-5 text-center text-sm text-slate-500">No workspace or member found for “{query}”.</div>}</div>}</div></div></header>;
}
