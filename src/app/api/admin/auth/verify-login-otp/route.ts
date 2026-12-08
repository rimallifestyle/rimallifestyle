import { NextResponse } from "next/server";
import crypto from "crypto";
import connectToDatabase from "@/lib/mongodb";
import OTP from "@/models/OTP";
import { checkRateLimit, getClientIp, escapeRegex } from "@/lib/security";

const MAX_OTP_ATTEMPTS = 5;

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

    // Lookup active admin login OTP by email first so we can enforce max attempts
    const otpRecord = await OTP.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") },
      type: "admin_login",
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return NextResponse.json(
        { message: "Invalid or expired verification code. Please request a new one." },
        { status: 400 }
      );
    }

    if (otpRecord.otp !== cleanOtp) {
      const nextAttempts = (otpRecord.attempts || 0) + 1;
      if (nextAttempts >= MAX_OTP_ATTEMPTS) {
        await OTP.deleteMany({ email: otpRecord.email, type: "admin_login" });
        return NextResponse.json(
          { message: "Too many incorrect codes. Verification code invalidated—please request a new one." },
          { status: 400 }
        );
      }
      await OTP.updateOne({ _id: otpRecord._id }, { $set: { attempts: nextAttempts } });
      return NextResponse.json(
        { message: "Invalid verification code. Please try again." },
        { status: 400 }
      );
    }

    // Delete used OTPs and previous grants, then issue single-use 2FA grant token for NextAuth authorize()
    await OTP.deleteMany({
      email: otpRecord.email,
      type: { $in: ["admin_login", "admin_login_grant"] },
    });

    const twoFactorToken = crypto.randomBytes(32).toString("hex");
    await OTP.create({
      email: otpRecord.email,
      otp: twoFactorToken,
      type: "admin_login_grant",
    });

    return NextResponse.json({
      success: true,
      twoFactorToken,
      message: "Security code verified successfully",
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to verify code" },
      { status: 500 }
    );
  }
}
