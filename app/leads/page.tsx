"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, ArrowRight, UserPlus } from "lucide-react";
import Modal from "@/components/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Avatar from "@/components/ui/Avatar";
import EmptyState from "@/components/ui/EmptyState";
import PageToolbar from "@/components/ui/PageToolbar";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/Toast";
import type { Contact, User } from "@/lib/types";

const emptyForm = { name: "", email: "", phone: "", company: "", notes: "", assigned_to: "" };

function LeadsContent() {
  const searchParams = useSearchParams();
  const [leads, setLeads] = useState<Contact[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  async function loadLeads() {
    const [cRes, uRes] = await Promise.all([fetch("/api/contacts?limit=200"), fetch("/api/users")]);
    const data = await cRes.json();
    const all: Contact[] = data.contacts ?? data;
    setLeads(all.filter((c) => c.status === "lead"));
    setUsers(await uRes.json());
    setLoading(false);
  }

  useEffect(() => {
    loadLeads();
    if (searchParams.get("new") === "1") openAdd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...form,
      status: "lead",
      assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
    };
    if (editingId) {
      await fetch("/api/contacts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingId, ...payload }),
      });
      toast("تم التحديث");
    } else {
      await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      toast("تم إضافة العميل المحتمل");
    }
    setModalOpen(false);
    loadLeads();
  }

  async function convertToContact(id: number) {
    await fetch("/api/contacts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "active" }),
    });
    toast("تم تحويله إلى جهة اتصال نشطة");
    loadLeads();
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await fetch(`/api/contacts?id=${deleteId}`, { method: "DELETE" });
    toast("تم الحذف");
    setDeleteId(null);
    loadLeads();
  }

  const filtered = leads.filter(
    (l) =>
      !search ||
      l.name.includes(search) ||
      l.company.includes(search) ||
      l.email.includes(search)
  );

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-extrabold text-violet-950">العملاء المحتملون</h1>
          <p className="text-sm text-violet-400 mt-0.5">{filtered.length} عميل محتمل</p>
        </div>
        <Button onClick={openAdd}>
          <Plus size={16} />
          عميل محتمل جديد
        </Button>
      </div>

      <PageToolbar>
        <input
          type="text"
          placeholder="بحث في العملاء المحتملين..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-violet-100 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-violet-300/40"
        />
      </PageToolbar>

      <Card padding={false}>
        {loading ? (
          <p className="text-center py-16 text-violet-300 text-sm">جاري التحميل...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<UserPlus size={28} />}
            title="لا يوجد عملاء محتملون"
            description="أضف عملاء محتملين لتتبع فرص البيع الجديدة"
            actionLabel="إضافة عميل محتمل"
            onAction={openAdd}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>الشركة</th>
                  <th>البريد</th>
                  <th>الجوال</th>
                  <th>المسؤول</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <Link href={`/contacts/${lead.id}`} className="flex items-center gap-2.5">
                        <Avatar name={lead.name} id={lead.id} size="sm" />
                        <span className="font-semibold text-violet-600 hover:underline">{lead.name}</span>
                      </Link>
                    </td>
                    <td className="text-violet-600">{lead.company || "—"}</td>
                    <td className="text-violet-400">{lead.email || "—"}</td>
                    <td className="text-violet-400">{lead.phone || "—"}</td>
                    <td className="text-violet-500 text-sm">{lead.assigned_name || "—"}</td>
                    <td><Badge color="amber" dot>محتمل</Badge></td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => convertToContact(lead.id)}
                          title="تحويل لجهة اتصال"
                          className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors"
                        >
                          <ArrowRight size={12} />
                          تحويل
                        </button>
                        <button onClick={() => setDeleteId(lead.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-violet-300 hover:text-red-500">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="عميل محتمل جديد"
        subtitle="أدخل بيانات العميل المحتمل"
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="الاسم *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="الشركة" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            <Input label="البريد" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="الجوال" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Select label="المسؤول" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
              <option value="">— بدون —</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          </div>
          <Textarea label="ملاحظات" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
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
        title="حذف العميل المحتمل"
        message="هل أنت متأكد من حذف هذا العميل المحتمل؟"
      />
    </div>
  );
}

export default function LeadsPage() {
  return (
    <Suspense>
      <LeadsContent />
    </Suspense>
  );
}
