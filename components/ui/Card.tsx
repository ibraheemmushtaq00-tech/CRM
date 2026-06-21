export function Card({ children, className = "", padding = true }: { children: React.ReactNode; className?: string; padding?: boolean }) {
  return (
    <div className={`bg-white rounded-2xl border border-violet-100/80 shadow-[var(--shadow-card)] ${padding ? "p-5" : ""} ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-bold text-violet-950">{title}</h3>
        {subtitle && <p className="text-xs text-violet-400 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
