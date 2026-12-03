import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import OTP from "@/models/OTP";
import { getSMTPSettings, sendMail, getPasswordResetOTPEmail } from "@/lib/mail";
import { checkRateLimit, getClientIp, generateSecureOTP, escapeRegex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { email } = await req.json();

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { message: "A valid email address is required" },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim();
    const rl = checkRateLimit(`forgot-pw:${ip}:${cleanEmail.toLowerCase()}`, 5, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: `Too many requests. Please try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const escapedEmail = escapeRegex(cleanEmail);
    const user = await User.findOne({
      email: { $regex: new RegExp(`^${escapedEmail}$`, "i") },
    });

    if (!user) {
      return NextResponse.json(
        { message: "No account found with this email address." },
        { status: 404 }
      );
    }

    // Check if SMTP is configured
    const smtp = await getSMTPSettings();
    if (!smtp) {
      return NextResponse.json(
        { message: "Email service (SMTP) is not configured yet. Please contact support or the administrator." },
        { status: 500 }
      );
    }

    const otp = generateSecureOTP();

    // Delete existing reset OTPs for this email
    await OTP.deleteMany({ email: user.email, type: "password_reset" });

    // Save OTP (10 minute expiry)
    await OTP.create({
      email: user.email,
      otp,
      type: "password_reset",
    });

    // Send reset OTP email
    await sendMail({
      to: user.email,
      subject: `Password Reset Code: ${otp} - Rimal Store`,
      html: getPasswordResetOTPEmail(otp, user.name),
      text: `Your Rimal Store password reset code is ${otp}. Valid for 10 minutes.`,
    });

    return NextResponse.json({
      success: true,
      message: "Password reset code sent to your email",
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to process password reset request" },
      { status: 500 }
    );
  }
}
