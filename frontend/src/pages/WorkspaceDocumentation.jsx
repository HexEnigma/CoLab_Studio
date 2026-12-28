import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit3, Eye, CheckCircle, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm'; // âœ… ADDED THIS PLUGIN
import api from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function WorkspaceDocumentation() {
  const { slug } = useParams(); 
  const token = useAuthStore((state) => state.accessToken); 
  const [doc, setDoc] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const ws = useRef(null);
  const saveTimeoutRef = useRef(null);

  // DEMO MARKDOWN STRING FOR GITHUB-STYLE RENDER TESTING
  const demoMarkdown = `# ðŸ›°ï¸ System Architecture Overview\n\nThis document outlines the core structural logic for the current environment.\n\n## 1. Core Stack\n* **Frontend**: React + Vite (Glassmorphic UI)\n* **Backend**: Django Channels (ASGI)\n* **Database**: PostgreSQL\n\n## 2. Infrastructure Status\n\n| Component | Protocol | Status | Priority |\n| :--- | :--- | :--- | :--- |\n| **Chat Engine** | WebSocket | ðŸŸ¢ Stable | High |\n| **Database Sync** | REST API | ðŸŸ¢ Stable | Critical |\n| **Voice Comms** | WebRTC | ðŸŸ¡ Pending | Medium |\n\n### Authentication Flow Code\n\`\`\`python\n@database_sync_to_async\ndef get_workspace_role_sync(user, slug):\n    if not user or not user.is_authenticated:\n        return None\n    # Strict RBAC Enforcement\n    return WorkspaceMember.objects.get(workspace__slug=slug, user=user).role\n\`\`\`\n\n### Deployment Checklist\n- [x] Secure WebSocket headers\n- [x] Establish deep-space UI aesthetic\n- [ ] Configure WebRTC STUN/TURN servers`;

  useEffect(() => {
    let isMounted = true;
    api.get(`/workspaces/${slug}/`)
      .then((res) => {
        if (isMounted) {
          // Load demo text if documentation is empty
          setDoc(res.data.documentation || demoMarkdown);
        }
      })
      .catch(err => console.error("Failed to load docs:", err));

    if (!token) return;

    ws.current = new WebSocket(`${import.meta.env.VITE_WS_URL || (import.meta.env.DEV ? "ws://localhost:8000" : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}`)}/ws/workspaces/${slug}/?token=${token}`);
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'doc_update') setDoc(data.documentation);
    };

    return () => {
      isMounted = false;
      if (ws.current) ws.current.close();
    };
  }, [slug, token]); 

  useEffect(() => {
    if (!doc || doc.trim() === '') return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await api.patch(`/workspaces/${slug}/`, { documentation: doc });
        setSaveStatus('Saved');
      } catch (error) {
        setSaveStatus('Error');
      }
    }, 1000);

    return () => { if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current); };
  }, [doc, slug]); 

  const handleChange = (e) => {
    const newValue = e.target.value;
    setDoc(newValue);
    setSaveStatus('Saving...'); 
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'doc_update', documentation: newValue }));
    }
  };

  return (
    <div className="relative flex flex-col h-screen bg-[#020e11] text-zinc-200 overflow-hidden selection:bg-[#2dd4bf]/30">
      
      {/* Cinematic Teal SVG Background */}
      <div className="absolute bottom-[-15%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-[#0a464c] blur-[140px] opacity-70 pointer-events-none" />
      <div className="absolute bottom-[-5%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#083a40] blur-[120px] opacity-60 pointer-events-none" />
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <svg className="absolute w-full h-full opacity-70" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
          <circle cx="50" cy="150" r="120" fill="none" stroke="rgba(45, 212, 191, 0.15)" strokeWidth="0.1" strokeDasharray="0.3 1" />
          <circle cx="-10" cy="-10" r="60" fill="none" stroke="rgba(45, 212, 191, 0.08)" strokeWidth="0.1" />
          <path d="M 60,5 Q 80,15 85,25" fill="none" stroke="url(#cometGradientDocs)" strokeWidth="0.3" className="drop-shadow-[0_0_8px_rgba(45,212,191,0.8)]" />
          <circle cx="85" cy="25" r="0.4" fill="#ffffff" className="drop-shadow-[0_0_12px_rgba(255,255,255,1)]" />
          <defs>
            <linearGradient id="cometGradientDocs" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(45,212,191,0)" /><stop offset="80%" stopColor="rgba(45,212,191,0.6)" /><stop offset="100%" stopColor="rgba(255,255,255,1)" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <header className="relative z-10 h-16 border-b border-white/5 bg-[#020e11]/80 backdrop-blur-2xl flex items-center justify-between px-6 shadow-xl shrink-0">
        <div className="flex items-center gap-4">
          <Link to={`/workspace/${slug}`} className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors text-sm">
            <ArrowLeft size={16} /> Back to Architecture
          </Link>
          <div className="w-px h-6 bg-white/10"></div>
          <span className="font-serif text-lg text-white">Documentation</span>
        </div>
        <div className="flex items-center gap-5">
          <span className="text-xs font-medium text-zinc-400 flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
            {saveStatus === 'Saved' && <><CheckCircle size={14} className="text-[#2dd4bf]" /> Synchronized</>}
            {saveStatus === 'Saving...' && <><Loader2 size={14} className="animate-spin text-[#2dd4bf]" /> Committing...</>}
            {saveStatus === 'Error' && <span className="text-red-400">Sync Failure</span>}
          </span>
          <button onClick={() => setIsEditing(!isEditing)} className="flex items-center gap-2 px-5 py-2 bg-[#2dd4bf] text-[#022c22] hover:bg-[#14b8a6] rounded-full text-sm font-bold transition-all shadow-[0_0_15px_rgba(45,212,191,0.2)]">
            {isEditing ? <><Eye size={16} /> Render Preview</> : <><Edit3 size={16} /> Edit Markdown</>}
          </button>
        </div>
      </header>

      <div className="relative z-10 flex-1 overflow-auto p-8 flex justify-center">
        <div className="w-full max-w-4xl h-full pb-10">
          {isEditing ? (
            <textarea
              value={doc}
              onChange={handleChange}
              className="w-full h-full min-h-[70vh] bg-[#01080a]/90 backdrop-blur-xl border border-white/10 rounded-2xl p-8 text-zinc-300 font-mono text-sm leading-relaxed focus:outline-none focus:border-[#2dd4bf]/50 focus:ring-1 focus:ring-[#2dd4bf]/50 resize-none shadow-2xl transition-all"
              placeholder="# Initialize architecture documentation..."
            />
          ) : (
            <div className="prose prose-invert prose-teal max-w-none bg-[#01080a]/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] min-h-[70vh] prose-headings:font-serif prose-h1:text-3xl prose-h2:border-b prose-h2:border-white/10 prose-h2:pb-2 prose-a:text-[#2dd4bf] prose-code:bg-white/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-pre:bg-[#020e11] prose-pre:border prose-pre:border-white/10 prose-th:bg-white/5 prose-td:border-b prose-td:border-white/5">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {doc}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}