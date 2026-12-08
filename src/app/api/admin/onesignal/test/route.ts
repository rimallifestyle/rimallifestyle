import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Setting from "@/models/Setting";
import { requireAdmin } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) {
      return NextResponse.json({ message: "Forbidden: Admins only" }, { status: 403 });
    }

    const { appId, apiKey } = await req.json();

    if (!appId || !String(appId).trim()) {
      return NextResponse.json({ message: "App ID is required" }, { status: 400 });
    }

    if (!apiKey || !String(apiKey).trim()) {
      return NextResponse.json({ message: "REST API Key is required for testing connection." }, { status: 400 });
    }

    // Call OneSignal API to verify app credentials
    const cleanAppId = String(appId).trim();
    const rawKey = String(apiKey).trim();
    let cleanApiKey = rawKey;
    if (rawKey.includes("****")) {
      await connectToDatabase();
      const setting = await Setting.findOne({ key: "onesignal_settings" }).lean();
      cleanApiKey = String((setting as any)?.value?.apiKey || "").trim();
    }

    const response = await fetch(`https://onesignal.com/api/v1/apps/${cleanAppId}`, {
      headers: {
        "Authorization": `Basic ${cleanApiKey}`,
        "Content-Type": "application/json"
      }
    });

    const data = await response.json();

    if (!response.ok) {
      const errMsg = Array.isArray(data.errors) 
        ? data.errors.join(", ") 
        : (data.errors || data.message || "Failed to verify credentials with OneSignal");
      return NextResponse.json({ message: errMsg }, { status: 400 });
    }

    return NextResponse.json({
      message: `Successfully connected to OneSignal app "${data.name || cleanAppId}"!`,
      appName: data.name,
      subscribers: data.players || 0
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to test OneSignal connection" },
      { status: 500 }
    );
  }
}
