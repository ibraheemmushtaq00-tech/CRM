import { NextRequest, NextResponse } from "next/server";
import {
  listContacts,
  getContactDetail,
  createContact,
  updateContact,
  deleteContact,
  logAudit,
} from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const assigned = searchParams.get("assigned_to");
  const page = Number(searchParams.get("page") || 1);
  const limit = Number(searchParams.get("limit") || 50);

  if (id) {
    const data = await getContactDetail(Number(id));
    if (!data) return NextResponse.json({ error: "غير موجود" }, { status: 404 });
    return NextResponse.json(data);
  }

  const result = await listContacts({
    assigned: assigned ? Number(assigned) : undefined,
    page,
    limit,
  });

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const { name, email = "", phone = "", company = "", notes = "", status = "active", assigned_to = null } = body;

  if (!name?.trim()) return NextResponse.json({ error: "الاسم مطلوب" }, { status: 400 });

  const contact = await createContact({ name, email, phone, company, notes, status, assigned_to });
  await logAudit(session?.id ?? null, session?.name ?? "", "create", "contact", contact.id as number, name);
  return NextResponse.json(contact, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const { id, name, email, phone, company, notes, status, assigned_to } = body;
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  const contact = await updateContact(id, { name, email, phone, company, notes, status, assigned_to });
  if (!contact) return NextResponse.json({ error: "غير موجود" }, { status: 404 });

  await logAudit(session?.id ?? null, session?.name ?? "", "update", "contact", id, String(name ?? contact.name));
  return NextResponse.json(contact);
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  await deleteContact(Number(id));
  await logAudit(session?.id ?? null, session?.name ?? "", "delete", "contact", Number(id), "");
  return NextResponse.json({ success: true });
}
