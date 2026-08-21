import { Handle, Position } from "@xyflow/react";
import { Key } from "lucide-react";

export default function TableNode({ data }) {
  const tableName = data.name || data.label || "Table";
  const columns = data.columns || [];
  
  // Use the dynamic color passed from the editor, fallback to teal
  const headerColor = data.color || '#0d9488'; 

  return (
    <div className="bg-[#020e11]/90 backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] w-64 font-mono text-sm overflow-hidden transition-all hover:border-[#2dd4bf]/40 hover:shadow-[0_10px_40px_-10px_rgba(45,212,191,0.15)]">
      
      {/* Table Header with dynamic cinematic glow */}
      <div 
        className="px-4 py-3 font-bold text-white flex justify-between items-center border-b border-white/10"
        style={{ background: `linear-gradient(to right, ${headerColor}40, transparent)` }}
      >
        <span className="tracking-wide drop-shadow-md">{tableName}</span>
      </div>

      {/* Table Fields */}
      <div className="p-1.5 flex flex-col">
        {columns.map((column, idx) => (
          <div
            key={idx}
            className="relative group flex justify-between items-center text-zinc-400 px-2.5 py-1.5 hover:bg-white/[0.04] rounded-lg transition-colors"
          >
            {/* Left Handle (Incoming) */}
            <Handle
              type="target"
              position={Position.Left}
              id={column.name}
              className="!w-2.5 !h-2.5 !bg-[#2dd4bf] !border-none !shadow-[0_0_8px_rgba(45,212,191,0.8)] opacity-0 group-hover:opacity-100 transition-all -ml-1"
            />

            <div className="flex items-center gap-2">
              {column.isPrimary && <Key size={12} className="text-[#34d399] drop-shadow-[0_0_5px_rgba(52,211,153,0.8)]" />}
              <span className={column.isPrimary ? "text-zinc-200 font-semibold" : ""}>
                {column.name}
              </span>
            </div>

            <span className="text-[#2dd4bf]/60 text-xs font-medium">{column.type}</span>

            {/* Right Handle (Outgoing) */}
            <Handle
              type="source"
              position={Position.Right}
              id={column.name}
              className="!w-2.5 !h-2.5 !bg-[#2dd4bf] !border-none !shadow-[0_0_8px_rgba(45,212,191,0.8)] opacity-0 group-hover:opacity-100 transition-all -mr-1"
            />
          </div>
        ))}
      </div>
    </div>
  );
}