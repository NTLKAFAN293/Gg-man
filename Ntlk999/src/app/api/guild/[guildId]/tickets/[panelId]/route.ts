import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, ticketPanels, ticketButtons } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";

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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ guildId: string; panelId: string }> }
) {
  try {
    const { guildId, panelId } = await params;
    const user = await verifyAccess(guildId);

    if (!user) {
      return NextResponse.json({ success: false, message: "ليس لديك صلاحية" });
    }

    await db.delete(ticketButtons).where(eq(ticketButtons.panelId, panelId));
    await db.delete(ticketPanels).where(eq(ticketPanels.id, panelId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting ticket panel:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
