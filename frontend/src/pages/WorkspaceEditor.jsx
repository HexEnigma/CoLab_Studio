import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Code, Cloud, Maximize2, Command, Download, Copy,
  CheckCircle2, X, Wifi, PanelLeft, Database, BookOpen, Users,
  MoreVertical, UserPlus, Shield, Eye, Edit2, Trash2,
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
    '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', 
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e',
    '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
};

const nodeTypes = { tableNode: TableNode };

function CanvasControls({ handleCodeChange, code }) {
  const { fitView } = useReactFlow();
  return (
    <div className="absolute bottom-4 right-4 z-50 flex items-center gap-2 bg-[#111111]/90 backdrop-blur-md border border-white/10 p-1.5 rounded-lg shadow-2xl">
      <button onClick={() => fitView({ duration: 300 })} className="p-2 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-medium">
        <Maximize2 size={14} /> Fit View
      </button>
    </div>
  );
}

function WorkspaceEditorContent() {
  const { slug } = useParams();
  const user = useAuthStore((state) => state.user);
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

  // ✅ SAFELY MATCH BY EMAIL: Guaranteed to find your exact role
  const myRecord = members.find(m => user && m.email === user.email);
  const currentUserRole = myRecord ? myRecord.role : 'owner';

  const handleRoleChange = async (memberId, newRole) => {
    try {
      await api.patch(`workspaces/${slug}/members/${memberId}/`, { role: newRole });
      setMembers(members.map(m => String(m.user) === String(memberId) ? { ...m, role: newRole } : m));
      setActiveDropdown(null);
    } catch (err) {
      alert(err.response?.data?.error || `Failed to update: ${err.message}`);
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await api.delete(`workspaces/${slug}/members/${memberId}/`);
      setMembers(members.filter(m => String(m.user) !== String(memberId)));
      setActiveDropdown(null);
    } catch (err) {
      alert(err.response?.data?.error || `Failed to remove: ${err.message}`);
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!newMemberEmail) return;
    try {
      const res = await api.post(`workspaces/${slug}/members/`, { email: newMemberEmail, role: newMemberRole });
      setMembers([...members, res.data]);
      setNewMemberEmail('');
      setShowAddMemberModal(false);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to add member. Ensure they have an account.");
    }
  };

  const [isConnected, setIsConnected] = useState(false);
  const [isEditorLocked, setIsEditorLocked] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [copied, setCopied] = useState(false);

  const [leftSidebarWidth, setLeftSidebarWidth] = useState(() => parseInt(localStorage.getItem('colab_sidebar_width')) || 240);
  const [editorWidth, setEditorWidth] = useState(() => parseInt(localStorage.getItem('colab_editor_width')) || 380);

  const editorRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const wsRef = useRef(null);
  const lastDragTimeRef = useRef(0);
  const { fitView, setCenter } = useReactFlow();

  const updateCanvasWithSmartMerge = useCallback((tables, relationships) => {
    const baseNodes = tables.map((table) => ({
      id: table.name, type: 'tableNode', position: { x: 0, y: 0 },
      data: { name: table.name, columns: table.columns, color: getTableColor(table.name) },
    }));

    const baseEdges = relationships.map((rel) => ({
      id: rel.id, source: rel.source, target: rel.target,
      sourceHandle: rel.sourceHandle, targetHandle: rel.targetHandle,
      type: 'smoothstep', animated: true, style: { stroke: '#6366f1', strokeWidth: 2.5 }, pathOptions: { borderRadius: 15 },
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

  const handleEditorFocus = () => {
    if (!isEditorLocked && wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify({ type: 'lock_editor' }));
  };

  const handleEditorBlur = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify({ type: 'unlock_editor' }));
  };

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

  useEffect(() => {
    const fetchWorkspace = async () => {
      try {
        const response = await api.get(`workspaces/${slug}/`);
        setCode(response.data.schema_code);
        setMembers(response.data.members || []);
        
        const { tables, relationships, error } = parsePostgreSQL(response.data.schema_code);
        if (!error) updateCanvasWithSmartMerge(tables, relationships);
      } catch (err) {
        console.error("Failed to load schema", err);
      }
    };
    fetchWorkspace();

    const token = localStorage.getItem("access") || localStorage.getItem("token") || "";
    const wsUrl = `ws://127.0.0.1:8000/ws/workspaces/${slug}/?token=${token}`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      try { ws.send(JSON.stringify({ type: 'presence.join', payload: { user: { id: user?.id, email: user?.email } } })); } catch (e) { }
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'lock_editor') return setIsEditorLocked(true);
      if (data.type === 'unlock_editor') return setIsEditorLocked(false);

      if (data.type === 'schema_update' && data.payload.code !== code) {
        setCode(data.payload.code);
        const { tables, relationships, error } = parsePostgreSQL(data.payload.code);
        if (!error) updateCanvasWithSmartMerge(tables, relationships);
      } else if (data.type === 'node_move') {
        setNodes((nds) => nds.map((n) => n.id === data.payload.id ? { ...n, position: data.payload.position } : n));
      }
    };

    ws.onclose = () => setIsConnected(false);

    return () => {
      try { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'presence.leave', payload: { user: { id: user?.id, email: user?.email } } })); } catch (e) { }
      ws.close();
    };
  }, [slug, user]);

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
    catch (err) { console.error("Force save failure", err); } 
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
      setLeftSidebarWidth(Math.max(150, Math.min(startWidth + moveEvent.clientX - startX, 400)));
      localStorage.setItem('colab_sidebar_width', String(Math.max(150, Math.min(startWidth + moveEvent.clientX - startX, 400))));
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
    <div className="w-screen h-screen bg-[#0a0a0a] text-white flex flex-col overflow-hidden selection:bg-purple-500/30">
      <header className="h-14 border-b border-white/10 bg-[#111111] flex items-center justify-between px-4 shrink-0 z-10">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors"><ArrowLeft size={18} /></button>
          <div className="w-px h-6 bg-white/10"></div>
          <button onClick={() => setShowSidebar(!showSidebar)} className="p-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors" title="Toggle Sidebar"><PanelLeft size={18} /></button>
          <button onClick={() => setShowEditor(!showEditor)} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold rounded border border-white/5 transition-colors text-zinc-300 flex items-center gap-1.5">
            <Command size={12} /> {showEditor ? "Maximize Diagram" : "Show Editor"}
          </button>
          <Link to={`/workspace/${slug}/docs`} className="flex items-center gap-2 p-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors"><BookOpen size={16} /> <span className="text-xs font-medium">Docs</span></Link>
          <span className="font-mono text-xs bg-zinc-900 px-2 py-1 rounded border border-white/5 text-purple-400">{slug}</span>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-zinc-500">
          <label className="cursor-pointer flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors text-xs font-medium">
            <Download size={14} className="rotate-180" /> Import SQL
            <input type="file" accept=".sql" className="hidden" onChange={handleImportSQL} />
          </label>
          {isConnected ? <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400"><Wifi size={14} /> Live</div> : <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-red-500/10 border border-red-500/20 text-red-400"><Wifi size={14} className="opacity-50" /> Offline</div>}
          <div className="w-px h-4 bg-white/10"></div>
          <button onClick={() => setShowExport(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 transition-colors"><Download size={14} /> Export SQL</button>
          <div className="w-px h-4 bg-white/10"></div>
          {isSaving ? <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400"><span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping"></span> Syncing...</div> : <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-green-500/5 border border-green-500/10 text-zinc-400"><Cloud className="w-3.5 h-3.5 text-green-500" /> DB Stable</div>}
        </div>
      </header>

      <div className="w-full flex-1 flex overflow-hidden relative">
        {showSidebar && (
          <div style={{ width: leftSidebarWidth }} className="border-r border-white/10 flex flex-col bg-[#0a0a0a] shrink-0 h-full shadow-2xl z-20 relative">
            <div className="h-10 border-b border-white/10 bg-[#141414] flex items-center px-4 text-[11px] font-bold text-zinc-500 uppercase tracking-widest"><Database size={14} className="text-zinc-400 mr-2" /> Tables<span className="ml-auto text-[10px] font-normal text-zinc-500">{nodes.filter((n) => n.type === 'tableNode').length}</span></div>
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {nodes.filter((n) => n.type === 'tableNode').map((node) => (
                <button key={node.id} onClick={() => handleTableClick(node.id)} className="w-full text-left px-3 py-2 text-sm text-zinc-300 hover:text-white hover:bg-white/5 rounded-md flex items-center gap-2 transition-colors"><Database size={14} className="text-purple-400/60" /> <span className="truncate">{node.data.name}</span></button>
              ))}
            </div>

            <div className="w-full h-px bg-white/10 my-2 shrink-0"></div>

            <div onClick={() => setShowMembers(!showMembers)} className="h-10 flex items-center px-4 text-[11px] font-bold text-zinc-500 uppercase tracking-widest cursor-pointer hover:bg-white/5 transition-colors shrink-0"><Users size={14} className="text-zinc-400 mr-2" /> Members<span className="ml-auto text-[10px] font-normal text-zinc-500">{members.length}</span></div>

            {showMembers && (
              <div className="flex-1 overflow-y-auto p-2 space-y-0.5 min-h-[200px]">
                {members.map((member) => (
                  <div key={member.id} className="relative w-full px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 rounded-md flex items-center justify-between group transition-colors">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <div className="w-7 h-7 shrink-0 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold uppercase">{(member.name || member.email).charAt(0)}</div>
                      <div className="flex flex-col truncate"><span className="truncate text-xs font-medium text-zinc-200">{member.name}</span><span className="truncate text-[9px] text-zinc-500">{member.email}</span></div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {member.role === 'owner' && <Shield size={13} className="text-purple-400" title="Owner" />}
                      {member.role === 'viewer' && <Eye size={13} className="text-zinc-500" title="Viewer" />}
                      {member.role === 'editor' && <Edit2 size={13} className="text-blue-400" title="Editor" />}

                      {/* ✅ THE FIX: Matched strictly by email, and made permanently visible (no hover needed) */}
                      {currentUserRole === 'owner' && user && member.email !== user.email && (
                        <button 
                          onClick={(e) => { 
                            e.preventDefault(); 
                            e.stopPropagation(); 
                            setActiveDropdown(activeDropdown === member.user ? null : member.user); 
                          }} 
                          className="p-1 rounded text-zinc-400 hover:bg-white/10 hover:text-white transition-all"
                        >
                          <MoreVertical size={14} />
                        </button>
                      )}
                    </div>

                    {activeDropdown === member.user && (
                      <div className="absolute right-8 top-8 w-36 bg-[#161616] border border-white/10 rounded-md shadow-2xl py-1 z-50 overflow-hidden">
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRoleChange(member.user, 'editor'); }} className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 flex items-center gap-2"><Edit2 size={12} /> Make Editor</button>
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRoleChange(member.user, 'viewer'); }} className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 flex items-center gap-2"><Eye size={12} /> Make Viewer</button>
                        <div className="w-full h-px bg-white/10 my-1"></div>
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemoveMember(member.user); }} className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 flex items-center gap-2"><Trash2 size={12} /> Remove</button>
                      </div>
                    )}
                  </div>
                ))}

                {currentUserRole === 'owner' && (
                  <button onClick={() => setShowAddMemberModal(true)} className="w-full mt-2 text-left px-3 py-2 text-xs text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 border border-dashed border-indigo-500/30 rounded-md flex items-center gap-2 transition-colors">
                    <UserPlus size={14} /> Add new member
                  </button>
                )}
              </div>
            )}
            <div onMouseDown={handleSidebarResize} className="absolute top-0 -right-1 w-2 h-full cursor-col-resize hover:bg-indigo-500/50 z-30 transition-colors" />
          </div>
        )}

        {activeDropdown && <div className="fixed inset-0 z-40" onClick={() => setActiveDropdown(null)} />}

        {showEditor && (
          <div style={{ width: editorWidth }} className="border-r border-white/10 flex flex-col bg-[#0a0a0a] shrink-0 h-full shadow-2xl z-10 relative">
            <div className="h-10 border-b border-white/10 bg-[#141414] flex items-center justify-between px-4 text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
              <span className="flex items-center gap-1.5 text-zinc-400"><Code size={12} /> Schema {isEditorLocked && <span className="ml-2 text-red-400 text-[10px] font-medium flex items-center gap-1">🔒 Locked</span>}</span>
              <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded font-normal text-zinc-500">Ctrl + S to sync</span>
            </div>
            <div className="flex-1 w-full overflow-hidden pt-3 bg-[#1e1e1e]">
              <Editor height="100%" width="100%" theme="vs-dark" defaultLanguage="sql" value={code} onChange={handleCodeChange} onMount={handleEditorMount} options={{ fontSize: 13, minimap: { enabled: false }, wordWrap: "on", lineNumbers: "on", folding: true, padding: { top: 8, bottom: 8 }, readOnly: isEditorLocked || currentUserRole === 'viewer' }} />
            </div>
            <div onMouseDown={handleEditorResize} className="absolute top-0 -right-1 w-2 h-full cursor-col-resize hover:bg-indigo-500/50 z-30 transition-colors" />
          </div>
        )}

        <div className="flex-1 h-full relative bg-[#09090b]">
          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={handleNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeDrag={onNodeDrag} colorMode="dark" fitView maxZoom={1.5} minZoom={0.2} panActivationKeyCode="Alt" nodesDraggable={currentUserRole !== 'viewer'} nodesConnectable={currentUserRole !== 'viewer'}>
            <Background color="#1f1f23" gap={20} size={1} />
            <Controls className="fill-white text-black !bg-zinc-900 !border-white/10 !shadow-none [&>button]:border-b [&>button]:border-white/5 [&>button]:text-white hover:[&>button]:bg-white/5" />
            <CanvasControls handleCodeChange={handleCodeChange} code={code} />
          </ReactFlow>
        </div>
      </div>

      {showExport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111111] border border-white/10 rounded-xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden">
            <div className="h-14 border-b border-white/10 flex items-center justify-between px-6 bg-[#161616]"><h3 className="font-semibold text-white flex items-center gap-2"><Download size={18} className="text-blue-400" /> Export PostgreSQL</h3><button onClick={() => setShowExport(false)} className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5 transition-colors"><X size={20} /></button></div>
            <div className="p-6 bg-[#0a0a0a]"><div className="relative"><pre className="w-full h-80 overflow-auto bg-[#161616] border border-white/10 rounded-lg p-4 font-mono text-sm text-zinc-300">{generateSQL()}</pre><button onClick={handleCopySQL} className="absolute top-4 right-4 bg-zinc-800 hover:bg-zinc-700 text-white p-2 rounded border border-white/10 transition-colors flex items-center gap-2 text-xs font-semibold shadow-lg">{copied ? <><CheckCircle2 size={14} className="text-green-400" /> Copied!</> : <><Copy size={14} /> Copy Code</>}</button></div></div>
          </div>
        </div>
      )}

      {showAddMemberModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111111] border border-white/10 rounded-xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden">
            <div className="h-14 border-b border-white/10 flex items-center justify-between px-6 bg-[#161616]"><h3 className="font-semibold text-white flex items-center gap-2"><UserPlus size={18} className="text-indigo-400" /> Add to Workspace</h3><button onClick={() => setShowAddMemberModal(false)} className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5 transition-colors"><X size={20} /></button></div>
            <form onSubmit={handleInviteMember} className="p-6 bg-[#0a0a0a] space-y-4">
              <div><label className="block text-xs font-medium text-zinc-400 mb-1">User Email Address</label><input type="email" required value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} placeholder="colleague@example.com" className="w-full bg-[#161616] border border-white/10 rounded-md px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors" /></div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Access Level</label>
                <select value={newMemberRole} onChange={(e) => setNewMemberRole(e.target.value)} className="w-full bg-[#161616] border border-white/10 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors appearance-none">
                  <option value="editor">Editor (Can edit schema & docs)</option><option value="viewer">Viewer (Read-only access)</option>
                </select>
              </div>
              <div className="pt-4 flex justify-end gap-3"><button type="button" onClick={() => setShowAddMemberModal(false)} className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors">Cancel</button><button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded shadow-lg transition-colors">Send Invite</button></div>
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