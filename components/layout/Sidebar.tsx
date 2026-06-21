"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, UserPlus, Briefcase, CheckSquare,
  Activity, BarChart3, Settings, LogOut, PanelRightClose, PanelRightOpen, Sparkles,
} from "lucide-react";

const links = [
  { href: "/", label: "الرئيسية", icon: LayoutDashboard, color: "text-violet-500" },
  { href: "/leads", label: "عملاء محتملون", icon: UserPlus, color: "text-rose-500" },
  { href: "/contacts", label: "جهات الاتصال", icon: Users, color: "text-cyan-500" },
  { href: "/deals", label: "الصفقات", icon: Briefcase, color: "text-amber-500" },
  { href: "/tasks", label: "المهام", icon: CheckSquare, color: "text-emerald-500" },
  { href: "/activities", label: "الأنشطة", icon: Activity, color: "text-indigo-500" },
  { href: "/reports", label: "التقارير", icon: BarChart3, color: "text-fuchsia-500" },
];

export default function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  async function logout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className={`fixed top-4 right-4 bottom-4 z-50 flex flex-col transition-all duration-300 ${collapsed ? "w-[68px]" : "w-56"}`}>
      <div className="glass rounded-2xl border border-white/60 shadow-[var(--shadow-card)] flex flex-col h-full overflow-hidden">
        <div className="flex items-center gap-3 px-4 h-16 border-b border-violet-100/60 flex-shrink-0">
          <div className="w-9 h-9 rounded-xl btn-gradient flex items-center justify-center flex-shrink-0 shadow-md">
            <Sparkles size={16} className="text-white" />
          </div>
          {!collapsed && (
            <div>
              <p className="font-extrabold text-sm text-violet-900 leading-tight">Aurora CRM</p>
              <p className="text-[10px] text-violet-400">إدارة ذكية</p>
            </div>
          )}
        </div>

        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {links.map((link) => {
            const active = isActive(link.href);
            const Icon = link.icon;
            return (
              <Link key={link.href} href={link.href} title={collapsed ? link.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-medium ${
                  active ? "bg-gradient-to-l from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-200"
                    : "text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                }`}>
                <Icon size={17} className={`flex-shrink-0 ${active ? "text-white" : link.color}`} />
                {!collapsed && <span className="truncate">{link.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-2 border-t border-violet-100/60 space-y-0.5">
          <Link href="/settings" title="الإعدادات"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm w-full transition-all ${
              pathname === "/settings" ? "bg-violet-100 text-violet-700" : "text-slate-400 hover:text-violet-600 hover:bg-violet-50"
            } ${collapsed ? "justify-center" : ""}`}>
            <Settings size={17} />
            {!collapsed && <span>الإعدادات</span>}
          </Link>
          <button onClick={logout}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all text-sm w-full ${collapsed ? "justify-center" : ""}`}>
            <LogOut size={17} />
            {!collapsed && <span>تسجيل خروج</span>}
          </button>
          <button onClick={onToggle}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition-all text-sm w-full ${collapsed ? "justify-center" : ""}`}>
            {collapsed ? <PanelRightOpen size={17} /> : <PanelRightClose size={17} />}
            {!collapsed && <span>طي القائمة</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
