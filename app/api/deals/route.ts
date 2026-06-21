import { NextRequest, NextResponse } from "next/server";
import { listDeals, createDeal, updateDeal, deleteDeal, logAudit } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const assigned = new URL(request.url).searchParams.get("assigned_to");
  const deals = await listDeals({ assigned: assigned ? Number(assigned) : undefined });
  return NextResponse.json(deals);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const { title, value = 0, stage = "new", contact_id = null, notes = "", assigned_to = null, expected_close_date = null } = body;

  if (!title?.trim()) return NextResponse.json({ error: "العنوان مطلوب" }, { status: 400 });

  const deal = await createDeal({ title, value, stage, contact_id, notes, assigned_to, expected_close_date });
  await logAudit(session?.id ?? null, session?.name ?? "", "create", "deal", deal.id as number, title);
  return NextResponse.json(deal, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const { id, stage, title, value, contact_id, notes, assigned_to, expected_close_date } = body;
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  const deal = await updateDeal(id, { stage, title, value, contact_id, notes, assigned_to, expected_close_date });
  if (!deal) return NextResponse.json({ error: "غير موجود" }, { status: 404 });

  await logAudit(session?.id ?? null, session?.name ?? "", "update", "deal", id, String(title ?? deal.title));
  return NextResponse.json(deal);
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  await deleteDeal(Number(id));
  await logAudit(session?.id ?? null, session?.name ?? "", "delete", "deal", Number(id), "");
  return NextResponse.json({ success: true });
}
