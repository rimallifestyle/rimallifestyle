import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Order from "@/models/Order";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { escapeRegex } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const sessionEmail = session?.user?.email?.trim();

    if (!sessionEmail) {
      return NextResponse.json({ message: "Unauthorized", success: false }, { status: 401 });
    }

    await connectToDatabase();

    // Strictly return only orders belonging to the authenticated session email
    const orders = await Order.find({
      userEmail: { $regex: new RegExp(`^${escapeRegex(sessionEmail)}$`, "i") },
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ orders, success: true }, { status: 200 });
  } catch {
    return NextResponse.json({ message: "Internal server error", success: false }, { status: 500 });
  }
}
