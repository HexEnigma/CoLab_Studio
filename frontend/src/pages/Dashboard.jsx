import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useAuthStore } from "../store/authStore"; // ✅ Added
import api from "../services/api";
import { Plus, Loader2, Bell, X } from "lucide-react";
import AppShell from "../components/AppShell";
import WorkspaceCard from "../components/WorkspaceCard";
import ActivityFeed from "../components/ActivityFeed";

export default function Dashboard() {
  const { workspaces, isLoading, newWorkspaceName, setNewWorkspaceName, isCreating, createWorkspace, deleteWorkspace, renameWorkspace } = useWorkspaces();
  const user = useAuthStore((state) => state.user); // ✅ Get current user
  const [activities, setActivities] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    let mounted = true;
    api.get('workspaces/activity/').then((res) => { if (mounted) setActivities(res.data); }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  // ✅ Filter out the user's own actions
  const otherActivities = activities.filter(act => act.actor !== user?.email);
  const hasNewNotifs = otherActivities.length > 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl pt-10">
        
        <div className="mb-16 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">System Architecture</h2>
            <h1 className="font-serif text-5xl font-normal tracking-tight text-white sm:text-6xl drop-shadow-lg">
              Design <span className="italic text-zinc-500">without</span> boundaries.
            </h1>
            <p className="mt-6 text-base font-light leading-relaxed text-zinc-400">
              Your cinematic engineering environment. Map complex spatial logic, construct database ecosystems, and orchestrate architecture in real-time.
            </p>
          </div>
          
          <form onSubmit={createWorkspace} className="flex w-full flex-col gap-3 sm:w-auto">
            <input type="text" placeholder="Initialize new workspace..." value={newWorkspaceName} onChange={(e) => setNewWorkspaceName(e.target.value)} disabled={isCreating} className="h-12 w-full rounded-full border border-white/10 bg-white/[0.02] backdrop-blur-md px-6 text-sm font-medium text-white placeholder-zinc-600 outline-none transition-all focus:border-[#2dd4bf]/50 focus:bg-white/[0.05] sm:w-72" />
            <button type="submit" disabled={isCreating || !newWorkspaceName.trim()} className="group flex h-12 items-center justify-center gap-2 rounded-full bg-[#2dd4bf] px-6 text-sm font-bold text-[#022c22] shadow-[0_0_20px_rgba(45,212,191,0.3)] transition-all hover:bg-[#14b8a6] hover:shadow-[0_0_30px_rgba(45,212,191,0.5)] disabled:opacity-50 disabled:shadow-none">
              {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />} Initialize
            </button>
          </form>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {isLoading ? (
              <div className="col-span-full flex py-24 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2dd4bf] border-t-transparent" /></div>
            ) : workspaces.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-white/5 bg-white/[0.02] backdrop-blur-2xl py-24 text-center">
                <h3 className="font-serif text-2xl text-zinc-300">The void is waiting.</h3>
                <p className="mt-3 text-sm text-zinc-500">Initialize a workspace to begin mapping.</p>
              </div>
            ) : (
              workspaces.map((ws) => <WorkspaceCard key={ws.id} workspace={ws} onDelete={deleteWorkspace} onRename={renameWorkspace} />)
            )}
          </div>
          <aside><ActivityFeed items={activities} /></aside>
        </div>
      </div>

    </AppShell>
  );
}