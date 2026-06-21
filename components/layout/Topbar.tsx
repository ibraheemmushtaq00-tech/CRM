"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Bell, Plus, ChevronDown, LogOut } from "lucide-react";
import type { Notification } from "@/lib/types";

type SearchResult = {
  contacts: Array<{ id: number; name: string; company: string }>;
  deals: Array<{ id: number; name: string }>;
  tasks: Array<{ id: number; name: string }>;
};

type User = { id: number; name: string; email: string; role: string };

const quickActions = [
  { label: "عميل محتمل", href: "/leads?new=1", emoji: "🌟" },
  { label: "جهة اتصال", href: "/contacts?new=1", emoji: "👤" },
  { label: "صفقة جديدة", href: "/deals?new=1", emoji: "💼" },
  { label: "مهمة", href: "/tasks?new=1", emoji: "✅" },
];

const notifIcons: Record<string, string> = {
  task_overdue: "⚠️", task_today: "📅", deal_stale: "💼",
};

export default function Topbar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);
  const createRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user));
    loadNotifications();
  }, []);

  async function loadNotifications() {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications);
      setUnread(data.unread);
    }
  }

  useEffect(() => {
    if (query.length < 2) { setResults(null); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      setResults(await res.json());
      setSearchOpen(true);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (createRef.current && !createRef.current.contains(e.target as Node)) setCreateOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function go(href: string) {
    setSearchOpen(false);
    setQuery("");
    router.push(href);
  }

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mark_all_read: true }) });
    loadNotifications();
  }

  async function logout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  const hasResults = results && (results.contacts.length + results.deals.length + results.tasks.length > 0);

  return (
    <header className="flex items-center gap-3 mb-6">
      <div ref={searchRef} className="relative flex-1 max-w-lg">
        <div className="relative">
          <Search size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-violet-400" />
          <input type="text" placeholder="ابحث عن عميل، صفقة، مهمة..." value={query}
            onChange={(e) => setQuery(e.target.value)} onFocus={() => query.length >= 2 && setSearchOpen(true)}
            className="w-full pr-10 pl-4 py-2.5 rounded-2xl bg-white/80 border border-violet-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300/50 focus:bg-white transition-all shadow-sm" />
        </div>
        {searchOpen && query.length >= 2 && (
          <div className="absolute top-full mt-2 w-full glass rounded-2xl shadow-[var(--shadow-hover)] border border-violet-100 overflow-hidden z-50 max-h-64 overflow-y-auto">
            {!hasResults ? <p className="p-4 text-violet-400 text-sm text-center">لا توجد نتائج</p> : (
              <>
                {results!.contacts.map((c) => (
                  <button key={c.id} onClick={() => go(`/contacts/${c.id}`)} className="w-full px-4 py-2.5 text-right hover:bg-violet-50 text-sm flex gap-2 border-b border-violet-50">
                    👤 <span className="font-medium">{c.name}</span>
                  </button>
                ))}
                {results!.deals.map((d) => (
                  <button key={d.id} onClick={() => go("/deals")} className="w-full px-4 py-2.5 text-right hover:bg-violet-50 text-sm border-b border-violet-50">
                    💼 <span className="font-medium">{d.name}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div ref={createRef} className="relative">
          <button onClick={() => setCreateOpen(!createOpen)}
            className="btn-gradient flex items-center gap-2 px-4 py-2.5 rounded-2xl text-white text-sm font-semibold shadow-md">
            <Plus size={16} /> إنشاء <ChevronDown size={14} />
          </button>
          {createOpen && (
            <div className="absolute left-0 top-full mt-2 w-48 glass rounded-2xl shadow-[var(--shadow-hover)] border border-violet-100 overflow-hidden z-50">
              {quickActions.map((a) => (
                <button key={a.href} onClick={() => { setCreateOpen(false); router.push(a.href); }}
                  className="w-full px-4 py-3 text-right text-sm hover:bg-violet-50 text-slate-700 flex items-center gap-2">
                  <span>{a.emoji}</span> {a.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button onClick={() => setNotifOpen(!notifOpen)}
            className="relative w-10 h-10 rounded-2xl bg-white border border-violet-100 hover:bg-violet-50 flex items-center justify-center text-violet-500 transition-all shadow-sm">
            <Bell size={17} />
            {unread > 0 && (
              <span className="absolute -top-1 -left-1 w-5 h-5 bg-rose-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute left-0 top-full mt-2 w-80 glass rounded-2xl shadow-[var(--shadow-hover)] border border-violet-100 overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-violet-50">
                <p className="font-bold text-sm text-violet-950">الإشعارات</p>
                {unread > 0 && (
                  <button onClick={markAllRead} className="text-xs text-violet-500 hover:underline">قراءة الكل</button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="p-6 text-violet-300 text-sm text-center">لا توجد إشعارات 🎉</p>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <button key={n.id} onClick={() => { setNotifOpen(false); if (n.link) router.push(n.link); }}
                      className={`w-full px-4 py-3 text-right hover:bg-violet-50 border-b border-violet-50 transition-colors ${n.read ? "opacity-60" : ""}`}>
                      <div className="flex items-start gap-2">
                        <span>{notifIcons[n.type] || "🔔"}</span>
                        <div>
                          <p className="text-sm font-semibold text-violet-950">{n.title}</p>
                          <p className="text-xs text-violet-500 mt-0.5">{n.message}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User menu */}
        <div ref={userRef} className="relative">
          <button onClick={() => setUserOpen(!userOpen)}
            className="flex items-center gap-2.5 bg-white border border-violet-100 rounded-2xl px-3 py-2 shadow-sm hover:bg-violet-50 transition-all">
            <div className="w-8 h-8 rounded-xl btn-gradient flex items-center justify-center text-white text-xs font-bold">
              {user?.name?.charAt(0) || "?"}
            </div>
            <div className="hidden md:block text-right">
              <p className="text-xs font-bold text-violet-900 leading-tight">{user?.name || "..."}</p>
              <p className="text-[10px] text-violet-400">{user?.role === "admin" ? "مدير" : "موظف"}</p>
            </div>
          </button>
          {userOpen && (
            <div className="absolute left-0 top-full mt-2 w-48 glass rounded-2xl shadow-[var(--shadow-hover)] border border-violet-100 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-violet-50">
                <p className="text-sm font-bold text-violet-950">{user?.name}</p>
                <p className="text-xs text-violet-400">{user?.email}</p>
              </div>
              <button onClick={() => { setUserOpen(false); router.push("/settings"); }}
                className="w-full px-4 py-2.5 text-right text-sm hover:bg-violet-50 text-slate-700">⚙️ الإعدادات</button>
              <button onClick={logout}
                className="w-full px-4 py-2.5 text-right text-sm hover:bg-rose-50 text-rose-600 flex items-center gap-2">
                <LogOut size={14} /> تسجيل خروج
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
