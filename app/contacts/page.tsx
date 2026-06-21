"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Download, LayoutGrid, List, Pencil, Trash2, Mail, Phone, Building2 } from "lucide-react";
import Modal from "@/components/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Avatar from "@/components/ui/Avatar";
import EmptyState from "@/components/ui/EmptyState";
import PageToolbar from "@/components/ui/PageToolbar";
import Pagination from "@/components/ui/Pagination";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/Toast";
import { CONTACT_STATUSES } from "@/lib/constants";
import type { Contact, User } from "@/lib/types";

const emptyForm = { name: "", email: "", phone: "", company: "", notes: "", status: "active", assigned_to: "" };

function ContactsContent() {
  const searchParams = useSearchParams();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState<"table" | "grid">("table");
  const [users, setUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const limit = 15;
  const { toast } = useToast();

  async function loadContacts() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const [cRes, uRes] = await Promise.all([fetch(`/api/contacts?${params}`), fetch("/api/users")]);
    const data = await cRes.json();
    setContacts(data.contacts ?? data);
    setTotal(data.total ?? (data.contacts ?? data).length);
    setUsers(await uRes.json());
    setLoading(false);
  }

  useEffect(() => {
    loadContacts();
    if (searchParams.get("new") === "1") {
      openAdd();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(c: Contact) {
    setEditingId(c.id);
    setForm({
      name: c.name,
      email: c.email,
      phone: c.phone,
      company: c.company,
      notes: c.notes || "",
      status: c.status || "active",
      assigned_to: c.assigned_to ? String(c.assigned_to) : "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const method = editingId ? "PATCH" : "POST";
    const body = editingId
      ? { id: editingId, ...form, assigned_to: form.assigned_to ? Number(form.assigned_to) : null }
      : { ...form, assigned_to: form.assigned_to ? Number(form.assigned_to) : null };
    const res = await fetch("/api/contacts", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast(editingId ? "تم تحديث جهة الاتصال" : "تمت الإضافة بنجاح");
      setModalOpen(false);
      loadContacts();
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await fetch(`/api/contacts?id=${deleteId}`, { method: "DELETE" });
    toast("تم الحذف");
    setDeleteId(null);
    loadContacts();
  }

  const filtered = contacts.filter((c) => {
    const q = search.toLowerCase();
    const match =
      !search ||
      c.name.includes(search) ||
      c.email.toLowerCase().includes(q) ||
      c.company.includes(search) ||
      c.phone.includes(search);
    const status = statusFilter === "all" || c.status === statusFilter;
    return match && status;
  });

  function statusBadge(status: string) {
    const map: Record<string, "green" | "amber" | "slate"> = {
      active: "green",
      lead: "amber",
      inactive: "slate",
    };
    const label = CONTACT_STATUSES.find((s) => s.id === status);
    return <Badge color={map[status] || "slate"}>{label?.label || status}</Badge>;
  }

  return (
    <div className="animate-fade-in">
      {/* Page title bar - Zoho style */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-extrabold text-violet-950">جهات الاتصال</h1>
          <p className="text-sm text-violet-400 mt-0.5">{filtered.length} سجل</p>
        </div>
        <Button onClick={openAdd}>
          <Plus size={16} />
          جهة اتصال جديدة
        </Button>
      </div>

      <PageToolbar>
        <div className="flex items-center gap-2 flex-1">
          <input
            type="text"
            placeholder="بحث..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-violet-100 text-sm w-48 focus:outline-none focus:ring-2 focus:ring-violet-300/40"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-violet-100 text-sm bg-white focus:outline-none"
          >
            <option value="all">كل الحالات</option>
            {CONTACT_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <a href="/api/export/contacts">
            <Button variant="outline" size="sm">
              <Download size={14} />
              تصدير
            </Button>
          </a>
          <div className="flex rounded-lg border border-violet-100 overflow-hidden">
            <button
              onClick={() => setView("table")}
              className={`p-2 ${view === "table" ? "bg-violet-50 text-violet-600" : "text-violet-300 hover:bg-slate-50"}`}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setView("grid")}
              className={`p-2 ${view === "grid" ? "bg-violet-50 text-violet-600" : "text-violet-300 hover:bg-slate-50"}`}
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>
      </PageToolbar>

      <Card padding={false}>
        {loading ? (
          <p className="text-violet-300 text-center py-16 text-sm">جاري التحميل...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Building2 size={28} />}
            title="لا توجد جهات اتصال"
            description="ابدأ بإضافة أول جهة اتصال لإدارة علاقاتك"
            actionLabel="إضافة جهة اتصال"
            onAction={openAdd}
          />
        ) : view === "table" ? (
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>الشركة</th>
                  <th>البريد</th>
                  <th>الجوال</th>
                  <th>الحالة</th>
                  <th>المسؤول</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/contacts/${c.id}`} className="flex items-center gap-2.5 group">
                        <Avatar name={c.name} id={c.id} size="sm" />
                        <span className="font-semibold text-violet-600 group-hover:underline">{c.name}</span>
                      </Link>
                    </td>
                    <td className="text-violet-600">{c.company || "—"}</td>
                    <td className="text-violet-400">{c.email || "—"}</td>
                    <td className="text-violet-400">{c.phone || "—"}</td>
                    <td>{statusBadge(c.status)}</td>
                    <td className="text-violet-500 text-sm">{c.assigned_name || "—"}</td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-violet-50 text-violet-300 hover:text-violet-600">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => setDeleteId(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-violet-300 hover:text-red-500">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
            {filtered.map((c) => (
              <div key={c.id} className="border border-violet-50 rounded-xl p-4 hover:shadow-md transition-all group">
                <div className="flex items-start justify-between">
                  <Link href={`/contacts/${c.id}`} className="flex items-center gap-3">
                    <Avatar name={c.name} id={c.id} />
                    <div>
                      <p className="font-bold text-violet-950 group-hover:text-violet-600 transition-colors">{c.name}</p>
                      {statusBadge(c.status)}
                    </div>
                  </Link>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-violet-50 text-violet-300 hover:text-violet-600">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => setDeleteId(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-violet-300 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  {c.company && <p className="text-xs text-violet-400 flex items-center gap-1.5"><Building2 size={12} />{c.company}</p>}
                  {c.email && <p className="text-xs text-violet-400 flex items-center gap-1.5"><Mail size={12} />{c.email}</p>}
                  {c.phone && <p className="text-xs text-violet-400 flex items-center gap-1.5"><Phone size={12} />{c.phone}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
        {!loading && filtered.length > 0 && view === "table" && (
          <Pagination page={page} total={total} limit={limit} onPageChange={setPage} />
        )}
      </Card>

      <ConfirmModal
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="حذف جهة الاتصال"
        message="هل أنت متأكد من حذف جهة الاتصال؟ سيتم حذف جميع البيانات المرتبطة بها."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "تعديل جهة الاتصال" : "جهة اتصال جديدة"}
        subtitle="أدخل بيانات جهة الاتصال"
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="الاسم *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="الشركة" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            <Input label="البريد الإلكتروني" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="الجوال" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Select label="الحالة" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {CONTACT_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </Select>
            <Select label="المسؤول" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
              <option value="">— بدون —</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          </div>
          <Textarea label="ملاحظات" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-3 pt-2">
            <Button type="submit" className="flex-1">{editingId ? "حفظ التعديلات" : "إنشاء"}</Button>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>إلغاء</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function ContactsPage() {
  return (
    <Suspense>
      <ContactsContent />
    </Suspense>
  );
}
