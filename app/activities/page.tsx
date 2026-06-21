"use client";

import { useEffect, useState } from "react";
import { Plus, Activity } from "lucide-react";
import Modal from "@/components/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import PageToolbar from "@/components/ui/PageToolbar";
import { Select, Textarea } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/Toast";
import { ACTIVITY_TYPES } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { Activity as ActivityType, Contact } from "@/lib/types";

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<ActivityType[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ type: "call", notes: "", contact_id: "" });
  const { toast } = useToast();

  async function loadData() {
    const [a, c] = await Promise.all([fetch("/api/activities"), fetch("/api/contacts?limit=200")]);
    setActivities(await a.json());
    const cData = await c.json();
    setContacts(cData.contacts ?? cData);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: form.type,
        notes: form.notes,
        contact_id: form.contact_id ? Number(form.contact_id) : null,
      }),
    });
    toast("تم تسجيل النشاط");
    setModalOpen(false);
    setForm({ type: "call", notes: "", contact_id: "" });
    loadData();
  }

  const filtered = filter === "all" ? activities : activities.filter((a) => a.type === filter);
  const typeInfo = (type: string) => ACTIVITY_TYPES.find((t) => t.id === type) || { label: type, icon: "📋" };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-extrabold text-violet-950">الأنشطة</h1>
          <p className="text-sm text-violet-400 mt-0.5">{activities.length} نشاط مسجل</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          تسجيل نشاط
        </Button>
      </div>

      <PageToolbar>
        <div className="flex gap-1 flex-wrap">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-sm ${filter === "all" ? "bg-violet-600 text-white" : "text-violet-600 hover:bg-slate-100"}`}
          >
            الكل
          </button>
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 ${
                filter === t.id ? "bg-violet-600 text-white" : "text-violet-600 hover:bg-slate-100"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </PageToolbar>

      <Card padding={false}>
        {loading ? (
          <p className="text-center py-16 text-violet-300 text-sm">جاري التحميل...</p>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Activity size={28} />} title="لا توجد أنشطة" actionLabel="تسجيل نشاط" onAction={() => setModalOpen(true)} />
        ) : (
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>النوع</th>
                  <th>العميل</th>
                  <th>بواسطة</th>
                  <th>الملاحظات</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((act) => {
                  const info = typeInfo(act.type);
                  return (
                    <tr key={act.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{info.icon}</span>
                          <Badge color="blue">{info.label}</Badge>
                        </div>
                      </td>
                      <td className="text-slate-700 font-medium">{act.contact_name || "—"}</td>
                      <td className="text-violet-500 text-sm">{act.user_name || "—"}</td>
                      <td className="text-violet-400 max-w-xs truncate">{act.notes || "—"}</td>
                      <td className="text-violet-300 text-sm whitespace-nowrap">{formatDateTime(act.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="تسجيل نشاط جديد">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select label="نوع النشاط" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {ACTIVITY_TYPES.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}
          </Select>
          <Select label="العميل" value={form.contact_id} onChange={(e) => setForm({ ...form, contact_id: e.target.value })}>
            <option value="">— بدون عميل —</option>
            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Textarea label="ملاحظات" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-3">
            <Button type="submit" className="flex-1">حفظ</Button>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>إلغاء</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
