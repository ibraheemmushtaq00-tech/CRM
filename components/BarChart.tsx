import { STAGES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";

const barColors: Record<string, string> = {
  new: "from-slate-400 to-slate-500",
  contact: "from-blue-400 to-cyan-500",
  proposal: "from-amber-400 to-orange-400",
  negotiation: "from-violet-400 to-purple-500",
  won: "from-emerald-400 to-teal-500",
  lost: "from-rose-400 to-pink-500",
};

export default function BarChart({ data }: { data: Array<{ stage: string; count: number; total: number }> }) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="space-y-4">
      {STAGES.map((stage) => {
        const item = data.find((d) => d.stage === stage.id);
        const count = item?.count || 0;
        const total = item?.total || 0;
        const width = count > 0 ? `${(count / maxCount) * 100}%` : "0%";
        const gradient = barColors[stage.id] || "from-violet-400 to-fuchsia-500";

        return (
          <div key={stage.id}>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-violet-700 font-semibold">{stage.label}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-violet-50 text-violet-500 px-2 py-0.5 rounded-full font-semibold">{count}</span>
                <span className="font-bold text-violet-900 text-xs">{formatCurrency(total)}</span>
              </div>
            </div>
            <div className="h-2.5 bg-violet-50 rounded-full overflow-hidden">
              <div className={`h-full bg-gradient-to-l ${gradient} rounded-full transition-all duration-700`} style={{ width }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
