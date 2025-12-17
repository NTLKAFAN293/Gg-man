import { NextRequest, NextResponse } from "next/server";
import { db, verificationCodes, users, sessions } from "@/db";
import { eq, and, gt } from "drizzle-orm";
import { nanoid } from "nanoid";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const { username, code } = await request.json();

    if (!username || !code) {
      return NextResponse.json({ success: false, message: "يرجى إدخال البيانات المطلوبة" });
    }

    const verification = await db.query.verificationCodes.findFirst({
      where: and(
        eq(verificationCodes.discordUsername, username.toLowerCase()),
        eq(verificationCodes.code, code.toUpperCase()),
        eq(verificationCodes.used, false),
        gt(verificationCodes.expiresAt, new Date())
      ),
    });

    if (!verification) {
      return NextResponse.json({ success: false, message: "رمز التحقق غير صحيح أو منتهي الصلاحية" });
    }

    await db.update(verificationCodes)
      .set({ used: true })
      .where(eq(verificationCodes.id, verification.id));

    let user = await db.query.users.findFirst({
      where: eq(users.discordId, verification.discordId!),
    });

    let userId: string;
    if (!user) {
      userId = nanoid();
      await db.insert(users).values({
        id: userId,
        discordId: verification.discordId!,
        username: username,
      });
    } else {
      userId = user.id;
    }

    const sessionId = nanoid();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db.insert(sessions).values({
      id: sessionId,
      userId: userId,
      expiresAt,
    });

    const cookieStore = await cookies();
    cookieStore.set("session", sessionId, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      expires: expiresAt,
      path: "/",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error verifying code:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
