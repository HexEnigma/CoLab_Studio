import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Loader2, Layout } from 'lucide-react';
import AppShell from '../components/AppShell';
import WorkspaceCard from '../components/WorkspaceCard';
import { useWorkspaces } from '../hooks/useWorkspaces';

export default function Workspaces() {
  const {
    workspaces,
    isLoading,
    error,
    deleteWorkspace,   // ✅ Added
    renameWorkspace,   // ✅ Added
  } = useWorkspaces();
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => workspaces.filter((workspace) =>
      workspace.name?.toLowerCase().includes(query.toLowerCase())
    ),
    [workspaces, query]
  );

  return (
    <AppShell>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-violet-300">Workspace hub</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">All workspaces</h1>
          <p className="mt-2 text-sm text-slate-400">Browse and continue working on your design environments.</p>
        </div>
        <div className="rounded-full border border-indigo-200/[0.12] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-400">
          {workspaces.length} total
        </div>
      </div>

      <div className="workspace-page-surface mt-8 rounded-2xl border border-indigo-200/[0.12] bg-[#151a2c]/90 p-4 sm:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="workspace-page-search flex flex-1 items-center gap-3 rounded-xl border border-indigo-200/[0.12] bg-[#0e1529] px-3 text-slate-500">
            <Search className="h-4 w-4" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workspaces..."
              className="h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
          </div>
          <button className="flex h-11 items-center justify-center gap-2 rounded-xl border border-indigo-200/[0.12] px-4 text-sm text-slate-300">
            <SlidersHorizontal className="h-4 w-4" />
            Filter
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-violet-300" />
          </div>
        ) : filtered.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((workspace) => (
              <WorkspaceCard
                key={workspace.id}
                workspace={workspace}
                onDelete={deleteWorkspace}
                onRename={renameWorkspace}
              />
            ))}
          </div>
        ) : (
          <div className="py-20 text-center text-sm text-slate-500">
            <Layout className="mx-auto mb-3 h-7 w-7" />
            No matching workspaces found.
          </div>
        )}
      </div>
    </AppShell>
  );
}