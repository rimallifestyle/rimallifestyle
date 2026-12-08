import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { escapeRegex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.email) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const user = await User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(session.user.email.trim())}$`, "i") },
    });
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const body = await req.json();
    const { name, phone, address, current_password, new_password, avatar } = body;

    // Update basic fields with length & scheme guards
    if (name && typeof name === "string") user.name = name.trim().slice(0, 120);
    if (phone !== undefined) user.phone = String(phone).trim().slice(0, 30);
    if (address !== undefined) user.address = String(address).trim().slice(0, 500);
    if (avatar && typeof avatar === "string") {
      const cleanAvatar = avatar.trim();
      if (cleanAvatar.startsWith("https://") || cleanAvatar.startsWith("/")) {
        user.avatar = cleanAvatar.slice(0, 500);
      }
    }

    // Handle password change if requested
    if (new_password) {
      const cleanNewPw = String(new_password);
      if (cleanNewPw.length < 6 || cleanNewPw.length > 128) {
        return NextResponse.json(
          { success: false, message: "New password must be between 6 and 128 characters." },
          { status: 400 }
        );
      }

      if (!user.password) {
        return NextResponse.json(
          { success: false, message: "Password login is not enabled for this OAuth account." },
          { status: 400 }
        );
      }

      if (!current_password) {
        return NextResponse.json({ success: false, message: "Current password is required to set a new password." }, { status: 400 });
      }

      // Check current password
      const isMatch = await bcrypt.compare(String(current_password), user.password);
      if (!isMatch) {
        return NextResponse.json({ success: false, message: "Incorrect current password." }, { status: 400 });
      }

      // Hash new password
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(cleanNewPw, salt);
    }

    await user.save();

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        name: user.name,
        phone: user.phone,
        address: user.address,
        avatar: user.avatar,
      },
    });
  } catch (error: any) {
    console.error("Update Profile Error:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
