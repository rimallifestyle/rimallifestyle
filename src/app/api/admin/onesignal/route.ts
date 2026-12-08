import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Setting from "@/models/Setting";
import { requireAdmin } from "@/lib/security";

function maskSecret(val?: string): string {
  if (!val || val.length < 8) return val ? "****" : "";
  return `${val.slice(0, 4)}****${val.slice(-4)}`;
}

export async function GET() {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) {
      return NextResponse.json({ message: "Forbidden: Admins only" }, { status: 403 });
    }

    await connectToDatabase();
    const setting = await Setting.findOne({ key: "onesignal_settings" }).lean();
    const val = (setting as any)?.value;

    return NextResponse.json(
      {
        data: val
          ? {
              ...val,
              apiKey: maskSecret(val.apiKey),
            }
          : null,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Fetch OneSignal Settings Error:", error);
    return NextResponse.json(
      { message: "Failed to fetch OneSignal settings" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) {
      return NextResponse.json({ message: "Forbidden: Admins only" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();

    // Body can be null to disconnect/clear
    if (!body || body.disconnect) {
      await Setting.findOneAndUpdate(
        { key: "onesignal_settings" },
        { key: "onesignal_settings", value: null },
        { upsert: true }
      );
      return NextResponse.json({ message: "OneSignal disconnected successfully" });
    }

    const { appId, apiKey, safariWebId, autoPrompt, enabled, welcomeNotification } = body;

    if (!appId || !String(appId).trim()) {
      return NextResponse.json({ message: "OneSignal App ID is required." }, { status: 400 });
    }

    const existing = await Setting.findOne({ key: "onesignal_settings" }).lean();
    const prevApiKey = (existing as any)?.value?.apiKey || "";
    const rawApiKey = apiKey ? String(apiKey).trim() : "";
    const resolvedApiKey = rawApiKey && !rawApiKey.includes("****") ? rawApiKey : prevApiKey;

    const sanitizedSettings = {
      enabled: Boolean(enabled),
      appId: String(appId).trim(),
      apiKey: resolvedApiKey,
      safariWebId: safariWebId ? String(safariWebId).trim() : "",
      autoPrompt: autoPrompt !== false,
      welcomeNotification: welcomeNotification !== false,
      updatedAt: new Date().toISOString(),
    };

    await Setting.findOneAndUpdate(
      { key: "onesignal_settings" },
      { key: "onesignal_settings", value: sanitizedSettings },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      message: "OneSignal settings saved successfully!",
      data: { ...sanitizedSettings, apiKey: maskSecret(sanitizedSettings.apiKey) },
    });
  } catch (error: any) {
    console.error("Save OneSignal Settings Error:", error);
    return NextResponse.json(
      { message: "Failed to save OneSignal settings" },
      { status: 500 }
    );
  }
}
