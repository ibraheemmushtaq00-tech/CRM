import { NextResponse } from "next/server";
import { getAllUsers } from "@/lib/auth";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  return NextResponse.json(await getAllUsers());
}
