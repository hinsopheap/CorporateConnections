import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  getAdminPasscode,
  getCurrentSession,
  setSessionCookie,
} from "@/lib/auth";
import { readStore } from "@/lib/store";

export async function GET() {
  const session = await getCurrentSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    session,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      role?: "admin" | "member";
      identifier?: string; // email or @telegramHandle
      passcode?: string;
    };

    const identifier = (body.identifier || "").trim().toLowerCase();
    const role = body.role || "member";
    if (!identifier) {
      return NextResponse.json(
        { error: "Please enter your email or @telegram handle." },
        { status: 400 }
      );
    }

    const normalizedHandle = identifier.startsWith("@") ? identifier : `@${identifier}`;
    const state = readStore();

    if (role === "admin") {
      const admin = state.administrators.find(
        (a) =>
          a.active &&
          (a.email.toLowerCase() === identifier ||
            a.telegramHandle.toLowerCase() === normalizedHandle)
      );
      if (!admin) {
        return NextResponse.json(
          {
            error:
              "Administrator account not recognized. Only the 3 authorized CC Cambodia Administrators may sign in.",
          },
          { status: 403 }
        );
      }

      if ((body.passcode || "").trim() !== getAdminPasscode()) {
        return NextResponse.json(
          { error: "Invalid Admin access passcode." },
          { status: 401 }
        );
      }

      const payload = {
        role: "admin" as const,
        id: admin.id,
        name: admin.name,
        telegramHandle: admin.telegramHandle,
        iat: Date.now(),
      };
      await setSessionCookie(payload);
      return NextResponse.json({ ok: true, session: payload });
    }

    // Member login by email or Telegram handle
    const member = state.members.find(
      (m) =>
        (m.email && m.email.toLowerCase() === identifier) ||
        m.telegramHandle.toLowerCase() === normalizedHandle
    );
    if (!member) {
      return NextResponse.json(
        { error: "No Cambodia member found matching that email or Telegram handle." },
        { status: 404 }
      );
    }

    const payload = {
      role: "member" as const,
      id: member.id,
      name: member.contactPerson,
      telegramHandle: member.telegramHandle,
      iat: Date.now(),
    };
    await setSessionCookie(payload);
    return NextResponse.json({ ok: true, session: payload, memberCategory: member.category });
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 400 });
  }
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
