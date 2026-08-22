import { useMemo, useRef, useState, useEffect } from 'react';
import { Search, Layers3, ArrowUpRight, Grid, Activity, Settings, LogOut, Bell, X, CheckCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import colabLogo from '../assets/colab-logo.png';
import defaultProfile from '../assets/default-profile.png';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';

export default function Navbar({ workspaces = [] }) {
  const [query, setQuery] = useState('');
  const [availableWorkspaces, setAvailableWorkspaces] = useState(workspaces);
  const [isSearchingWorkspaces, setIsSearchingWorkspaces] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [activities, setActivities] = useState([]);
  const [hasUnread, setHasUnread] = useState(false);
  
  const inputRef = useRef(null);
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();
  
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    let isMounted = true;

    const fetchSearchableWorkspaces = async () => {
      setIsSearchingWorkspaces(true);
      try {
        // This endpoint only returns workspaces the signed-in user belongs to.
        const response = await api.get('workspaces/');
        if (isMounted) setAvailableWorkspaces(response.data);
      } catch (err) {
        console.error('Workspace search data could not be loaded:', err);
      } finally {
        if (isMounted) setIsSearchingWorkspaces(false);
      }
    };

    fetchSearchableWorkspaces();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (workspaces.length) setAvailableWorkspaces(workspaces);
  }, [workspaces]);

  const term = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return { workspaces: [] };
    return { workspaces: availableWorkspaces.filter(w => w.name?.toLowerCase().includes(term)).slice(0, 5) };
  }, [term, availableWorkspaces]);

  const selectWorkspace = (slug) => { setQuery(''); navigate(`/workspace/${slug}`); };
  
  const fetchActivities = async () => {
    try {
      const res = await api.get('workspaces/activity/');
      setActivities(res.data);
      
      // ✅ MEMORY CHECK: Only flag unread if an ID is higher than what is saved in localStorage
      const otherActs = res.data.filter(act => act.actor !== user?.username && act.actor !== user?.email);
      const latestOtherId = otherActs.length > 0 ? Math.max(...otherActs.map(a => a.id)) : 0;
      const storedLastId = parseInt(localStorage.getItem('lastReadActivityId')) || 0;
      
      if (latestOtherId > storedLastId) {
        setHasUnread(true);
      } else {
        setHasUnread(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { 
    fetchActivities(); 
    const interval = setInterval(fetchActivities, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleBellClick = () => {
    if (!showNotifs) fetchActivities();
    setShowNotifs(!showNotifs);
  };

  const markAllAsRead = () => {
    setHasUnread(false);
    // Save the absolute highest ID currently in the list to local storage
    const maxId = activities.length > 0 ? Math.max(...activities.map(a => a.id)) : 0;
    localStorage.setItem('lastReadActivityId', maxId.toString());
  };

  useEffect(() => { 
    const handler = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); inputRef.current?.focus(); } }; 
    window.addEventListener('keydown', handler); 
    return () => window.removeEventListener('keydown', handler); 
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target)) setShowNotifs(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-transparent pt-4 px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-white/5 bg-black/20 backdrop-blur-2xl px-6 py-3 shadow-2xl">
        
        <Link to="/dashboard" className="flex shrink-0 items-center gap-3 transition hover:opacity-70">
          <img src={colabLogo} alt="CoLab Studio" className="h-6 w-6 object-contain grayscale opacity-80" />
          <span className="text-lg font-serif tracking-wide text-white">CoLab / Studio</span>
        </Link>

        <div className="relative hidden w-full max-w-md px-5 md:block">
          <div className="flex items-center gap-3 rounded-full bg-white/[0.03] px-4 py-2 text-zinc-400 transition focus-within:bg-white/[0.06] focus-within:ring-1 focus-within:ring-[#2dd4bf]/30">
            <Search size={14} className="shrink-0 opacity-50" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results.workspaces[0]) selectWorkspace(results.workspaces[0].slug);
                if (e.key === 'Escape') setQuery('');
              }}
              placeholder="Search your workspaces..."
              aria-label="Search your workspaces"
              className="w-full bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-600"
            />
          </div>
          
          {term && (
            <div className="absolute left-5 right-5 top-[calc(100%+12px)] overflow-hidden rounded-2xl border border-white/5 bg-[#080808]/95 backdrop-blur-3xl p-2 shadow-2xl shadow-black/80">
               {results.workspaces.map((ws) => (
                  <button key={ws.id} onClick={() => selectWorkspace(ws.slug)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition hover:bg-white/5">
                    <Layers3 className="h-4 w-4 text-[#2dd4bf]" />
                    <span className="flex-1 text-sm font-medium text-zinc-200">{ws.name}</span>
                    <ArrowUpRight className="h-4 w-4 text-zinc-600" />
                  </button>
                ))}
                {!isSearchingWorkspaces && results.workspaces.length === 0 && (
                  <p className="px-4 py-3 text-sm text-zinc-500">No workspace found for “{query.trim()}”.</p>
                )}
                {isSearchingWorkspaces && (
                  <p className="px-4 py-3 text-sm text-zinc-500">Loading your workspaces...</p>
                )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          
          {/* Notification Engine */}
          <div className="relative" ref={notifRef}>
            <button onClick={handleBellClick} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:bg-[#2dd4bf]/10 hover:text-[#2dd4bf] hover:border-[#2dd4bf]/30 transition-all">
              <Bell size={18} />
              {hasUnread && <span className="absolute top-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#020e11] bg-red-500" />}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-[calc(100%+16px)] w-80 rounded-3xl border border-white/10 bg-[#020e11]/95 backdrop-blur-3xl p-5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] animate-in slide-in-from-top-2 duration-200">
                
                <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-3">
                  <h3 className="font-serif text-lg text-white">System Alerts</h3>
                  <div className="flex items-center gap-4">
                    {hasUnread && (
                      <button onClick={markAllAsRead} title="Mark all as read" className="text-[#2dd4bf] hover:text-white transition-colors">
                        <CheckCheck size={18} />
                      </button>
                    )}
                    <button onClick={() => setShowNotifs(false)} className="text-zinc-500 hover:text-white transition-colors">
                      <X size={16} />
                    </button>
                  </div>
                </div>
                
                <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-2 mb-4">
                  {activities.length === 0 ? (
                    <p className="text-sm text-zinc-500 text-center py-4">No recent signals detected.</p>
                  ) : (
                    activities.slice(0, 5).map((act, i) => {
                      const isYou = act.actor === user?.username || act.actor === user?.email;
                      return (
                        <div key={act.id || i} className="flex gap-3 text-sm">
                          <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2dd4bf] shadow-[0_0_8px_rgba(45,212,191,0.8)]" />
                          <div>
                            {/* ✅ Normal notification layout: "User sent a message" */}
                            <p className="text-zinc-200"><span className="font-semibold text-white">{isYou ? 'You' : act.actor}</span> {act.title}</p>
                            <p className="text-xs text-zinc-500 mt-1">{act.time} &bull; {act.workspace}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                
                <Link to="/activity" onClick={() => setShowNotifs(false)} className="block w-full rounded-full bg-white/5 py-2.5 text-center text-xs font-bold text-zinc-300 hover:bg-[#2dd4bf] hover:text-[#022c22] transition-colors border border-white/5 shadow-inner">
                  View Detailed Activity Log
                </Link>
              </div>
            )}
          </div>

          <div className="h-6 border-l border-white/10 hidden sm:block"></div>

          {/* Profile Dropdown */}
          <div className="relative" ref={menuRef}>
            <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-3 transition hover:opacity-70">
              <span className="hidden text-xs font-medium text-zinc-400 sm:block">{user?.username || 'Account'}</span>
              <img src={defaultProfile} alt="Profile" className="h-9 w-9 rounded-full object-cover border border-[#2dd4bf]/20 grayscale shadow-[0_0_10px_rgba(45,212,191,0.1)]" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-[calc(100%+16px)] w-56 rounded-2xl border border-white/5 bg-[#0a0a0a]/95 backdrop-blur-3xl shadow-2xl overflow-hidden animate-in slide-in-from-top-2 duration-200">
                <div className="p-2">
                  <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/5 hover:text-[#2dd4bf] transition-colors"><Grid size={15} /> Dashboard</Link>
                  <Link to="/activity" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/5 hover:text-[#2dd4bf] transition-colors"><Activity size={15} /> System Activity</Link>
                  <Link to="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/5 hover:text-[#2dd4bf] transition-colors"><Settings size={15} /> Settings</Link>
                </div>
                <div className="border-t border-white/5 p-2">
                  <button onClick={() => { logout(); navigate('/login'); }} className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"><LogOut size={15} /> Disconnect</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
