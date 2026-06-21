import { NextRequest, NextResponse } from "next/server";
import { listActivities, createActivity, logAudit } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const activities = await listActivities();
  return NextResponse.json(activities);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const { type, notes = "", contact_id = null, deal_id = null } = body;

  if (!type?.trim()) {
    return NextResponse.json({ error: "نوع النشاط مطلوب" }, { status: 400 });
  }

  const activity = await createActivity({
    type,
    notes,
    contact_id,
    deal_id,
    user_id: session?.id ?? null,
  });
  await logAudit(session?.id ?? null, session?.name ?? "", "create", "activity", activity.id as number, type);
  return NextResponse.json(activity, { status: 201 });
}
