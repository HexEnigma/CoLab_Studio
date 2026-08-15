import { useEffect, useState, useRef } from "react";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useAuthStore } from "../store/authStore";
import api from "../services/api";
import { Plus, Layout, Loader2, Users, Radio, Sparkles } from "lucide-react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import WorkspaceCard from "../components/WorkspaceCard";
import ActivityFeed from "../components/ActivityFeed";

export default function Dashboard() {
  // 1. Grab the logic from our Hook (Separation of Concerns)
  const {
    workspaces,
    isLoading,
    error,
    newWorkspaceName,
    setNewWorkspaceName,
    isCreating,
    createWorkspace,
  } = useWorkspaces();

  // 2. Grab the logged-in user's info
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);

  const [membersCount, setMembersCount] = useState(null);
  const [activeCount, setActiveCount] = useState(null);
  const presenceWsRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      try {
        const res = await api.get('presence/');
        if (!mounted) return;
        setMembersCount(res.data.members_count ?? 0);
        setActiveCount(res.data.active_count ?? 0);
      } catch (err) {
        // show N/A on error
        if (!mounted) return;
        setMembersCount(null);
        setActiveCount(null);
      }
    };

    fetchStats();

    // open presence websocket to receive live updates
    try {
      if (!token) {
        console.warn('[presence] No access token available — presence WS will not connect');
      } else if (presenceWsRef.current && presenceWsRef.current.readyState !== WebSocket.CLOSED) {
        console.log('[presence] Presence WS already exists — skipping new connection');
      } else {
        const qs = `?token=${encodeURIComponent(token)}`;
        const wsUrl = `ws://localhost:8000/ws/presence/${qs}`;
        console.log('[presence] Opening WebSocket', wsUrl);

        // Reuse a global singleton WebSocket to avoid duplicates across StrictMode/remounts
        const globalKey = '__colab_presence_ws';
        let ws = window[globalKey];
        if (!ws || ws.readyState === WebSocket.CLOSED) {
          ws = new WebSocket(wsUrl);
          window[globalKey] = ws;
        } else {
          console.log('[presence] Reusing existing global presence WebSocket');
        }
        presenceWsRef.current = ws;

        ws.onopen = () => {
          console.log('[presence] WebSocket OPEN');
          // After opening, request a fresh presence snapshot from the API
          api.get('presence/').then((res) => {
            setMembersCount(res.data.members_count ?? null);
            setActiveCount(res.data.active_count ?? null);
          }).catch((err) => {
            console.warn('[presence] initial presence API failed', err?.message || err);
          });

          // Optionally announce presence via an explicit message; server already registers on connect
          try {
            ws.send(JSON.stringify({ type: 'presence.join', payload: { source: 'dashboard' } }));
          } catch (e) {
            console.warn('[presence] failed to send presence.join', e);
          }
        };

        ws.onmessage = (ev) => {
          try {
            const data = JSON.parse(ev.data);
            // Debug log all presence messages
            if (data?.type) console.log('[presence] message', data.type, data.payload ?? '');
            if (data.type === 'presence.update' && data.payload) {
              setActiveCount(data.payload.active_count ?? null);
            }
          } catch (e) {
            console.warn('[presence] invalid WS message', e);
          }
        };

        ws.onerror = (err) => {
          console.error('[presence] WebSocket ERROR', err);
        };

        ws.onclose = (ev) => {
          console.log('[presence] WebSocket CLOSED', ev?.code, ev?.reason);
          // keep activeCount until server broadcasts new value
        };
      }
    } catch (e) {
      console.error('[presence] Failed to create presence WebSocket', e);
    }

    return () => {
      mounted = false;
      try {
        if (presenceWsRef.current) presenceWsRef.current.close();
      } catch (e) {}
    };
  }, [token]);

  return (
    <div className="dashboard-shell min-h-screen bg-[#0b1020] bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(99,102,241,0.18),transparent_68%),radial-gradient(ellipse_45%_40%_at_100%_40%,rgba(124,58,237,0.09),transparent_72%)] text-white font-sans selection:bg-violet-500/30">
      <Navbar workspaces={workspaces} />

      <div className="flex min-h-[calc(100vh-73px)]">
        <Sidebar />

        <main className="min-w-0 flex-1"><div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-violet-300"><Sparkles className="h-3.5 w-3.5" />Workspace overview</div><h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Your Workspaces</h1><p className="mt-2 text-sm leading-6 text-zinc-400 sm:text-base">Create, organize, and continue shaping your system design environments.</p></div><div className="hidden rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-xs text-zinc-400 sm:block">{workspaces.length} {workspaces.length === 1 ? "workspace" : "workspaces"} in your studio</div></div>
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard title="Workspaces" value={workspaces.length} icon={<Layout />} description="Total workspaces" trend="Live" />

            <StatCard title="Members" value={isLoading ? "Loading..." : String(membersCount ?? "N/A")} icon={<Users />} description="Unique members across your workspaces" trend="Team" />
            <StatCard title="Active" value={isLoading ? "Loading..." : String(activeCount ?? "N/A")} icon={<Radio />} description="Online in the last five minutes" trend="Live" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <section className="min-w-0 rounded-2xl border border-indigo-300/[0.12] bg-[#151a2c]/95 p-4 shadow-2xl shadow-indigo-950/25 sm:p-6">
              <div className="mb-6 flex flex-col gap-5 border-b border-white/[0.06] pb-6 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-100">Workspace library</h2>
                  <p className="mt-1 text-sm text-zinc-500">Your latest architecture projects, all in one place.</p>
                </div>

                <form onSubmit={createWorkspace} className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                  <input
                    type="text"
                    placeholder="New workspace name..."
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    disabled={isCreating}
                    className="h-11 w-full rounded-xl border border-indigo-200/[0.13] bg-[#0d1223] px-4 text-sm text-white placeholder:text-zinc-500 outline-none transition focus:border-violet-400/70 focus:ring-4 focus:ring-violet-500/10 sm:w-64"
                  />
                  <button
                    type="submit"
                    disabled={isCreating || !newWorkspaceName.trim()}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-medium text-white shadow-lg shadow-violet-950/30 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCreating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    Create
                  </button>
                </form>
              </div>

              {error && (
                <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/[0.08] p-4 text-sm text-red-200"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />{error}</div>
              )}

              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-24 text-sm text-zinc-500"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-violet-500/20 bg-violet-500/10"><Loader2 className="h-5 w-5 animate-spin text-violet-400" /></div>Loading your workspaces…
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {workspaces.length === 0 ? (
                    <div className="col-span-full rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.015] px-6 py-20 text-center"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10"><Layout className="h-5 w-5 text-violet-300" /></div><h3 className="text-base font-semibold text-zinc-200">Your studio is ready</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">Create your first workspace to begin designing and documenting your system.</p>
                    </div>
                  ) : (
                    workspaces.map((ws) => <WorkspaceCard key={ws.id} workspace={ws} />)
                  )}
                </div>
              )}
            </section>

            <aside>
              <ActivityFeed items={[]} />
            </aside>
          </div>
          </div></main>
      </div>
    </div>
  );
}
 
