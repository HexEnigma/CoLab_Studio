import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

export default function WorkspaceDocumentation() {
  const { id } = useParams();
  const [doc, setDoc] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchDoc = async () => {
      try {
        const res = await api.get(`workspaces/${id}/`);
        if (!mounted) return;
        setDoc(res.data.documentation || "");
      } catch (e) {
        console.warn("Failed to load workspace documentation", e);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchDoc();
    return () => (mounted = false);
  }, [id]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-purple-500/30">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-6xl mx-auto px-8 py-12">
          <div className="mb-6">
            <h1 className="text-2xl font-bold">Workspace Documentation</h1>
            <p className="text-zinc-400 mt-2">Editable docs and notes for this workspace.</p>
          </div>

          {loading ? (
            <div className="text-zinc-400">Loading...</div>
          ) : (
            <div className="prose max-w-none text-zinc-200">
              {doc ? (
                <div dangerouslySetInnerHTML={{ __html: doc }} />
              ) : (
                <div className="text-zinc-500">No documentation yet. Use the editor to add notes.</div>
              )}
            </div>
          )}

          <div className="mt-8">
            <Link to={`/workspace/${id}`} className="text-purple-400 hover:underline">Back to editor</Link>
          </div>
        </main>
      </div>
    </div>
  );
}
