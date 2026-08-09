import { BrowserRouter, Routes, Route } from "react-router-dom";

import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import WorkspaceEditor from "./pages/WorkspaceEditor";
import WorkspaceDocumentation from "./pages/WorkspaceDocumentation"; // <-- Added import

import ProtectedRoute from "./routes/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/workspace/:slug"
          element={
            <ProtectedRoute>
              <WorkspaceEditor />
            </ProtectedRoute>
          }
        />

        {/* THE MISSING ROUTE: Workspace Documentation */}
        <Route
          path="/workspace/:slug/docs"
          element={
            <ProtectedRoute>
              <WorkspaceDocumentation />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;