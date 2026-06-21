export default function PageToolbar({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 bg-white/80 backdrop-blur-sm rounded-2xl border border-violet-100 px-4 py-3 mb-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}
