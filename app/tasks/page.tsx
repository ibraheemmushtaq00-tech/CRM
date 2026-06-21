"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, CheckSquare } from "lucide-react";
import Modal from "@/components/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import PageToolbar from "@/components/ui/PageToolbar";
import { Input, Select } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/Toast";
import { TASK_PRIORITIES } from "@/lib/constants";
import { formatDate, isOverdue, isDueToday } from "@/lib/format";
import type { Task, Contact, User } from "@/lib/types";

function TasksContent() {
  const searchParams = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"pending" | "completed" | "all">("pending");
  const [mineOnly, setMineOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ title: "", due_date: "", priority: "medium", contact_id: "", assigned_to: "" });
  const { toast } = useToast();

  async function loadData() {
    const completed = filter === "pending" ? "0" : filter === "completed" ? "1" : "";
    const params = new URLSearchParams();
    if (completed) params.set("completed", completed);
    if (mineOnly && currentUser) params.set("assigned_to", String(currentUser.id));
    const url = params.toString() ? `/api/tasks?${params}` : "/api/tasks";

    const [t, c, u, me] = await Promise.all([
      fetch(url),
      fetch("/api/contacts"),
      fetch("/api/users"),
      fetch("/api/auth/me"),
    ]);
    setTasks(await t.json());
    const cData = await c.json();
    setContacts(cData.contacts ?? cData);
    setUsers(await u.json());
    if (me.ok) setCurrentUser(await me.json());
    setLoading(false);
  }

  useEffect(() => {
    setLoading(true);
    loadData();
    if (searchParams.get("new") === "1") setModalOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, mineOnly, currentUser?.id]);

  useEffect(() => {
    if (currentUser && !form.assigned_to) {
      setForm((f) => ({ ...f, assigned_to: String(currentUser.id) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        contact_id: form.contact_id ? Number(form.contact_id) : null,
        assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
      }),
    });
    toast("تم إنشاء المهمة");
    setModalOpen(false);
    setForm({ title: "", due_date: "", priority: "medium", contact_id: "", assigned_to: currentUser ? String(currentUser.id) : "" });
    loadData();
  }

  async function toggleTask(task: Task) {
    await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, completed: !task.completed }),
    });
    loadData();
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await fetch(`/api/tasks?id=${deleteId}`, { method: "DELETE" });
    toast("تم الحذف");
    setDeleteId(null);
    loadData();
  }

  const priorityColor: Record<string, "red" | "blue" | "slate"> = {
    high: "red",
    medium: "blue",
    low: "slate",
  };

  const pending = tasks.filter((t) => !t.completed).length;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-extrabold text-violet-950">المهام</h1>
          <p className="text-sm text-violet-400 mt-0.5">{pending} مهمة معلقة</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          مهمة جديدة
        </Button>
      </div>

      <PageToolbar>
        <div className="flex gap-1">
          {(["pending", "completed", "all"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === f ? "bg-violet-600 text-white" : "text-violet-600 hover:bg-slate-100"
              }`}
            >
              {f === "pending" ? "معلقة" : f === "completed" ? "مكتملة" : "الكل"}
            </button>
          ))}
        </div>
        <button
          onClick={() => setMineOnly(!mineOnly)}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            mineOnly ? "bg-violet-600 text-white" : "text-violet-600 hover:bg-slate-100 border border-violet-100"
          }`}
        >
          مهامي فقط
        </button>
      </PageToolbar>

      <Card padding={false}>
        {loading ? (
          <p className="text-center py-16 text-violet-300 text-sm">جاري التحميل...</p>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<CheckSquare size={28} />}
            title="لا توجد مهام"
            actionLabel="إضافة مهمة"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead>
                <tr>
                  <th className="w-10"></th>
                  <th>المهمة</th>
                  <th>العميل</th>
                  <th>المسؤول</th>
                  <th>الموعد</th>
                  <th>الأولوية</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const priority = TASK_PRIORITIES.find((p) => p.id === task.priority);
                  const overdue = !task.completed && isOverdue(task.due_date);
                  const dueToday = !task.completed && isDueToday(task.due_date);

                  return (
                    <tr key={task.id} className={overdue ? "bg-red-50/50" : dueToday ? "bg-amber-50/50" : ""}>
                      <td>
                        <input
                          type="checkbox"
                          checked={!!task.completed}
                          onChange={() => toggleTask(task)}
                          className="w-4 h-4 accent-violet-600 cursor-pointer"
                        />
                      </td>
                      <td>
                        <span className={`font-medium ${task.completed ? "line-through text-violet-300" : "text-violet-950"}`}>
                          {task.title}
                        </span>
                      </td>
                      <td>
                        {task.contact_name ? (
                          <Link href={`/contacts/${task.contact_id}`} className="text-violet-600 text-sm hover:underline">
                            {task.contact_name}
                          </Link>
                        ) : "—"}
                      </td>
                      <td className="text-violet-500 text-sm">{task.assigned_name || "—"}</td>
                      <td>
                        {task.due_date ? (
                          <span className={`text-sm ${overdue ? "text-red-600 font-medium" : "text-violet-400"}`}>
                            {formatDate(task.due_date)}
                            {overdue && " ⚠️"}
                          </span>
                        ) : "—"}
                      </td>
                      <td>
                        <Badge color={priorityColor[task.priority] || "slate"}>{priority?.label}</Badge>
                      </td>
                      <td>
                        <button onClick={() => setDeleteId(task.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-violet-300 hover:text-red-500">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="مهمة جديدة">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="عنوان المهمة *" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Input label="تاريخ الاستحقاق" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          <Select label="الأولوية" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {TASK_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </Select>
          <Select label="العميل" value={form.contact_id} onChange={(e) => setForm({ ...form, contact_id: e.target.value })}>
            <option value="">— بدون عميل —</option>
            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select label="المسؤول" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
            <option value="">— بدون —</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <div className="flex gap-3">
            <Button type="submit" className="flex-1">إنشاء</Button>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>إلغاء</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="حذف المهمة"
        message="هل أنت متأكد من حذف هذه المهمة؟ لا يمكن التراجع عن هذا الإجراء."
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense>
      <TasksContent />
    </Suspense>
  );
}
