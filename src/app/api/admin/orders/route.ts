import { NextResponse } from "next/server";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/security";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(orders);
  } catch (error: any) {
    console.error("Error fetching admin orders:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
