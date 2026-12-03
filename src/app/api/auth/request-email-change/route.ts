import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import nodemailer from "nodemailer";
import { getEmailChangeOTPTemplate } from "@/lib/email-templates/emailChangeTemplate";
import { getSMTPSettings, sendMail } from "@/lib/mail";
import { checkRateLimit, getClientIp, generateSecureOTP, escapeRegex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.email) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const ip = getClientIp(req);
    const rl = checkRateLimit(`req-email-chg:${ip}:${session.user.email.toLowerCase()}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, message: `Too many requests. Please try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { newEmail } = await req.json();

    if (!newEmail || typeof newEmail !== "string" || !/^\S+@\S+\.\S+$/.test(newEmail.trim())) {
      return NextResponse.json({ success: false, message: "Valid new email is required." }, { status: 400 });
    }

    const cleanNewEmail = newEmail.trim().toLowerCase();

    if (cleanNewEmail === session.user.email.trim().toLowerCase()) {
      return NextResponse.json({ success: false, message: "This is already your current email." }, { status: 400 });
    }

    await connectToDatabase();

    const existingUser = await User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanNewEmail)}$`, "i") },
    })
      .select("_id")
      .lean();
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "This email is already in use by another account." },
        { status: 400 }
      );
    }

    const user = await User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(session.user.email.trim())}$`, "i") },
    });
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const otp = generateSecureOTP();
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    user.newEmail = cleanNewEmail;
    user.emailChangeOTP = otp;
    user.emailChangeOTPExpires = expires;
    await user.save();

    const htmlContent = getEmailChangeOTPTemplate(otp, user.name || "Customer");
    const smtp = await getSMTPSettings();

    if (smtp) {
      await sendMail({
        to: cleanNewEmail,
        subject: "Verify Your New Email Address",
        html: htmlContent,
      });
    } else if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
      await transporter.sendMail({
        from: `"Rimal Store" <${process.env.EMAIL_USER}>`,
        to: cleanNewEmail,
        subject: "Verify Your New Email Address",
        html: htmlContent,
      });
    } else {
      return NextResponse.json(
        { success: false, message: "SMTP email service is not configured." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Verification code sent to your new email.",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to request email change. Please try again." },
      { status: 500 }
    );
  }
}
