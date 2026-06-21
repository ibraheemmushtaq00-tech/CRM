import "server-only";
import bcrypt from "bcryptjs";
import { Db } from "mongodb";
import { getDb } from "./mongodb";

type Doc = Record<string, unknown>;

let initialized = false;
let initPromise: Promise<Db> | null = null;

function now() {
  return new Date().toISOString();
}

function todayDate() {
  return new Date().toISOString().split("T")[0];
}

async function nextId(db: Db, name: string): Promise<number> {
  const result = await db.collection<{ _id: string; seq: number }>("counters").findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  return result!.seq;
}

async function getUserMap(db: Db): Promise<Map<number, string>> {
  const users = await db.collection("users").find({}, { projection: { id: 1, name: 1 } }).toArray();
  return new Map(users.map((u) => [u.id as number, u.name as string]));
}

async function getContactMap(db: Db): Promise<Map<number, string>> {
  const contacts = await db.collection("contacts").find({}, { projection: { id: 1, name: 1 } }).toArray();
  return new Map(contacts.map((c) => [c.id as number, c.name as string]));
}

function withAssignedName<T extends { assigned_to?: number | null }>(item: T, userMap: Map<number, string>) {
  return {
    ...item,
    assigned_name: item.assigned_to ? userMap.get(item.assigned_to) : undefined,
  };
}

export async function ensureDb() {
  if (initialized) return getDb();
  if (!initPromise) initPromise = doInit();
  return initPromise;
}

