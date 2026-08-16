import { useState, useEffect } from "react";
import api from "../services/api";

export function useWorkspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [isCreating, setIsCreating] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchWorkspaces = async () => {
      try {
        const response = await api.get("workspaces/");
        if (isMounted) {
          setWorkspaces(response.data);
          setError(""); 
        }
      } catch (err) {
        console.error("Workspace fetch error:", err);
        if (isMounted) {
          setError("Failed to load workspaces. Is the Django server running?");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchWorkspaces();

    return () => {
      isMounted = false;
    };
  }, []);

  const createWorkspace = async (e) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    try {
      setIsCreating(true);
      setError("");
      const response = await api.post("workspaces/", {
        name: newWorkspaceName,
      });
      setWorkspaces([response.data, ...workspaces]);
      setNewWorkspaceName("");
    } catch (err) {
      console.error("Workspace creation error:", err);
      setError("Failed to create workspace.");
    } finally {
      setIsCreating(false);
    }
  };

  // ✅ NEW: Delete Workspace Logic
  const deleteWorkspace = async (slug) => {
    try {
      await api.delete(`workspaces/${slug}/`);
      setWorkspaces((prev) => prev.filter((ws) => ws.slug !== slug));
    } catch (err) {
      console.error("Failed to delete workspace:", err);
      throw err;
    }
  };

  // ✅ NEW: Rename Workspace Logic
  const renameWorkspace = async (slug, newName) => {
    try {
      const response = await api.patch(`workspaces/${slug}/`, { name: newName });
      setWorkspaces((prev) => 
        prev.map((ws) => (ws.slug === slug ? { ...ws, name: response.data.name } : ws))
      );
    } catch (err) {
      console.error("Failed to rename workspace:", err);
      throw err;
    }
  };

  return {
    workspaces,
    isLoading,
    error,
    newWorkspaceName,
    setNewWorkspaceName,
    isCreating,
    createWorkspace,
    deleteWorkspace,
    renameWorkspace,
  };
}