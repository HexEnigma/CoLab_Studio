import colabLogo from "../assets/colab-logo.png";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuthStore } from "../store/authStore";
import { Eye, EyeOff, Mail, Lock, ArrowRight, Loader2, X, CheckCircle2 } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({ email: "", password: "" });

  // Recovery Modal States
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetError, setResetError] = useState("");
  const [isTransmitting, setIsTransmitting] = useState(false);
  
  const [resetData, setResetData] = useState({
    email: "",
    code: "",
    newPassword: "",
    confirmPassword: ""
  });

  const handleChange = (e) => setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleResetChange = (e) => setResetData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post("auth/token/", formData);
      login({ ...response.data, user: { email: formData.email } });
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Request Code
  const handleRequestCode = async (e) => {
    e.preventDefault();
    setResetError("");
    setIsTransmitting(true);
    try {
      await api.post("auth/password-reset/", { email: resetData.email });
      setResetStep(2);
    } catch (err) {
      setResetError(err.response?.data?.error || "Transmission failed.");
    } finally { setIsTransmitting(false); }
  };

  // Step 2: Verify Code
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setResetError("");
    setIsTransmitting(true);
    try {
      await api.post("auth/password-reset/verify/", { email: resetData.email, code: resetData.code });
      setResetStep(3);
    } catch (err) {
      setResetError(err.response?.data?.error || "Invalid code.");
    } finally { setIsTransmitting(false); }
  };

  // Step 3: Set New Password
  const handleSetNewPassword = async (e) => {
    e.preventDefault();
    if (resetData.newPassword !== resetData.confirmPassword) {
      return setResetError("Passwords do not match.");
    }
    setResetError("");
    setIsTransmitting(true);
    try {
      await api.post("auth/password-reset/confirm/", { 
        email: resetData.email, 
        code: resetData.code, 
        password: resetData.newPassword 
      });
      setResetStep(4); // Success screen
    } catch (err) {
      setResetError(err.response?.data?.error || "Failed to update password.");
    } finally { setIsTransmitting(false); }
  };

  const closeResetModal = () => {
    setShowResetModal(false);
    setResetStep(1);
    setResetError("");
    setResetData({ email: "", code: "", newPassword: "", confirmPassword: "" });
  };

  return (
    <div className="relative min-h-screen bg-[#020e11] text-zinc-200 font-sans selection:bg-[#2dd4bf]/30 flex overflow-hidden">
      
      {/* Cinematic Teal Background */}
      <div className="absolute bottom-[-15%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-[#0a464c] blur-[140px] opacity-70 pointer-events-none" />
      <div className="absolute bottom-[-5%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#083a40] blur-[120px] opacity-60 pointer-events-none" />
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <svg className="absolute w-full h-full opacity-70" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
          <circle cx="50" cy="150" r="120" fill="none" stroke="rgba(45, 212, 191, 0.15)" strokeWidth="0.1" strokeDasharray="0.3 1" />
          <path d="M 60,5 Q 80,15 85,25" fill="none" stroke="url(#cometGradientLogin)" strokeWidth="0.3" className="drop-shadow-[0_0_8px_rgba(45,212,191,0.8)]" />
          <circle cx="85" cy="25" r="0.4" fill="#ffffff" className="drop-shadow-[0_0_12px_rgba(255,255,255,1)]" />
          <defs>
            <linearGradient id="cometGradientLogin" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(45,212,191,0)" />
              <stop offset="80%" stopColor="rgba(45,212,191,0.6)" />
              <stop offset="100%" stopColor="rgba(255,255,255,1)" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="hidden md:flex w-1/2 relative items-center justify-center p-12 z-10 border-r border-white/5 bg-black/20 backdrop-blur-sm">
        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-4 mb-8">
            <img src={colabLogo} alt="CoLab Studio" className="w-16 h-16 object-contain grayscale opacity-80" />
            <div className="text-xl font-serif tracking-wide text-white">CoLab / Studio</div>
          </div>
          <h2 className="text-5xl font-serif leading-tight mb-6 text-white drop-shadow-lg">
            Architect <span className="italic text-zinc-500">without</span> boundaries.
          </h2>
          <p className="text-zinc-400 mb-8 text-lg font-light leading-relaxed">
            Initialize your terminal to access the collaborative spatial environment and database modeling ecosystem.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 z-10">
        <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-700">
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-2xl p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
            <h1 className="text-3xl font-serif text-white mb-2">Initialize Session</h1>
            <p className="text-sm text-zinc-400 mb-8">Authenticate to access your designated workspaces.</p>

            {error && <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 backdrop-blur-md">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">Architect Email</label>
                <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                  <Mail size={16} className="text-zinc-500" />
                  <input type="email" name="email" required placeholder="system@northern.edu" value={formData.email} onChange={handleChange} className="w-full bg-transparent py-3.5 px-3 text-sm text-white outline-none placeholder:text-zinc-600" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">Passcode</label>
                <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                  <Lock size={16} className="text-zinc-500" />
                  <input type={showPassword ? "text" : "password"} name="password" required placeholder="••••••••" value={formData.password} onChange={handleChange} className="w-full bg-transparent py-3.5 px-3 text-sm text-white outline-none placeholder:text-zinc-600" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-zinc-500 hover:text-[#2dd4bf] transition">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm pt-2">
                <label className="flex items-center gap-2 text-zinc-400 cursor-pointer hover:text-white transition-colors">
                  <input type="checkbox" className="accent-[#2dd4bf] w-4 h-4 rounded border-white/10 bg-black/20" />
                  Remember terminal
                </label>
                <button type="button" onClick={() => setShowResetModal(true)} className="text-[#2dd4bf] hover:text-[#14b8a6] transition-colors font-medium">Override Passcode?</button>
              </div>

              <button disabled={loading} className="group mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-[#2dd4bf] py-3.5 text-sm font-bold text-[#022c22] shadow-[0_0_20px_rgba(45,212,191,0.2)] transition-all hover:bg-[#14b8a6] disabled:opacity-50">
                {loading ? <><Loader2 className="animate-spin" size={18} /> Authenticating...</> : <>Connect <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></>}
              </button>
            </form>
            <p className="mt-8 text-center text-sm text-zinc-500">Unregistered architect? <Link to="/register" className="font-semibold text-[#2dd4bf] hover:text-[#14b8a6] transition-colors">Register Now</Link></p>
            <div className="mt-6 text-center">
              <Link to="/" className="inline-block text-xs font-medium uppercase tracking-widest text-zinc-500 hover:text-[#2dd4bf] transition-colors border border-white/5 hover:border-[#2dd4bf]/30 rounded-full px-5 py-2.5 bg-white/[0.02] backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.5)] hover:shadow-[0_0_20px_rgba(45,212,191,0.2)]">
              View Home Page
              </Link>
              </div>
          </div>
        </div>
      </div>

      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#080808] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="mb-6 flex justify-between items-center">
              <h3 className="font-serif text-2xl text-white">System Override</h3>
              <button onClick={closeResetModal} className="text-zinc-600 hover:text-white transition"><X size={20} /></button>
            </div>
            
            {resetError && <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{resetError}</div>}
            
            {resetStep === 1 && (
              <form onSubmit={handleRequestCode} className="space-y-4">
                <p className="text-sm text-zinc-400 mb-6">Enter your designation email to receive a secure 6-digit authorization code.</p>
                <input type="email" name="email" required placeholder="Architect Email" value={resetData.email} onChange={handleResetChange} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3.5 text-sm font-medium text-white outline-none focus:border-[#2dd4bf]/50 focus:bg-white/[0.05]" />
                <div className="flex justify-end gap-4 pt-4">
                  <button type="button" onClick={closeResetModal} className="text-sm font-medium text-zinc-500 hover:text-white">Abort</button>
                  <button type="submit" disabled={isTransmitting} className="flex items-center gap-2 rounded-full bg-[#2dd4bf] px-6 py-2.5 text-sm font-bold text-[#022c22] transition hover:bg-[#14b8a6] disabled:opacity-50">
                    {isTransmitting ? <Loader2 className="animate-spin" size={16} /> : null} Transmit
                  </button>
                </div>
              </form>
            )}

            {resetStep === 2 && (
              <form onSubmit={handleVerifyCode} className="space-y-4">
                <p className="text-sm text-zinc-400 mb-6">Check your email for the 6-digit code.</p>
                <input type="text" name="code" required placeholder="6-Digit Code" value={resetData.code} onChange={handleResetChange} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3.5 text-center tracking-[0.5em] text-xl font-mono text-[#2dd4bf] outline-none focus:border-[#2dd4bf]/50 focus:bg-white/[0.05]" />
                <div className="flex justify-end gap-4 pt-4">
                  <button type="button" onClick={() => setResetStep(1)} className="text-sm font-medium text-zinc-500 hover:text-white">Back</button>
                  <button type="submit" disabled={isTransmitting} className="flex items-center gap-2 rounded-full bg-[#2dd4bf] px-6 py-2.5 text-sm font-bold text-[#022c22] transition hover:bg-[#14b8a6] disabled:opacity-50">
                    {isTransmitting ? <Loader2 className="animate-spin" size={16} /> : null} Verify
                  </button>
                </div>
              </form>
            )}

            {resetStep === 3 && (
              <form onSubmit={handleSetNewPassword} className="space-y-4">
                <p className="text-sm text-zinc-400 mb-6">Identity verified. Establish a new passcode.</p>
                <input type="password" name="newPassword" required placeholder="New Passcode" value={resetData.newPassword} onChange={handleResetChange} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3.5 text-sm font-medium text-white outline-none focus:border-[#2dd4bf]/50 focus:bg-white/[0.05]" />
                <input type="password" name="confirmPassword" required placeholder="Confirm Passcode" value={resetData.confirmPassword} onChange={handleResetChange} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3.5 text-sm font-medium text-white outline-none focus:border-[#2dd4bf]/50 focus:bg-white/[0.05]" />
                <div className="flex justify-end pt-4">
                  <button type="submit" disabled={isTransmitting} className="flex items-center gap-2 rounded-full bg-[#2dd4bf] px-6 py-2.5 text-sm font-bold text-[#022c22] transition hover:bg-[#14b8a6] disabled:opacity-50">
                    {isTransmitting ? <Loader2 className="animate-spin" size={16} /> : null} Update Passcode
                  </button>
                </div>
              </form>
            )}

            {resetStep === 4 && (
              <div className="text-center py-6">
                <CheckCircle2 size={48} className="text-[#2dd4bf] mx-auto mb-4" />
                <h4 className="text-white text-lg font-medium mb-2">Passcode Overridden</h4>
                <p className="text-zinc-400 text-sm mb-6">You may now initialize a session with your new credentials.</p>
                <button onClick={closeResetModal} className="w-full rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20">Return to Login</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}