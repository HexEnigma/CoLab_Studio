import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Code,
  Cloud,
  Maximize2,
  RefreshCw,
  Command,
  Download,
  Copy,
  CheckCircle2,
  X,
  Wifi,
} from "lucide-react";
import Editor from "@monaco-editor/react";
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  addEdge,
  useReactFlow,
  Panel,
  ReactFlowProvider,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import api from "../services/api";
import TableNode from "../components/TableNode";
import { parsePostgreSQL } from '../utils/schemaParser';
import { getLayoutedElements } from '../utils/layoutUtils';
import { useAuthStore } from '../store/authStore';

const nodeTypes = {
  tableNode: TableNode,
};

function CanvasControls({ handleCodeChange, code }) {
  const { fitView } = useReactFlow();
  const handleRecalculate = () => {
    handleCodeChange(code);
    setTimeout(() => fitView({ duration: 400 }), 50);
  };
  return (
    <div className="absolute bottom-4 right-4 z-50 flex items-center gap-2 bg-[#111111]/90 backdrop-blur-md border border-white/10 p-1.5 rounded-lg shadow-2xl">
      <button
        onClick={() => fitView({ duration: 300 })}
        className="p-2 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-medium"
      >
        <Maximize2 size={14} /> Fit View
      </button>
      <div className="w-px h-4 bg-white/10"></div>
      <button
        onClick={handleRecalculate}
        className="p-2 hover:bg-white/10 rounded text-zinc-400 hover:text-purple-400 transition-colors flex items-center gap-1.5 text-xs font-medium"
      >
        <RefreshCw size={14} /> Reset Layout
      </button>
    </div>
  );
}

