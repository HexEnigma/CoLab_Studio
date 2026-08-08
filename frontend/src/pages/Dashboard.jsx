import { Link } from "react-router-dom";
import { useMemo, useEffect, useState, useRef } from "react";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useAuthStore } from "../store/authStore";
import api from "../services/api";
import { Plus, Layout, Loader2 } from "lucide-react";
import colabLogo from "../assets/colab-logo.png";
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
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-purple-500/30">
      <Navbar user={user} />

      <div className="flex">
        <Sidebar />

        <main className="flex-1 max-w-6xl mx-auto px-8 py-12">
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard title="Workspaces" value={workspaces.length} icon={<Layout />} />

            <StatCard title="Members" value={isLoading ? "Loading..." : String(membersCount ?? "N/A")} icon={<Plus />} />
            <StatCard title="Active" value={isLoading ? "Loading..." : String(activeCount ?? "N/A")} icon={<Loader2 />} />
          </div>

          <div className="flex gap-6">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Your Workspaces</h1>
                  <p className="text-zinc-400 mt-1">Manage your system design environments.</p>
                </div>

                <form onSubmit={createWorkspace} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="New workspace name..."
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    disabled={isCreating}
                    className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white placeholder-zinc-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={isCreating || !newWorkspaceName.trim()}
                    className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm"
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
                <div className="bg-red-500/10 border border-red-500/50 text-red-200 p-4 rounded-lg mb-8">{error}</div>
              )}

              {isLoading ? (
                <div className="flex justify-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {workspaces.length === 0 ? (
                    <div className="col-span-full py-20 text-center border border-dashed border-white/10 rounded-xl bg-white/5">
                      <Layout className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                      <h3 className="text-lg font-medium text-zinc-300">No workspaces found</h3>
                      <p className="text-zinc-500 text-sm mt-1">Create your first workspace to start designing.</p>
                    </div>
                  ) : (
                    workspaces.map((ws) => <WorkspaceCard key={ws.id} workspace={ws} />)
                  )}
                </div>
              )}
            </div>

            <div className="w-80">
              <ActivityFeed items={[]} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
 
