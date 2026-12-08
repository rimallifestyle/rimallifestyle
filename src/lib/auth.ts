import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
      twoFactorToken: { label: "Two-Factor Token", type: "text" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) {
        throw new Error("Missing email or password");
      }

      try {
        const connectToDatabase = (await import("@/lib/mongodb")).default;
        const User = (await import("@/models/User")).default;
        const OTP = (await import("@/models/OTP")).default;
        const { getSMTPSettings } = await import("@/lib/mail");
        const { escapeRegex } = await import("@/lib/security");
        const bcrypt = (await import("bcryptjs")).default;

        await connectToDatabase();

        const cleanEmail = credentials.email.trim();
        const escapedEmail = escapeRegex(cleanEmail);
        const user = await User.findOne({
          email: { $regex: new RegExp(`^${escapedEmail}$`, "i") },
        });

        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        if (user.status === "banned") {
          throw new Error("Your account has been suspended. Please contact support.");
        }

        const isMatch = await bcrypt.compare(credentials.password, user.password);
        if (!isMatch) {
          throw new Error("Invalid credentials");
        }

        const role = user.role?.toLowerCase() || "user";

        // Enforce server-side 2FA grant for Admin accounts whenever SMTP 2FA is active
        if (role === "admin") {
          const smtp = await getSMTPSettings();
          const requires2FA = Boolean(smtp && smtp.admin2FA !== false);
          if (requires2FA) {
            const grantToken = String((credentials as any).twoFactorToken || "").trim();
            if (!grantToken) {
              throw new Error("Two-factor authentication required. Please sign in via the Admin Portal.");
            }
            const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000);
            const grant = await OTP.findOneAndDelete({
              email: { $regex: new RegExp(`^${escapeRegex(user.email)}$`, "i") },
              otp: grantToken,
              type: "admin_login_grant",
              createdAt: { $gte: twoMinAgo },
            });
            if (!grant) {
              throw new Error("Invalid or expired two-factor verification. Please try again.");
            }
          }
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role,
        };
      } catch (error: any) {
        throw new Error(error.message || "Something went wrong!");
      }
    },
  }),
];

if (process.env.GOOGLE_ID && process.env.GOOGLE_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_ID,
      clientSecret: process.env.GOOGLE_SECRET,
    })
  );
}

if (process.env.FACEBOOK_ID && process.env.FACEBOOK_SECRET) {
  providers.push(
    FacebookProvider({
      clientId: process.env.FACEBOOK_ID,
      clientSecret: process.env.FACEBOOK_SECRET,
    })
  );
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (account && account.provider !== "credentials" && user?.email) {
        try {
          const connectToDatabase = (await import("@/lib/mongodb")).default;
          const User = (await import("@/models/User")).default;
          const { escapeRegex } = await import("@/lib/security");
          await connectToDatabase();
          const dbUser = await User.findOne({
            email: { $regex: new RegExp(`^${escapeRegex(user.email.trim())}$`, "i") },
          })
            .select("role status avatar")
            .lean();
          if (dbUser && (dbUser as any).status === "banned") {
            return false;
          }
          // Never elevate OAuth sign-in beyond DB role (default "user")
          (user as any).role = (dbUser as any)?.role?.toLowerCase() || "user";
          if ((dbUser as any)?.avatar) (user as any).avatar = (dbUser as any).avatar;
        } catch {
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.apiToken = (user as any).apiToken;
        token.avatar = (user as any).avatar;
        token.role = (user as any).role || "user";
        token.banned = false;
      } else if (token.email) {
        // Periodically / per-session verify DB status & role so banned/demoted accounts lose privileges immediately
        try {
          const connectToDatabase = (await import("@/lib/mongodb")).default;
          const User = (await import("@/models/User")).default;
          const { escapeRegex } = await import("@/lib/security");
          await connectToDatabase();
          const dbUser = await User.findOne({
            email: { $regex: new RegExp(`^${escapeRegex(String(token.email).trim())}$`, "i") },
          })
            .select("role status name avatar")
            .lean();
          if (!dbUser || (dbUser as any).status === "banned") {
            token.banned = true;
            token.role = "banned";
            token.apiToken = undefined;
          } else {
            token.banned = false;
            token.role = ((dbUser as any).role || "user").toLowerCase();
            if ((dbUser as any).name) token.name = (dbUser as any).name;
            if ((dbUser as any).avatar) token.avatar = (dbUser as any).avatar;
          }
        } catch {
          // Keep current token on transient DB errors; API routes still enforce requireAdmin()
        }
      }
      if (trigger === "update" && session) {
        if (session.avatar !== undefined) token.avatar = session.avatar;
        if (session.name !== undefined) token.name = session.name;
      }
      return token;
    },
    async session({ session, token }) {
      (session as any).apiToken = token.banned ? undefined : token.apiToken;
      if (session.user) {
        (session.user as any).avatar = token.avatar;
        (session.user as any).role = token.banned ? "banned" : token.role;
        (session.user as any).banned = Boolean(token.banned);
      }
      return session;
    },
  },
  pages: {
    signIn: "/",
  },
};