async function doInit() {
  const db = await getDb();

  await Promise.all([
    db.collection("users").createIndex({ id: 1 }, { unique: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("contacts").createIndex({ id: 1 }, { unique: true }),
    db.collection("deals").createIndex({ id: 1 }, { unique: true }),
    db.collection("tasks").createIndex({ id: 1 }, { unique: true }),
    db.collection("activities").createIndex({ id: 1 }, { unique: true }),
    db.collection("notifications").createIndex({ id: 1 }, { unique: true }),
    db.collection("audit_log").createIndex({ id: 1 }, { unique: true }),
    db.collection("settings").createIndex({ key: 1 }, { unique: true }),
  ]);

  await seedDefaults(db);
  const contactCount = await db.collection("contacts").countDocuments();
  if (contactCount === 0) await seedData(db);
  else await seedTasksIfEmpty(db);

  await generateNotifications(db);
  initialized = true;
  return db;
}

async function seedDefaults(db: Db) {
  const adminExists = await db.collection("users").findOne({ email: "admin@crm.com" });
  if (!adminExists) {
    const hash = bcrypt.hashSync("admin123", 10);
    try {
      await db.collection("users").insertMany([
        { id: 1, name: "مدير المبيعات", email: "admin@crm.com", password_hash: hash, role: "admin", created_at: now() },
        { id: 2, name: "سارة أحمد", email: "sara@crm.com", password_hash: hash, role: "employee", created_at: now() },
      ]);
      await db.collection<{ _id: string; seq: number }>("counters").updateOne(
        { _id: "users" },
        { $set: { seq: 2 } },
        { upsert: true }
      );
    } catch {
      // race during parallel init — ignore duplicate key
    }
  }

  const settingsCount = await db.collection("settings").countDocuments();
  if (settingsCount === 0) {
    const defaults = [
      { key: "company_name", value: "Aurora CRM" },
      { key: "currency", value: "IQD" },
      { key: "currency_symbol", value: "د.ع" },
      { key: "timezone", value: "Asia/Baghdad" },
    ];
    await db.collection("settings").insertMany(defaults);
  }
}

async function seedData(db: Db) {
  const admin = await db.collection("users").findOne({ role: "admin" });
  const adminId = admin?.id ?? null;

  const contacts = [
    { name: "أحمد محمد", email: "ahmed@example.com", phone: "0501234567", company: "شركة النور", status: "active" },
    { name: "سارة علي", email: "sara@example.com", phone: "0559876543", company: "مؤسسة الأمل", status: "lead" },
    { name: "خالد العتيبي", email: "khalid@example.com", phone: "0541112233", company: "تقنية المستقبل", status: "active" },
  ];

  const contactIds: number[] = [];
  for (const c of contacts) {
    const id = await nextId(db, "contacts");
    await db.collection("contacts").insertOne({
      id,
      ...c,
      notes: "",
      assigned_to: adminId,
      created_at: now(),
      updated_at: now(),
    });
    contactIds.push(id);
  }

  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  const closeDate = nextMonth.toISOString().split("T")[0];

  const deals = [
    { title: "عقد صيانة سنوي", value: 50000, stage: "negotiation", contact_id: contactIds[0], expected_close_date: closeDate },
    { title: "تطوير موقع إلكتروني", value: 25000, stage: "proposal", contact_id: contactIds[1], expected_close_date: closeDate },
    { title: "استشارة تقنية", value: 8000, stage: "new", contact_id: contactIds[2], expected_close_date: null },
    { title: "تطبيق جوال", value: 75000, stage: "won", contact_id: contactIds[0], expected_close_date: null },
  ];

  for (const d of deals) {
    const id = await nextId(db, "deals");
    await db.collection("deals").insertOne({
      id,
      ...d,
      notes: "",
      assigned_to: adminId,
      created_at: now(),
      updated_at: now(),
    });
  }

  const activities = [
    { type: "call", notes: "مكالمة متابعة مع أحمد", contact_id: contactIds[0] },
    { type: "meeting", notes: "اجتماع عرض سعر مع سارة", contact_id: contactIds[1] },
    { type: "email", notes: "إرسال عرض فني لخالد", contact_id: contactIds[2] },
  ];

  for (const a of activities) {
    const id = await nextId(db, "activities");
    await db.collection("activities").insertOne({
      id,
      ...a,
      deal_id: null,
      user_id: adminId,
      created_at: now(),
    });
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const due = tomorrow.toISOString().split("T")[0];

  const tasks = [
    { title: "متابعة عرض السعر", due_date: due, priority: "high", contact_id: contactIds[0] },
    { title: "إرسال العقد النهائي", due_date: due, priority: "medium", contact_id: contactIds[1] },
  ];

  for (const t of tasks) {
    const id = await nextId(db, "tasks");
    await db.collection("tasks").insertOne({
      id,
      ...t,
      completed: 0,
      deal_id: null,
      assigned_to: adminId,
      created_at: now(),
      updated_at: now(),
    });
  }
}

async function seedTasksIfEmpty(db: Db) {
  const taskCount = await db.collection("tasks").countDocuments();
  if (taskCount > 0) return;

  const admin = await db.collection("users").findOne({});
  const contacts = await db.collection("contacts").find({}).limit(2).toArray();
  if (contacts.length === 0) return;

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const due = tomorrow.toISOString().split("T")[0];

  const items = [
    { title: "متابعة العملاء الجدد", due_date: due, priority: "high", contact_id: contacts[0].id },
    ...(contacts[1] ? [{ title: "مراجعة الصفقات", due_date: due, priority: "medium", contact_id: contacts[1].id }] : []),
  ];

  for (const t of items) {
    const id = await nextId(db, "tasks");
    await db.collection("tasks").insertOne({
      id,
      ...t,
      completed: 0,
      deal_id: null,
      assigned_to: admin?.id ?? null,
      created_at: now(),
      updated_at: now(),
    });
  }
}

// ─── Settings ───────────────────────────────────────────────

export async function getSetting(key: string, fallback = "") {
  const db = await ensureDb();
  const row = await db.collection("settings").findOne({ key });
  return (row?.value as string) ?? fallback;
}

export async function getAllSettings() {
  const db = await ensureDb();
  const rows = await db.collection("settings").find({}).toArray();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setSetting(key: string, value: string) {
  const db = await ensureDb();
  await db.collection("settings").updateOne({ key }, { $set: { key, value } }, { upsert: true });
}

// ─── Audit ──────────────────────────────────────────────────

export async function logAudit(
  userId: number | null,
  userName: string,
  action: string,
  entity: string,
  entityId: number | null,
  details = ""
) {
  const db = await ensureDb();
  const id = await nextId(db, "audit_log");
  await db.collection("audit_log").insertOne({
    id,
    user_id: userId,
    user_name: userName,
    action,
    entity,
    entity_id: entityId,
    details,
    created_at: now(),
  });
}

export async function getAuditLog(limit = 20) {
  const db = await ensureDb();
  return db.collection("audit_log").find({}).sort({ created_at: -1 }).limit(limit).toArray();
}

// ─── Users ──────────────────────────────────────────────────

export async function getUserByEmail(email: string) {
  const db = await ensureDb();
  return db.collection("users").findOne({ email }) as Promise<{
    id: number;
    name: string;
    email: string;
    password_hash: string;
    role: string;
  } | null>;
}

export async function getAllUsers() {
  const db = await ensureDb();
  return db.collection("users").find({}, { projection: { password_hash: 0 } }).sort({ name: 1 }).toArray();
}

// ─── Contacts ───────────────────────────────────────────────

export async function listContacts(opts: { assigned?: number; page?: number; limit?: number }) {
  const db = await ensureDb();
  const page = opts.page ?? 1;
  const limit = opts.limit ?? 50;
  const filter: Doc = {};
  if (opts.assigned) filter.assigned_to = opts.assigned;

  const [contacts, total, userMap] = await Promise.all([
    db.collection("contacts").find(filter).sort({ created_at: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
    db.collection("contacts").countDocuments(filter),
    getUserMap(db),
  ]);

  return {
    contacts: contacts.map((c) => withAssignedName(c as { assigned_to?: number | null }, userMap)),
    total,
    page,
    limit,
  };
}

export async function getContactDetail(id: number) {
  const db = await ensureDb();
  const contact = await db.collection("contacts").findOne({ id });
  if (!contact) return null;

  const [userMap, contactMap] = await Promise.all([getUserMap(db), getContactMap(db)]);

  const [deals, activities, tasks] = await Promise.all([
    db.collection("deals").find({ contact_id: id }).sort({ created_at: -1 }).toArray(),
    db.collection("activities").find({ contact_id: id }).sort({ created_at: -1 }).toArray(),
    db.collection("tasks").find({ contact_id: id }).sort({ completed: 1, due_date: 1 }).toArray(),
  ]);

  return {
    contact: withAssignedName(contact as { assigned_to?: number | null }, userMap),
    deals: deals.map((d) => ({
      ...withAssignedName(d as { assigned_to?: number | null }, userMap),
      contact_name: d.contact_id ? contactMap.get(d.contact_id as number) : undefined,
    })),
    activities: activities.map((a) => ({
      ...a,
      user_name: a.user_id ? userMap.get(a.user_id as number) : undefined,
    })),
    tasks: tasks.map((t) => withAssignedName(t as { assigned_to?: number | null }, userMap)),
  };
}

export async function createContact(data: {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  notes?: string;
  status?: string;
  assigned_to?: number | null;
}) {
  const db = await ensureDb();
  const id = await nextId(db, "contacts");
  const doc = {
    id,
    name: data.name.trim(),
    email: data.email ?? "",
    phone: data.phone ?? "",
    company: data.company ?? "",
    notes: data.notes ?? "",
    status: data.status ?? "active",
    assigned_to: data.assigned_to ?? null,
    created_at: now(),
    updated_at: now(),
  };
  await db.collection("contacts").insertOne(doc);
  const userMap = await getUserMap(db);
  return withAssignedName(doc, userMap);
}

export async function updateContact(
  id: number,
  data: Partial<{ name: string; email: string; phone: string; company: string; notes: string; status: string; assigned_to: number | null }>
) {
  const db = await ensureDb();
  const existing = await db.collection("contacts").findOne({ id });
  if (!existing) return null;

  const update = {
    name: data.name ?? existing.name,
    email: data.email ?? existing.email,
    phone: data.phone ?? existing.phone,
    company: data.company ?? existing.company,
    notes: data.notes ?? existing.notes,
    status: data.status ?? existing.status,
    assigned_to: data.assigned_to !== undefined ? data.assigned_to : existing.assigned_to,
    updated_at: now(),
  };

  await db.collection("contacts").updateOne({ id }, { $set: update });
  const userMap = await getUserMap(db);
  return withAssignedName({ ...existing, ...update, id }, userMap);
}

export async function deleteContact(id: number) {
  const db = await ensureDb();
  await db.collection("contacts").deleteOne({ id });
}

export async function getAllContactsForExport() {
  const db = await ensureDb();
  return db.collection("contacts").find({}).sort({ name: 1 }).toArray();
}

// ─── Deals ──────────────────────────────────────────────────

export async function listDeals(opts: { assigned?: number } = {}) {
  const db = await ensureDb();
  const filter: Doc = {};
  if (opts.assigned) filter.assigned_to = opts.assigned;

  const [deals, userMap, contactMap] = await Promise.all([
    db.collection("deals").find(filter).sort({ created_at: -1 }).toArray(),
    getUserMap(db),
    getContactMap(db),
  ]);

  return deals.map((d) => ({
    ...withAssignedName(d as { assigned_to?: number | null }, userMap),
    contact_name: d.contact_id ? contactMap.get(d.contact_id as number) : undefined,
  }));
}

export async function createDeal(data: {
  title: string;
  value?: number;
  stage?: string;
  contact_id?: number | null;
  notes?: string;
  assigned_to?: number | null;
  expected_close_date?: string | null;
}) {
  const db = await ensureDb();
  const id = await nextId(db, "deals");
  const doc = {
    id,
    title: data.title.trim(),
    value: Number(data.value) || 0,
    stage: data.stage ?? "new",
    contact_id: data.contact_id ?? null,
    notes: data.notes ?? "",
    assigned_to: data.assigned_to ?? null,
    expected_close_date: data.expected_close_date ?? null,
    created_at: now(),
    updated_at: now(),
  };
  await db.collection("deals").insertOne(doc);
  const [userMap, contactMap] = await Promise.all([getUserMap(db), getContactMap(db)]);
  return {
    ...withAssignedName(doc, userMap),
    contact_name: doc.contact_id ? contactMap.get(doc.contact_id) : undefined,
  };
}

export async function updateDeal(
  id: number,
  data: Partial<{
    stage: string;
    title: string;
    value: number;
    contact_id: number | null;
    notes: string;
    assigned_to: number | null;
    expected_close_date: string | null;
  }>
) {
  const db = await ensureDb();
  const existing = await db.collection("deals").findOne({ id });
  if (!existing) return null;

  const update = {
    stage: data.stage ?? existing.stage,
    title: data.title ?? existing.title,
    value: data.value ?? existing.value,
    contact_id: data.contact_id !== undefined ? data.contact_id : existing.contact_id,
    notes: data.notes ?? existing.notes,
    assigned_to: data.assigned_to !== undefined ? data.assigned_to : existing.assigned_to,
    expected_close_date: data.expected_close_date !== undefined ? data.expected_close_date : existing.expected_close_date,
    updated_at: now(),
  };

  await db.collection("deals").updateOne({ id }, { $set: update });
  const [userMap, contactMap] = await Promise.all([getUserMap(db), getContactMap(db)]);
  return {
    ...withAssignedName({ ...existing, ...update, id }, userMap),
    contact_name: update.contact_id ? contactMap.get(update.contact_id as number) : undefined,
  };
}

export async function deleteDeal(id: number) {
  const db = await ensureDb();
  await db.collection("deals").deleteOne({ id });
}

// ─── Tasks ──────────────────────────────────────────────────

export async function listTasks(opts: { completed?: "0" | "1"; assigned?: number } = {}) {
  const db = await ensureDb();
  const filter: Doc = {};
  if (opts.completed === "0") filter.completed = 0;
  else if (opts.completed === "1") filter.completed = 1;
  if (opts.assigned) filter.assigned_to = opts.assigned;

  const [tasks, userMap, contactMap] = await Promise.all([
    db.collection("tasks").find(filter).sort({ completed: 1, due_date: 1, created_at: -1 }).toArray(),
    getUserMap(db),
    getContactMap(db),
  ]);

  return tasks.map((t) => ({
    ...withAssignedName(t as { assigned_to?: number | null }, userMap),
    contact_name: t.contact_id ? contactMap.get(t.contact_id as number) : undefined,
  }));
}

export async function createTask(data: {
  title: string;
  due_date?: string | null;
  priority?: string;
  contact_id?: number | null;
  deal_id?: number | null;
  assigned_to?: number | null;
}) {
  const db = await ensureDb();
  const id = await nextId(db, "tasks");
  const doc = {
    id,
    title: data.title.trim(),
    due_date: data.due_date ?? null,
    priority: data.priority ?? "medium",
    contact_id: data.contact_id ?? null,
    deal_id: data.deal_id ?? null,
    assigned_to: data.assigned_to ?? null,
    completed: 0,
    created_at: now(),
    updated_at: now(),
  };
  await db.collection("tasks").insertOne(doc);
  const [userMap, contactMap] = await Promise.all([getUserMap(db), getContactMap(db)]);
  return {
    ...withAssignedName(doc, userMap),
    contact_name: doc.contact_id ? contactMap.get(doc.contact_id) : undefined,
  };
}

export async function updateTask(
  id: number,
  data: Partial<{
    title: string;
    due_date: string | null;
    completed: boolean;
    priority: string;
    contact_id: number | null;
    assigned_to: number | null;
  }>
) {
  const db = await ensureDb();
  const existing = await db.collection("tasks").findOne({ id });
  if (!existing) return null;

  const update = {
    title: data.title ?? existing.title,
    due_date: data.due_date !== undefined ? data.due_date : existing.due_date,
    completed: data.completed !== undefined ? (data.completed ? 1 : 0) : existing.completed,
    priority: data.priority ?? existing.priority,
    contact_id: data.contact_id !== undefined ? data.contact_id : existing.contact_id,
    assigned_to: data.assigned_to !== undefined ? data.assigned_to : existing.assigned_to,
    updated_at: now(),
  };

  await db.collection("tasks").updateOne({ id }, { $set: update });
  const [userMap, contactMap] = await Promise.all([getUserMap(db), getContactMap(db)]);
  return {
    ...withAssignedName({ ...existing, ...update, id }, userMap),
    contact_name: update.contact_id ? contactMap.get(update.contact_id as number) : undefined,
  };
}

export async function deleteTask(id: number) {
  const db = await ensureDb();
  await db.collection("tasks").deleteOne({ id });
}

// ─── Activities ─────────────────────────────────────────────

export async function listActivities() {
  const db = await ensureDb();
  const [activities, userMap, contactMap] = await Promise.all([
    db.collection("activities").find({}).sort({ created_at: -1 }).toArray(),
    getUserMap(db),
    getContactMap(db),
  ]);

  return activities.map((a) => ({
    ...a,
    contact_name: a.contact_id ? contactMap.get(a.contact_id as number) : undefined,
    user_name: a.user_id ? userMap.get(a.user_id as number) : undefined,
  }));
}

export async function createActivity(data: {
  type: string;
  notes?: string;
  contact_id?: number | null;
  deal_id?: number | null;
  user_id?: number | null;
}) {
  const db = await ensureDb();
  const id = await nextId(db, "activities");
  const doc = {
    id,
    type: data.type.trim(),
    notes: data.notes ?? "",
    contact_id: data.contact_id ?? null,
    deal_id: data.deal_id ?? null,
    user_id: data.user_id ?? null,
    created_at: now(),
  };
  await db.collection("activities").insertOne(doc);
  const [userMap, contactMap] = await Promise.all([getUserMap(db), getContactMap(db)]);
  return {
    ...doc,
    contact_name: doc.contact_id ? contactMap.get(doc.contact_id) : undefined,
    user_name: doc.user_id ? userMap.get(doc.user_id) : undefined,
  };
}

// ─── Notifications ───────────────────────────────────────────

export async function generateNotifications(db?: Db) {
  const database = db ?? (await ensureDb());
  await database.collection("notifications").deleteMany({ read: 0 });

  const today = todayDate();

  const [overdueTasks, todayTasks, staleDeals] = await Promise.all([
    database.collection("tasks").find({
      completed: 0,
      due_date: { $ne: null, $lt: today },
    }).toArray(),
    database.collection("tasks").find({ completed: 0, due_date: today }).toArray(),
    database.collection("deals").find({
      stage: { $nin: ["won", "lost"] },
      updated_at: { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
    }).toArray(),
  ]);

  const items = [
    ...overdueTasks.map((t) => ({
      user_id: t.assigned_to ?? null,
      type: "task_overdue",
      title: "مهمة متأخرة",
      message: t.title,
      link: "/tasks",
    })),
    ...todayTasks.map((t) => ({
      user_id: t.assigned_to ?? null,
      type: "task_today",
      title: "مهمة اليوم",
      message: t.title,
      link: "/tasks",
    })),
    ...staleDeals.map((d) => ({
      user_id: d.assigned_to ?? null,
      type: "deal_stale",
      title: "صفقة بدون متابعة",
      message: d.title,
      link: "/deals",
    })),
  ];

  for (const item of items) {
    const id = await nextId(database, "notifications");
    await database.collection("notifications").insertOne({
      id,
      ...item,
      read: 0,
      created_at: now(),
    });
  }
}

export async function getNotifications(userId: number) {
  const db = await ensureDb();
  const filter = { $or: [{ user_id: null }, { user_id: userId }] };

  const [notifications, unread] = await Promise.all([
    db.collection("notifications").find(filter).sort({ read: 1, created_at: -1 }).limit(20).toArray(),
    db.collection("notifications").countDocuments({ ...filter, read: 0 }),
  ]);

  return { notifications, unread };
}

export async function markNotificationsRead(userId: number, opts: { id?: number; markAll?: boolean }) {
  const db = await ensureDb();
  const filter = { $or: [{ user_id: null }, { user_id: userId }] };

  if (opts.markAll) {
    await db.collection("notifications").updateMany(filter, { $set: { read: 1 } });
  } else if (opts.id) {
    await db.collection("notifications").updateOne({ id: opts.id }, { $set: { read: 1 } });
  }
}

// ─── Stats & Reports ────────────────────────────────────────

export async function getStats() {
  const db = await ensureDb();
  const [
    contacts,
    deals,
    totalValueAgg,
    pipelineValueAgg,
    activities,
    pendingTasks,
    wonDeals,
    totalClosed,
    leads,
  ] = await Promise.all([
    db.collection("contacts").countDocuments(),
    db.collection("deals").countDocuments({ stage: { $nin: ["won", "lost"] } }),
    db.collection("deals").aggregate([{ $match: { stage: "won" } }, { $group: { _id: null, v: { $sum: "$value" } } }]).toArray(),
    db.collection("deals").aggregate([{ $match: { stage: { $nin: ["won", "lost"] } } }, { $group: { _id: null, v: { $sum: "$value" } } }]).toArray(),
    db.collection("activities").countDocuments(),
    db.collection("tasks").countDocuments({ completed: 0 }),
    db.collection("deals").countDocuments({ stage: "won" }),
    db.collection("deals").countDocuments({ stage: { $in: ["won", "lost"] } }),
    db.collection("contacts").countDocuments({ status: "lead" }),
  ]);

  const totalValue = totalValueAgg[0]?.v ?? 0;
  const pipelineValue = pipelineValueAgg[0]?.v ?? 0;
  const conversionRate = totalClosed > 0 ? Math.round((wonDeals / totalClosed) * 100) : 0;

  return { contacts, deals, totalValue, pipelineValue, activities, pendingTasks, conversionRate, wonDeals, leads };
}

export async function getReports() {
  const db = await ensureDb();

  const [stageBreakdown, topContacts, monthlyRevenue, activityBreakdown, statusBreakdown] = await Promise.all([
    db.collection("deals").aggregate([
      { $group: { _id: "$stage", count: { $sum: 1 }, total: { $sum: "$value" } } },
      { $project: { stage: "$_id", count: 1, total: 1, _id: 0 } },
    ]).toArray(),
    db.collection("deals").aggregate([
      { $group: { _id: "$contact_id", deal_count: { $sum: 1 }, total_value: { $sum: "$value" } } },
      { $sort: { total_value: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "contacts",
          localField: "_id",
          foreignField: "id",
          as: "contact",
        },
      },
      { $unwind: { path: "$contact", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          id: "$contact.id",
          name: "$contact.name",
          company: "$contact.company",
          deal_count: 1,
          total_value: 1,
        },
      },
    ]).toArray(),
    db.collection("deals").aggregate([
      { $match: { stage: "won" } },
      {
        $group: {
          _id: { $substr: ["$created_at", 0, 7] },
          total: { $sum: "$value" },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 6 },
      { $project: { month: "$_id", total: 1, _id: 0 } },
    ]).toArray(),
    db.collection("activities").aggregate([
      { $group: { _id: "$type", count: { $sum: 1 } } },
      { $project: { type: "$_id", count: 1, _id: 0 } },
    ]).toArray(),
    db.collection("contacts").aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { status: "$_id", count: 1, _id: 0 } },
    ]).toArray(),
  ]);

  return { stageBreakdown, topContacts, monthlyRevenue, activityBreakdown, statusBreakdown };
}

export async function getDashboardData() {
  const db = await ensureDb();
  const [userMap, contactMap] = await Promise.all([getUserMap(db), getContactMap(db)]);

  const [recentDeals, pendingTasks, stageBreakdown, recentActivities] = await Promise.all([
    db.collection("deals").find({}).sort({ created_at: -1 }).limit(5).toArray(),
    db.collection("tasks").find({ completed: 0 }).sort({ due_date: 1 }).limit(5).toArray(),
    db.collection("deals").aggregate([
      { $group: { _id: "$stage", count: { $sum: 1 }, total: { $sum: "$value" } } },
      { $project: { stage: "$_id", count: 1, total: 1, _id: 0 } },
    ]).toArray(),
    db.collection("activities").find({}).sort({ created_at: -1 }).limit(4).toArray(),
  ]);

  return {
    recentDeals: recentDeals.map((d) => ({
      id: d.id as number,
      title: d.title as string,
      value: d.value as number,
      stage: d.stage as string,
      contact_name: d.contact_id ? contactMap.get(d.contact_id as number) : undefined,
    })),
    pendingTasks: pendingTasks.map((t) => ({
      id: t.id as number,
      title: t.title as string,
      due_date: t.due_date as string | null,
      contact_name: t.contact_id ? contactMap.get(t.contact_id as number) : undefined,
    })),
    stageBreakdown: stageBreakdown as Array<{ stage: string; count: number; total: number }>,
    recentActivities: recentActivities.map((a) => ({
      id: a.id as number,
      type: a.type as string,
      notes: a.notes as string,
      contact_name: a.contact_id ? contactMap.get(a.contact_id as number) : undefined,
    })),
  };
}

export async function searchAll(q: string) {
  const db = await ensureDb();
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const contactMap = await getContactMap(db);

  const [contacts, deals, tasks] = await Promise.all([
    db.collection("contacts").find({
      $or: [{ name: regex }, { email: regex }, { company: regex }, { phone: regex }],
    }).project({ id: 1, name: 1, email: 1, company: 1 }).limit(5).toArray(),
    db.collection("deals").find({ title: regex }).limit(5).toArray(),
    db.collection("tasks").find({ title: regex, completed: 0 }).limit(5).toArray(),
  ]);

  return {
    contacts: contacts.map((c) => ({ ...c, type: "contact" })),
    deals: deals.map((d) => ({
      id: d.id,
      name: d.title,
      value: d.value,
      stage: d.stage,
      contact_name: d.contact_id ? contactMap.get(d.contact_id as number) : undefined,
      type: "deal",
    })),
    tasks: tasks.map((t) => ({
      id: t.id,
      name: t.title,
      due_date: t.due_date,
      contact_name: t.contact_id ? contactMap.get(t.contact_id as number) : undefined,
      type: "task",
    })),
  };
}
