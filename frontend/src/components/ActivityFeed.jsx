export default function ActivityFeed({ items }) {
  return (
    <div className="p-4 bg-[#0f1116] border border-white/6 rounded-lg">
      <h3 className="text-lg font-semibold mb-3">Recent Activity</h3>
      <div className="flex flex-col gap-3 text-sm text-zinc-400">
        {items.length === 0 ? (
          <div className="text-zinc-500">No recent activity</div>
        ) : (
          items.map((it, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <div className="w-2 h-2 mt-2 rounded-full bg-zinc-500" />
              <div>
                <div className="text-white">{it.title}</div>
                <div className="text-xs text-zinc-500">{it.time}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
