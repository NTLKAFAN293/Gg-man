import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("session")?.value;

    if (!sessionId) {
      return NextResponse.json({ success: false, message: "غير مسجل الدخول" });
    }

    const session = await db.query.sessions.findFirst({
      where: and(
        eq(sessions.id, sessionId),
        gt(sessions.expiresAt, new Date())
      ),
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

    const botResponse = await fetch(`${process.env.BOT_SERVER_URL || "http://127.0.0.1:3001"}/get-user-guilds`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ discordId: user.discordId }),
    });

    const botData = await botResponse.json();

    return NextResponse.json({
      success: true,
      user: { username: user.username, avatar: botData.avatar },
      guilds: botData.guilds || [],
    });
  } catch (error) {
    console.error("Error fetching guilds:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
