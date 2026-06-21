import { NextResponse } from "next/server";
import { getAllContactsForExport } from "@/lib/db";

export async function GET() {
  const contacts = await getAllContactsForExport();

  const header = "الاسم,البريد,الجوال,الشركة,الحالة,تاريخ الإضافة\n";
  const rows = contacts
    .map((c) =>
      [c.name, c.email, c.phone, c.company, c.status, c.created_at]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const csv = "\uFEFF" + header + rows;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="contacts.csv"',
    },
  });
}
