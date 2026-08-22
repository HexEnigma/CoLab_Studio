import colabLogo from "../assets/colab-logo.png";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuthStore } from "../store/authStore";
import { Eye, EyeOff, Mail, Lock, ArrowRight, Loader2, User as UserIcon } from "lucide-react";

function getApiErrorMessage(data) {
  if (!data) return "Unable to create your account. Please try again.";

  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;

  const [field, value] = Object.entries(data)[0] || [];
  const message = Array.isArray(value) ? value[0] : value;

  if (typeof message === "string") {
    return field ? `${field}: ${message}` : message;
  }

  return "Unable to create your account. Please check your details and try again.";
}

export default function Register() {
  const navigate = useNavigate();
  
  // Bring in the login action to restore auto-login functionality[cite: 11]
  const login = useAuthStore((state) => state.login);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (formData.password !== formData.confirmPassword) {
      setError("Passcodes do not match.");
      setIsLoading(false);
      return;
    }

    if (!agreed) {
      setError("Clearance agreement is required.");
      setIsLoading(false);
      return;
    }

    try {
      // 1. Generate the account in the backend[cite: 11]
      await api.post("auth/register/", {
        first_name: formData.firstName,
        last_name: formData.lastName,
        username: formData.username,
        email: formData.email,
        password: formData.password,
      });

      // 2. Immediately authenticate with the new credentials to trigger auto-login[cite: 11]
      const response = await api.post("auth/token/", {
        email: formData.email,
        password: formData.password,
      });

      // 3. Save to store and route to dashboard[cite: 11]
      login({ ...response.data, user: { email: formData.email, username: formData.username } });
      navigate("/dashboard");
      
    } catch (err) {
      if (err.response && err.response.data) {
        setError(getApiErrorMessage(err.response.data));
      } else {
        setError("Network error. Please check your connection and try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  function passwordStrength(pw) {
    let score = 0;
    if (!pw) return { score: 0, label: "" };
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw)) score += 1;
    if (/[0-9]/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw)) score += 1;
    const labels = ["Critically Weak", "Weak", "Acceptable", "Secure", "Maximum Security"];
    return { score, label: labels[score] || "" };
  }

  return (
    <div className="relative min-h-screen bg-[#020e11] text-zinc-200 font-sans selection:bg-[#2dd4bf]/30 flex overflow-hidden">
      
      {/* Cinematic Teal SVG Background */}
      <div className="absolute bottom-[-15%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-[#0a464c] blur-[140px] opacity-70 pointer-events-none" />
      <div className="absolute bottom-[-5%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#083a40] blur-[120px] opacity-60 pointer-events-none" />
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <svg className="absolute w-full h-full opacity-70" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
          <circle cx="50" cy="150" r="120" fill="none" stroke="rgba(45, 212, 191, 0.15)" strokeWidth="0.1" strokeDasharray="0.3 1" />
          <path d="M 60,5 Q 80,15 85,25" fill="none" stroke="url(#cometGradientReg)" strokeWidth="0.3" className="drop-shadow-[0_0_8px_rgba(45,212,191,0.8)]" />
          <circle cx="85" cy="25" r="0.4" fill="#ffffff" className="drop-shadow-[0_0_12px_rgba(255,255,255,1)]" />
          <defs>
            <linearGradient id="cometGradientReg" x1="0%" y1="0%" x2="100%" y2="100%">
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
            Construct <span className="italic text-zinc-500">without</span> boundaries.
          </h2>
          <p className="text-zinc-400 mb-8 text-lg font-light leading-relaxed">
            Generate your credentials to deploy into the collaborative spatial environment.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 z-10 overflow-y-auto">
        <div className="w-full max-w-lg animate-in fade-in zoom-in-95 duration-700 my-auto">
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-2xl p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
            
            <h1 className="text-3xl font-serif text-white mb-2">New Registration</h1>
            <p className="text-sm text-zinc-400 mb-8">Initialize a new architect profile for the system.</p>

            {error && (
              <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 backdrop-blur-md">
                {error}
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">First Name</label>
                  <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                    <input name="firstName" type="text" required value={formData.firstName} onChange={handleChange} className="w-full bg-transparent py-3 px-1 text-sm text-white outline-none placeholder:text-zinc-600" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">Last Name</label>
                  <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                    <input name="lastName" type="text" required value={formData.lastName} onChange={handleChange} className="w-full bg-transparent py-3 px-1 text-sm text-white outline-none placeholder:text-zinc-600" />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">System Username</label>
                <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                  <UserIcon size={16} className="text-zinc-500" />
                  <input name="username" type="text" required value={formData.username} onChange={handleChange} className="w-full bg-transparent py-3.5 px-3 text-sm text-white outline-none placeholder:text-zinc-600" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">Designation Email</label>
                <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                  <Mail size={16} className="text-zinc-500" />
                  <input name="email" type="email" required value={formData.email} onChange={handleChange} className="w-full bg-transparent py-3.5 px-3 text-sm text-white outline-none placeholder:text-zinc-600" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">Passcode</label>
                <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                  <Lock size={16} className="text-zinc-500" />
                  <input name="password" type={showPassword ? "text" : "password"} required value={formData.password} onChange={handleChange} className="w-full bg-transparent py-3.5 px-3 text-sm text-white outline-none placeholder:text-zinc-600" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-zinc-500 hover:text-[#2dd4bf] transition">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                  <div>{passwordStrength(formData.password).label}</div>
                  <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div style={{ width: `${(passwordStrength(formData.password).score / 4) * 100}%` }} className="h-full bg-[#2dd4bf] transition-all" />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2 block">Confirm Passcode</label>
                <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 focus-within:border-[#2dd4bf]/50 focus-within:bg-white/[0.05] transition-colors">
                  <Lock size={16} className="text-zinc-500" />
                  <input name="confirmPassword" type={showConfirm ? "text" : "password"} required value={formData.confirmPassword} onChange={handleChange} className="w-full bg-transparent py-3.5 px-3 text-sm text-white outline-none placeholder:text-zinc-600" />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="text-zinc-500 hover:text-[#2dd4bf] transition">
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center text-sm pt-2">
                <label className="flex items-center gap-2 text-zinc-400 cursor-pointer hover:text-white transition-colors">
                  <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="accent-[#2dd4bf] w-4 h-4 rounded border-white/10 bg-black/20" />
                  I accept the operational parameters
                </label>
              </div>

              <button type="submit" disabled={isLoading} className="group mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-[#2dd4bf] py-3.5 text-sm font-bold text-[#022c22] shadow-[0_0_20px_rgba(45,212,191,0.2)] transition-all hover:bg-[#14b8a6] hover:shadow-[0_0_30px_rgba(45,212,191,0.4)] disabled:opacity-50">
                {isLoading ? <><Loader2 className="animate-spin" size={18} /> Initializing...</> : <>Deploy Profile <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></>}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-zinc-500">
              Already have an account? <Link to="/login" className="font-semibold text-[#2dd4bf] hover:text-[#14b8a6] transition-colors">Log In</Link>
            </p>
            <div className="mt-6 text-center">
              <Link to="/" className="inline-block text-xs font-medium uppercase tracking-widest text-zinc-500 hover:text-[#2dd4bf] transition-colors border border-white/5 hover:border-[#2dd4bf]/30 rounded-full px-5 py-2.5 bg-white/[0.02] backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.5)] hover:shadow-[0_0_20px_rgba(45,212,191,0.2)]">
                View Home Page
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
