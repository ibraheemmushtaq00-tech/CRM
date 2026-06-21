import { NextRequest, NextResponse } from "next/server";
import { searchAll } from "@/lib/db";

export async function GET(request: NextRequest) {
  const q = new URL(request.url).searchParams.get("q")?.trim();

  if (!q || q.length < 2) {
    return NextResponse.json({ contacts: [], deals: [], tasks: [] });
  }

  return NextResponse.json(await searchAll(q));
}