function WorkspaceEditorContent() {
  const { slug } = useParams();
  const [code, setCode] = useState("");
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [isSaving, setIsSaving] = useState(false);
  const [showEditor, setShowEditor] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [isEditorLocked, setIsEditorLocked] = useState(false); // <-- NEW

  const [showExport, setShowExport] = useState(false);
  const [copied, setCopied] = useState(false);

  const editorRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const wsRef = useRef(null);
  const lastDragTimeRef = useRef(0);

  const { fitView } = useReactFlow();
  const user = useAuthStore((state) => state.user);

  // ------------------------------------------------------------------
  // Smart merge: layout new positions but keep manual positions for existing nodes
  // ------------------------------------------------------------------
  const updateCanvasWithSmartMerge = (tables, relationships) => {
    const baseNodes = tables.map((table) => ({
      id: table.name,
      type: 'tableNode',
      position: { x: 0, y: 0 },
      data: {
        name: table.name,
        columns: table.columns,
      },
    }));

    const baseEdges = relationships.map((rel) => ({
      id: rel.id,
      source: rel.source,
      target: rel.target,
      sourceHandle: rel.sourceHandle,
      targetHandle: rel.targetHandle,
      type: 'smoothstep',
      animated: true,
      style: { stroke: '#6366f1', strokeWidth: 2.5 },
    }));

    const { nodes: idealNodes, edges: newEdges } = getLayoutedElements(
      baseNodes,
      baseEdges,
      'LR'
    );

    setNodes((currentNodes) => {
      return idealNodes.map((idealNode) => {
        const existingNode = currentNodes.find((n) => n.id === idealNode.id);
        if (existingNode) {
          return {
            ...idealNode,
            position: existingNode.position,
          };
        }
        return idealNode;
      });
    });

    setEdges(newEdges);
  };

  // ------------------------------------------------------------------
  // Reset Layout – forces Dagre layout and broadcasts the new grid
  // ------------------------------------------------------------------
  const onResetLayout = useCallback(() => {
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
      nodes,
      edges,
      'LR'
    );

    setNodes([...layoutedNodes]);
    setEdges([...layoutedEdges]);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'layout_reset',
        payload: layoutedNodes.map(n => ({ id: n.id, position: n.position }))
      }));
    }

    setTimeout(() => fitView({ duration: 800, padding: 0.2 }), 50);
  }, [nodes, edges, setNodes, setEdges, fitView]);

  // ------------------------------------------------------------------
  // Broadcast individual node drags (Throttled)
  // ------------------------------------------------------------------
  const onNodeDrag = (event, node) => {
    const now = Date.now();
    
    if (now - lastDragTimeRef.current < 50) return;
    
    lastDragTimeRef.current = now;

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'node_move',
        payload: {
          id: node.id,
          position: node.position
        }
      }));
    }
  };

  // ------------------------------------------------------------------
  // Editor focus/blur handlers for locking
  // ------------------------------------------------------------------
  const handleEditorFocus = () => {
    if (!isEditorLocked && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'lock_editor' }));
    }
  };

  const handleEditorBlur = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'unlock_editor' }));
    }
  };

  // ------------------------------------------------------------------
  // 1. Emitting: Local user types in Monaco
  // ------------------------------------------------------------------
  const handleCodeChange = (newCode) => {
    setCode(newCode);

    const { tables, relationships, error } = parsePostgreSQL(newCode);
    if (!error) {
      updateCanvasWithSmartMerge(tables, relationships);
    } else {
      console.warn("SQL Parsing paused:", error);
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'schema_update',
        payload: {
          code: newCode
        }
      }));
    }

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    setIsSaving(true);
    saveTimeoutRef.current = setTimeout(() => {
      forceSave(newCode);
    }, 1200);
  };

  // ------------------------------------------------------------------
  // 2. Receiving: Peer sends WebSocket messages
  // ------------------------------------------------------------------
  useEffect(() => {
    const fetchWorkspace = async () => {
      try {
        const response = await api.get(`workspaces/${slug}/`);
        setCode(response.data.schema_code);
        const { tables, relationships, error } = parsePostgreSQL(response.data.schema_code);
        if (!error) {
          updateCanvasWithSmartMerge(tables, relationships);
        }
      } catch (err) {
        console.error("Failed to load schema", err);
      }
    };
    fetchWorkspace();

    const wsUrl = `ws://localhost:8000/ws/workspaces/${slug}/`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      console.log("WebSocket connected");
      // announce presence
      try {
        ws.send(JSON.stringify({ type: 'presence.join', payload: { user: { id: user?.id, email: user?.email } } }));
      } catch (e) {
        console.warn('Presence announce failed', e);
      }
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      // Handle lock/unlock messages
      if (data.type === 'lock_editor') {
        setIsEditorLocked(true);
        return;
      } else if (data.type === 'unlock_editor') {
        setIsEditorLocked(false);
        return;
      }

      switch (data.type) {
        case 'schema_update': {
          const incomingCode = data.payload.code;
          if (incomingCode !== code) {
            setCode(incomingCode);
            const { tables, relationships, error } = parsePostgreSQL(incomingCode);
            if (!error) {
              updateCanvasWithSmartMerge(tables, relationships);
            }
          }
          break;
        }

        case 'node_move': {
          setNodes((currentNodes) =>
            currentNodes.map((node) => {
              if (node.id === data.payload.id) {
                return { ...node, position: data.payload.position };
              }
              return node;
            })
          );
          break;
        }

        case 'layout_reset': {
          setNodes((currentNodes) =>
            currentNodes.map((node) => {
              const newPos = data.payload.find((p) => p.id === node.id);
              if (newPos) {
                return { ...node, position: newPos.position };
              }
              return node;
            })
          );
          setTimeout(() => fitView({ duration: 800, padding: 0.2 }), 50);
          break;
        }

        default:
          console.warn('Unknown WebSocket message type:', data.type);
      }
    };

    ws.onclose = () => setIsConnected(false);

    return () => {
      // try to announce leave before closing
      try {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'presence.leave', payload: { user: { id: user?.id, email: user?.email } } }));
        }
      } catch (e) {
        // ignore
      }
      ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // ------------------------------------------------------------------
  // Original helper functions (unchanged)
  // ------------------------------------------------------------------
  const onConnect = (params) => setEdges((eds) => addEdge(params, eds));

  const generateSQL = () => {
    let sql = `-- Generated by CoLab Studio\n-- Dialect: PostgreSQL\n\n`;
    nodes.forEach((node) => {
      sql += `CREATE TABLE "${node.id}" (\n`;
      const columns = node.data.columns || [];
      columns.forEach((column, index) => {
        const isPk = column.isPrimary || false;
        const colType = column.type || 'varchar';
        sql += `  "${column.name}" ${colType.toUpperCase()}${isPk ? " PRIMARY KEY" : ""}`;
        if (index < columns.length - 1) sql += ",\n";
        else sql += "\n";
      });
      sql += `);\n\n`;
    });
    if (edges.length > 0) {
      sql += `-- Foreign Keys\n`;
      edges.forEach((edge) => {
        const sourceField = edge.sourceHandle || "id";
        const targetField = edge.targetHandle || "id";
        sql += `ALTER TABLE "${edge.source}" ADD FOREIGN KEY ("${sourceField}") REFERENCES "${edge.target}" ("${targetField}");\n`;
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
    try {
      await api.patch(`workspaces/${slug}/`, { schema_code: currentValue });
    } catch (err) {
      console.error("Force save failure", err);
    } finally {
      setTimeout(() => setIsSaving(false), 600);
    }
  };

  const handleEditorChange = (value) => {
    handleCodeChange(value);
  };

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor;
    // Add Ctrl+S command
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      const currentValue = editor.getValue();
      forceSave(currentValue);
    });
    // Attach focus/blur listeners
    editor.onDidFocusEditorText(handleEditorFocus);
    editor.onDidBlurEditorText(handleEditorBlur);
  };

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------
  const navigate = useNavigate();

  const handleBack = (e) => {
    // Prefer internal history when the referrer is same-origin, otherwise safe fallback to /dashboard
    try {
      const prev = document.referrer;
      if (prev && prev.startsWith(window.location.origin)) {
        navigate(-1);
        return;
      }
    } catch (err) {
      // ignore and fallback
    }
    navigate('/dashboard');
  };

  return (
    <div className="w-screen h-screen bg-[#0a0a0a] text-white flex flex-col overflow-hidden selection:bg-purple-500/30">
      {/* Header */}
      <header className="h-14 border-b border-white/10 bg-[#111111] flex items-center justify-between px-4 shrink-0 z-10">
        <div className="flex items-center gap-4">
          <button
            onClick={handleBack}
            className="p-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors"
            aria-label="Back to dashboard"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="w-px h-6 bg-white/10"></div>
          <button
            onClick={() => setShowEditor(!showEditor)}
            className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold rounded border border-white/5 transition-colors text-zinc-300 flex items-center gap-1.5"
          >
            <Command size={12} />{" "}
            {showEditor ? "Maximize Diagram" : "Show Editor"}
          </button>
          <span className="font-mono text-xs bg-zinc-900 px-2 py-1 rounded border border-white/5 text-purple-400">
            {slug}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-zinc-500">
          {isConnected ? (
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400"
              title="Connected to Collab Server"
            >
              <Wifi size={14} /> Live
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-red-500/10 border border-red-500/20 text-red-400">
              <Wifi size={14} className="opacity-50" /> Offline
            </div>
          )}

          <div className="w-px h-4 bg-white/10"></div>

          <button
            onClick={() => setShowExport(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 transition-colors"
          >
            <Download size={14} /> Export SQL
          </button>

          <div className="w-px h-4 bg-white/10"></div>

          {isSaving ? (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping"></span>{" "}
              Syncing...
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-green-500/5 border border-green-500/10 text-zinc-400">
              <Cloud className="w-3.5 h-3.5 text-green-500" /> DB Stable
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="w-full flex-1 flex overflow-hidden relative">
        {showEditor && (
          <div className="w-[380px] border-r border-white/10 flex flex-col bg-[#0a0a0a] shrink-0 h-full shadow-2xl z-10">
            <div className="h-10 border-b border-white/10 bg-[#141414] flex items-center justify-between px-4 text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
              <span className="flex items-center gap-1.5 text-zinc-400">
                <Code size={12} /> Schema
                {isEditorLocked && (
                  <span className="ml-2 text-red-400 text-[10px] font-medium flex items-center gap-1">
                    🔒 Locked
                  </span>
                )}
              </span>
              <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded font-normal text-zinc-500">
                Ctrl + S to sync
              </span>
            </div>
            <div className="flex-1 w-full overflow-hidden pt-3 bg-[#1e1e1e]">
              <Editor
                height="100%"
                width="100%"
                theme="vs-dark"
                defaultLanguage="sql"
                value={code}
                onChange={handleEditorChange}
                onMount={handleEditorMount}
                options={{
                  fontSize: 13,
                  minimap: { enabled: false },
                  wordWrap: "on",
                  lineNumbers: "on",
                  folding: true,
                  padding: { top: 8, bottom: 8 },
                  readOnly: isEditorLocked, // <-- NEW
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 h-full relative bg-[#09090b]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeDrag={onNodeDrag}
            colorMode="dark"
            fitView
            maxZoom={1.5}
            minZoom={0.2}
            panActivationKeyCode="Alt"
          >
            <Background color="#1f1f23" gap={20} size={1} />
            <Controls className="fill-white text-black !bg-zinc-900 !border-white/10 !shadow-none [&>button]:border-b [&>button]:border-white/5 [&>button]:text-white hover:[&>button]:bg-white/5" />
            
            <Panel position="top-right">
              <button
                onClick={onResetLayout}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded shadow-md transition-colors text-sm font-medium"
              >
                Reset Layout
              </button>
            </Panel>

            <CanvasControls handleCodeChange={handleCodeChange} code={code} />
          </ReactFlow>
        </div>
      </div>

      {/* SQL Export Modal Overlay */}
      {showExport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111111] border border-white/10 rounded-xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden">
            <div className="h-14 border-b border-white/10 flex items-center justify-between px-6 bg-[#161616]">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Download size={18} className="text-blue-400" /> Export
                PostgreSQL
              </h3>
              <button
                onClick={() => setShowExport(false)}
                className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 bg-[#0a0a0a]">
              <div className="relative">
                <pre className="w-full h-80 overflow-auto bg-[#161616] border border-white/10 rounded-lg p-4 font-mono text-sm text-zinc-300">
                  {generateSQL()}
                </pre>
                <button
                  onClick={handleCopySQL}
                  className="absolute top-4 right-4 bg-zinc-800 hover:bg-zinc-700 text-white p-2 rounded border border-white/10 transition-colors flex items-center gap-2 text-xs font-semibold shadow-lg"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 size={14} className="text-green-400" />{" "}
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copy Code
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// Wrapper component to provide ReactFlow context
// ------------------------------------------------------------------
export default function WorkspaceEditor() {
  return (
    <ReactFlowProvider>
      <WorkspaceEditorContent />
    </ReactFlowProvider>
  );
}