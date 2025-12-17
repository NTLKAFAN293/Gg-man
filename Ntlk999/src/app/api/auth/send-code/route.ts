import { NextRequest, NextResponse } from "next/server";

const BOT_SERVER_URL = process.env.BOT_SERVER_URL || "http://127.0.0.1:3001";

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json();

    if (!username) {
      return NextResponse.json({ success: false, message: "يرجى إدخال اسم المستخدم" });
    }

    const response = await fetch(`${BOT_SERVER_URL}/verify-send-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error sending code:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
