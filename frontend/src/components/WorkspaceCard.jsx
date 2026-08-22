import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MoreHorizontal, Trash2, Edit2, X } from 'lucide-react';

export default function WorkspaceCard({ workspace, onDelete, onRename }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [newName, setNewName] = useState(workspace.name);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setIsMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const preventNav = (e) => { e.preventDefault(); e.stopPropagation(); };

  const confirmRename = async (e) => {
    preventNav(e);
    if (!newName.trim() || newName === workspace.name) return setShowRenameModal(false);
    try { if (onRename) await onRename(workspace.slug, newName); } catch (err) {}
    setShowRenameModal(false);
  };

  return (
    <div className="relative group perspective-1000">
      
      {/* Floating Physics & Depth of Field Card */}
      <Link 
        to={`/workspace/${workspace.slug}`} 
        className="relative flex min-h-[280px] flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-2xl p-7 transition-all duration-700 ease-out hover:-translate-y-2 hover:scale-[1.02] hover:bg-white/[0.05] hover:border-[#34d399]/40 hover:shadow-[0_20px_40px_-15px_rgba(52,211,153,0.15)]"
      >
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <h3 className="font-serif text-2xl font-normal tracking-tight text-zinc-100 group-hover:text-white transition-colors truncate">
              {workspace.name}
            </h3>
            <div className="mt-2 text-xs font-medium uppercase tracking-[0.15em] text-zinc-600">
              Modified {new Date(workspace.updated_at).toLocaleDateString()}
            </div>
          </div>
          
          <div className="relative z-20" ref={menuRef}>
            <button onClick={(e) => { preventNav(e); setIsMenuOpen(!isMenuOpen); }} className="rounded-full p-2 text-zinc-500 transition hover:bg-white/10 hover:text-white">
              <MoreHorizontal size={18} />
            </button>
            
            {isMenuOpen && (
              <div className="absolute right-0 top-10 w-40 rounded-2xl border border-white/10 bg-[#080808]/95 backdrop-blur-3xl shadow-2xl overflow-hidden">
                <button onClick={(e) => { preventNav(e); setIsMenuOpen(false); setNewName(workspace.name); setShowRenameModal(true); }} className="flex w-full items-center gap-3 px-4 py-3 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-[#34d399]"><Edit2 size={14} /> Rename</button>
                <div className="h-px bg-white/5"></div>
                <button onClick={(e) => { preventNav(e); onDelete(workspace.slug); }} className="flex w-full items-center gap-3 px-4 py-3 text-xs font-medium text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"><Trash2 size={14} /> Delete</button>
              </div>
            )}
          </div>
        </div>
        
        {/* Subtle code preview fading into the glass */}
        <div className="mt-8 flex-1">
          <p className="line-clamp-3 text-sm leading-relaxed text-zinc-500 font-mono opacity-60">
            {workspace.schema_code?.slice(0, 100) || 'Initialize schema...'}
          </p>
        </div>
        
        <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-5">
          <div className="flex -space-x-3">
             {/* Abstract members indicator */}
            <div className="h-8 w-8 rounded-full border border-[#050505] bg-zinc-800"></div>
            <div className="h-8 w-8 rounded-full border border-[#050505] bg-zinc-700"></div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-600 transition-colors group-hover:text-[#34d399]">
            Access <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </div>
        </div>
      </Link>

      {/* Cinematic Modal */}
      {showRenameModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#080808] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="mb-6 flex justify-between items-center">
              <h3 className="font-serif text-2xl text-white">Rename Architecture</h3>
              <button onClick={(e) => { preventNav(e); setShowRenameModal(false); }} className="text-zinc-600 hover:text-white transition"><X size={20} /></button>
            </div>
            <input autoFocus type="text" value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4 text-sm font-medium text-white placeholder-zinc-600 outline-none transition focus:border-[#34d399]/50 focus:bg-white/[0.05] mb-8" />
            <div className="flex justify-end gap-4">
              <button onClick={(e) => { preventNav(e); setShowRenameModal(false); }} className="text-sm font-medium text-zinc-500 hover:text-white transition">Cancel</button>
              <button onClick={confirmRename} className="rounded-full bg-[#34d399] px-6 py-2.5 text-sm font-bold text-[#022c22] transition hover:bg-[#10b981] shadow-[0_0_15px_rgba(52,211,153,0.2)]">Update</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
