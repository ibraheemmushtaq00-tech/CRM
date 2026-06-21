"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Mail,
  Phone,
  Building2,
  Briefcase,
  CheckSquare,
  Activity,
  Plus,
  User as UserIcon,
} from "lucide-react";
import Modal from "@/components/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Avatar from "@/components/ui/Avatar";
import { Card, CardHeader } from "@/components/ui/Card";
import { Select, Textarea, Input } from "@/components/ui/Input";
import { useToast } from "@/components/Toast";
import { STAGES, CONTACT_STATUSES, ACTIVITY_TYPES, TASK_PRIORITIES } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { Contact, Deal, Activity as ActType, Task, User } from "@/lib/types";

type Tab = "overview" | "deals" | "tasks" | "activities";

export default function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [contact, setContact] = useState<Contact | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [activities, setActivities] = useState<ActType[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("overview");
  const [activityModal, setActivityModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [activityForm, setActivityForm] = useState({ type: "call", notes: "" });
  const [taskForm, setTaskForm] = useState({ title: "", due_date: "", priority: "medium", assigned_to: "" });
  const [users, setUsers] = useState<User[]>([]);
  const { toast } = useToast();

  async function loadData() {
    const [res, uRes] = await Promise.all([
      fetch(`/api/contacts?id=${id}`),
      fetch("/api/users"),
    ]);
    if (!res.ok) { setLoading(false); return; }
    const data = await res.json();
    setContact(data.contact);
    setDeals(data.deals);
    setActivities(data.activities);
    setTasks(data.tasks);
    setUsers(await uRes.json());
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function addActivity(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...activityForm, contact_id: Number(id) }),
    });
    toast("تم تسجيل النشاط");
    setActivityModal(false);
    loadData();
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...taskForm,
        contact_id: Number(id),
        assigned_to: taskForm.assigned_to ? Number(taskForm.assigned_to) : null,
      }),
    });
    toast("تم إنشاء المهمة");
    setTaskModal(false);
    loadData();
  }

  async function toggleTask(taskId: number, completed: boolean) {
    await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, completed: !completed }),
    });
    loadData();
  }

  if (loading) return <p className="text-center py-16 text-violet-300">جاري التحميل...</p>;
  if (!contact) return <p className="text-center py-16 text-violet-300">جهة الاتصال غير موجودة</p>;

  const status = CONTACT_STATUSES.find((s) => s.id === contact.status) || CONTACT_STATUSES[1];
  const statusColor: Record<string, "green" | "amber" | "slate"> = { active: "green", lead: "amber", inactive: "slate" };
  const totalValue = deals.reduce((s, d) => s + d.value, 0);
  const activityMap = Object.fromEntries(ACTIVITY_TYPES.map((a) => [a.id, a]));

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "نظرة عامة" },
    { id: "deals", label: "الصفقات", count: deals.length },
    { id: "tasks", label: "المهام", count: tasks.filter((t) => !t.completed).length },
    { id: "activities", label: "الأنشطة", count: activities.length },
  ];

  return (
    <div className="animate-fade-in">
      <Link href="/contacts" className="inline-flex items-center gap-1.5 text-sm text-violet-600 hover:underline mb-4">
        <ArrowRight size={14} />
        العودة لجهات الاتصال
      </Link>

      {/* Record header - Zoho style */}
      <div className="bg-white rounded-2xl border border-violet-100 shadow-sm overflow-hidden mb-5">
        <div className="bg-gradient-to-l from-violet-500/5 to-fuchsia-500/5 px-6 py-5 border-b border-violet-50">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={contact.name} id={contact.id} size="xl" />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-violet-950">{contact.name}</h1>
                  <Badge color={statusColor[contact.status] || "slate"}>{status.label}</Badge>
                </div>
                {contact.company && (
                  <p className="text-violet-400 text-sm mt-1 flex items-center gap-1.5">
                    <Building2 size={14} /> {contact.company}
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setActivityModal(true)}>
                <Activity size={14} /> نشاط
              </Button>
              <Button size="sm" onClick={() => setTaskModal(true)}>
                <Plus size={14} /> مهمة
              </Button>
            </div>
          </div>
        </div>

        {/* Info fields */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-slate-100">
          {[
            { icon: Mail, label: "البريد", value: contact.email },
            { icon: Phone, label: "الجوال", value: contact.phone },
            { icon: UserIcon, label: "المسؤول", value: contact.assigned_name },
            { icon: Briefcase, label: "إجمالي الصفقات", value: formatCurrency(totalValue) },
            { icon: CheckSquare, label: "مهام معلقة", value: String(tasks.filter((t) => !t.completed).length) },
          ].map((field) => (
            <div key={field.label} className="bg-white px-5 py-4">
              <p className="text-[10px] font-semibold text-violet-300 uppercase tracking-wide flex items-center gap-1">
                <field.icon size={11} /> {field.label}
              </p>
              <p className="text-sm font-semibold text-violet-950 mt-1">{field.value || "—"}</p>
            </div>
          ))}
        </div>

        {contact.notes && (
          <div className="px-6 py-4 bg-amber-50/50 border-t border-amber-100">
            <p className="text-xs font-semibold text-amber-600 mb-1">ملاحظات</p>
            <p className="text-sm text-slate-700">{contact.notes}</p>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-white rounded-xl border border-violet-100 p-1 shadow-sm w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
              tab === t.id ? "bg-violet-600 text-white shadow-sm" : "text-violet-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.id ? "bg-white/20" : "bg-slate-100"}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader title="آخر الصفقات" action={<button onClick={() => setTab("deals")} className="text-xs text-violet-600 hover:underline">الكل</button>} />
            {deals.slice(0, 3).map((deal) => {
              const stage = STAGES.find((s) => s.id === deal.stage);
              return (
                <div key={deal.id} className="flex justify-between p-3 rounded-lg hover:bg-slate-50 mb-1">
                  <div>
                    <p className="font-medium text-sm text-violet-950">{deal.title}</p>
                    <Badge color="blue">{stage?.label}</Badge>
                  </div>
                  <p className="font-bold text-violet-600">{formatCurrency(deal.value)}</p>
                </div>
              );
            })}
            {deals.length === 0 && <p className="text-violet-300 text-sm text-center py-4">لا توجد صفقات</p>}
          </Card>
          <Card>
            <CardHeader title="آخر الأنشطة" action={<button onClick={() => setTab("activities")} className="text-xs text-violet-600 hover:underline">الكل</button>} />
            {activities.slice(0, 3).map((act) => (
              <div key={act.id} className="flex gap-2 p-3 rounded-lg hover:bg-slate-50 mb-1">
                <span>{activityMap[act.type]?.icon}</span>
                <div>
                  <p className="text-sm font-medium text-violet-950">{activityMap[act.type]?.label}</p>
                  <p className="text-xs text-violet-400">{act.notes}</p>
                </div>
              </div>
            ))}
            {activities.length === 0 && <p className="text-violet-300 text-sm text-center py-4">لا توجد أنشطة</p>}
          </Card>
        </div>
      )}

      {tab === "deals" && (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead><tr><th>الصفقة</th><th>المرحلة</th><th>المسؤول</th><th>القيمة</th></tr></thead>
              <tbody>
                {deals.map((deal) => {
                  const stage = STAGES.find((s) => s.id === deal.stage);
                  return (
                    <tr key={deal.id}>
                      <td className="font-semibold text-violet-950">{deal.title}</td>
                      <td><Badge color="blue">{stage?.label}</Badge></td>
                      <td className="text-violet-500 text-sm">{deal.assigned_name || "—"}</td>
                      <td className="font-bold text-violet-600">{formatCurrency(deal.value)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {deals.length === 0 && <p className="text-center py-8 text-violet-300 text-sm">لا توجد صفقات</p>}
          </div>
        </Card>
      )}

      {tab === "tasks" && (
        <Card>
          {tasks.map((task) => {
            const priority = TASK_PRIORITIES.find((p) => p.id === task.priority);
            return (
              <label key={task.id} className={`flex items-center gap-3 p-3 rounded-lg mb-1 cursor-pointer hover:bg-slate-50 ${task.completed ? "opacity-50" : ""}`}>
                <input type="checkbox" checked={!!task.completed} onChange={() => toggleTask(task.id, !!task.completed)} className="accent-violet-600" />
                <div className="flex-1">
                  <p className={`text-sm font-medium ${task.completed ? "line-through text-violet-300" : "text-violet-950"}`}>{task.title}</p>
                  <div className="flex gap-2 text-xs text-violet-300">
                    {task.due_date && <span>{formatDate(task.due_date)}</span>}
                    {task.assigned_name && <span>· {task.assigned_name}</span>}
                  </div>
                </div>
                <Badge color={task.priority === "high" ? "red" : "blue"}>{priority?.label}</Badge>
              </label>
            );
          })}
          {tasks.length === 0 && <p className="text-center py-8 text-violet-300 text-sm">لا توجد مهام</p>}
        </Card>
      )}

      {tab === "activities" && (
        <Card>
          {activities.map((act) => (
            <div key={act.id} className="flex gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1 border-b border-slate-50 last:border-0">
              <span className="text-xl">{activityMap[act.type]?.icon}</span>
              <div>
                <p className="font-medium text-sm text-violet-950">{activityMap[act.type]?.label}</p>
                {act.notes && <p className="text-sm text-violet-400">{act.notes}</p>}
                <p className="text-xs text-violet-300 mt-1">
                  {formatDateTime(act.created_at)}
                  {act.user_name && ` · ${act.user_name}`}
                </p>
              </div>
            </div>
          ))}
          {activities.length === 0 && <p className="text-center py-8 text-violet-300 text-sm">لا توجد أنشطة</p>}
        </Card>
      )}

      <Modal open={activityModal} onClose={() => setActivityModal(false)} title="تسجيل نشاط">
        <form onSubmit={addActivity} className="space-y-4">
          <Select value={activityForm.type} onChange={(e) => setActivityForm({ ...activityForm, type: e.target.value })}>
            {ACTIVITY_TYPES.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}
          </Select>
          <Textarea rows={3} placeholder="ملاحظات..." value={activityForm.notes} onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value })} />
          <Button type="submit" className="w-full">حفظ</Button>
        </form>
      </Modal>

      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="مهمة جديدة">
        <form onSubmit={addTask} className="space-y-4">
          <Input required placeholder="عنوان المهمة" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          <Input type="date" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
          <Select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
            {TASK_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </Select>
          <Select label="المسؤول" value={taskForm.assigned_to} onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })}>
            <option value="">— بدون —</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Button type="submit" className="w-full">إنشاء</Button>
        </form>
      </Modal>
    </div>
  );
}
