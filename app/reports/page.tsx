"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TrendingUp, Users, Activity, DollarSign } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Avatar from "@/components/ui/Avatar";
import BarChart from "@/components/BarChart";
import { STAGES, CONTACT_STATUSES, ACTIVITY_TYPES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";

type Reports = {
  stageBreakdown: Array<{ stage: string; count: number; total: number }>;
  topContacts: Array<{ id: number; name: string; company: string; deal_count: number; total_value: number }>;
  monthlyRevenue: Array<{ month: string; total: number }>;
  activityBreakdown: Array<{ type: string; count: number }>;
  statusBreakdown: Array<{ status: string; count: number }>;
};

export default function ReportsPage() {
  const [reports, setReports] = useState<Reports | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports").then((r) => r.json()).then((d) => { setReports(d); setLoading(false); });
  }, []);

  if (loading) return <p className="text-center py-16 text-violet-300">جاري التحميل...</p>;
  if (!reports) return null;

  const totalRevenue = reports.stageBreakdown.filter((s) => s.stage === "won").reduce((s, x) => s + x.total, 0);
  const maxRevenue = Math.max(...reports.monthlyRevenue.map((m) => m.total), 1);
  const activityLabels = Object.fromEntries(ACTIVITY_TYPES.map((a) => [a.id, a]));
  const totalActivities = reports.activityBreakdown.reduce((s, a) => s + a.count, 0);

  return (
    <div className="animate-fade-in">
      <div className="mb-5">
        <h1 className="text-xl font-extrabold text-violet-950">التقارير والتحليلات</h1>
        <p className="text-sm text-violet-400 mt-0.5">نظرة شاملة على أداء المبيعات</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: "إجمالي الإيرادات", value: formatCurrency(totalRevenue), icon: DollarSign, gradient: "from-emerald-500 to-teal-600" },
          { label: "أفضل العملاء", value: reports.topContacts.length, icon: Users, gradient: "from-blue-500 to-indigo-600" },
          { label: "إجمالي الأنشطة", value: totalActivities, icon: Activity, gradient: "from-purple-500 to-violet-600" },
          { label: "صفقات مغلقة", value: reports.stageBreakdown.find((s) => s.stage === "won")?.count || 0, icon: TrendingUp, gradient: "from-amber-500 to-orange-600" },
        ].map((kpi) => (
          <div key={kpi.label} className={`bg-gradient-to-br ${kpi.gradient} rounded-xl p-5 text-white shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-xs font-medium">{kpi.label}</p>
                <p className="text-2xl font-extrabold mt-1">{kpi.value}</p>
              </div>
              <kpi.icon size={28} className="text-white/40" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <Card>
          <CardHeader title="توزيع الصفقات" subtitle="حسب مرحلة خط المبيعات" />
          <BarChart data={reports.stageBreakdown} />
        </Card>

        <Card>
          <CardHeader title="الإيرادات الشهرية" subtitle="الصفقات المغلقة" />
          {reports.monthlyRevenue.length === 0 ? (
            <p className="text-violet-300 text-center py-8 text-sm">لا توجد بيانات</p>
          ) : (
            <div className="space-y-3">
              {reports.monthlyRevenue.map((m) => (
                <div key={m.month}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-violet-600 font-medium">{m.month}</span>
                    <span className="font-bold text-emerald-600">{formatCurrency(m.total)}</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-emerald-500 to-teal-500 rounded-full transition-all"
                      style={{ width: `${(m.total / maxRevenue) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="أفضل العملاء" subtitle="حسب قيمة الصفقات" />
          <div className="space-y-2">
            {reports.topContacts.map((c, i) => (
              <Link
                key={c.id}
                href={`/contacts/${c.id}`}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-violet-50 transition-colors group"
              >
                <span className="w-7 h-7 rounded-full bg-blue-100 text-violet-600 flex items-center justify-center text-xs font-bold">
                  {i + 1}
                </span>
                <Avatar name={c.name} id={c.id} size="sm" />
                <div className="flex-1">
                  <p className="font-semibold text-violet-950 group-hover:text-violet-600 text-sm">{c.name}</p>
                  <p className="text-xs text-violet-400">{c.company || "—"} · {c.deal_count} صفقة</p>
                </div>
                <p className="font-bold text-violet-600 text-sm">{formatCurrency(c.total_value)}</p>
              </Link>
            ))}
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="الأنشطة حسب النوع" />
            <div className="grid grid-cols-2 gap-3">
              {reports.activityBreakdown.map((a) => {
                const info = activityLabels[a.type];
                return (
                  <div key={a.type} className="p-4 rounded-xl bg-slate-50 border border-violet-50 text-center">
                    <span className="text-2xl">{info?.icon || "📋"}</span>
                    <p className="text-xs text-violet-400 mt-1">{info?.label || a.type}</p>
                    <p className="text-xl font-extrabold text-violet-950">{a.count}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="حالة العملاء" />
            <div className="flex flex-wrap gap-3">
              {reports.statusBreakdown.map((s) => {
                const status = CONTACT_STATUSES.find((x) => x.id === s.status);
                const colorMap: Record<string, "green" | "amber" | "slate"> = {
                  active: "green", lead: "amber", inactive: "slate",
                };
                return (
                  <div key={s.status} className="flex-1 min-w-[100px] p-4 rounded-xl bg-slate-50 border border-violet-50 text-center">
                    <Badge color={colorMap[s.status] || "slate"}>{status?.label || s.status}</Badge>
                    <p className="text-2xl font-extrabold text-violet-950 mt-2">{s.count}</p>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
