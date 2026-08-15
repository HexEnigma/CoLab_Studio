import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../services/api";
import { AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";
import colabLogo from "../assets/colab-logo.png";

export default function Register() {
  const navigate = useNavigate();

  // State to hold user input
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // State to handle UI feedback
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);

  // Handle keystrokes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    if (!agreed) {
      setError("You must agree to the Terms & Conditions.");
      setIsLoading(false);
      return;
    }

    try {
      // Send the POST request to our Django backend
      await api.post("auth/register/", {
        first_name: formData.firstName,
        last_name: formData.lastName,
        username: formData.username,
        email: formData.email,
        password: formData.password,
      });

      // If successful, redirect to the login page
      navigate("/login");
    } catch (err) {
      // Capture and display validation errors from Django
      if (err.response && err.response.data) {
        // Extract the first error message from the Django DRF response object
        const firstErrorKey = Object.keys(err.response.data)[0];
        const errorMessage = err.response.data[firstErrorKey][0];
        setError(`${firstErrorKey}: ${errorMessage}`);
      } else {
        setError("Network error. Please ensure the backend is running.");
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
    const labels = ["Very Weak", "Weak", "Okay", "Strong", "Very Strong"];
    return { score, label: labels[score] || "" };
  }

  return (
    <div className="min-h-screen bg-[#06060a] flex">

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className="hidden md:flex w-1/2 relative items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-900 to-purple-900 p-12 overflow-hidden">
        <div className="absolute inset-0 opacity-60 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-indigo-800 via-purple-900 to-transparent" />
        <div className="relative z-10 max-w-lg text-white">
          <div className="flex items-center gap-4 mb-8">
            <img src={colabLogo} alt="CoLab Studio" className="w-20 h-20 md:w-24 md:h-24 object-contain" />
            <div>
              <div className="text-sm text-purple-200 font-semibold">CoLab Studio</div>
            </div>
          </div>

          <h2 className="text-4xl font-extrabold leading-tight mb-4">Create Together.
            <span className="block text-indigo-200">Grow Together.</span>
          </h2>

          <p className="text-gray-200/90 mb-8">Bring your team, ideas and projects into one collaborative workspace.</p>

          <div className="mt-8 p-4 rounded-xl bg-white/5 border border-white/5 shadow-lg">
            <p className="text-sm text-gray-200">Your team workspace — Ready to collaborate</p>
          </div>
        </div>
        <div className="absolute right-12 top-20 w-52 h-32 rounded-2xl bg-gradient-to-r from-white/6 to-white/3 blur-sm shadow-2xl transform rotate-6 animate-[float_6s_ease-in-out_infinite]" />
        <div className="absolute left-16 bottom-24 w-40 h-24 rounded-2xl bg-white/4 blur-sm shadow-xl transform -rotate-3 animate-[float_8s_ease-in-out_infinite]" />
      </motion.div>

      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-xl">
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

            <h1 className="text-3xl font-bold text-white">Create your account</h1>
            <p className="text-gray-400 mt-2 mb-6">Start collaborating with your team today.</p>

            {error && (
              <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 flex items-start gap-3">
                <AlertCircle className="text-red-500 w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300">First Name</label>
                  <input name="firstName" type="text" required value={formData.firstName} onChange={handleChange} className="mt-1 block w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white placeholder-zinc-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 sm:text-sm transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300">Last Name</label>
                  <input name="lastName" type="text" required value={formData.lastName} onChange={handleChange} className="mt-1 block w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white placeholder-zinc-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 sm:text-sm transition-colors" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300">Username</label>
                <input name="username" type="text" required value={formData.username} onChange={handleChange} className="mt-1 block w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white placeholder-zinc-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 sm:text-sm transition-colors" />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300">Email address</label>
                <input name="email" type="email" required value={formData.email} onChange={handleChange} className="mt-1 block w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white placeholder-zinc-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 sm:text-sm transition-colors" />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300">Password</label>
                <div className="mt-1 flex items-center rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2">
                  <input name="password" type={showPassword ? "text" : "password"} required value={formData.password} onChange={handleChange} className="w-full bg-transparent text-white placeholder-zinc-500 outline-none" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-gray-400 hover:text-white transition pl-3">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                  <div>{passwordStrength(formData.password).label}</div>
                  <div className="w-36 h-1 bg-white/6 rounded overflow-hidden">
                    <div style={{ width: `${(passwordStrength(formData.password).score / 4) * 100}%` }} className="h-1 bg-gradient-to-r from-red-500 via-yellow-400 to-green-400 transition-all" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300">Confirm Password</label>
                <div className="mt-1 flex items-center rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2">
                  <input name="confirmPassword" type={showConfirm ? "text" : "password"} required value={formData.confirmPassword} onChange={handleChange} className="w-full bg-transparent text-white placeholder-zinc-500 outline-none" />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="text-gray-400 hover:text-white transition pl-3">
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-gray-400">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="accent-purple-600" />
                I agree to the Terms & Conditions
              </label>

              <button type="submit" disabled={isLoading} className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Create Account"}
              </button>

              <div className="my-6 flex items-center gap-4">
                <hr className="flex-1 border-white/6" />
                <div className="text-sm text-gray-400">Or sign up with</div>
                <hr className="flex-1 border-white/6" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button type="button" disabled title="Google sign-up needs OAuth configuration" className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-3 text-sm font-medium text-slate-400 opacity-70 cursor-not-allowed"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-900">G</span>Google</button>
                <button type="button" disabled title="Facebook sign-up needs OAuth configuration" className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-3 text-sm font-medium text-slate-400 opacity-70 cursor-not-allowed"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877f2] text-xs font-bold text-white">f</span>Facebook</button>
              </div>
              <p className="-mt-1 text-center text-xs text-gray-500">Google and Facebook sign-up will be available after OAuth setup.</p>

              <p className="mt-6 text-center text-gray-400">Already have an account? <Link to="/login" className="font-semibold text-purple-400 hover:text-purple-300">Sign in</Link></p>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
