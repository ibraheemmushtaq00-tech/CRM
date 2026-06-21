import { NextRequest, NextResponse } from "next/server";
import { getAllSettings, setSetting, logAudit } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  return NextResponse.json(await getAllSettings());
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await request.json();
  const allowed = ["company_name", "currency", "currency_symbol", "timezone"];
  for (const key of allowed) {
    if (body[key] !== undefined) await setSetting(key, body[key]);
  }

  await logAudit(session.id, session.name, "update", "settings", null, JSON.stringify(body));
  return NextResponse.json(await getAllSettings());
}
