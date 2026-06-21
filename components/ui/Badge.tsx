const colors: Record<string, string> = {
  violet: "bg-violet-50 text-violet-700 border-violet-100",
  blue: "bg-blue-50 text-blue-700 border-blue-100",
  green: "bg-emerald-50 text-emerald-700 border-emerald-100",
  amber: "bg-amber-50 text-amber-700 border-amber-100",
  red: "bg-rose-50 text-rose-700 border-rose-100",
  purple: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100",
  slate: "bg-slate-100 text-slate-600 border-slate-200",
  teal: "bg-cyan-50 text-cyan-700 border-cyan-100",
};

export default function Badge({
  children,
  color = "slate",
  dot = false,
}: {
  children: React.ReactNode;
  color?: keyof typeof colors;
  dot?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colors[color]}`}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}
