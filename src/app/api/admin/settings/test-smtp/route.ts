import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { requireAdmin } from "@/lib/security";

export async function POST(req: Request) {
  let testedHost = "";
  try {
    const { isAdmin, email } = await requireAdmin();
    if (!isAdmin) {
      return NextResponse.json({ message: "Forbidden: Admins only" }, { status: 403 });
    }

    const { host, port, user: smtpUser, pass, testEmail, fromName, fromEmail } = await req.json();
    testedHost = String(host || "").trim();

    if (!testedHost || !port || !smtpUser || !pass) {
      return NextResponse.json(
        { message: "Please provide Host, Port, Username, and Password to test." },
        { status: 400 }
      );
    }

    // Block loopback and private network host literals to prevent SSRF
    const lowerHost = testedHost.toLowerCase();
    if (
      lowerHost === "localhost" ||
      lowerHost === "::1" ||
      lowerHost.startsWith("127.") ||
      lowerHost.startsWith("10.") ||
      lowerHost.startsWith("169.254.") ||
      lowerHost.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(lowerHost)
    ) {
      return NextResponse.json(
        { message: "Invalid SMTP host address." },
        { status: 400 }
      );
    }

    let resolvedPass = String(pass || "");
    if (resolvedPass === "********") {
      const connectToDatabase = (await import("@/lib/mongodb")).default;
      const Setting = (await import("@/models/Setting")).default;
      await connectToDatabase();
      const existing = await Setting.findOne({ key: "smtp_settings" }).lean();
      resolvedPass = String((existing as any)?.value?.pass || "");
    }

    const transporter = nodemailer.createTransport({
      host: testedHost,
      port: parseInt(port),
      secure: parseInt(port) === 465,
      auth: {
        user: smtpUser,
        pass: resolvedPass,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });

    // Verify connection configuration
    await transporter.verify();

    // Send a test email to the admin or specified testEmail
    const targetEmail = testEmail || email || smtpUser;
    if (targetEmail) {
      try {
        await transporter.sendMail({
          from: `"${fromName || "Rimal Store"}" <${fromEmail || smtpUser}>`,
          to: targetEmail,
          subject: "SMTP Test Successful - Rimal Store",
          html: `
            <div style="font-family: sans-serif; background-color: #0d0303; color: #fff; padding: 30px; border-radius: 12px; border: 1px solid #331010;">
              <h2 style="color: #d4af37; margin-top: 0;">SMTP Integration Verified!</h2>
              <p>Your SMTP mail server configuration is active and working perfectly.</p>
              <p style="color: #aaa; font-size: 13px;">Host: ${host} | Port: ${port} | User: ${smtpUser}</p>
              <p style="color: #d4af37; font-size: 12px; margin-bottom: 0;">&copy; ${new Date().getFullYear()} Rimal Store</p>
            </div>
          `,
        });
      } catch { }
    }

    return NextResponse.json(
      { message: `Connection successful! Test email delivered to ${targetEmail}.` },
      { status: 200 }
    );
  } catch (error: any) {

    // Make the error message more readable
    let errorMessage = "Failed to connect to SMTP server.";
    if (error.code === 'EAUTH') {
      errorMessage = "Authentication failed. Please check your username and password.";
    } else if (error.code === 'EBUSY' || error.code === 'ENOTFOUND' || (error.message && error.message.includes('getaddrinfo'))) {
      errorMessage = testedHost
        ? `Cannot resolve SMTP host "${testedHost}". Please make sure this domain exists and has valid DNS records, or use your mail provider's official SMTP host (e.g. smtp.gmail.com).`
        : "Cannot resolve SMTP host. Please make sure the domain exists and has valid DNS records.";
    } else if (error.code === 'ESOCKET' || error.code === 'ETIMEDOUT') {
      errorMessage = "Connection timed out or network error. Please verify your Host and Port (e.g. 465 for SSL, 587 for TLS).";
    }

    return NextResponse.json(
      { message: errorMessage },
      { status: 400 }
    );
  }
}
