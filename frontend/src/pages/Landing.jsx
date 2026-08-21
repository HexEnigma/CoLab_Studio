import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Boxes, CheckCircle2, FileText, Layers3, UsersRound } from 'lucide-react';
import colabLogo from '../assets/colab-logo.png';
import hamim from '../assets/Hamim.jpeg';
import rafi from '../assets/Rafi.jpeg';
import munna from '../assets/Munna.jpeg';

const features = [
  {
    icon: <Layers3 className="w-5 h-5" />,
    title: 'Workspace Management',
    text: 'Create, search, open, and organize dedicated system-design workspaces.',
  },
  {
    icon: <UsersRound className="w-5 h-5" />,
    title: 'Team Collaboration',
    text: 'Invite members, manage roles, and see active collaborators in real time.',
  },
  {
    icon: <Boxes className="w-5 h-5" />,
    title: 'Visual System Design',
    text: 'Design database schemas visually and keep structured workspace documentation.',
  },
  {
    icon: <CheckCircle2 className="w-5 h-5" />,
    title: 'Project Visibility',
    text: 'Use dashboards, activity, notifications, and settings to stay organized.',
  },
];

const productSteps = [
  {
    icon: <Layers3 className="w-5 h-5" />,
    title: 'Create a workspace',
    text: 'Start every project with a dedicated collaborative environment.',
  },
  {
    icon: <Boxes className="w-5 h-5" />,
    title: 'Design your system',
    text: 'Map schemas and turn ideas into clear visual structures.',
  },
  {
    icon: <UsersRound className="w-5 h-5" />,
    title: 'Collaborate together',
    text: 'Invite teammates and manage access with clear roles.',
  },
  {
    icon: <FileText className="w-5 h-5" />,
    title: 'Document and ship',
    text: 'Keep decisions documented and move forward with confidence.',
  },
];

const social = {
  f: <span className="text-base font-bold">f</span>,
  gh: <span className="text-xs font-bold">GH</span>,
  in: <span className="text-xs font-bold">in</span>,
};

