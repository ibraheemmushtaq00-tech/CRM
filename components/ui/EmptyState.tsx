export default function EmptyState({
  icon, title, description, actionLabel, onAction,
}: {
  icon: React.ReactNode; title: string; description?: string; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-violet-50 flex items-center justify-center text-violet-300 mb-4">
        {icon}
      </div>
      <h3 className="font-bold text-violet-950 text-lg">{title}</h3>
      {description && <p className="text-violet-400 text-sm mt-1 max-w-sm">{description}</p>}
      {actionLabel && onAction && (
        <button onClick={onAction} className="mt-5 btn-gradient px-5 py-2.5 rounded-2xl text-white text-sm font-semibold shadow-md">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
