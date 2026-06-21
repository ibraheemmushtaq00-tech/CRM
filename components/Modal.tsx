"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({ open, onClose, title, subtitle, children, wide }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string;
  children: React.ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[8vh]">
      <div className="absolute inset-0 bg-violet-950/30 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-3xl shadow-2xl w-full mx-4 animate-fade-in border border-violet-100 ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="flex items-start justify-between px-6 py-5 border-b border-violet-50">
          <div>
            <h2 className="text-lg font-extrabold text-violet-950">{title}</h2>
            {subtitle && <p className="text-sm text-violet-400 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-violet-50 flex items-center justify-center text-violet-400 hover:text-violet-600 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
