import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, protectionSettings } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ guildId: string }> }
) {
  try {
    const { guildId } = await params;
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
    const currentSettings = await db.query.protectionSettings.findFirst({
      where: eq(protectionSettings.guildId, guildId),
    });

    if (updates.antiLink !== undefined) {
      if (updates.antiLink && !currentSettings?.automodRuleId) {
        try {
          const automodRes = await fetch(`${process.env.BOT_SERVER_URL || "http://127.0.0.1:3001"}/manage-automod`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              guildId,
              action: "create",
              data: { exemptRoles: updates.antiLinkAllowedRoles || currentSettings?.antiLinkAllowedRoles || [] },
            }),
          });
          const automodData = await automodRes.json();
          if (automodData.success && automodData.ruleId) {
            updates.automodRuleId = automodData.ruleId;
          }
        } catch (e) {
          console.error("Failed to create automod rule:", e);
        }
      } else if (!updates.antiLink && currentSettings?.automodRuleId) {
        try {
          await fetch(`${process.env.BOT_SERVER_URL || "http://127.0.0.1:3001"}/manage-automod`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              guildId,
              action: "delete",
              data: { ruleId: currentSettings.automodRuleId },
            }),
          });
          updates.automodRuleId = null;
        } catch (e) {
          console.error("Failed to delete automod rule:", e);
        }
      }
    }

    if (updates.antiLinkAllowedRoles !== undefined && currentSettings?.automodRuleId) {
      try {
        await fetch(`${process.env.BOT_SERVER_URL || "http://127.0.0.1:3001"}/manage-automod`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guildId,
            action: "update",
            data: { ruleId: currentSettings.automodRuleId, exemptRoles: updates.antiLinkAllowedRoles },
          }),
        });
      } catch (e) {
        console.error("Failed to update automod rule:", e);
      }
    }

    const allowedFields = ["antiLink", "antiLinkAllowedRoles", "antiLinkAllowedUsers", "antiBot", "antiBotAllowedRoles", "antiBotAllowedUsers", "automodRuleId", "testMode"];
    const filteredUpdates: any = { updatedAt: new Date() };

    for (const field of allowedFields) {
      if (field in updates) {
        filteredUpdates[field] = updates[field];
      }
    }

    await db.update(protectionSettings)
      .set(filteredUpdates)
      .where(eq(protectionSettings.guildId, guildId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating protection:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
