import { NextRequest, NextResponse } from "next/server";
import { getNotifications, markNotificationsRead } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const data = await getNotifications(session.id);
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const { id, mark_all_read } = await request.json();
  await markNotificationsRead(session.id, { id, markAll: mark_all_read });

  return NextResponse.json({ success: true });
}
