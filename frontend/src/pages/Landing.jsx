import { Link, useNavigate } from 'react-router-dom';
// lucide icons not required on this page
import { motion } from 'framer-motion';
import hero from '../assets/hero.png';
import reactLogo from '../assets/react.svg';
import viteLogo from '../assets/vite.svg';
import colabLogo from '../assets/colab-logo.png';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen relative bg-[#04050a] text-white font-sans selection:bg-purple-500/30 overflow-hidden">

      {/* Cinematic Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-[#031026]/80 via-[#071229]/60 to-[#0c0720]/80" />
        <div className="absolute inset-0 bg-center bg-cover opacity-40" style={{ backgroundImage: `url(${hero})` }} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <div className="absolute -right-20 -bottom-20 w-96 h-96 rounded-full bg-purple-700/20 blur-3xl" />
      </div>

      {/* Navbar */}
      <nav className="relative z-20 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <img src={colabLogo} alt="CoLab Studio" className="w-10 h-10 md:w-14 md:h-14 object-contain" />
          <div className="text-white font-semibold">CoLab Studio</div>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm text-white/80">
          <a href="#product" className="hover:text-white transition">Product</a>
          <a href="#features" className="hover:text-white transition">Features</a>
          <Link to="/dashboard" className="hover:text-white transition">Workspaces</Link>
          <a href="#about" className="hover:text-white transition">About</a>
          <a href="#contact" className="hover:text-white transition">Contact</a>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/login" className="text-white/80 hover:text-white transition">Log in</Link>
          <Link to="/register" className="bg-white text-black px-4 py-2 rounded-full font-medium hover:opacity-95 transition">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative z-20 flex items-center justify-center text-center px-6" style={{ minHeight: '75vh' }}>
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full bg-white/6 border border-white/10 text-xs text-white/80 mb-6">
              <span className="flex h-2 w-2 rounded-full bg-purple-400 shadow" />
              COLLABORATE • DESIGN • BUILD
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold leading-tight mb-6">
              Build Together.
              <span className="block text-indigo-200">Create Smarter.</span>
            </h1>

            <p className="text-lg text-white/75 max-w-2xl mx-auto mb-8">CoLab Studio brings your team together in one collaborative workspace to design, build, organize, and evolve ideas together.</p>

            <div className="flex items-center justify-center gap-4">
              <button onClick={() => navigate('/register')} className="bg-white text-[#081127] px-6 py-3 rounded-full font-semibold shadow-md hover:scale-[0.995] transition">Start Collaborating</button>
              <Link to="/dashboard" className="text-white/90 flex items-center gap-2 hover:underline">Explore Workspaces →</Link>
            </div>
          </motion.div>

          {/* Hero floating details */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-12 flex items-center justify-center gap-6">
            <div className="flex items-center gap-3 bg-white/6 border border-white/8 rounded-full px-4 py-2 backdrop-blur-sm">
              <div className="flex -space-x-2">
                <img src={reactLogo} alt="avatar" className="w-8 h-8 rounded-full ring-2 ring-black/60" />
                <img src={viteLogo} alt="avatar" className="w-8 h-8 rounded-full ring-2 ring-black/60" />
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-xs font-semibold ring-2 ring-black/60">+3</div>
              </div>
              <div className="text-sm text-white/80">3 teammates online • Workspace active</div>
            </div>
          </motion.div>

          <div className="mt-14 text-center text-sm text-white/60">
            One workspace. One team. Endless possibilities.
            <div className="mt-4 animate-bounce text-white/70">↓</div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section id="features" className="relative z-20 px-6 md:px-12 pb-20 pt-8">
        <div className="max-w-6xl mx-auto text-center mb-10">
          <h3 className="text-2xl font-semibold">Everything your team needs to build together.</h3>
          <p className="text-white/70 max-w-2xl mx-auto mt-3">From the first idea to the final implementation, CoLab Studio keeps your team connected inside one shared workspace.</p>
        </div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 12 }} className="p-6 rounded-2xl bg-white/4 border border-white/6">
            <div className="text-lg font-semibold mb-2">Collaborative Workspaces</div>
            <div className="text-sm text-white/70">Create shared spaces for your team and projects.</div>
          </motion.div>

          <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 12 }} transition={{ delay: 0.05 }} className="p-6 rounded-2xl bg-white/4 border border-white/6">
            <div className="text-lg font-semibold mb-2">Real-Time Collaboration</div>
            <div className="text-sm text-white/70">Work together and keep everyone aligned.</div>
          </motion.div>

          <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 12 }} transition={{ delay: 0.1 }} className="p-6 rounded-2xl bg-white/4 border border-white/6">
            <div className="text-lg font-semibold mb-2">Visual Project Design</div>
            <div className="text-sm text-white/70">Turn ideas into structured, visual systems.</div>
          </motion.div>

          <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 12 }} transition={{ delay: 0.15 }} className="p-6 rounded-2xl bg-white/4 border border-white/6">
            <div className="text-lg font-semibold mb-2">Team Productivity</div>
            <div className="text-sm text-white/70">Keep projects, discussions and work organized.</div>
          </motion.div>
        </div>
      </section>

    </div>
  );
}