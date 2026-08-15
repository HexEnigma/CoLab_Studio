import colabLogo from "../assets/colab-logo.png";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../services/api";

// Zustand Store (Part 2)
import { useAuthStore } from "../store/authStore";

import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
} from "lucide-react";

export default function Login() {
  const navigate = useNavigate();

  const login = useAuthStore((state) => state.login);

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post("auth/token/", {
  email: formData.email,
  password: formData.password,
});

      login({ ...response.data, user: { email: formData.email } });

      navigate("/dashboard");
    } catch (err) {
      if (err.response) {
        setError(
          err.response.data.detail ||
            "Invalid email or password."
        );
      } else {
        setError("Server is not responding.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06060a] flex">

      {/* Left Visual Panel */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="hidden md:flex w-1/2 relative items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-900 to-purple-900 p-12 overflow-hidden"
      >
        <div className="absolute inset-0 opacity-60 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-indigo-800 via-purple-900 to-transparent" />

        <div className="relative z-10 max-w-lg text-white">
          <div className="flex items-center gap-4 mb-8">
            <img src={colabLogo} alt="CoLab Studio" className="w-24 h-24 md:w-24 md:h-24 object-contain" />
            <div>
              <div className="text-sm text-purple-200 font-semibold">CoLab Studio</div>
            </div>
          </div>

          <h2 className="text-4xl font-extrabold leading-tight mb-4">Build Together.
            <span className="block text-indigo-200">Create Smarter.</span>
          </h2>

          <p className="text-gray-200/90 mb-8">One collaborative workspace for your team's ideas, designs and projects.</p>

          <div className="mt-8 p-4 rounded-xl bg-white/5 border border-white/5 shadow-lg">
            <p className="text-sm text-gray-200">Where ideas become shared experiences.</p>
          </div>
        </div>

        {/* Decorative floating cards */}
        <div className="absolute right-12 top-20 w-52 h-32 rounded-2xl bg-gradient-to-r from-white/6 to-white/3 blur-sm shadow-2xl transform rotate-6 animate-[float_6s_ease-in-out_infinite]" />
        <div className="absolute left-16 bottom-24 w-40 h-24 rounded-2xl bg-white/4 blur-sm shadow-xl transform -rotate-3 animate-[float_8s_ease-in-out_infinite]" />
        <div className="absolute -right-20 -bottom-20 w-72 h-72 rounded-full bg-purple-600/20 blur-3xl" />
      </motion.div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-xl"
        >
          <div className="rounded-3xl border border-white/6 bg-gradient-to-br from-[#0f1220]/60 to-[#0b0b12]/60 backdrop-blur-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                  <img src={colabLogo} alt="CoLab Studio" className="w-12 h-12 md:w-14 md:h-14 object-contain" />
                <div>
                  <div className="text-lg font-semibold text-white">CoLab Studio</div>
                </div>
              </div>
                <div className="text-sm">
                  <Link to="/" className="text-white/80 hover:text-white">← Back to CoLab Studio</Link>
                </div>
            </div>

            <h1 className="text-3xl font-bold text-white">Welcome back</h1>
            <p className="text-gray-400 mt-2 mb-6">Sign in to continue collaborating with your team.</p>

            {error && (
              <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-sm text-gray-300">Email</label>
                <div className="mt-2 flex items-center rounded-xl border border-white/6 bg-[#0f1116] px-4">
                  <Mail size={18} className="text-purple-400" />
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="you@company.com"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-transparent py-3 px-3 text-white outline-none placeholder:text-gray-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-300">Password</label>
                <div className="mt-2 flex items-center rounded-xl border border-white/6 bg-[#0f1116] px-4">
                  <Lock size={18} className="text-purple-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full bg-transparent py-3 px-3 text-white outline-none placeholder:text-gray-500"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-gray-400 hover:text-white transition">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-gray-400">
                  <input type="checkbox" className="accent-purple-600" />
                  Remember me
                </label>
                <span className="text-purple-300" title="Password reset is not configured yet">Password reset coming soon</span>
              </div>

              <motion.button whileTap={{ scale: 0.98 }} whileHover={{ scale: 1.02 }} disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-3 font-semibold text-white shadow-lg transition">
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <hr className="flex-1 border-white/6" />
              <div className="text-sm text-gray-400">Or continue with</div>
              <hr className="flex-1 border-white/6" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button type="button" disabled title="Google sign-in needs OAuth configuration" className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-3 text-sm font-medium text-slate-400 opacity-70 cursor-not-allowed"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-900">G</span>Google</button>
              <button type="button" disabled title="Facebook sign-in needs OAuth configuration" className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-3 text-sm font-medium text-slate-400 opacity-70 cursor-not-allowed"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877f2] text-xs font-bold text-white">f</span>Facebook</button>
            </div>
            <p className="mt-3 text-center text-xs text-gray-500">Google and Facebook sign-in will be available after OAuth setup.</p>

            <p className="mt-6 text-center text-gray-400">Don't have an account? <Link to="/register" className="font-semibold text-purple-400 hover:text-purple-300">Sign up</Link></p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
