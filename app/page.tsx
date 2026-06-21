import Link from "next/link";
import { Users, Briefcase, CheckSquare, TrendingUp, DollarSign, Target, ArrowLeft, Sparkles } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import BarChart from "@/components/BarChart";
import { getStats, getDashboardData } from "@/lib/db";
import { STAGES, ACTIVITY_TYPES } from "@/lib/constants";
import { formatCurrency, formatDate, isOverdue } from "@/lib/format";

const statConfig = [
  { key: "contacts", label: "جهات الاتصال", href: "/contacts", icon: Users, gradient: "from-violet-500 to-purple-600" },
  { key: "deals", label: "صفقات نشطة", href: "/deals", icon: Briefcase, gradient: "from-amber-400 to-orange-500" },
  { key: "pendingTasks", label: "مهام معلقة", href: "/tasks", icon: CheckSquare, gradient: "from-emerald-400 to-teal-500" },
  { key: "totalValue", label: "إيرادات مغلقة", href: "/reports", icon: DollarSign, gradient: "from-rose-400 to-pink-500", format: true },
  { key: "pipelineValue", label: "قيمة Pipeline", href: "/deals", icon: TrendingUp, gradient: "from-cyan-400 to-blue-500", format: true },
  { key: "conversionRate", label: "نسبة الإغلاق", href: "/reports", icon: Target, gradient: "from-fuchsia-400 to-violet-500", suffix: "%" },
] as const;

export default async function DashboardPage() {
  const [stats, dashboard] = await Promise.all([getStats(), getDashboardData()]);
  const { recentDeals, pendingTasks, stageBreakdown, recentActivities } = dashboard;

  const activityMap = Object.fromEntries(ACTIVITY_TYPES.map((a) => [a.id, a]));

  return (
    <div className="animate-fade-in space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl btn-gradient p-7 text-white shadow-xl shadow-violet-200">
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: "radial-gradient(circle at 20% 50%, white 0%, transparent 50%), radial-gradient(circle at 80% 20%, white 0%, transparent 40%)" }} />
        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={18} className="text-white/80" />
              <span className="text-white/80 text-sm font-medium">Aurora CRM</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold">مرحباً بك 👋</h1>
            <p className="text-white/75 text-sm mt-1">إليك ملخص أعمالك لهذا اليوم</p>
          </div>
          <div className="flex gap-2">
            <Link href="/deals?new=1" className="px-4 py-2.5 bg-white/20 hover:bg-white/30 rounded-2xl text-sm font-semibold backdrop-blur-sm transition-all">
              + صفقة جديدة
            </Link>
            <Link href="/contacts?new=1" className="px-4 py-2.5 bg-white text-violet-700 hover:bg-violet-50 rounded-2xl text-sm font-semibold transition-all shadow-sm">
              + جهة اتصال
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statConfig.map((s) => {
          const Icon = s.icon;
          const raw = stats[s.key as keyof typeof stats];
          const value = "format" in s && s.format ? formatCurrency(raw as number)
            : "suffix" in s ? `${raw}${s.suffix}` : raw;
          return (
            <Link key={s.key} href={s.href}
              className="bg-white rounded-2xl border border-violet-100 p-4 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] transition-all group">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center mb-3 shadow-sm`}>
                <Icon size={18} className="text-white" />
              </div>
              <p className="text-xs text-violet-400 font-medium">{s.label}</p>
              <p className="text-xl font-extrabold text-violet-950 mt-0.5">{value}</p>
              <p className="text-xs text-violet-400 mt-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                التفاصيل <ArrowLeft size={11} />
              </p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title="خط المبيعات" subtitle="توزيع الصفقات" />
          <BarChart data={stageBreakdown} />
        </Card>

        <Card>
          <CardHeader title="مهام اليوم" action={<Link href="/tasks" className="text-xs text-violet-500 hover:underline font-semibold">الكل</Link>} />
          {pendingTasks.length === 0 ? (
            <p className="text-violet-300 text-sm text-center py-8">لا مهام معلقة 🎉</p>
          ) : (
            <div className="space-y-2">
              {pendingTasks.map((task) => (
                <div key={task.id} className={`p-3 rounded-xl border text-sm ${
                  isOverdue(task.due_date) ? "bg-rose-50 border-rose-100" : "bg-violet-50/50 border-violet-100"
                }`}>
                  <p className="font-semibold text-violet-950">{task.title}</p>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-violet-400">{task.contact_name || "—"}</span>
                    {task.due_date && <span className="text-xs text-violet-400">{formatDate(task.due_date)}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="آخر الصفقات" action={<Link href="/deals" className="text-xs text-violet-500 hover:underline font-semibold">الكل</Link>} />
          <div className="space-y-1">
            {recentDeals.map((deal) => {
              const stage = STAGES.find((s) => s.id === deal.stage);
              return (
                <div key={deal.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-violet-50/60 transition-colors">
                  <div>
                    <p className="font-semibold text-violet-950 text-sm">{deal.title}</p>
                    <p className="text-xs text-violet-400">{deal.contact_name || "—"}</p>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-sm text-violet-700">{formatCurrency(deal.value)}</p>
                    <Badge color="violet">{stage?.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="آخر الأنشطة" action={<Link href="/activities" className="text-xs text-violet-500 hover:underline font-semibold">الكل</Link>} />
          <div className="space-y-1">
            {recentActivities.map((act) => (
              <div key={act.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-violet-50/60 transition-colors">
                <span className="text-xl">{activityMap[act.type]?.icon}</span>
                <div>
                  <p className="font-semibold text-sm text-violet-950">
                    {activityMap[act.type]?.label}
                    {act.contact_name && <span className="text-violet-400 font-normal"> — {act.contact_name}</span>}
                  </p>
                  {act.notes && <p className="text-xs text-violet-400 mt-0.5">{act.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
