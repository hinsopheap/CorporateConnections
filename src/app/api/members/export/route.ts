import { NextRequest, NextResponse } from "next/server";
import { readStore } from "@/lib/store";

function csvEscape(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const isTemplate = searchParams.get("template") === "true";

  const headers = [
    "companyName",
    "contactPerson",
    "roleTitle",
    "category",
    "industry",
    "city",
    "telegramHandle",
    "phone",
    "email",
    "productsServices",
    "supplierNeeds",
  ];

  if (isTemplate) {
    const sampleRows = [
      [
        "Phnom Penh Solar Grid Co.",
        "Sovann Chhay",
        "CEO",
        "Active Member",
        "Construction",
        "Phnom Penh",
        "@sovann_solar",
        "+855 12 456 789",
        "sovann@ppsolar.kh",
        "Commercial solar panels; Battery storage EPC",
        "Customs clearance; Corporate legal advisory",
      ],
      [
        "Siem Reap Organic Spices Ltd.",
        "Mealea Dara",
        "Managing Director",
        "Prospective Member",
        "Agriculture",
        "Siem Reap",
        "@mealea_spices",
        "+855 17 221 908",
        "mealea@srspices.com",
        "Organic lemongrass; Kampot pepper retail packs",
        "Export packaging; Cold-chain trucking",
      ],
    ];
    const csv = [headers, ...sampleRows]
      .map((row) => row.map(csvEscape).join(","))
      .join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cc-cambodia-import-template.csv"',
      },
    });
  }

  const state = readStore();
  const rows = state.members.map((m) => [
    m.companyName,
    m.contactPerson,
    m.roleTitle,
    m.category,
    m.industry,
    m.city,
    m.telegramHandle,
    m.phone,
    m.email,
    m.productsServices.join("; "),
    m.supplierNeeds.join("; "),
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((v) => csvEscape(String(v ?? ""))).join(","))
    .join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cc-cambodia-members.csv"',
    },
  });
}
