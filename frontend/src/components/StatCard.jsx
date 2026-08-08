export default function StatCard({ title, value, icon }) {
  return (
    <div className="p-4 bg-[#0f1116] border border-white/6 rounded-lg flex items-center gap-4">
      <div className="w-12 h-12 rounded-md bg-gradient-to-br from-purple-600 to-indigo-500 flex items-center justify-center text-white text-lg">
        {icon}
      </div>
      <div>
        <div className="text-sm text-zinc-400">{title}</div>
        <div className="text-xl font-semibold">{value}</div>
      </div>
    </div>
  );
}
