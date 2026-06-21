export const STAGES = [
  { id: "new", label: "جديد", color: "bg-slate-100 border-slate-300" },
  { id: "contact", label: "تواصل", color: "bg-blue-50 border-blue-300" },
  { id: "proposal", label: "عرض سعر", color: "bg-amber-50 border-amber-300" },
  { id: "negotiation", label: "تفاوض", color: "bg-purple-50 border-purple-300" },
  { id: "won", label: "مغلق ✓", color: "bg-green-50 border-green-300" },
  { id: "lost", label: "خسارة", color: "bg-red-50 border-red-300" },
];

export const CONTACT_STATUSES = [
  { id: "lead", label: "عميل محتمل", color: "bg-amber-100 text-amber-700" },
  { id: "active", label: "نشط", color: "bg-green-100 text-green-700" },
  { id: "inactive", label: "غير نشط", color: "bg-slate-100 text-slate-600" },
];

export const TASK_PRIORITIES = [
  { id: "low", label: "منخفض", color: "bg-slate-100 text-slate-600" },
  { id: "medium", label: "متوسط", color: "bg-blue-100 text-blue-700" },
  { id: "high", label: "عالي", color: "bg-red-100 text-red-700" },
];

export const ACTIVITY_TYPES = [
  { id: "call", label: "مكالمة", icon: "📞" },
  { id: "meeting", label: "اجتماع", icon: "🤝" },
  { id: "email", label: "بريد إلكتروني", icon: "📧" },
  { id: "note", label: "ملاحظة", icon: "📝" },
];
