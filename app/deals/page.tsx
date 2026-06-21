"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Trash2, GripVertical } from "lucide-react";
import Modal from "@/components/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PageToolbar from "@/components/ui/PageToolbar";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/Toast";
import { STAGES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type { Deal, Contact, User } from "@/lib/types";

const emptyForm = { title: "", value: "", contact_id: "", notes: "", assigned_to: "", expected_close_date: "" };

const stageBadgeColor: Record<string, "blue" | "amber" | "green" | "red" | "purple" | "slate" | "teal"> = {
  new: "slate",
  contact: "blue",
  proposal: "amber",
  negotiation: "purple",
  won: "green",
  lost: "red",
};

function DealsContent() {
  const searchParams = useSearchParams();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [mineOnly, setMineOnly] = useState(false);
  const { toast } = useToast();

  async function loadData() {
    const params = mineOnly && currentUser ? `?assigned_to=${currentUser.id}` : "";
    const [d, c, u, me] = await Promise.all([
      fetch(`/api/deals${params}`),
      fetch("/api/contacts"),
      fetch("/api/users"),
      fetch("/api/auth/me"),
    ]);
    setDeals(await d.json());
    const cData = await c.json();
    setContacts(cData.contacts ?? cData);
    setUsers(await u.json());
    if (me.ok) setCurrentUser(await me.json());
    setLoading(false);
  }

  useEffect(() => {
    setLoading(true);
    loadData();
    if (searchParams.get("new") === "1") openAdd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mineOnly, currentUser?.id]);

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(deal: Deal) {
    setEditingId(deal.id);
    setForm({
      title: deal.title,
      value: String(deal.value),
      contact_id: deal.contact_id ? String(deal.contact_id) : "",
      notes: deal.notes || "",
      assigned_to: deal.assigned_to ? String(deal.assigned_to) : "",
      expected_close_date: deal.expected_close_date || "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      title: form.title,
      value: Number(form.value) || 0,
      contact_id: form.contact_id ? Number(form.contact_id) : null,
      notes: form.notes,
      assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
      expected_close_date: form.expected_close_date || null,
    };
    if (editingId) {
      await fetch("/api/deals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingId, ...payload }),
      });
      toast("تم تحديث الصفقة");
    } else {
      await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      toast("تم إنشاء الصفقة");
    }
    setModalOpen(false);
    loadData();
  }

  async function moveDeal(id: number, stage: string) {
    await fetch("/api/deals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, stage }),
    });
    loadData();
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await fetch(`/api/deals?id=${deleteId}`, { method: "DELETE" });
    toast("تم الحذف");
    setDeleteId(null);
    loadData();
  }

  const pipeline = deals.filter((d) => !["won", "lost"].includes(d.stage));
  const pipelineValue = pipeline.reduce((s, d) => s + d.value, 0);

  if (loading) return <p className="text-center py-16 text-violet-300">جاري التحميل...</p>;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-extrabold text-violet-950">الصفقات</h1>
          <p className="text-sm text-violet-400 mt-0.5">
            Pipeline: <span className="font-bold text-violet-600">{formatCurrency(pipelineValue)}</span>
            {" · "}{pipeline.length} صفقة نشطة
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus size={16} />
          صفقة جديدة
        </Button>
      </div>

      <PageToolbar>
        <div className="flex gap-2 flex-wrap flex-1">
          {STAGES.map((s) => {
            const count = deals.filter((d) => d.stage === s.id).length;
            const total = deals.filter((d) => d.stage === s.id).reduce((sum, d) => sum + d.value, 0);
            return (
              <div key={s.id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-violet-50 text-xs">
                <Badge color={stageBadgeColor[s.id] || "slate"}>{s.label}</Badge>
                <span className="text-violet-400">{count}</span>
                <span className="text-violet-300">·</span>
                <span className="font-medium text-slate-700">{formatCurrency(total)}</span>
              </div>
            );
          })}
        </div>
        <button
          onClick={() => setMineOnly(!mineOnly)}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            mineOnly ? "bg-violet-600 text-white" : "text-violet-600 hover:bg-slate-100 border border-violet-100"
          }`}
        >
          صفقاتي فقط
        </button>
      </PageToolbar>

      {/* Kanban */}
      <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1">
        {STAGES.map((stage) => {
          const stageDeals = deals.filter((d) => d.stage === stage.id);
          const stageTotal = stageDeals.reduce((s, d) => s + d.value, 0);

          return (
            <div
              key={stage.id}
              className="flex-shrink-0 w-64 pipeline-col"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const id = Number(e.dataTransfer.getData("dealId"));
                if (id) moveDeal(id, stage.id);
              }}
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <Badge color={stageBadgeColor[stage.id] || "slate"}>{stage.label}</Badge>
                  <span className="text-xs text-violet-300 bg-slate-100 px-1.5 py-0.5 rounded-full">
                    {stageDeals.length}
                  </span>
                </div>
                <span className="text-xs font-semibold text-violet-600">{formatCurrency(stageTotal)}</span>
              </div>

              <div className="space-y-2 min-h-[120px] bg-slate-50/80 rounded-xl p-2 border border-violet-50">
                {stageDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("dealId", String(deal.id))}
                    className="bg-white rounded-xl p-3.5 border border-violet-100 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md hover:border-violet-200 transition-all group"
                  >
                    <div className="flex items-start gap-2">
                      <GripVertical size={14} className="text-slate-300 mt-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="flex-1 min-w-0">
                        <button
                          onClick={() => openEdit(deal)}
                          className="font-semibold text-violet-950 text-sm text-right w-full hover:text-violet-600 transition-colors truncate"
                        >
                          {deal.title}
                        </button>
                        <p className="text-base font-extrabold text-violet-600 mt-1">
                          {formatCurrency(deal.value)}
                        </p>
                        {deal.contact_name && (
                          <p className="text-xs text-violet-400 mt-1 truncate">👤 {deal.contact_name}</p>
                        )}
                        {deal.expected_close_date && (
                          <p className="text-xs text-violet-400 mt-0.5">📅 {deal.expected_close_date}</p>
                        )}
                        {deal.assigned_name && (
                          <p className="text-xs text-violet-400 mt-0.5">🧑 {deal.assigned_name}</p>
                        )}
                      </div>
                      <button
                        onClick={() => setDeleteId(deal.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 text-slate-300 hover:text-red-500 transition-all"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
                {stageDeals.length === 0 && (
                  <p className="text-center text-xs text-violet-300 py-8">اسحب صفقة هنا</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "تعديل الصفقة" : "صفقة جديدة"}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="عنوان الصفقة *" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="القيمة (د.ع)" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            <Select label="العميل" value={form.contact_id} onChange={(e) => setForm({ ...form, contact_id: e.target.value })}>
              <option value="">— بدون عميل —</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select label="المسؤول" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
              <option value="">— بدون —</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
            <Input label="تاريخ الإغلاق المتوقع" type="date" value={form.expected_close_date}
              onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })} />
          </div>
          <Textarea label="ملاحظات" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-3">
            <Button type="submit" className="flex-1">{editingId ? "حفظ" : "إنشاء"}</Button>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>إلغاء</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="حذف الصفقة"
        message="هل أنت متأكد من حذف هذه الصفقة؟"
      />
    </div>
  );
}

export default function DealsPage() {
  return (
    <Suspense>
      <DealsContent />
    </Suspense>
  );
}
