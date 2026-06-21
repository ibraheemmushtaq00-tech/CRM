import { NextRequest, NextResponse } from "next/server";
import { listTasks, createTask, updateTask, deleteTask, logAudit } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const completed = new URL(request.url).searchParams.get("completed") as "0" | "1" | null;
  const assigned = new URL(request.url).searchParams.get("assigned_to");
  const tasks = await listTasks({
    completed: completed ?? undefined,
    assigned: assigned ? Number(assigned) : undefined,
  });
  return NextResponse.json(tasks);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const { title, due_date = null, priority = "medium", contact_id = null, deal_id = null, assigned_to = null } = body;

  if (!title?.trim()) return NextResponse.json({ error: "العنوان مطلوب" }, { status: 400 });

  const task = await createTask({
    title,
    due_date,
    priority,
    contact_id,
    deal_id,
    assigned_to: assigned_to ?? session?.id ?? null,
  });
  await logAudit(session?.id ?? null, session?.name ?? "", "create", "task", task.id as number, title);
  return NextResponse.json(task, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const { id, title, due_date, completed, priority, contact_id, assigned_to } = body;
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  const task = await updateTask(id, { title, due_date, completed, priority, contact_id, assigned_to });
  if (!task) return NextResponse.json({ error: "غير موجود" }, { status: 404 });

  await logAudit(session?.id ?? null, session?.name ?? "", "update", "task", id, String(title ?? task.title));
  return NextResponse.json(task);
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  await deleteTask(Number(id));
  await logAudit(session?.id ?? null, session?.name ?? "", "delete", "task", Number(id), "");
  return NextResponse.json({ success: true });
}
