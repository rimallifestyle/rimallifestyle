import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Setting from "@/models/Setting";
import { requireAdmin } from "@/lib/security";

export async function GET(req: Request) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) {
      return NextResponse.json({ message: "Forbidden: Admins only" }, { status: 403 });
    }

    await connectToDatabase();

    // Get the key from query params
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json({ message: "Setting key is required" }, { status: 400 });
    }

    const setting = await Setting.findOne({ key });
    
    return NextResponse.json(
      { data: setting?.value || null },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Fetch Settings Error:", error);
    return NextResponse.json(
      { message: "Failed to fetch settings" },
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
    const { key, value } = body;

    if (!key) {
      return NextResponse.json({ message: "Setting key is required" }, { status: 400 });
    }

    // Upsert setting
    await Setting.findOneAndUpdate(
      { key },
      { key, value },
      { upsert: true, new: true }
    );

    return NextResponse.json({ message: "Settings saved successfully" }, { status: 200 });
  } catch (error: any) {
    console.error("Save Settings Error:", error);
    return NextResponse.json(
      { message: "Failed to save settings" },
      { status: 500 }
    );
  }
}
