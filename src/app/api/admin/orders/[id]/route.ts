import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/security";

export const dynamic = 'force-dynamic';

const ALLOWED_ORDER_STATUSES = new Set([
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const resolvedParams = await params;
    const order = await Order.findByIdAndUpdate(
      resolvedParams.id, 
      { $set: { isSeen: true } },
      { new: true }
    ).lean();
    if (!order) return NextResponse.json({ message: "Order not found" }, { status: 404 });

    return NextResponse.json(order);
  } catch (error: any) {
    console.error("Error fetching order:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const { status } = body;
    
    if (!status || !ALLOWED_ORDER_STATUSES.has(status)) {
      return NextResponse.json({ message: "Invalid order status" }, { status: 400 });
    }

    const resolvedParams = await params;
    const order = await Order.findByIdAndUpdate(
      resolvedParams.id,
      { $set: { status } },
      { new: true }
    ).lean();

    if (!order) return NextResponse.json({ message: "Order not found" }, { status: 404 });

    return NextResponse.json({ message: "Status updated successfully", order });
  } catch (error: any) {
    console.error("Error updating order:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const resolvedParams = await params;
    const order = await Order.findByIdAndDelete(resolvedParams.id);
    if (!order) return NextResponse.json({ message: "Order not found" }, { status: 404 });

    return NextResponse.json({ message: "Order deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting order:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
