import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import OTP from "@/models/OTP";
import { checkRateLimit, getClientIp, escapeRegex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { email, otp, newPassword } = await req.json();

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        { message: "Email, reset code, and new password are required" },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim();
    const rl = checkRateLimit(`reset-pw:${ip}:${cleanEmail.toLowerCase()}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: `Too many failed attempts. Please wait ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    if (String(newPassword).length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const cleanOtp = String(otp).trim();

    // Lookup OTP by email & type first to enforce max 5 attempts per code
    const otpRecord = await OTP.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") },
      type: "password_reset",
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return NextResponse.json(
        { message: "Invalid or expired reset code. Please request a new code." },
        { status: 400 }
      );
    }

    if (otpRecord.otp !== cleanOtp) {
      const nextAttempts = (otpRecord.attempts || 0) + 1;
      if (nextAttempts >= 5) {
        await OTP.deleteMany({ email: otpRecord.email, type: "password_reset" });
        return NextResponse.json(
          { message: "Too many incorrect attempts. Reset code invalidated—please request a new one." },
          { status: 400 }
        );
      }
      await OTP.updateOne({ _id: otpRecord._id }, { $set: { attempts: nextAttempts } });
      return NextResponse.json(
        { message: "Invalid reset code. Please check and try again." },
        { status: 400 }
      );
    }

    // Find User
    const user = await User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") },
    });

    if (!user) {
      return NextResponse.json(
        { message: "User not found." },
        { status: 404 }
      );
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(newPassword), salt);

    user.password = hashedPassword;
    await user.save();

    // Delete used OTP
    await OTP.deleteMany({
      email: otpRecord.email,
      type: "password_reset",
    });

    return NextResponse.json({
      success: true,
      message: "Password reset successfully! You can now sign in with your new password.",
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to reset password" },
      { status: 500 }
    );
  }
}
