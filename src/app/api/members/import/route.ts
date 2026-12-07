import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { CAMBODIA_CITIES } from "@/lib/seed-data";
import { makeId, readStore, updateStore } from "@/lib/store";
import { Industry, Member, MemberCategory } from "@/lib/types";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const VALID_CATEGORIES: MemberCategory[] = [
  "Active Member",
  "Prospective Member",
  "Lead Member",
];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      csvText?: string;
      adminId?: string;
      defaultCategory?: MemberCategory;
    };

    const state = readStore();
    const admin = state.administrators.find((a) => a.id === body.adminId && a.active);
    if (!admin) {
      return NextResponse.json(
        { error: "Only the 3 authorized Administrators can bulk import members." },
        { status: 403 }
      );
    }

    const rawCsv = (body.csvText || "").trim();
    if (!rawCsv) {
      return NextResponse.json({ error: "CSV content is empty." }, { status: 400 });
    }

    const lines = rawCsv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return NextResponse.json(
        { error: "CSV must include a header row and at least one member row." },
        { status: 400 }
      );
    }

    const headers = parseCsvLine(lines[0]).map((h) =>
      h.toLowerCase().replace(/[^a-z0-9]/g, "")
    );

    const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));
    const iCompany = idx(["companyname", "company", "organization"]);
    const iContact = idx(["contactperson", "name", "fullname", "leader"]);
    const iRole = idx(["roletitle", "role", "title"]);
    const iCat = idx(["category", "membercategory", "tier"]);
    const iIndustry = idx(["industry", "sector"]);
    const iCity = idx(["city", "province", "location"]);
    const iTelegram = idx(["telegramhandle", "telegram"]);
    const iPhone = idx(["phone", "mobile", "contactnumber"]);
    const iEmail = idx(["email"]);
    const iSupplies = idx(["productsservices", "products", "supplies", "services"]);
    const iNeeds = idx(["supplierneeds", "needs", "seeking"]);

    if (iCompany === -1 || iContact === -1) {
      return NextResponse.json(
        { error: "CSV must contain 'companyName' and 'contactPerson' columns." },
        { status: 400 }
      );
    }

    const existingHandles = new Set(
      state.members.map((m) => m.telegramHandle.toLowerCase())
    );
    const existingCompanies = new Set(
      state.members.map((m) => m.companyName.toLowerCase())
    );

    const created: Member[] = [];
    let skippedDuplicates = 0;
    const now = new Date().toISOString();

    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const companyName = cols[iCompany]?.trim();
      const contactPerson = cols[iContact]?.trim();
      if (!companyName || !contactPerson) continue;

      const rawTg = iTelegram >= 0 ? cols[iTelegram]?.trim() : "";
      const telegramHandle = rawTg
        ? rawTg.startsWith("@")
          ? rawTg
          : `@${rawTg}`
        : `@${contactPerson.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;

      if (
        existingHandles.has(telegramHandle.toLowerCase()) ||
        existingCompanies.has(companyName.toLowerCase())
      ) {
        skippedDuplicates++;
        continue;
      }

      const rawCat = iCat >= 0 ? cols[iCat]?.trim() : "";
      const category: MemberCategory = VALID_CATEGORIES.includes(rawCat as MemberCategory)
        ? (rawCat as MemberCategory)
        : body.defaultCategory || "Lead Member";

      const rawCity = iCity >= 0 ? cols[iCity]?.trim() : "Phnom Penh";
      const city = CAMBODIA_CITIES.includes(rawCity as (typeof CAMBODIA_CITIES)[number])
        ? rawCity
        : "Phnom Penh";

      const splitSemi = (val?: string) =>
        (val || "")
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean);

      const newMember: Member = {
        id: makeId("mem"),
        companyName,
        contactPerson,
        roleTitle: (iRole >= 0 && cols[iRole]?.trim()) || "Executive",
        category,
        industry: ((iIndustry >= 0 && cols[iIndustry]?.trim()) as Industry) || "Unclassified",
        city,
        chapter: city === "Siem Reap" ? "CC Siem Reap" : "CC Phnom Penh",
        phone: (iPhone >= 0 && cols[iPhone]?.trim()) || "+855 12 000 000",
        email: (iEmail >= 0 && cols[iEmail]?.trim()) || "",
        telegramHandle,
        sources: ["Chapter Referral"],
        bio: `Imported via CSV bulk upload by ${admin.name} (Cambodia Member Database).`,
        productsServices: splitSemi(iSupplies >= 0 ? cols[iSupplies] : ""),
        supplierNeeds: splitSemi(iNeeds >= 0 ? cols[iNeeds] : ""),
        targetCustomers: [],
        partnershipInterests: [],
        verifiedTelegramBot: category === "Active Member",
        lastActiveAt: now,
        createdAt: now,
        addedByAdminId: admin.id,
      };

      existingHandles.add(telegramHandle.toLowerCase());
      existingCompanies.add(companyName.toLowerCase());
      created.push(newMember);
    }

    if (created.length > 0) {
      updateStore((s) => {
        s.members.unshift(...created);
        s.adminAuditLog.unshift({
          id: makeId("aud"),
          adminId: admin.id,
          adminName: admin.name,
          action: "CSV Bulk Member Import",
          detail: `Imported ${created.length} Cambodia member(s) (${skippedDuplicates} duplicate(s) skipped).`,
          createdAt: now,
        });
      });

      await createAndDispatchTelegramAlert({
        audience: "admin",
        alertType: "new_member_joined",
        title: `CSV Bulk Import: ${created.length} Members Added`,
        message: `📊 Admin Alert: ${admin.name} imported ${created.length} Cambodia member(s) via CSV (${skippedDuplicates} duplicates skipped).`,
        telegramChannel: "@cc_cambodia_admins",
      });

      const activeImported = created.filter((m) => m.category === "Active Member");
      if (activeImported.length > 0) {
        await createAndDispatchTelegramAlert({
          audience: "member",
          alertType: "new_member_joined",
          title: `${activeImported.length} New Active Member(s) Joined`,
          message: `🎉 Welcome our newest Cambodia Active Member(s): ${activeImported
            .map((m) => `${m.contactPerson} (${m.companyName}, ${m.telegramHandle})`)
            .join(", ")}!`,
          telegramChannel: "@cc_phnompenh_active",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      importedCount: created.length,
      skippedDuplicates,
      members: created,
    });
  } catch {
    return NextResponse.json({ error: "CSV bulk import failed." }, { status: 400 });
  }
}
