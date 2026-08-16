import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Layers3, MoreHorizontal, Trash2, Edit2, X, AlertTriangle } from 'lucide-react';

export default function WorkspaceCard({ workspace, onDelete, onRename }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [newName, setNewName] = useState(workspace.name);
  const [isProcessing, setIsProcessing] = useState(false);
  const menuRef = useRef(null);

  // Close the 3-dot menu if you click anywhere else on the screen
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Stop the <Link> from triggering when interacting with the menu
  const preventNav = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const toggleMenu = (e) => {
    preventNav(e);
    setIsMenuOpen(!isMenuOpen);
  };

  const handleDeleteClick = (e) => {
    preventNav(e);
    setIsMenuOpen(false);
    setShowDeleteConfirm(true);
  };

  const handleRenameClick = (e) => {
    preventNav(e);
    setIsMenuOpen(false);
    setNewName(workspace.name);
    setShowRenameModal(true);
  };

  const confirmDelete = async (e) => {
    preventNav(e);
    setIsProcessing(true);
    try {
      if (onDelete) await onDelete(workspace.slug);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete workspace. You might not have Owner permissions.");
    } finally {
      setIsProcessing(false);
      setShowDeleteConfirm(false);
    }
  };

  const confirmRename = async (e) => {
    preventNav(e);
    if (!newName.trim() || newName === workspace.name) {
      setShowRenameModal(false);
      return;
    }
    setIsProcessing(true);
    try {
      if (onRename) await onRename(workspace.slug, newName);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to rename workspace. You might not have Owner permissions.");
    } finally {
      setIsProcessing(false);
      setShowRenameModal(false);
    }
  };

  const cancelAction = (e) => {
    preventNav(e);
    setShowDeleteConfirm(false);
    setShowRenameModal(false);
  };

  return (
    <div className="relative">
      {/* The main clickable card */}
      <Link to={`/workspace/${workspace.slug}`} className="theme-workspace-card group flex min-h-60 flex-col rounded-xl border border-white/[0.07] bg-[#151519] p-5 shadow-lg shadow-black/5 transition duration-200 hover:-translate-y-0.5 hover:border-violet-500/35 hover:bg-[#18171d] hover:shadow-xl hover:shadow-violet-950/10 focus:outline-none focus:ring-2 focus:ring-violet-500/60">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-300">
              <Layers3 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-base font-semibold tracking-tight text-zinc-100 transition group-hover:text-white">
                {workspace.name}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
                <CalendarDays className="h-3 w-3" /> Updated {new Date(workspace.updated_at).toLocaleDateString()}
              </div>
            </div>
          </div>
          
          {/* ✅ The 3-Dot Menu Dropdown */}
          <div className="relative" ref={menuRef}>
            <button 
              onClick={toggleMenu}
              className="z-10 rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-violet-200 transition"
            >
              <MoreHorizontal className="h-5 w-5 shrink-0" />
            </button>
            
            {isMenuOpen && (
              <div className="absolute right-0 top-8 z-20 w-36 overflow-hidden rounded-md border border-white/10 bg-[#161616] shadow-2xl py-1">
                <button 
                  onClick={handleRenameClick}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-white/10"
                >
                  <Edit2 size={14} /> Rename
                </button>
                <div className="my-1 h-px w-full bg-white/10"></div>
                <button 
                  onClick={handleDeleteClick}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            )}
          </div>
        </div>
        
        <p className="mt-5 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-zinc-500">
          {workspace.schema_code?.slice(0, 120) || 'No schema preview available for this workspace yet.'}
        </p>
        
        <div className="mt-auto flex items-center justify-between border-t border-white/[0.06] pt-4">
          <div className="flex -space-x-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#151519] bg-violet-600 text-[10px] font-semibold text-white">A</div>
            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#151519] bg-indigo-500 text-[10px] font-semibold text-white">B</div>
            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#151519] bg-fuchsia-600 text-[10px] font-semibold text-white">C</div>
          </div>
          <div className="flex items-center gap-1 text-xs font-medium text-violet-300 transition group-hover:text-violet-200">
            Open workspace <ArrowUpRight className="h-3.5 w-3.5" />
          </div>
        </div>
      </Link>

      {/* ✅ Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#111111] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400 mb-4">
              <AlertTriangle size={24} />
              <h3 className="text-lg font-semibold text-white">Delete Workspace?</h3>
            </div>
            <p className="text-sm text-zinc-400 mb-6">
              Are you sure you want to delete <span className="font-semibold text-white">"{workspace.name}"</span>? This action cannot be undone and will permanently remove all schema data and documentation.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={cancelAction} disabled={isProcessing} className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white transition">Cancel</button>
              <button onClick={confirmDelete} disabled={isProcessing} className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-50 flex items-center gap-2">
                {isProcessing ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Rename Modal */}
      {showRenameModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#111111] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Rename Workspace</h3>
              <button onClick={cancelAction} className="text-zinc-400 hover:text-white"><X size={20} /></button>
            </div>
            <input 
              autoFocus
              type="text" 
              value={newName} 
              onChange={(e) => setNewName(e.target.value)} 
              className="w-full rounded-md border border-white/10 bg-[#161616] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-indigo-500 focus:outline-none mb-6"
            />
            <div className="flex justify-end gap-3">
              <button onClick={cancelAction} disabled={isProcessing} className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white transition">Cancel</button>
              <button onClick={confirmRename} disabled={isProcessing || !newName.trim()} className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50">
                {isProcessing ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}