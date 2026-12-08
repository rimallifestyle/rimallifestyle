import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import OTP from "@/models/OTP";
import { getWelcomeEmailTemplate } from "@/lib/email-templates/welcomeTemplate";
import { checkRateLimit, getClientIp, escapeRegex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: `Too many registration attempts. Please try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { name, email, password, otp } = await req.json();

    if (!name || !email || !password || !otp) {
      return NextResponse.json(
        { message: "Please fill all fields including OTP" },
        { status: 400 }
      );
    }

    const cleanName = String(name).trim().slice(0, 100);
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanOtp = String(otp).trim();

    if (!cleanName || !cleanEmail.includes("@")) {
      return NextResponse.json({ message: "Valid name and email are required" }, { status: 400 });
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Verify OTP (case-insensitive email, strictly registration type, max 5 failed attempts)
    const otpRecord = await OTP.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") },
      type: { $in: ["register", null] },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    if (otpRecord.otp !== cleanOtp) {
      const nextAttempts = (otpRecord.attempts || 0) + 1;
      if (nextAttempts >= 5) {
        await OTP.deleteMany({ email: otpRecord.email, type: { $in: ["register", null] } });
        return NextResponse.json(
          { message: "Too many incorrect OTP attempts. Please request a new code." },
          { status: 400 }
        );
      }
      await OTP.updateOne({ _id: otpRecord._id }, { $set: { attempts: nextAttempts } });
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    // Check if user already exists (case-insensitive)
    const userExists = await User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") },
    })
      .select("_id")
      .lean();

    if (userExists) {
      return NextResponse.json(
        { message: "User already exists with this email" },
        { status: 400 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);

    // Strictly enforce lowest-privilege role on registration
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: "user",
      status: "active",
    });

    // Delete the OTP as it's been used
    await OTP.deleteMany({ email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") } });

    if (user) {
      try {
        const Setting = (await import("@/models/Setting")).default;
        const nodemailer = (await import("nodemailer")).default;

        const smtpSetting = await Setting.findOne({ key: "smtp_settings" });
        const smtp = smtpSetting?.value;

        if (smtp && smtp.host && smtp.user && smtp.pass) {
          const transporter = nodemailer.createTransport({
            host: smtp.host,
            port: parseInt(smtp.port || "465"),
            secure: smtp.port === "465",
            auth: {
              user: smtp.user,
              pass: smtp.pass,
            },
          });

          await transporter.sendMail({
            from: `"${smtp.fromName || "Rimal Store"}" <${smtp.fromEmail || smtp.user}>`,
            to: cleanEmail,
            subject: "Welcome to Rimal Store!",
            html: getWelcomeEmailTemplate(cleanName),
          });
        }
      } catch {}

      return NextResponse.json(
        {
          _id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          message: "Account created successfully",
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ message: "Invalid user data" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { message: "Server error during registration" },
      { status: 500 }
    );
  }
}