const team = [
  {
    name: 'Hamim Shahriar',
    role: 'Backend Developer',
    photo: hamim,
    bio: 'Hamim develops the reliable backend foundation behind CoLab Studio, including secure APIs, workspace services, and collaboration logic that keeps teams connected.',
    links: [
      ['f', 'Facebook', 'https://www.facebook.com/share/1CtUktZaFX/'],
      ['gh', 'GitHub · HexEnigma', 'https://github.com/HexEnigma'],
      ['in', 'LinkedIn', 'https://www.linkedin.com/in/hamim-shahriar/'],
    ],
  },
  {
    name: 'Ibrahim Khalil Rafi',
    role: 'Frontend Developer',
    photo: rafi,
    bio: 'Ibrahim builds the responsive CoLab Studio interface and translates complex collaboration workflows into an intuitive, polished experience for every user.',
    links: [
      ['f', 'Facebook', 'https://www.facebook.com/share/1F5BPVaySs/'],
      ['gh', 'GitHub', 'https://github.com/ibmrafi69'],
      ['in', 'LinkedIn', 'https://www.linkedin.com/in/ibrahim-kholil-xyz/'],
    ],
  },
  {
    name: 'Mehedi Hasan Munna',
    role: 'System Designer',
    photo: munna,
    bio: 'Mehedi shapes the system-design workflow for CoLab Studio, helping transform complex project ideas into clear structures that teams can understand and build.',
    links: [
      ['f', 'Facebook', 'https://www.facebook.com/share/1BUEosKNNj/'],
      ['gh', 'GitHub · mehedimunnna', 'https://github.com/mehedimunnna'],
      ['in', 'LinkedIn coming soon', '#about'],
    ],
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#020e11] text-zinc-200 font-sans selection:bg-[#2dd4bf]/30 overflow-x-hidden flex flex-col">
      
      {/* --- CINEMATIC BACKGROUND ELEMENTS --- */}
      <div className="fixed bottom-[-15%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-[#0a464c] blur-[140px] opacity-70 pointer-events-none z-0" />
      <div className="fixed top-[-5%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#083a40] blur-[120px] opacity-60 pointer-events-none z-0" />
      
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <svg className="absolute w-full h-full opacity-70" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
          <circle cx="50" cy="150" r="120" fill="none" stroke="rgba(45, 212, 191, 0.15)" strokeWidth="0.1" strokeDasharray="0.3 1" />
          <circle cx="-10" cy="-10" r="60" fill="none" stroke="rgba(45, 212, 191, 0.08)" strokeWidth="0.1" />
          <circle cx="110" cy="90" r="50" fill="none" stroke="rgba(45, 212, 191, 0.1)" strokeWidth="0.08" />
          <path d="M 60,5 Q 80,15 85,25" fill="none" stroke="url(#cometGradientHome)" strokeWidth="0.3" className="drop-shadow-[0_0_8px_rgba(45,212,191,0.8)]" />
          <circle cx="85" cy="25" r="0.4" fill="#ffffff" className="drop-shadow-[0_0_12px_rgba(255,255,255,1)]" />
          <defs>
            <linearGradient id="cometGradientHome" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(45,212,191,0)" />
              <stop offset="80%" stopColor="rgba(45,212,191,0.6)" />
              <stop offset="100%" stopColor="rgba(255,255,255,1)" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.12] mix-blend-overlay" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }} />

      <div className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300" style={{ background: `radial-gradient(800px circle at ${mousePos.x}px ${mousePos.y}px, rgba(45, 212, 191, 0.08), transparent 40%)` }} />

      {/* --- CONTENT START --- */}
      <nav className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
        <Link to="/" className="flex items-center gap-3 group">
          <img src={colabLogo} alt="CoLab Studio" className="h-9 w-9 object-contain grayscale opacity-80 group-hover:grayscale-0 transition-all duration-300" />
          <span className="text-lg font-serif tracking-widest text-white sm:text-xl">CoLab / Studio</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium tracking-wide text-zinc-400 lg:flex">
          <a href="#product" className="hover:text-white transition-colors">Product</a>
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <Link to="/dashboard" className="hover:text-[#2dd4bf] transition-colors">Workspaces</Link>
          <a href="#about" className="hover:text-white transition-colors">Personnel</a>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/login" className="hidden text-sm font-medium text-zinc-400 hover:text-white transition-colors sm:block">
            Initialize Session
          </Link>
          <Link to="/register" className="rounded-full bg-[#2dd4bf] hover:bg-[#14b8a6] px-5 py-2.5 text-sm font-bold text-[#022c22] shadow-[0_0_15px_rgba(45,212,191,0.2)] transition-all hover:shadow-[0_0_25px_rgba(45,212,191,0.4)]">
            Get Started
          </Link>
        </div>
      </nav>

      <main className="relative z-10 w-full flex-1">
        {/* HERO */}
        <header className="mx-auto flex min-h-[calc(100vh-80px)] max-w-6xl items-center justify-center px-5 text-center pb-20">
          <motion.div initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} className="max-w-4xl">
            <div className="mb-8 inline-flex gap-2 rounded-full border border-[#2dd4bf]/20 bg-[#2dd4bf]/5 px-4 py-1.5 text-xs font-semibold tracking-widest text-[#2dd4bf] shadow-[0_0_15px_rgba(45,212,191,0.1)]">
              COLLABORATE • DESIGN • BUILD
            </div>
            <h1 className="text-5xl font-serif leading-[1.1] sm:text-7xl lg:text-8xl text-white drop-shadow-2xl">
              Build together.<br/>
              <span className="italic text-zinc-500">Create smarter.</span>
            </h1>
            <p className="mx-auto mt-8 max-w-2xl text-lg font-light leading-relaxed text-zinc-400">
              CoLab Studio brings your team together in one collaborative workspace to
              design, build, organize, and evolve systems seamlessly.
            </p>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row items-center">
              <button onClick={() => navigate('/register')} className="group flex items-center justify-center gap-3 rounded-full bg-[#2dd4bf] px-8 py-4 font-bold text-[#022c22] shadow-[0_0_20px_rgba(45,212,191,0.3)] transition-all hover:bg-[#14b8a6] hover:shadow-[0_0_40px_rgba(45,212,191,0.5)]">
                Start Collaborating <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <a href="#product" className="rounded-full px-6 py-4 text-sm font-medium text-zinc-400 hover:text-white transition-colors">
                See how it works
              </a>
            </div>
          </motion.div>
        </header>

        {/* PRODUCT WORKFLOW */}
        <section id="product" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 border-t border-white/5 bg-black/20 backdrop-blur-sm">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2dd4bf]">How CoLab works</p>
            <h2 className="mt-4 font-serif text-4xl sm:text-5xl text-white">From the first idea to a shared system.</h2>
            <p className="mt-6 text-zinc-400 font-light leading-relaxed">
              A focused workflow that keeps your team, spatial design, and documentation completely synchronized.
            </p>
          </div>
          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {productSteps.map((step, index) => (
              <motion.article 
                key={step.title}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="group relative rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-8 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 hover:border-[#2dd4bf]/40"
              >
                <span className="absolute top-8 right-8 text-xs font-mono font-bold text-zinc-700">0{index + 1}</span>
                <div className="mt-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 text-[#2dd4bf] shadow-inner group-hover:scale-110 transition-transform duration-300">
                  {step.icon}
                </div>
                <h3 className="mt-6 text-lg font-serif text-white">{step.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400 font-light">{step.text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2dd4bf]">Everything in one place</p>
            <h2 className="mt-4 font-serif text-4xl sm:text-5xl text-white">A scalable way to move work forward.</h2>
          </div>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <motion.article 
                key={feature.title}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="group relative rounded-3xl border border-white/5 bg-white/[0.01] p-8 transition-colors hover:bg-white/[0.03]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-zinc-300 group-hover:text-[#2dd4bf] group-hover:bg-[#2dd4bf]/10 group-hover:border-[#2dd4bf]/20 transition-all duration-300 shadow-inner">
                  {feature.icon}
                </div>
                <h3 className="mt-6 font-serif text-lg text-white">{feature.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400 font-light">{feature.text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        {/* TEAM SECTION */}
        <section id="about" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 border-t border-white/5 bg-black/20 backdrop-blur-sm">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2dd4bf]">The architects</p>
            <h2 className="mt-4 font-serif text-4xl sm:text-5xl text-white">Meet our personnel.</h2>
          </div>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {team.map((member, index) => (
              <motion.article
                key={member.name}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }}
                className="group overflow-hidden rounded-3xl border border-white/10 bg-[#01080a]/90 backdrop-blur-xl shadow-2xl transition-all duration-300 hover:border-[#2dd4bf]/30"
              >
                <div className="aspect-[4/3] overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-t from-[#01080a] to-transparent z-10" />
                  <img src={member.photo} alt={member.name} className={`h-full w-full object-cover grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500 group-hover:scale-105 ${member.name === 'Hamim Shahriar' ? 'object-[center_24%]' : 'object-center'}`} />
                </div>
                <div className="relative z-20 -mt-6 p-8 pt-0">
                  <h3 className="text-2xl font-serif text-white">{member.name}</h3>
                  <p className="mt-1.5 text-xs font-mono uppercase tracking-widest text-[#2dd4bf]">{member.role}</p>
                  <p className="mt-5 min-h-[120px] text-sm leading-relaxed text-zinc-400 font-light">
                    {member.bio}
                  </p>
                  <div className="mt-6 flex gap-3 border-t border-white/10 pt-6">
                    {member.links.map(([icon, name, url]) => (
                      <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={name} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-400 hover:bg-[#2dd4bf]/10 hover:text-[#2dd4bf] hover:border-[#2dd4bf]/30 transition-all">
                        {social[icon]}
                      </a>
                    ))}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-7xl justify-between border-t border-white/10 px-5 py-10 text-xs font-medium uppercase tracking-widest text-zinc-600 sm:px-8">
        <span>© {new Date().getFullYear()} CoLab Studio</span>
        <span className="hidden sm:inline">Collaborate • Design • Build</span>
      </footer>
    </div>
  );
}