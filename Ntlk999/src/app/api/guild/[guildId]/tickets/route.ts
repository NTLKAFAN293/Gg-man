import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, ticketPanels, ticketButtons } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";
import { nanoid } from "nanoid";

async function verifyAccess(guildId: string) {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session")?.value;

  if (!sessionId) return null;

  const session = await db.query.sessions.findFirst({
    where: and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())),
  });

  if (!session) return null;

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.userId),
  });

  if (!user) return null;

  const botResponse = await fetch(`${process.env.BOT_SERVER_URL || "http://127.0.0.1:3001"}/check-guild-access`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ guildId, discordId: user.discordId }),
  });

  const { hasAccess } = await botResponse.json();
  return hasAccess ? user : null;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ guildId: string }> }
) {
  try {
    const { guildId } = await params;
    const user = await verifyAccess(guildId);

    if (!user) {
      return NextResponse.json({ success: false, message: "ليس لديك صلاحية" });
    }

    const body = await request.json();
    const {
      name,
      embedTitle,
      embedDescription,
      embedColor,
      embedImage,
      embedThumbnail,
      welcomeMessage,
      supportRoleId,
      buttons,
    } = body;

    if (!name || !embedTitle || !buttons || buttons.length === 0) {
      return NextResponse.json({ success: false, message: "يرجى ملء جميع الحقول المطلوبة" });
    }

    const panelId = nanoid();
    await db.insert(ticketPanels).values({
      id: panelId,
      guildId,
      name,
      embedTitle,
      embedDescription: embedDescription || null,
      embedColor: embedColor || "#5865F2",
      embedImage: embedImage || null,
      embedThumbnail: embedThumbnail || null,
      welcomeMessage: welcomeMessage || "مرحباً! سيتم الرد عليك قريباً.",
      supportRoleId: supportRoleId || null,
    });

    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      if (btn.label && btn.categoryId) {
        await db.insert(ticketButtons).values({
          id: nanoid(),
          panelId,
          label: btn.label,
          emoji: btn.emoji || null,
          categoryId: btn.categoryId,
          order: i,
        });
      }
    }

    return NextResponse.json({ success: true, panelId });
  } catch (error) {
    console.error("Error creating ticket panel:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
