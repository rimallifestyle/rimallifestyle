import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import OTP from "@/models/OTP";
import { checkRateLimit, getClientIp, escapeRegex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { email, otp } = await req.json();

    if (!email || !otp) {
      return NextResponse.json(
        { message: "Email and OTP code are required" },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim();
    const rl = checkRateLimit(`admin-verify-otp:${ip}:${cleanEmail.toLowerCase()}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: `Too many failed attempts. Please wait ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const cleanOtp = String(otp).trim();

    // Find valid OTP
    const validOTP = await OTP.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") },
      otp: cleanOtp,
      type: "admin_login",
    });

    if (!validOTP) {
      return NextResponse.json(
        { message: "Invalid or expired verification code. Please request a new one." },
        { status: 400 }
      );
    }

    // Delete used OTP
    await OTP.deleteMany({
      email: validOTP.email,
      type: "admin_login",
    });

    return NextResponse.json({
      success: true,
      message: "Security code verified successfully",
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to verify code" },
      { status: 500 }
    );
  }
}
