import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, guildConfigs, commandConfigs, protectionSettings, ticketPanels, ticketButtons } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";

export async function GET(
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

    const botResponse = await fetch(`${process.env.BOT_SERVER_URL || "http://127.0.0.1:3001"}/get-guild-data`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guildId, discordId: user.discordId }),
    });

    const botData = await botResponse.json();

    if (!botData.success) {
      return NextResponse.json(botData);
    }

    const config = await db.query.guildConfigs.findFirst({
      where: eq(guildConfigs.guildId, guildId),
    });

    const commands = await db.query.commandConfigs.findMany({
      where: eq(commandConfigs.guildId, guildId),
    });

    const protection = await db.query.protectionSettings.findFirst({
      where: eq(protectionSettings.guildId, guildId),
    });

    const panels = await db.query.ticketPanels.findMany({
      where: eq(ticketPanels.guildId, guildId),
    });

    const panelsWithButtons = await Promise.all(
      panels.map(async (panel) => {
        const buttons = await db.query.ticketButtons.findMany({
          where: eq(ticketButtons.panelId, panel.id),
        });
        return { ...panel, buttons };
      })
    );

    return NextResponse.json({
      success: true,
      guild: {
        ...botData.guild,
        config,
        commands,
        protection,
        ticketPanels: panelsWithButtons,
      },
    });
  } catch (error) {
    console.error("Error fetching guild:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
