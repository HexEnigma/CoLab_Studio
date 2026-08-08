import { Link } from 'react-router-dom';

export default function WorkspaceCard({ workspace }) {
  return (
    <Link to={`/workspace/${workspace.slug}`} className="block p-4 bg-[#0f1116] border border-white/6 rounded-lg hover:border-purple-500/40 transition">
      <div className="flex items-center justify-between mb-2">
        <div className="text-lg font-semibold">{workspace.name}</div>
        <div className="text-sm text-zinc-400">{new Date(workspace.updated_at).toLocaleDateString()}</div>
      </div>
      <p className="text-sm text-zinc-400 mb-3">{workspace.schema_code?.slice(0, 120)}</p>
      <div className="flex items-center justify-between">
        <div className="flex -space-x-2">
          {/* Placeholder avatars */}
          <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-xs font-semibold ring-2 ring-black/60">A</div>
          <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-semibold ring-2 ring-black/60">B</div>
          <div className="w-8 h-8 rounded-full bg-pink-500 flex items-center justify-center text-xs font-semibold ring-2 ring-black/60">C</div>
        </div>
        <div className="text-sm text-zinc-400">Open Workspace →</div>
      </div>
    </Link>
  );
}
