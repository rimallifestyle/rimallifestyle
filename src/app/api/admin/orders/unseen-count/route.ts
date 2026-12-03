import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    await connectToDatabase();
    const count = await Order.countDocuments({ isSeen: { $ne: true } });

    return NextResponse.json({ count });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch unseen orders count" },
      { status: 500 }
    );
  }
}
