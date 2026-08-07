import { Handle, Position } from "@xyflow/react";
import { Key } from "lucide-react";

export default function TableNode({ data }) {
  // Use data.name for table header (new structure provides name)
  // Fallback to data.label for backward compatibility if needed
  const tableName = data.name || data.label || "Table";

  // Use data.columns array; fallback to empty array
  const columns = data.columns || [];

  return (
    <div className="bg-[#111111] border border-white/10 rounded-lg shadow-2xl w-64 font-mono text-sm overflow-hidden">
      {/* Table Header */}
      <div className="bg-gradient-to-r from-purple-900/50 to-[#111111] border-b border-white/10 px-3 py-2 font-bold text-zinc-100 flex justify-between items-center">
        <span>{tableName}</span>
      </div>

      {/* Table Fields */}
      <div className="p-1 flex flex-col">
        {columns.map((column, idx) => (
          <div
            key={idx}
            className="relative group flex justify-between items-center text-zinc-400 px-2 py-1.5 hover:bg-white/5 rounded transition-colors"
          >
            {/* Left Handle (For incoming relationships) */}
            <Handle
              type="target"
              position={Position.Left}
              id={column.name} // CRITICAL: Must match column name (no suffix)
              className="!w-2 !h-2 !bg-purple-500 !border-none opacity-0 group-hover:opacity-100 transition-opacity"
            />

            <div className="flex items-center gap-2">
              {column.isPrimary && <Key size={12} className="text-yellow-500" />}
              <span
                className={column.isPrimary ? "text-zinc-200 font-semibold" : ""}
              >
                {column.name}
              </span>
            </div>

            <span className="text-purple-400/70 text-xs">{column.type}</span>

            {/* Right Handle (For outgoing relationships) */}
            <Handle
              type="source"
              position={Position.Right}
              id={column.name} // CRITICAL: Must match column name (no suffix)
              className="!w-2 !h-2 !bg-purple-500 !border-none opacity-0 group-hover:opacity-100 transition-opacity"
            />
          </div>
        ))}
      </div>
    </div>
  );
}