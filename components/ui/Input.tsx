export function Input({ label, className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <div>
      {label && <label className="block text-sm font-semibold text-violet-900 mb-1.5">{label}</label>}
      <input
        className={`w-full px-3.5 py-2.5 rounded-xl border border-violet-100 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-300/40 focus:border-violet-300 transition-all ${className}`}
        {...props}
      />
    </div>
  );
}

export function Select({ label, children, className = "", ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <div>
      {label && <label className="block text-sm font-semibold text-violet-900 mb-1.5">{label}</label>}
      <select className={`w-full px-3.5 py-2.5 rounded-xl border border-violet-100 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-300/40 focus:border-violet-300 transition-all ${className}`} {...props}>
        {children}
      </select>
    </div>
  );
}

export function Textarea({ label, className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div>
      {label && <label className="block text-sm font-semibold text-violet-900 mb-1.5">{label}</label>}
      <textarea className={`w-full px-3.5 py-2.5 rounded-xl border border-violet-100 bg-white text-sm resize-none focus:outline-none focus:ring-2 focus:ring-violet-300/40 focus:border-violet-300 transition-all ${className}`} {...props} />
    </div>
  );
}
