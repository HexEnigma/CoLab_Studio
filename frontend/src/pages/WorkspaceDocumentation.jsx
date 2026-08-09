import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit3, Eye, CheckCircle, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../services/api';

export default function WorkspaceDocumentation() {
  const { slug } = useParams(); // Using slug to match WorkspaceEditor
  const [doc, setDoc] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const ws = useRef(null);
  const saveTimeoutRef = useRef(null);

  // ==============================================================
  // 1. INITIAL LOAD & WEBSOCKET SETUP
  // ==============================================================
  useEffect(() => {
    let isMounted = true;

    // Fetch the initial doc
    api.get(`/workspaces/${slug}/`)
      .then((res) => {
        if (isMounted && res.data.documentation) {
          setDoc(res.data.documentation);
        }
      })
      .catch(err => console.error("Failed to load docs:", err));

    // WebSocket perfectly matched to WorkspaceEditor's URL
    ws.current = new WebSocket(`ws://localhost:8000/ws/workspaces/${slug}/`);
    
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'doc_update') {
        setDoc(data.documentation);
      }
    };

    return () => {
      isMounted = false;
      if (ws.current) ws.current.close();
    };
  }, [slug]); // Swapped id to slug

  // ==============================================================
  // 2. THE AUTOSAVE ENGINE 
  // ==============================================================
  useEffect(() => {
    if (!doc || doc.trim() === '') return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await api.patch(`/workspaces/${slug}/`, {
          documentation: doc,
        });
        setSaveStatus('Saved');
      } catch (error) {
        console.error('Autosave failed:', error);
        setSaveStatus('Error');
      }
    }, 1000);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [doc, slug]); // Swapped id to slug

  // ==============================================================
  // Handle textarea changes 
  // ==============================================================
  const handleChange = (e) => {
    const newValue = e.target.value;
    setDoc(newValue);
    setSaveStatus('Saving...'); // Moved out of useEffect to stop cascading renders

    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: 'doc_update',
          documentation: newValue,
        })
      );
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-zinc-200">
      <header className="h-14 border-b border-white/10 bg-[#111] flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <Link
            to={`/workspace/${slug}`}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft size={16} /> Back to Schema
          </Link>
          <div className="w-px h-6 bg-white/10"></div>
          <span className="font-semibold text-sm">Documentation</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
            {saveStatus === 'Saved' && <CheckCircle size={14} className="text-green-400" />}
            {saveStatus === 'Saving...' && <Loader2 size={14} className="animate-spin text-indigo-400" />}
            {saveStatus === 'Error' && <span className="text-red-400">Error saving</span>}
            {saveStatus !== 'Error' && saveStatus}
          </span>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded text-sm font-medium transition"
          >
            {isEditing ? <><Eye size={16} /> View README</> : <><Edit3 size={16} /> Edit Markdown</>}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-8 flex justify-center">
        <div className="w-full max-w-4xl">
          {isEditing ? (
            <textarea
              value={doc}
              onChange={handleChange}
              className="w-full h-full min-h-[500px] bg-[#161616] border border-white/10 rounded-lg p-6 text-zinc-300 font-mono text-sm focus:outline-none focus:border-indigo-500 resize-none"
              placeholder="# Write your documentation here using Markdown..."
            />
          ) : (
            <div className="prose prose-invert prose-indigo max-w-none bg-[#161616] border border-white/10 rounded-lg p-8 shadow-2xl">
              <ReactMarkdown>{doc}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}