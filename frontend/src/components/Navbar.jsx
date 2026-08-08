import { useState, useEffect } from 'react';
import { Search, Bell, User, LogOut } from 'lucide-react';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Link } from 'react-router-dom';
import colabLogo from '../assets/colab-logo.png';

export default function Navbar({ user: propUser }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const storeUser = useAuthStore((state) => state.user);
  const user = propUser ?? storeUser;
  const menuRef = useRef(null);
  const avatarRef = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        // TODO: open command palette
        console.log('Command palette shortcut triggered');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (!open) return;
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      if (avatarRef.current && avatarRef.current.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const handleLogout = () => {
    try {
      logout();
    } catch (e) {}
    setOpen(false);
    navigate('/login');
  };

  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-white/6 bg-[#111111]">
      <div className="flex items-center gap-4">
        <Link to="/dashboard" className="flex items-center gap-3">
          <img src={colabLogo} alt="CoLab Studio" className="w-10 h-10 object-contain" />
          <div className="text-white font-semibold">CoLab Studio</div>
        </Link>
      </div>

      <div className="flex-1 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3 bg-[#0b0b0f] border border-white/6 rounded-md px-3 py-2">
            <Search size={16} className="text-zinc-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search workspace, document, member..." className="bg-transparent outline-none text-sm text-white w-full" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button title="Notifications" className="p-2 rounded-md hover:bg-white/5"><Bell /></button>
        <div className="relative flex items-center gap-2">
          <button ref={avatarRef} onClick={() => setOpen(!open)} aria-expanded={open} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-sm text-white focus:outline-none">
            { (user?.username || user?.name || user?.email)?.[0]?.toUpperCase() || 'U' }
          </button>
          <div className="text-sm text-zinc-300 hidden md:block">{user?.email}</div>

          {open && (
            <div ref={menuRef} className="absolute right-0 mt-10 w-56 bg-[#0b0b0f] border border-white/6 rounded-md shadow-lg p-3 z-50">
              <div className="mb-2">
                <div className="text-sm text-zinc-300 font-semibold">{user?.username || user?.name || 'User'}</div>
                {user?.email && <div className="text-xs text-zinc-500 truncate">{user.email}</div>}
              </div>
              <div className="border-t border-white/6 mt-2 pt-2">
                <button onClick={handleLogout} className="w-full flex items-center gap-2 text-sm text-white hover:bg-white/5 px-2 py-2 rounded-md">
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
