import { BrowserRouter, Routes, Route } from "react-router-dom";

import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import WorkspaceEditor from "./pages/WorkspaceEditor";
import WorkspaceDocumentation from "./pages/WorkspaceDocumentation"; 
import Workspaces from "./pages/Workspaces";
import Activity from "./pages/Activity";
import Settings from "./pages/Settings";

import ProtectedRoute from "./routes/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />

        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/workspaces" element={<ProtectedRoute><Workspaces /></ProtectedRoute>} />
        <Route path="/activity" element={<ProtectedRoute><Activity /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

        <Route path="/workspace/:slug" element={<ProtectedRoute><WorkspaceEditor /></ProtectedRoute>} />
        <Route path="/workspace/:slug/docs" element={<ProtectedRoute><WorkspaceDocumentation /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;