"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Mail, Lock, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("admin@crm.com");
  const [password, setPassword] = useState("admin123");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      const data = await res.json();
      setError(data.error || "خطأ في تسجيل الدخول");
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "radial-gradient(ellipse 80% 60% at 20% 0%, rgba(124,58,237,0.15) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 80% 100%, rgba(244,63,94,0.1) 0%, transparent 55%), #f4f2ff" }}>

      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 btn-gradient rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-violet-200">
            <Sparkles size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-violet-950">Aurora CRM</h1>
          <p className="text-violet-400 text-sm mt-1">سجّل دخولك لإدارة أعمالك</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-3xl border border-violet-100 shadow-[var(--shadow-card)] p-8">
          <h2 className="text-lg font-bold text-violet-950 mb-6">تسجيل الدخول</h2>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-violet-900 mb-1.5">البريد الإلكتروني</label>
              <div className="relative">
                <Mail size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-violet-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pr-10 pl-4 py-3 rounded-xl border border-violet-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300/50 focus:border-violet-300"
                  placeholder="admin@crm.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-violet-900 mb-1.5">كلمة المرور</label>
              <div className="relative">
                <Lock size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-violet-400" />
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pr-10 pl-10 py-3 rounded-xl border border-violet-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300/50 focus:border-violet-300"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-violet-400 hover:text-violet-600">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full btn-gradient text-white py-3 rounded-xl font-bold text-sm shadow-md disabled:opacity-60 mt-2">
              {loading ? "جاري الدخول..." : "دخول"}
            </button>
          </form>

          <div className="mt-6 p-3 rounded-xl bg-violet-50 border border-violet-100">
            <p className="text-xs text-violet-500 font-medium mb-1">حساب تجريبي:</p>
            <p className="text-xs text-violet-700">admin@crm.com / admin123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
