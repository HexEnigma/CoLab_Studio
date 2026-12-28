import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Code, Cloud, Maximize2, Command, Download, Copy,
  CheckCircle2, X, Wifi, PanelLeft, Database, BookOpen, Users,
  MoreVertical, UserPlus, Shield, Eye, Edit2, Trash2, 
  MessageSquare, Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX, Send, Bell
} from "lucide-react";
import Editor from "@monaco-editor/react";
import {
  ReactFlow, Background, Controls, useNodesState, useEdgesState,
  addEdge, useReactFlow, ReactFlowProvider, applyNodeChanges,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import api from "../services/api";
import TableNode from "../components/TableNode";
import { parsePostgreSQL } from '../utils/schemaParser';
import { getLayoutedElements } from '../utils/layoutUtils';
import { useAuthStore } from '../store/authStore';

const getTableColor = (name) => {
  const colors = [
    '#0f766e', '#0e7490', '#0369a1', '#1d4ed8', '#4338ca', '#047857',
    '#059669', '#0d9488', '#0891b2', '#0284c7', '#2563eb', '#34d399',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
};

const nodeTypes = { tableNode: TableNode };

function ToastContainer({ toasts, removeToast }) {
  return (
    <div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto flex items-center gap-3 w-80 rounded-2xl border border-[#2dd4bf]/30 bg-[#020e11]/90 backdrop-blur-xl p-4 shadow-[0_10px_40px_-10px_rgba(45,212,191,0.2)] animate-in slide-in-from-right-8 fade-in duration-300">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2dd4bf]/20 text-[#2dd4bf]">
            <Bell size={14} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{toast.title}</p>
            {toast.message && <p className="text-xs text-zinc-400 truncate">{toast.message}</p>}
          </div>
          <button onClick={() => removeToast(toast.id)} className="text-zinc-500 hover:text-white transition">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

function CanvasControls({ isChatOpen, setIsChatOpen, isInCall, isMuted, isSpeakerMuted, toggleCall, toggleMute, toggleSpeaker }) {
  const { fitView } = useReactFlow();
  return (
    <div className="absolute bottom-6 right-6 z-50 flex items-center gap-3">

      <button 
        onClick={() => setIsChatOpen(!isChatOpen)}
        className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-300 shadow-xl ${isChatOpen ? 'border-white/20 bg-white/10 text-white' : 'border-[#2dd4bf]/30 bg-[#020e11]/90 backdrop-blur-xl text-[#2dd4bf] hover:bg-[#2dd4bf]/20 hover:shadow-[0_0_20px_rgba(45,212,191,0.2)]'}`}
        title="Toggle Chat"
      >
        <MessageSquare size={18} />
      </button>

      <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#020e11]/90 p-1.5 shadow-2xl backdrop-blur-xl">
        <button
          onClick={toggleCall}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition ${isInCall ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-[#2dd4bf]/15 text-[#2dd4bf] hover:bg-[#2dd4bf]/25'}`}
          title={isInCall ? 'Leave voice call' : 'Join voice call'}
        >
          {isInCall ? <PhoneOff size={16} /> : <Phone size={16} />}
        </button>
        {isInCall && <>
          <button onClick={toggleMute} className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white" title={isMuted ? 'Unmute microphone' : 'Mute microphone'}>
            {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
          <button onClick={toggleSpeaker} className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white" title={isSpeakerMuted ? 'Turn speaker on' : 'Turn speaker off'}>
            {isSpeakerMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </>}
      </div>

      <div className="flex items-center gap-2 bg-[#020e11]/90 backdrop-blur-xl border border-white/10 p-1.5 rounded-full shadow-2xl">
        <button onClick={() => fitView({ duration: 300 })} className="p-2.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
          <Maximize2 size={16} />
        </button>
      </div>
    </div>
  );
}

function WorkspaceEditorContent() {
  const { slug } = useParams();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken); 
  const navigate = useNavigate();

  const [code, setCode] = useState("");
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [isSaving, setIsSaving] = useState(false);
  const [showEditor, setShowEditor] = useState(true);
  const [showSidebar, setShowSidebar] = useState(true);
  
  const [showMembers, setShowMembers] = useState(true);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  
  const [members, setMembers] = useState([]);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('editor');
  
  const [toasts, setToasts] = useState([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [isInCall, setIsInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);

  const isChatOpenRef = useRef(isChatOpen);
  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
  }, [isChatOpen]);

  const currentUserId = user?.id ?? user?.user_id ?? user?.sub;
  const myRecord = members.find(m => user && (String(m.user) === String(currentUserId) || m.email === user.email));
  const currentUserRole = myRecord ? myRecord.role : 'owner';
  
  // âœ… Pull the exact name from your workspace member record so it matches the database perfectly
  const currentDisplayName = myRecord?.name || user?.username || user?.name || user?.email || 'Architect';

  const [isConnected, setIsConnected] = useState(false);
  const [isEditorLocked, setIsEditorLocked] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [copied, setCopied] = useState(false);

  const [leftSidebarWidth, setLeftSidebarWidth] = useState(() => parseInt(localStorage.getItem('colab_sidebar_width')) || 260);
  const [editorWidth, setEditorWidth] = useState(() => parseInt(localStorage.getItem('colab_editor_width')) || 380);

  const editorRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const wsRef = useRef(null);
  const lastDragTimeRef = useRef(0);
  const chatScrollRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const isInCallRef = useRef(false);
  const { fitView, setCenter } = useReactFlow();

  const addToast = useCallback((title, message = "") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, title, message }]);
    setTimeout(() => { setToasts((prev) => prev.filter((t) => t.id !== id)); }, 5000);
  }, []);

  const removeToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    isInCallRef.current = isInCall;
  }, [isInCall]);

  const handleRoleChange = async (memberId, newRole) => {
    try {
      await api.patch(`workspaces/${slug}/members/${memberId}/`, { role: newRole });
      setMembers(members.map(m => String(m.user) === String(memberId) ? { ...m, role: newRole } : m));
      setActiveDropdown(null);
      addToast("Access Updated", "Member permissions modified.");
    } catch (err) { alert(err.response?.data?.error || `Failed to update role: ${err.message}`); }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await api.delete(`workspaces/${slug}/members/${memberId}/`);
      setMembers(members.filter(m => String(m.user) !== String(memberId)));
      setActiveDropdown(null);
      addToast("Member Removed", "User has been purged from workspace.");
    } catch (err) { alert(err.response?.data?.error || `Failed to remove member: ${err.message}`); }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!newMemberEmail) return;
    try {
      const res = await api.post(`workspaces/${slug}/members/`, { email: newMemberEmail, role: newMemberRole });
      setMembers([...members, res.data]);
      setNewMemberEmail('');
      setShowAddMemberModal(false);
      addToast("Member Added", "New architect granted access.");
    } catch (err) { alert(err.response?.data?.error || "Failed to add member. Ensure they have an account."); }
  };

  const updateCanvasWithSmartMerge = useCallback((tables, relationships) => {
    const baseNodes = tables.map((table) => ({
      id: table.name, type: 'tableNode', position: { x: 0, y: 0 },
      data: { name: table.name, columns: table.columns, color: getTableColor(table.name) },
    }));
    const baseEdges = relationships.map((rel) => ({
      id: rel.id, source: rel.source, target: rel.target,
      sourceHandle: rel.sourceHandle, targetHandle: rel.targetHandle,
      type: 'smoothstep', animated: true, style: { stroke: '#2dd4bf', strokeWidth: 2 }, pathOptions: { borderRadius: 15 },
    }));

    const { nodes: layoutedNodes, edges: newEdges } = getLayoutedElements(baseNodes, baseEdges, 'LR');
    const savedPositions = JSON.parse(localStorage.getItem('colab_node_positions')) || {};
    
    setNodes(layoutedNodes.map((node) => {
      if (savedPositions[node.id]) node.position = savedPositions[node.id];
      return node;
    }));
    setEdges(newEdges);
  }, [setNodes, setEdges]);

  const handleNodesChange = useCallback((changes) => {
    setNodes((nds) => {
      const updatedNodes = applyNodeChanges(changes, nds);
      const positions = {};
      updatedNodes.forEach((n) => positions[n.id] = n.position);
      localStorage.setItem('colab_node_positions', JSON.stringify(positions));
      return updatedNodes;
    });
  }, [setNodes]);

  const onNodeDrag = (event, node) => {
    const now = Date.now();
    if (now - lastDragTimeRef.current < 50) return;
    lastDragTimeRef.current = now;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'node_move', payload: { id: node.id, position: node.position } }));
    }
  };

  const handleEditorFocus = () => { if (!isEditorLocked && wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify({ type: 'lock_editor' })); };
  const handleEditorBlur = () => { if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify({ type: 'unlock_editor' })); };

  const handleCodeChange = (newCode) => {
    setCode(newCode);
    const { tables, relationships, error } = parsePostgreSQL(newCode);
    if (!error) updateCanvasWithSmartMerge(tables, relationships);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'schema_update', payload: { code: newCode } }));
    }
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    setIsSaving(true);
    saveTimeoutRef.current = setTimeout(() => forceSave(newCode), 1200);
  };

  // âœ… Updated sendChatMessage to include email and use currentDisplayName
  const sendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || wsRef.current?.readyState !== WebSocket.OPEN) return;
    
    const msgPayload = { 
      text: chatInput, 
      user: currentDisplayName, 
      email: user?.email, // <--- Add email for alignment check
      timestamp: new Date().toISOString() 
    };
    wsRef.current.send(JSON.stringify({ type: 'chat_message', payload: msgPayload }));
    
    setChatMessages((prev) => [...prev, msgPayload]);
    setChatInput("");
  };

  const sendVoiceSignal = (type, payload = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  };

  const closePeerConnection = () => {
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
  };

  const createPeerConnection = () => {
    if (peerConnectionRef.current) return peerConnectionRef.current;

    const connection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    localStreamRef.current?.getTracks().forEach((track) => connection.addTrack(track, localStreamRef.current));
    connection.onicecandidate = ({ candidate }) => {
      if (candidate) sendVoiceSignal('voice_ice', { candidate: candidate.toJSON() });
    };
    connection.ontrack = ({ streams }) => {
      if (remoteAudioRef.current && streams[0]) {
        remoteAudioRef.current.srcObject = streams[0];
        remoteAudioRef.current.play().catch(() => addToast('Speaker blocked', 'Click the speaker button to allow playback.'));
      }
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'failed') addToast('Voice connection failed', 'Please leave and join the call again.');
    };
    peerConnectionRef.current = connection;
    return connection;
  };

  const handleVoiceSignal = async (data) => {
    try {
      const payload = data.payload || {};
      if (data.type === 'voice_join') {
        if (!isInCallRef.current || peerConnectionRef.current) return;
        const connection = createPeerConnection();
        const offer = await connection.createOffer();
        await connection.setLocalDescription(offer);
        sendVoiceSignal('voice_offer', { offer });
      } else if (data.type === 'voice_offer') {
        if (!isInCallRef.current) return;
        const connection = createPeerConnection();
        await connection.setRemoteDescription(payload.offer);
        const answer = await connection.createAnswer();
        await connection.setLocalDescription(answer);
        sendVoiceSignal('voice_answer', { answer });
      } else if (data.type === 'voice_answer' && peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(payload.answer);
      } else if (data.type === 'voice_ice' && peerConnectionRef.current && payload.candidate) {
        await peerConnectionRef.current.addIceCandidate(payload.candidate);
      } else if (data.type === 'voice_leave') {
        closePeerConnection();
        addToast('Participant left the voice call.');
      }
    } catch (error) {
      console.error('Voice signaling error:', error);
      addToast('Voice connection error', 'Please leave and join the call again.');
    }
  };

  const leaveVoiceCall = (notify = true) => {
    sendVoiceSignal('voice_leave');
    closePeerConnection();
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    setIsInCall(false);
    setIsMuted(false);
    setIsSpeakerMuted(false);
    if (notify) addToast('Voice channel disconnected.');
  };

  const toggleVoiceCall = async () => {
    if (isInCallRef.current) return leaveVoiceCall();
    if (!navigator.mediaDevices?.getUserMedia) {
      addToast('Voice is unavailable', 'This browser does not support microphone access.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setIsInCall(true);
      setIsMuted(false);
      addToast('Voice channel joined', 'Waiting for another participant to join.');
      sendVoiceSignal('voice_join');
    } catch (error) {
      console.error('Microphone access error:', error);
      addToast('Microphone permission denied', 'Allow microphone access, then try joining again.');
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    localStreamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !nextMuted; });
    setIsMuted(nextMuted);
  };

  const toggleSpeaker = () => {
    const nextMuted = !isSpeakerMuted;
    if (remoteAudioRef.current) remoteAudioRef.current.muted = nextMuted;
    setIsSpeakerMuted(nextMuted);
  };

  useEffect(() => {
    if (chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
  }, [chatMessages, isChatOpen]);

  useEffect(() => {
    const fetchWorkspace = async () => {
      try {
        const response = await api.get(`workspaces/${slug}/`);
        setCode(response.data.schema_code);
        setMembers(response.data.members || []);
        const { tables, relationships, error } = parsePostgreSQL(response.data.schema_code);
        if (!error) updateCanvasWithSmartMerge(tables, relationships);
      } catch (err) { console.error("Failed to load schema", err); }
    };
    fetchWorkspace();

    if (!token) return;
    const wsUrl = `${import.meta.env.VITE_WS_URL || (import.meta.env.DEV ? "ws://localhost:8000" : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}`)}/ws/workspaces/${slug}/?token=${token}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      try { ws.send(JSON.stringify({ type: 'presence.join', payload: { user: { id: user?.id, email: user?.email } } })); } catch (e) { }
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'chat_history') {
        setChatMessages(data.payload);
        return;
      }
      
      if (data.type === 'lock_editor') return setIsEditorLocked(true);
      if (data.type === 'unlock_editor') return setIsEditorLocked(false);
      
      if (data.type === 'chat_message') {
        setChatMessages((prev) => [...prev, data.payload]);
        if (!isChatOpenRef.current) addToast("New Message", `${data.payload.user}: ${data.payload.text.slice(0, 30)}...`);
      }
      
      if (data.type === 'notification') {
        addToast(data.payload.title, data.payload.message);
      }

      if (data.type.startsWith('voice_')) {
        handleVoiceSignal(data);
        return;
      }

      if (data.type === 'schema_update' && data.payload.code !== code) {
        setCode(data.payload.code);
        const { tables, relationships, error } = parsePostgreSQL(data.payload.code);
        if (!error) updateCanvasWithSmartMerge(tables, relationships);
      } else if (data.type === 'node_move') {
        setNodes((nds) => nds.map((n) => n.id === data.payload.id ? { ...n, position: data.payload.position } : n));
      }
    };

    ws.onclose = () => setIsConnected(false);
    return () => { leaveVoiceCall(false); ws.close(); };
  }, [slug, user, token]);

  const onConnect = (params) => setEdges((eds) => addEdge(params, eds));

  const generateSQL = () => {
    let sql = `-- Generated by CoLab Studio\n-- Dialect: PostgreSQL\n\n`;
    nodes.forEach((node) => {
      sql += `CREATE TABLE "${node.id}" (\n`;
      const columns = node.data.columns || [];
      columns.forEach((column, index) => {
        const isPk = column.isPrimary || false;
        sql += `  "${column.name}" ${(column.type || 'varchar').toUpperCase()}${isPk ? " PRIMARY KEY" : ""}`;
        sql += index < columns.length - 1 ? ",\n" : "\n";
      });
      sql += `);\n\n`;
    });
    if (edges.length > 0) {
      sql += `-- Foreign Keys\n`;
      edges.forEach((edge) => {
        sql += `ALTER TABLE "${edge.source}" ADD FOREIGN KEY ("${edge.sourceHandle || "id"}") REFERENCES "${edge.target}" ("${edge.targetHandle || "id"}");\n`;
      });
    }
    return sql;
  };

  const handleCopySQL = () => {
    navigator.clipboard.writeText(generateSQL());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const forceSave = async (currentValue) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    setIsSaving(true);
    try { await api.patch(`workspaces/${slug}/`, { schema_code: currentValue }); } 
    catch (err) {} 
    finally { setTimeout(() => setIsSaving(false), 600); }
  };

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => forceSave(editor.getValue()));
    editor.onDidFocusEditorText(handleEditorFocus);
    editor.onDidBlurEditorText(handleEditorBlur);
  };

  const handleTableClick = (nodeId) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (node) setCenter(node.position.x + 100, node.position.y + 100, { zoom: 1.2, duration: 800 });
  };

  const handleSidebarResize = (e) => {
    const startX = e.clientX;
    const startWidth = leftSidebarWidth;
    const onMouseMove = (moveEvent) => {
      setLeftSidebarWidth(Math.max(200, Math.min(startWidth + moveEvent.clientX - startX, 400)));
      localStorage.setItem('colab_sidebar_width', String(Math.max(200, Math.min(startWidth + moveEvent.clientX - startX, 400))));
    };
    const onMouseUp = () => { document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleEditorResize = (e) => {
    const startX = e.clientX;
    const startWidth = editorWidth;
    const onMouseMove = (moveEvent) => {
      setEditorWidth(Math.max(200, Math.min(startWidth + moveEvent.clientX - startX, 600)));
      localStorage.setItem('colab_editor_width', String(Math.max(200, Math.min(startWidth + moveEvent.clientX - startX, 600))));
    };
    const onMouseUp = () => { document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleImportSQL = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setCode(e.target.result);
      const { tables, relationships, error } = parsePostgreSQL(e.target.result);
      if (!error) updateCanvasWithSmartMerge(tables, relationships);
    };
    reader.readAsText(file);
    event.target.value = null;
  };

  return (
    <div className="w-screen h-screen bg-[#020e11] text-zinc-200 font-sans selection:bg-[#2dd4bf]/30 flex flex-col overflow-hidden">
      
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" aria-hidden="true" />

      <header className="h-14 border-b border-white/5 bg-[#020e11]/80 backdrop-blur-2xl flex items-center justify-between px-6 shrink-0 z-10 shadow-xl">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"><ArrowLeft size={18} /></button>          
          <div className="w-px h-6 bg-white/10"></div>
          <button onClick={() => setShowSidebar(!showSidebar)} className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors" title="Toggle Sidebar"><PanelLeft size={18} /></button>
          <button onClick={() => setShowEditor(!showEditor)} className="px-4 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-semibold rounded-full transition-colors text-zinc-300 flex items-center gap-2">
            <Command size={12} /> {showEditor ? "Maximize Diagram" : "Show Editor"}
          </button>
          <Link to={`/workspace/${slug}/docs`} className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-[#2dd4bf] transition-colors"><BookOpen size={14} /> <span className="text-xs font-medium">Documentation</span></Link>
          <span className="font-mono text-xs bg-[#2dd4bf]/10 text-[#2dd4bf] border border-[#2dd4bf]/20 px-3 py-1 rounded-full">{slug}</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-zinc-500">
          <label className="cursor-pointer flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors text-xs font-medium">
            <Download size={14} className="rotate-180" /> Import SQL
            <input type="file" accept=".sql" className="hidden" onChange={handleImportSQL} />
          </label>
          {isConnected ? <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 text-[#2dd4bf]"><Wifi size={12} /> Live</div> : <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400"><Wifi size={12} className="opacity-50" /> Offline</div>}
          <div className="w-px h-4 bg-white/10"></div>
          <button onClick={() => setShowExport(true)} className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/5 border border-white/5 text-zinc-300 hover:bg-white/10 transition-colors"><Download size={14} /> Export SQL</button>
          <div className="w-px h-4 bg-white/10"></div>
          {isSaving ? <div className="flex items-center gap-2 text-zinc-400"><span className="w-2 h-2 rounded-full bg-[#2dd4bf] animate-ping"></span> Syncing...</div> : <div className="flex items-center gap-2 text-zinc-500"><Cloud className="w-4 h-4" /> DB Stable</div>}
        </div>
      </header>

      <div className="w-full flex-1 flex overflow-hidden relative">
        
        {showSidebar && (
          <div style={{ width: leftSidebarWidth }} className="border-r border-white/5 flex flex-col bg-[#020e11]/90 backdrop-blur-xl shrink-0 h-full shadow-2xl z-40 relative">
            <div className="h-12 border-b border-white/5 flex items-center px-5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest"><Database size={14} className="text-[#2dd4bf] mr-3" /> Architecture Nodes<span className="ml-auto text-[10px] font-normal">{nodes.filter((n) => n.type === 'tableNode').length}</span></div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {nodes.filter((n) => n.type === 'tableNode').map((node) => (
                <button key={node.id} onClick={() => handleTableClick(node.id)} className="w-full text-left px-3 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-white/5 rounded-xl flex items-center gap-3 transition-colors"><Database size={14} className="text-zinc-600" /> <span className="truncate">{node.data.name}</span></button>
              ))}
            </div>

            <div className="w-full h-px bg-white/5 my-2 shrink-0"></div>

            <div onClick={() => setShowMembers(!showMembers)} className="h-12 flex items-center px-5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest cursor-pointer hover:bg-white/5 transition-colors shrink-0">
              <Users size={14} className="text-[#2dd4bf] mr-3" /> Personnel <span className="ml-auto text-[10px] font-normal">{members.length}</span>
            </div>

            {showMembers && (
              <div className="flex-1 overflow-y-auto p-3 space-y-1 min-h-[200px]">
                {members.map((member) => (
                  <div key={member.id} className="relative w-full px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 rounded-xl flex items-center justify-between group transition-colors">
                    <div className="flex items-center gap-3 truncate pr-2">
                      <div className="w-8 h-8 shrink-0 rounded-full bg-[#2dd4bf]/10 text-[#2dd4bf] border border-[#2dd4bf]/20 flex items-center justify-center text-xs font-bold uppercase shadow-inner">{(member.name || member.email).charAt(0)}</div>
                      <div className="flex flex-col truncate"><span className="truncate text-sm font-medium text-zinc-200">{member.name}</span><span className="truncate text-[10px] text-zinc-500">{member.email}</span></div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {member.role === 'owner' && <Shield size={14} className="text-[#2dd4bf]" title="Owner" />}
                      {member.role === 'viewer' && <Eye size={14} className="text-zinc-500" title="Viewer" />}
                      {member.role === 'editor' && <Edit2 size={14} className="text-blue-400" title="Editor" />}

                      {currentUserRole === 'owner' && user && member.email !== user.email && (
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveDropdown(activeDropdown === member.user ? null : member.user); }} className="p-1.5 rounded-md text-zinc-500 hover:bg-white/10 hover:text-white transition-all ml-1">
                          <MoreVertical size={14} />
                        </button>
                      )}
                    </div>

                    {activeDropdown === member.user && (
                      <div className="absolute right-8 top-8 w-40 bg-[#080808]/95 backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl py-2 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRoleChange(member.user, 'editor'); }} className="w-full text-left px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 flex items-center gap-3"><Edit2 size={14} className="text-blue-400" /> Make Editor</button>
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRoleChange(member.user, 'viewer'); }} className="w-full text-left px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 flex items-center gap-3"><Eye size={14} className="text-zinc-500" /> Make Viewer</button>
                        <div className="w-full h-px bg-white/5 my-1"></div>
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemoveMember(member.user); }} className="w-full text-left px-4 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 flex items-center gap-3"><Trash2 size={14} /> Purge Access</button>
                      </div>
                    )}
                  </div>
                ))}

                {currentUserRole === 'owner' && (
                  <button onClick={() => setShowAddMemberModal(true)} className="w-full mt-3 text-left px-4 py-3 text-xs font-medium text-[#2dd4bf] hover:bg-[#2dd4bf]/10 border border-dashed border-[#2dd4bf]/30 rounded-xl flex items-center gap-3 transition-colors">
                    <UserPlus size={14} /> Authorize New Personnel
                  </button>
                )}
              </div>
            )}
            <div onMouseDown={handleSidebarResize} className="absolute top-0 -right-1 w-2 h-full cursor-col-resize hover:bg-[#2dd4bf]/30 z-50 transition-colors" />
          </div>
        )}

        {activeDropdown && <div className="fixed inset-0 z-30" onClick={() => setActiveDropdown(null)} />}

        {showEditor && (
          <div style={{ width: editorWidth }} className="border-r border-white/5 flex flex-col bg-[#01080a] shrink-0 h-full shadow-2xl z-20 relative">
            <div className="h-12 border-b border-white/5 flex items-center justify-between px-5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              <span className="flex items-center gap-2 text-zinc-400"><Code size={12} /> Schema {isEditorLocked && <span className="ml-2 text-red-400 text-[10px] font-medium flex items-center gap-1">ðŸ”’ Locked</span>}</span>
            </div>
            <div className="flex-1 w-full overflow-hidden pt-3">
              <Editor height="100%" width="100%" theme="vs-dark" defaultLanguage="sql" value={code} onChange={handleCodeChange} onMount={handleEditorMount} options={{ fontSize: 13, minimap: { enabled: false }, wordWrap: "on", lineNumbers: "on", folding: true, padding: { top: 8, bottom: 8 }, readOnly: isEditorLocked || currentUserRole === 'viewer' }} />
            </div>
            <div onMouseDown={handleEditorResize} className="absolute top-0 -right-1 w-2 h-full cursor-col-resize hover:bg-[#2dd4bf]/30 z-30 transition-colors" />
          </div>
        )}

        <div className="flex-1 h-full relative" style={{ backgroundColor: 'transparent' }}>
          <div className="absolute inset-0 pointer-events-none opacity-[0.1] mix-blend-overlay z-0" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }} />

          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={handleNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeDrag={onNodeDrag} colorMode="dark" fitView maxZoom={1.5} minZoom={0.2} panActivationKeyCode="Alt" nodesDraggable={currentUserRole !== 'viewer'} nodesConnectable={currentUserRole !== 'viewer'}>
            <Background variant="dots" gap={24} size={2} color="rgba(45,212,191,0.15)" />
            <Controls className="fill-white text-black !bg-[#020e11] !border-white/10 !shadow-none [&>button]:border-b [&>button]:border-white/5 [&>button]:text-zinc-400 hover:[&>button]:bg-white/5 hover:[&>button]:text-white rounded-xl overflow-hidden" />
            <CanvasControls
              isChatOpen={isChatOpen}
              setIsChatOpen={setIsChatOpen}
              isInCall={isInCall}
              isMuted={isMuted}
              isSpeakerMuted={isSpeakerMuted}
              toggleCall={toggleVoiceCall}
              toggleMute={toggleMute}
              toggleSpeaker={toggleSpeaker}
            />
          </ReactFlow>

          <div className={`absolute top-4 right-4 bottom-24 w-80 bg-[#020e11]/95 backdrop-blur-3xl border border-white/10 rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] flex flex-col transition-all duration-500 ease-out transform ${isChatOpen ? 'translate-x-0 opacity-100' : 'translate-x-[120%] opacity-0 pointer-events-none'}`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <h3 className="font-serif text-lg text-white">Workspace Comms</h3>
              <button onClick={() => setIsChatOpen(false)} className="text-zinc-500 hover:text-white transition"><X size={16} /></button>
            </div>
            
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <MessageSquare className="w-8 h-8 text-zinc-700 mb-3" />
                  <p className="text-sm text-zinc-500">No communications yet. Start the broadcast.</p>
                </div>
              ) : (
                // âœ… FIXED: Use email to guarantee alignment, fallback to display name if email missing
                chatMessages.map((msg, idx) => {
                  const isMe = msg.email ? msg.email === user?.email : msg.user === currentDisplayName;
                  return (
                    <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1 px-1">{msg.user}</span>
                      <div className={`px-4 py-2.5 rounded-2xl max-w-[85%] text-sm ${isMe ? 'bg-[#2dd4bf]/20 text-[#2dd4bf] border border-[#2dd4bf]/20 rounded-br-sm' : 'bg-white/5 text-zinc-200 border border-white/5 rounded-bl-sm'}`}>
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={sendChatMessage} className="p-3 border-t border-white/5">
              <div className="relative flex items-center">
                <input 
                  type="text" 
                  value={chatInput} 
                  onChange={(e) => setChatInput(e.target.value)} 
                  placeholder="Transmit message..." 
                  className="w-full bg-white/5 border border-white/10 rounded-full pl-4 pr-12 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#2dd4bf]/50 focus:ring-1 focus:ring-[#2dd4bf]/50 transition-all"
                />
                <button type="submit" disabled={!chatInput.trim()} className="absolute right-1.5 w-8 h-8 flex items-center justify-center bg-[#2dd4bf] text-[#020e11] rounded-full disabled:opacity-50 hover:bg-[#14b8a6] transition-colors shadow-[0_0_10px_rgba(45,212,191,0.3)]">
                  <Send size={14} className="ml-0.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {showExport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
          <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[#080808] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="mb-6 flex justify-between items-center">
              <h3 className="font-serif text-2xl text-white flex items-center gap-3"><Download size={20} className="text-[#2dd4bf]" /> Export PostgreSQL</h3>
              <button onClick={() => setShowExport(false)} className="text-zinc-600 hover:text-white transition"><X size={20} /></button>
            </div>
            <div className="relative mb-8">
              <pre className="w-full h-80 overflow-auto rounded-xl border border-white/10 bg-white/[0.03] p-6 text-sm font-mono text-zinc-300">{generateSQL()}</pre>
              <button onClick={handleCopySQL} className="absolute top-4 right-4 flex items-center gap-2 rounded-full bg-[#34d399] px-4 py-2 text-xs font-bold text-[#022c22] transition hover:bg-[#10b981] shadow-[0_0_15px_rgba(52,211,153,0.2)]">
                {copied ? <><CheckCircle2 size={14} className="text-[#022c22]" /> Copied!</> : <><Copy size={14} /> Copy Code</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddMemberModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#080808] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="mb-6 flex justify-between items-center">
              <h3 className="font-serif text-2xl text-white flex items-center gap-3"><UserPlus size={24} className="text-[#2dd4bf]" /> Authorize Access</h3>
              <button onClick={() => setShowAddMemberModal(false)} className="text-zinc-600 hover:text-white transition"><X size={20} /></button>
            </div>
            <form onSubmit={handleInviteMember} className="space-y-5 mb-8">
              <div>
                <label className="block text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2">Architect Email</label>
                <input type="email" required value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} placeholder="colleague@example.com" className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3.5 text-sm font-medium text-white placeholder-zinc-600 outline-none transition focus:border-[#34d399]/50 focus:bg-white/[0.05]" />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2">Clearance Level</label>
                <select value={newMemberRole} onChange={(e) => setNewMemberRole(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0a0a0a] px-5 py-3.5 text-sm font-medium text-white outline-none transition focus:border-[#34d399]/50 appearance-none">
                  <option value="editor">Editor (Write Access)</option>
                  <option value="viewer">Viewer (Read Only)</option>
                </select>
              </div>
              <div className="flex justify-end gap-4 pt-4">
                <button type="button" onClick={() => setShowAddMemberModal(false)} className="text-sm font-medium text-zinc-500 hover:text-white transition">Cancel</button>
                <button type="submit" className="rounded-full bg-[#34d399] px-6 py-2.5 text-sm font-bold text-[#022c22] transition hover:bg-[#10b981] shadow-[0_0_15px_rgba(52,211,153,0.2)]">Grant Access</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WorkspaceEditor() {
  return (
    <ReactFlowProvider>
      <WorkspaceEditorContent />
    </ReactFlowProvider>
  );
}
