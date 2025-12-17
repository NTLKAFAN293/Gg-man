import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, commandConfigs } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ guildId: string; commandId: string }> }
) {
  try {
    const { guildId, commandId } = await params;
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("session")?.value;

    if (!sessionId) {
      return NextResponse.json({ success: false, message: "غير مسجل الدخول" });
    }

    const session = await db.query.sessions.findFirst({
      where: and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())),
    });

    if (!session) {
      return NextResponse.json({ success: false, message: "الجلسة منتهية" });
    }

    const user = await db.query.users.findFirst({
      where: eq(users.id, session.userId),
    });

    if (!user) {
      return NextResponse.json({ success: false, message: "المستخدم غير موجود" });
    }

    const accessCheck = await fetch(`${process.env.BOT_SERVER_URL || "http://127.0.0.1:3001"}/check-guild-access`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guildId, discordId: user.discordId }),
    });
    const accessData = await accessCheck.json();

    if (!accessData.hasAccess) {
      return NextResponse.json({ success: false, message: "ليس لديك صلاحية" });
    }

    const updates = await request.json();
    const allowedFields = ["enabled", "alias", "allowedRoles", "allowedUsers", "allowedChannels"];
    const filteredUpdates: any = { updatedAt: new Date() };

    for (const field of allowedFields) {
      if (field in updates) {
        filteredUpdates[field] = updates[field];
      }
    }

    await db.update(commandConfigs)
      .set(filteredUpdates)
      .where(eq(commandConfigs.id, commandId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating command:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
